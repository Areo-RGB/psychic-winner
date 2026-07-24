<script lang="ts">
  import CalendarDays from '@lucide/svelte/icons/calendar-days'
  import Trophy from '@lucide/svelte/icons/trophy'
  import UserRound from '@lucide/svelte/icons/user-round'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import type { AppTab } from '$lib/types'

  let { active, onSelect }: { active: AppTab; onSelect: (tab: AppTab) => void } = $props()

  const items: { id: AppTab; label: string; icon: typeof CalendarDays }[] = [
    { id: 'calendar', label: 'Termine', icon: CalendarDays },
    { id: 'football', label: 'Fußball.de', icon: Trophy },
    { id: 'profile', label: 'Profil', icon: UserRound },
  ]
</script>

<nav class="bottom-nav" aria-label="Hauptnavigation">
  {#each items as item (item.id)}
    <Button
      kind="ghost"
      size="small"
      class={active === item.id ? 'active' : ''}
      aria-current={active === item.id ? 'page' : undefined}
      on:click={() => onSelect(item.id)}
    >
      <item.icon size={20} aria-hidden="true" />
      <span>{item.label}</span>
    </Button>
  {/each}
</nav>
