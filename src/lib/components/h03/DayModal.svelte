<script lang="ts">
  import CalendarX2 from '@lucide/svelte/icons/calendar-x-2'
  import Modal from 'carbon-components-svelte/src/Modal/Modal.svelte'
  import Tile from 'carbon-components-svelte/src/Tile/Tile.svelte'
  import { longDayLabel } from '$lib/date'
  import type { H03Event, RsvpStatus } from '$lib/types'
  import EventTile from './EventTile.svelte'

  let {
    open = $bindable(false),
    dayKey,
    events,
    statuses,
    pendingEventIds,
    onRsvp,
    onFootballOpen,
  }: {
    open?: boolean
    dayKey: string
    events: H03Event[]
    statuses: Record<string, RsvpStatus | undefined>
    pendingEventIds: string[]
    onRsvp: (eventId: string, status: RsvpStatus) => void
    onFootballOpen: () => void
  } = $props()
</script>

<Modal
  bind:open
  passiveModal
  hasScrollingContent
  size="sm"
  modalLabel="Tagesplan"
  modalHeading={dayKey ? longDayLabel(dayKey) : 'Terminübersicht'}
  iconDescription="Tagesplan schließen"
>
  <div class="day-modal-content">
    {#each events as event (event.id)}
      <EventTile
        {event}
        status={statuses[event.id] ?? null}
        pending={pendingEventIds.includes(event.id)}
        {onRsvp}
        {onFootballOpen}
      />
    {:else}
      <Tile class="empty-state">
        <CalendarX2 size={32} />
        <strong>Keine Termine</strong>
        <span>Für diesen Tag ist nichts geplant.</span>
      </Tile>
    {/each}
  </div>
</Modal>
