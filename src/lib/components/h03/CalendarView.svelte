<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import CalendarDays from '@lucide/svelte/icons/calendar-days'
  import ChevronLeft from '@lucide/svelte/icons/chevron-left'
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import Clock3 from '@lucide/svelte/icons/clock-3'
  import MapPin from '@lucide/svelte/icons/map-pin'
  import ThumbsDown from '@lucide/svelte/icons/thumbs-down'
  import ThumbsUp from '@lucide/svelte/icons/thumbs-up'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import ContentSwitcher from 'carbon-components-svelte/src/ContentSwitcher/ContentSwitcher.svelte'
  import Switch from 'carbon-components-svelte/src/ContentSwitcher/Switch.svelte'
  import Tag from 'carbon-components-svelte/src/Tag/Tag.svelte'
  import Tile from 'carbon-components-svelte/src/Tile/Tile.svelte'
  import {
    WEEKDAYS,
    dateKey,
    daysForMonth,
    daysForWeek,
    eventsByDay,
    eventDateKey,
    formatEventTime,
    monthLabel,
    shortLocation,
    weekLabel,
  } from '$lib/date'
  import type { CalendarViewMode, H03Event, RsvpStatus } from '$lib/types'

  let {
    events,
    anchor,
    view,
    statuses,
    pendingEventIds,
    onViewChange,
    onPeriodChange,
    onDaySelect,
    onRsvp,
    onFootballOpen,
  }: {
    events: H03Event[]
    anchor: Date
    view: CalendarViewMode
    statuses: Record<string, RsvpStatus | undefined>
    pendingEventIds: string[]
    onViewChange: (view: CalendarViewMode) => void
    onPeriodChange: (direction: number) => void
    onDaySelect: (key: string) => void
    onRsvp: (eventId: string, status: RsvpStatus) => void
    onFootballOpen: () => void
  } = $props()

  const groupedEvents = $derived(eventsByDay(events))
  const visibleDays = $derived(view === 'month' ? daysForMonth(anchor) : daysForWeek(anchor))
  const todayKey = $derived(dateKey(new Date()))
  const agendaEvents = $derived(
    visibleDays
      .flatMap((day) => groupedEvents.get(dateKey(day)) ?? [])
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
  )

  function calendarWeek(date: Date): number {
    const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    const weekday = value.getUTCDay() || 7
    value.setUTCDate(value.getUTCDate() + 4 - weekday)
    const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1))
    return Math.ceil((((value.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
  }

  function agendaDate(event: H03Event): string {
    return new Intl.DateTimeFormat('de-DE', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      timeZone: 'Europe/Berlin',
    }).format(new Date(event.start))
  }

  function toggleTraining(event: H03Event): void {
    onRsvp(event.id, statuses[event.id] === 'no' ? 'yes' : 'no')
  }
</script>

<section class="calendar-view" aria-label="Teamtermine">
  <div class="view-toolbar">
    <div>
      <span class="section-kicker">{view === 'week' ? `KW ${String(calendarWeek(anchor)).padStart(2, '0')}` : 'Monat'}</span>
      <h1>{view === 'week' ? weekLabel(anchor) : monthLabel(anchor)}</h1>
    </div>
    <ContentSwitcher
      size="sm"
      selectedIndex={view === 'week' ? 0 : 1}
      aria-label="Kalenderansicht"
      on:change={(event: CustomEvent<number>) => onViewChange(event.detail === 0 ? 'week' : 'month')}
    >
      <Switch text="Woche" />
      <Switch text="Monat" />
    </ContentSwitcher>
  </div>

  <div class="period-navigation" aria-label="Zeitraum wechseln">
    <Button
      kind="ghost"
      size="small"
      icon={ChevronLeft}
      iconDescription="Vorheriger Zeitraum"
      hideTooltip
      on:click={() => onPeriodChange(-1)}
    />
    <Button kind="ghost" size="small" on:click={() => onViewChange(view === 'week' ? 'month' : 'week')}>
      <CalendarDays size={16} aria-hidden="true" />
      {view === 'week' ? 'Monat öffnen' : 'Woche öffnen'}
    </Button>
    <Button
      kind="ghost"
      size="small"
      icon={ChevronRight}
      iconDescription="Nächster Zeitraum"
      hideTooltip
      on:click={() => onPeriodChange(1)}
    />
  </div>

  {#if view === 'month'}
    <div class="month-grid" role="grid" aria-label={monthLabel(anchor)}>
      {#each WEEKDAYS as weekday}
        <div class="weekday" role="columnheader">{weekday}</div>
      {/each}
      {#each visibleDays as day (dateKey(day))}
        {@const key = dateKey(day)}
        {@const dayEvents = groupedEvents.get(key) ?? []}
        <button
          class="month-day"
          class:outside={day.getMonth() !== anchor.getMonth()}
          class:today={key === todayKey}
          class:has-events={dayEvents.length > 0}
          type="button"
          onclick={() => onDaySelect(key)}
          aria-label={`${day.toLocaleDateString('de-DE')}, ${dayEvents.length} Termine`}
        >
          <span class="day-number">{day.getDate()}</span>
          <span class="event-dots" aria-hidden="true">
            {#each dayEvents.slice(0, 3) as event (event.id)}
              <i class:game={event.type === 'spiel'}></i>
            {/each}
          </span>
        </button>
      {/each}
    </div>
  {:else}
    <div class="agenda-list">
      {#each agendaEvents as event (event.id)}
        {@const status = statuses[event.id]}
        {@const pending = pendingEventIds.includes(event.id)}
        <Tile class={`agenda-tile${event.type === 'spiel' ? ' game-tile' : ''}`} aria-busy={pending}>
          <div class="agenda-tile-head">
            <div>
              <Tag type={event.type === 'spiel' ? 'blue' : 'cool-gray'} size="sm" inline>
                {event.type === 'spiel' ? 'Spiel' : 'Training'}
              </Tag>
              <span>{agendaDate(event)}</span>
            </div>
            {#if event.type === 'training'}
              <Button
                kind={status === 'no' ? 'danger-ghost' : 'ghost'}
                size="small"
                icon={status === 'no' ? ThumbsDown : ThumbsUp}
                iconDescription={status === 'no' ? 'Zum Training zusagen' : 'Vom Training abmelden'}
                hideTooltip
                disabled={pending}
                class={status !== 'no' ? 'rsvp-yes' : ''}
                on:click={() => toggleTraining(event)}
              />
            {/if}
          </div>

          <button class="agenda-detail" type="button" onclick={() => onDaySelect(eventDateKey(event))}>
            <strong>{event.title}</strong>
            <span><Clock3 size={16} /> {formatEventTime(event)}</span>
            {#if event.location}<span><MapPin size={16} /> {shortLocation(event.location)}</span>{/if}
          </button>

          {#if event.type === 'training'}
            <div class="tile-footer">
              <Tag type={status === 'no' ? 'red' : 'green'} size="sm" inline>
                {status === 'no' ? 'Abgesagt' : 'Zugesagt'}
              </Tag>
            </div>
          {:else}
            <Button kind="tertiary" size="small" class="football-link" on:click={onFootballOpen}>
              Teilnahme unter Fußball.de <ArrowRight size={16} />
            </Button>
          {/if}
        </Tile>
      {:else}
        <Tile class="empty-state">
          <CalendarDays size={32} />
          <strong>Keine Termine</strong>
          <span>In diesem Zeitraum ist nichts geplant.</span>
        </Tile>
      {/each}
    </div>
  {/if}
</section>
