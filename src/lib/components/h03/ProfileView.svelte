<script lang="ts">
  import LogOut from '@lucide/svelte/icons/log-out'
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import UserRound from '@lucide/svelte/icons/user-round'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import Tile from 'carbon-components-svelte/src/Tile/Tile.svelte'
  import Toggle from 'carbon-components-svelte/src/Toggle/Toggle.svelte'
  import type { Member, Theme } from '$lib/types'

  let {
    member,
    theme,
    onThemeChange,
    onLogout,
  }: {
    member: Member
    theme: Theme
    onThemeChange: (theme: Theme) => void
    onLogout: () => void
  } = $props()
</script>

<section class="profile-view" aria-label="Profil">
  <div class="profile-identity">
    <div class="profile-avatar">
      {#if member.avatarUrl}
        <img src={member.avatarUrl} alt="" />
      {:else}
        <UserRound size={32} />
      {/if}
    </div>
    <span class="section-kicker">{member.type}</span>
    <h1>{member.name}</h1>
  </div>

  <Tile class="setting-tile">
    <div class="setting-copy">
      <span class="setting-icon">
        {#if theme === 'dark'}<Moon size={20} />{:else}<Sun size={20} />{/if}
      </span>
      <div>
        <strong>Dunkler Modus</strong>
        <span>Darstellung der App</span>
      </div>
    </div>
    <Toggle
      toggled={theme === 'dark'}
      size="sm"
      labelA="Aus"
      labelB="An"
      hideLabel
      aria-label="Dunklen Modus umschalten"
      on:toggle={(event: CustomEvent<{ toggled: boolean }>) => onThemeChange(event.detail.toggled ? 'dark' : 'light')}
    />
  </Tile>

  <Button kind="danger-tertiary" size="lg" class="logout-button" on:click={onLogout}>
    Abmelden <LogOut size={20} />
  </Button>
</section>
