<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import Clock3 from '@lucide/svelte/icons/clock-3'
  import MapPin from '@lucide/svelte/icons/map-pin'
  import ThumbsDown from '@lucide/svelte/icons/thumbs-down'
  import ThumbsUp from '@lucide/svelte/icons/thumbs-up'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import Tag from 'carbon-components-svelte/src/Tag/Tag.svelte'
  import Tile from 'carbon-components-svelte/src/Tile/Tile.svelte'
  import { formatEventTime, shortLocation } from '$lib/date'
  import type { H03Event, RsvpStatus } from '$lib/types'

  let {
    event,
    status = null,
    pending = false,
    onRsvp,
    onFootballOpen,
  }: {
    event: H03Event
    status?: RsvpStatus | null
    pending?: boolean
    onRsvp: (eventId: string, status: RsvpStatus) => void
    onFootballOpen: () => void
  } = $props()

  const eventDate = $derived(new Date(event.start))
  const day = $derived(new Intl.DateTimeFormat('de-DE', { day: '2-digit', timeZone: 'Europe/Berlin' }).format(eventDate))
  const month = $derived(new Intl.DateTimeFormat('de-DE', { month: 'short', timeZone: 'Europe/Berlin' }).format(eventDate).replace('.', ''))
  const accepted = $derived(event.type === 'training' && status !== 'no')
</script>

<Tile class="event-tile" aria-busy={pending}>
  <div class="event-layout">
    <div class:game={event.type === 'spiel'} class="date-block" aria-hidden="true">
      <strong>{day}</strong>
      <span>{month}</span>
    </div>
    <div class="event-copy">
      <Tag type={event.type === 'spiel' ? 'blue' : 'cool-gray'} size="sm" inline>
        {event.type === 'spiel' ? 'Spiel' : 'Training'}
      </Tag>
      <h3>{event.title}</h3>
      <div class="event-meta">
        <span><Clock3 size={16} /> {formatEventTime(event)}</span>
        {#if event.location}<span><MapPin size={16} /> {shortLocation(event.location)}</span>{/if}
      </div>
    </div>
  </div>

  {#if event.type === 'training'}
    <div class="event-actions">
      <Button
        kind={accepted ? 'primary' : 'danger'}
        size="small"
        disabled={pending}
        on:click={() => onRsvp(event.id, accepted ? 'no' : 'yes')}
      >
        {accepted ? 'Zugesagt' : 'Abgesagt'}
        {#if accepted}<ThumbsUp size={18} />{:else}<ThumbsDown size={18} />{/if}
      </Button>
      <span>Tippen, um den Status zu ändern</span>
    </div>
  {:else}
    <Button kind="tertiary" size="small" class="event-football-button" on:click={onFootballOpen}>
      Teilnahme unter Fußball.de <ArrowRight size={16} />
    </Button>
  {/if}
</Tile>
