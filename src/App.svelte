<script lang="ts">
  import { onMount } from 'svelte'
  import Header from 'carbon-components-svelte/src/UIShell/Header.svelte'
  import ToastNotification from 'carbon-components-svelte/src/Notification/ToastNotification.svelte'
  import { addMonths, eventDateKey } from '$lib/date'
  import { loadH03Data, savePreferredMember, saveRsvp, subscribeToH03Changes } from '$lib/appwrite'
  import type { AppTab, CalendarViewMode, H03Event, Member, Rsvp, RsvpStatus, Theme } from '$lib/types'
  import BottomNav from '$lib/components/h03/BottomNav.svelte'
  import CalendarView from '$lib/components/h03/CalendarView.svelte'
  import DayModal from '$lib/components/h03/DayModal.svelte'
  import FootballView from '$lib/components/h03/FootballView.svelte'
  import LoadingScreen from '$lib/components/h03/LoadingScreen.svelte'
  import MemberPicker from '$lib/components/h03/MemberPicker.svelte'
  import ProfileView from '$lib/components/h03/ProfileView.svelte'

  let loading = $state(true)
  let members = $state<Member[]>([])
  let events = $state<H03Event[]>([])
  let rsvps = $state<Rsvp[]>([])
  let source = $state<'appwrite' | 'mock'>('mock')
  let currentMemberId = $state<string | null>(null)
  let tab = $state<AppTab>('calendar')
  let calendarView = $state<CalendarViewMode>('week')
  let calendarAnchor = $state(new Date())
  let selectedDay = $state('')
  let dayModalOpen = $state(false)
  let pendingEventIds = $state<string[]>([])
  let toastMessage = $state('')
  let toastError = $state(false)
  let toastTimer: number | undefined
  let theme = $state<Theme>((localStorage.getItem('h03_theme') as Theme) || 'light')

  const currentMember = $derived(members.find((member) => member.id === currentMemberId) ?? null)
  const selectedDayEvents = $derived(events.filter((event) => eventDateKey(event) === selectedDay))
  const nextGame = $derived.by(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return events
      .filter((event) => event.type === 'spiel' && new Date(event.start).getTime() >= today.getTime())
      .sort((a, b) => a.start.localeCompare(b.start))[0] ?? null
  })
  const currentStatuses = $derived.by(() => {
    const statuses: Record<string, RsvpStatus | undefined> = {}
    if (!currentMemberId) return statuses
    for (const event of events) if (event.type === 'training') statuses[event.id] = 'yes'
    for (const rsvp of rsvps) if (rsvp.memberId === currentMemberId) statuses[rsvp.eventId] = rsvp.status
    return statuses
  })
  const pageTitle = $derived(tab === 'calendar' ? 'Termine' : tab === 'football' ? 'FUSSBALL.DE' : 'Profil')

  function applyTheme(nextTheme: Theme): void {
    theme = nextTheme
    document.documentElement.dataset.theme = nextTheme
    document.documentElement.style.colorScheme = nextTheme
    localStorage.setItem('h03_theme', nextTheme)
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', nextTheme === 'dark' ? '#161616' : '#0f62fe')
  }

  function showToast(message: string, isError = false): void {
    toastMessage = message
    toastError = isError
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastMessage = ''
    }, 2800)
  }

  async function refreshData(): Promise<void> {
    const data = await loadH03Data()
    members = data.members
    events = data.events
    rsvps = data.rsvps
    source = data.source
    if (data.preferredMemberId && data.members.some((member) => member.id === data.preferredMemberId)) {
      currentMemberId = data.preferredMemberId
    }
  }

  onMount(() => {
    let cancelled = false
    let unsubscribe: () => void = () => undefined
    applyTheme(theme)
    void (async () => {
      const startedAt = Date.now()
      await refreshData()
      const remaining = 360 - (Date.now() - startedAt)
      if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining))
      if (cancelled) return
      loading = false
      if (source === 'appwrite') {
        unsubscribe = await subscribeToH03Changes(() => {
          void refreshData()
        })
      }
    })()
    return () => {
      cancelled = true
      unsubscribe()
      if (toastTimer) window.clearTimeout(toastTimer)
    }
  })

  function selectMember(member: Member): void {
    currentMemberId = member.id
    tab = 'calendar'
    void savePreferredMember(member.id)
  }

  function selectTab(nextTab: AppTab): void {
    tab = nextTab
    dayModalOpen = false
  }

  function logout(): void {
    currentMemberId = null
    tab = 'calendar'
    dayModalOpen = false
    void savePreferredMember(null)
  }

  function changePeriod(direction: number): void {
    if (calendarView === 'month') {
      calendarAnchor = addMonths(calendarAnchor, direction)
      return
    }
    const next = new Date(calendarAnchor)
    next.setDate(next.getDate() + direction * 7)
    calendarAnchor = next
  }

  function openDay(key: string): void {
    selectedDay = key
    dayModalOpen = true
  }

  async function handleRsvp(eventId: string, status: RsvpStatus): Promise<void> {
    if (!currentMemberId || pendingEventIds.includes(eventId)) return
    const event = events.find((item) => item.id === eventId)
    if (!event) return
    const existing = rsvps.find((item) => item.eventId === eventId && item.memberId === currentMemberId)
    const currentStatus = existing?.status ?? (event.type === 'training' ? 'yes' : null)
    if (currentStatus === status) return

    const previous = rsvps
    const optimistic: Rsvp = {
      id: existing?.id,
      eventId,
      memberId: currentMemberId,
      status,
      updatedAt: Date.now(),
    }
    rsvps = existing
      ? rsvps.map((item) => item.eventId === eventId && item.memberId === currentMemberId ? optimistic : item)
      : [...rsvps, optimistic]
    pendingEventIds = [...pendingEventIds, eventId]

    try {
      if (source === 'appwrite') {
        const saved = await saveRsvp(optimistic)
        rsvps = rsvps.map((item) => item.eventId === eventId && item.memberId === currentMemberId ? saved : item)
      }
      showToast(status === 'yes' ? 'Zusage gespeichert' : 'Absage gespeichert')
    } catch {
      rsvps = previous
      showToast('Antwort konnte nicht gespeichert werden', true)
    } finally {
      pendingEventIds = pendingEventIds.filter((id) => id !== eventId)
    }
  }
</script>

{#if loading}
  <LoadingScreen />
{:else if !currentMember}
  <MemberPicker {members} onSelect={selectMember} />
{:else}
  <div class="app-shell">
    <Header uiShellAriaLabel="H03 Team" platformName="H03">
      <span class="header-section">{pageTitle}</span>
      <span class="header-member">{currentMember.name}</span>
    </Header>

    <main class="main-content" id="main-content">
      {#if tab === 'calendar'}
        <CalendarView
          events={events}
          anchor={calendarAnchor}
          view={calendarView}
          statuses={currentStatuses}
          {pendingEventIds}
          onViewChange={(nextView) => {
            calendarView = nextView
          }}
          onPeriodChange={changePeriod}
          onDaySelect={openDay}
          onRsvp={(eventId, status) => {
            void handleRsvp(eventId, status)
          }}
          onFootballOpen={() => selectTab('football')}
        />
      {:else if tab === 'football'}
        <FootballView
          game={nextGame}
          status={nextGame ? currentStatuses[nextGame.id] : undefined}
          pending={nextGame ? pendingEventIds.includes(nextGame.id) : false}
          onRsvp={(eventId, status) => {
            void handleRsvp(eventId, status)
          }}
        />
      {:else}
        <ProfileView member={currentMember} {theme} onThemeChange={applyTheme} onLogout={logout} />
      {/if}
    </main>

    <BottomNav active={tab} onSelect={selectTab} />
  </div>

  <DayModal
    bind:open={dayModalOpen}
    dayKey={selectedDay}
    events={selectedDayEvents}
    statuses={currentStatuses}
    {pendingEventIds}
    onRsvp={(eventId, status) => {
      void handleRsvp(eventId, status)
    }}
    onFootballOpen={() => selectTab('football')}
  />
{/if}

{#if toastMessage}
  <div class="toast-layer">
    <ToastNotification
      kind={toastError ? 'error' : 'success'}
      title={toastMessage}
      hideCloseButton
      lowContrast
      role="status"
    />
  </div>
{/if}
