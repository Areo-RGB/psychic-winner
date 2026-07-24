<script lang="ts">
  import CalendarX2 from '@lucide/svelte/icons/calendar-x-2'
  import Checkmark from '@lucide/svelte/icons/check'
  import Close from '@lucide/svelte/icons/x'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import Tag from 'carbon-components-svelte/src/Tag/Tag.svelte'
  import Tile from 'carbon-components-svelte/src/Tile/Tile.svelte'
  import { formatEventTime, longDayLabel, eventDateKey } from '$lib/date'
  import type { H03Event, RsvpStatus } from '$lib/types'
  import FussballEmbed from './FussballEmbed.svelte'

  let {
    game,
    status,
    pending = false,
    onRsvp,
  }: {
    game: H03Event | null
    status?: RsvpStatus
    pending?: boolean
    onRsvp: (eventId: string, status: RsvpStatus) => void
  } = $props()
</script>

<section class="football-view" aria-label="FUSSBALL.DE und Spielteilnahme">
  <div class="football-heading">
    <span class="section-kicker">Nächstes Spiel</span>
    <h1>Spieltag</h1>
    <p>Spielinformation und Rückmeldung an einem Ort.</p>
  </div>

  <Tile class="football-widget-tile">
    <FussballEmbed
      id="025d0d48-6a9f-495c-820f-13aa9fa0255d"
      type="next-match"
      title="Nächstes Spiel auf FUSSBALL.DE"
    />
  </Tile>

  <Tile class="rsvp-panel" aria-busy={pending}>
    {#if game}
      <div class="game-summary">
        <Tag type="blue" inline size="sm">Spiel</Tag>
        <h2>{game.title}</h2>
        <p>{longDayLabel(eventDateKey(game))} · {formatEventTime(game)}</p>
        {#if game.location}<p>{game.location}</p>{/if}
      </div>
      <div class="rsvp-copy">
        <span class="section-kicker">Teilnahme</span>
        <strong>Bist du dabei?</strong>
      </div>
      <div class="game-rsvp-actions">
        <Button
          kind={status === 'yes' ? 'primary' : 'tertiary'}
          size="lg"
          disabled={pending}
          on:click={() => onRsvp(game.id, 'yes')}
        >
          Zusagen <Checkmark size={20} />
        </Button>
        <Button
          kind={status === 'no' ? 'danger' : 'danger-tertiary'}
          size="lg"
          disabled={pending}
          on:click={() => onRsvp(game.id, 'no')}
        >
          Absagen <Close size={20} />
        </Button>
      </div>
      <Tag type={status === 'yes' ? 'green' : status === 'no' ? 'red' : 'gray'} inline>
        {status === 'yes' ? 'Zugesagt' : status === 'no' ? 'Abgesagt' : 'Antwort offen'}
      </Tag>
    {:else}
      <div class="empty-state football-empty">
        <CalendarX2 size={32} />
        <strong>Kein Spiel im Teamkalender</strong>
        <span>Die Rückmeldung wird verfügbar, sobald ein Spieltermin vorliegt.</span>
      </div>
    {/if}
  </Tile>
</section>
