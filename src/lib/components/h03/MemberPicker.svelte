<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import UserRound from '@lucide/svelte/icons/user-round'
  import Button from 'carbon-components-svelte/src/Button/Button.svelte'
  import Header from 'carbon-components-svelte/src/UIShell/Header.svelte'
  import type { Member } from '$lib/types'

  let { members, onSelect }: { members: Member[]; onSelect: (member: Member) => void } = $props()
</script>

<section class="member-screen">
  <Header uiShellAriaLabel="H03 Team" platformName="H03">
    <span class="header-section">Anmeldung</span>
  </Header>
  <main class="member-content">
    <div class="member-intro">
      <span class="section-kicker">H03 Team</span>
      <h1>Wer bist du?</h1>
      <p>Wähle deinen Namen, um Termine und deine Teilnahme zu verwalten.</p>
    </div>

    <div class="member-list" aria-label="Mitglied auswählen">
      {#each members as member (member.id)}
        <Button
          kind="tertiary"
          size="lg"
          class="member-button"
          aria-label={`Als ${member.name} anmelden`}
          on:click={() => onSelect(member)}
        >
          <span class="member-avatar" aria-hidden="true">
            {#if member.avatarUrl}
              <img src={member.avatarUrl} alt="" />
            {:else}
              <UserRound size={20} />
            {/if}
          </span>
          <span class="member-name">
            <strong>{member.name}</strong>
            <small>{member.type}</small>
          </span>
          <ArrowRight size={18} />
        </Button>
      {/each}
    </div>
  </main>
</section>
