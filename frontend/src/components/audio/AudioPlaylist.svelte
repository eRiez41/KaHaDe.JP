<script>
  import { onMount } from 'svelte'

  import { player } from '../../lib/player.js'
  import { playerState } from '../../lib/stores/player.js'
  import { audioLibrary } from '../../lib/stores/audio-library.svelte.js'
  import { toast } from '../../lib/toast.svelte.js'
  import AudioGroup from './AudioGroup.svelte'

  const tabs = [
    { key: 'bab', label: 'Bab' },
    { key: 'kanji', label: 'Kanji (Lesson)' },
  ]

  let busy = $state(false)

  const tab = $derived(audioLibrary.tab)
  const groups = $derived(audioLibrary.currentGroups)
  const status = $derived(audioLibrary.currentStatus)
  const error = $derived(audioLibrary.currentError)
  const selectionCount = $derived(audioLibrary.selectionCount)
  const activeTrackKey = $derived($playerState.current?.trackKey || '')

  onMount(() => {
    audioLibrary.loadGroups()
  })

  async function selectTab(next) {
    if (next === tab) {
      return
    }
    audioLibrary.setTab(next)
    await audioLibrary.loadGroups(next)
  }

  function playLabel() {
    return selectionCount > 0 ? `Putar Pilihan (${selectionCount})` : 'Putar Semua'
  }

  async function playAll() {
    if (busy) {
      return
    }
    busy = true
    try {
      const items = await audioLibrary.collectSelectedOrAll()
      if (items.length === 0) {
        toast.info('Belum ada audio siap untuk diputar.')
        return
      }
      player.playAll(items)
    } catch (playError) {
      toast.error(playError?.message || 'Gagal memuat antrean audio.')
    } finally {
      busy = false
    }
  }

  async function playGroup(group) {
    try {
      const items = await audioLibrary.loadGroupItems(group)
      if (items.length === 0) {
        toast.info('Belum ada audio siap di grup ini.')
        return
      }
      player.playAll(items)
    } catch (playError) {
      toast.error(playError?.message || 'Gagal memuat audio grup.')
    }
  }

  async function playTrack(group, item) {
    try {
      const items = await audioLibrary.loadGroupItems(group)
      if (items.length === 0) {
        return
      }
      player.playAt(items, item.id)
    } catch (playError) {
      toast.error(playError?.message || 'Gagal memutar track.')
    }
  }
</script>

<section class="audio-playlist" aria-label="Daftar putar audio">
  <div class="audio-tabs" role="tablist" aria-label="Jenis data audio">
    {#each tabs as item (item.key)}
      <button
        type="button"
        role="tab"
        aria-selected={tab === item.key}
        aria-controls={`audio-panel-${item.key}`}
        class="audio-tab {tab === item.key ? 'is-active' : ''}"
        onclick={() => selectTab(item.key)}
      >
        {item.label}
      </button>
    {/each}
  </div>

  <div class="audio-bar">
    <p class="audio-hint">
      {#if selectionCount > 0}
        {selectionCount} grup dipilih
      {:else}
        Pilih grup lewat checkbox untuk antrean khusus.
      {/if}
    </p>
    <div class="audio-bar-actions">
      {#if selectionCount > 0}
        <button
          type="button"
          class="btn btn-ghost min-h-9 px-3"
          onclick={() => audioLibrary.clearSelection()}
        >
          Hapus pilihan
        </button>
      {/if}
      <button type="button" class="btn btn-primary min-h-9 px-4" disabled={busy} onclick={playAll}>
        <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M6 4.5v11a1 1 0 0 0 1.5.9l9-5.5a1 1 0 0 0 0-1.8l-9-5.5A1 1 0 0 0 6 4.5Z" />
        </svg>
        {busy ? 'Memuat...' : playLabel()}
      </button>
    </div>
  </div>

  <div id={`audio-panel-${tab}`} role="tabpanel">
    {#if status === 'loading' && groups.length === 0}
      <div class="space-y-2" aria-live="polite" aria-busy="true">
        {#each [1, 2, 3] as row (row)}
          <div class="skeleton h-16"></div>
        {/each}
      </div>
    {:else if status === 'error'}
      <div class="audio-alert" role="alert">
        <p>{error}</p>
        <button type="button" class="btn btn-tonal min-h-9 px-4" onclick={() => audioLibrary.loadGroups()}>
          Coba Lagi
        </button>
      </div>
    {:else if groups.length === 0}
      <p class="audio-empty">
        Belum ada {tab === 'bab' ? 'bab' : 'lesson'}.
      </p>
    {:else}
      <div class="audio-groups">
        {#each groups as group (group.key)}
          <AudioGroup
            {group}
            expanded={audioLibrary.isExpanded(group.key)}
            items={audioLibrary.itemsFor(group.key)}
            loading={audioLibrary.isLoading(group.key)}
            error={audioLibrary.itemError(group.key)}
            selected={audioLibrary.isSelected(group.key)}
            {activeTrackKey}
            onToggle={(target) => audioLibrary.toggleGroup(target)}
            onRetry={(target) => audioLibrary.loadGroupItems(target)}
            onSelect={(target) => audioLibrary.toggleSelection(target)}
            onPlayGroup={playGroup}
            onPlayTrack={playTrack}
          />
        {/each}
      </div>
    {/if}
  </div>
</section>

<style>
  .audio-playlist {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .audio-tabs {
    display: flex;
    gap: 6px;
    border-bottom: 1px solid rgb(var(--outline-variant) / 0.9);
  }

  .audio-tab {
    position: relative;
    padding: 9px 2px 10px;
    margin-right: 18px;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    transition: color 0.15s ease;
  }

  .audio-tab:hover {
    color: rgb(var(--on-surface));
  }

  .audio-tab.is-active {
    color: rgb(var(--primary));
  }

  .audio-tab.is-active::after {
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 1px;
    background: rgb(var(--primary));
    content: '';
  }

  .audio-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .audio-bar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .audio-hint {
    margin: 0;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.04em;
  }

  .audio-groups {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .audio-alert {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 16px;
    border: 1px solid rgb(var(--error) / 0.35);
    border-radius: 6px;
    background: rgb(var(--error) / 0.08);
  }

  .audio-alert p {
    margin: 0;
    color: rgb(var(--on-surface-variant));
    font-size: 13px;
    line-height: 1.5;
  }

  .audio-empty {
    margin: 0;
    padding: 26px 16px;
    border: 1px dashed rgb(var(--outline-variant) / 0.9);
    border-radius: 6px;
    color: rgb(var(--on-surface-variant));
    font-size: 13px;
    text-align: center;
  }
</style>
