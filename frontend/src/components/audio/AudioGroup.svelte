<script>
  import AudioTrackRow from './AudioTrackRow.svelte'

  let {
    group,
    expanded = false,
    items = [],
    loading = false,
    error = '',
    selected = false,
    activeTrackKey = '',
    onToggle,
    onRetry,
    onSelect,
    onPlayGroup,
    onPlayTrack,
  } = $props()

  const readyLabel = $derived(
    group.audioReady === null || group.audioReady === undefined
      ? `${group.count} ${group.tab === 'bab' ? 'kata' : 'kanji'}`
      : `${group.audioReady} audio siap`,
  )
</script>

<div class="audio-group-card">
  <div class="audio-group-head">
    <button
      type="button"
      class="audio-group-toggle"
      onclick={() => onToggle?.(group)}
      aria-expanded={expanded}
      aria-controls={`group-${group.key}`}
    >
      <span class="audio-group-badge {group.tab === 'kanji' ? 'is-kanji' : ''}" aria-hidden="true">
        {group.tab === 'bab' ? group.id : '漢'}
      </span>
      <span class="audio-group-text">
        <span class="audio-group-name">{group.nama}</span>
        <span class="audio-group-meta">{readyLabel}</span>
      </span>
      <svg
        viewBox="0 0 20 20"
        class="audio-group-chevron {expanded ? 'is-open' : ''}"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M5.2 7.3a1 1 0 0 1 1.4 0L10 10.7l3.4-3.4a1 1 0 1 1 1.4 1.4l-4.1 4.1a1 1 0 0 1-1.4 0L5.2 8.7a1 1 0 0 1 0-1.4Z" />
      </svg>
    </button>

    <label class="audio-group-check" title="Pilih grup untuk antrean">
      <input
        type="checkbox"
        class="h-4 w-4 cursor-pointer"
        checked={selected}
        onchange={() => onSelect?.(group)}
        aria-label={`Pilih ${group.nama}`}
      />
    </label>

    <button
      type="button"
      class="icon-btn audio-group-play"
      onclick={() => onPlayGroup?.(group)}
      aria-label={`Putar ${group.nama}`}
      title={`Putar ${group.nama}`}
    >
      <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M6 4.5v11a1 1 0 0 0 1.5.9l9-5.5a1 1 0 0 0 0-1.8l-9-5.5A1 1 0 0 0 6 4.5Z" />
      </svg>
    </button>
  </div>

  {#if expanded}
    <div id={`group-${group.key}`} class="audio-group-body">
      {#if loading}
        <div class="audio-group-skeletons" aria-live="polite" aria-busy="true">
          <div class="skeleton h-10"></div>
          <div class="skeleton h-10"></div>
        </div>
      {:else if error}
        <div class="audio-group-alert" role="alert">
          <p>{error}</p>
          <button type="button" class="btn btn-tonal min-h-9 w-fit px-4" onclick={() => onRetry?.(group)}>
            Coba Lagi
          </button>
        </div>
      {:else if items.length === 0}
        <p class="audio-group-empty">Belum ada audio siap di grup ini.</p>
      {:else}
        <div class="audio-tracks">
          {#each items as item, index (item.trackKey)}
            <AudioTrackRow
              {item}
              {index}
              active={activeTrackKey === item.trackKey}
              onPlay={(track) => onPlayTrack?.(group, track)}
            />
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .audio-group-card {
    overflow: hidden;
    border: 1px solid rgb(var(--outline-variant) / 0.85);
    border-radius: 6px;
    background: rgb(var(--surface-container) / 0.55);
  }

  .audio-group-head {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
  }

  .audio-group-toggle {
    display: flex;
    min-width: 0;
    min-height: 46px;
    flex: 1;
    align-items: center;
    gap: 12px;
    padding: 6px 8px;
    border-radius: 4px;
    text-align: left;
    transition: background-color 0.15s ease;
  }

  .audio-group-toggle:hover {
    background: rgb(var(--on-surface) / 0.04);
  }

  .audio-group-badge {
    display: grid;
    width: 34px;
    height: 34px;
    flex: none;
    place-items: center;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
    border-radius: 3px;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
  }

  .audio-group-badge.is-kanji {
    font-family: 'Noto Serif JP', 'Noto Sans JP', serif;
    font-size: 16px;
  }

  .audio-group-text {
    min-width: 0;
    flex: 1;
  }

  .audio-group-name {
    display: block;
    overflow: hidden;
    color: rgb(var(--on-surface));
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: 1.02rem;
    font-weight: 400;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .audio-group-meta {
    display: block;
    margin-top: 1px;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .audio-group-chevron {
    width: 16px;
    height: 16px;
    flex: none;
    color: rgb(var(--on-surface-variant));
    transition: transform 0.2s ease;
  }

  .audio-group-chevron.is-open {
    transform: rotate(180deg);
  }

  .audio-group-check {
    display: grid;
    width: 42px;
    height: 42px;
    flex: none;
    cursor: pointer;
    place-items: center;
    border-radius: 4px;
    transition: background-color 0.15s ease;
  }

  .audio-group-check:hover {
    background: rgb(var(--on-surface) / 0.04);
  }

  .audio-group-play {
    width: 42px;
    height: 42px;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
  }

  .audio-group-body {
    padding: 4px 4px 6px;
    border-top: 1px solid rgb(var(--outline-variant) / 0.6);
  }

  .audio-group-skeletons {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }

  .audio-group-alert {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
  }

  .audio-group-alert p {
    margin: 0;
    color: rgb(var(--error));
    font-size: 12px;
    line-height: 1.5;
  }

  .audio-group-empty {
    margin: 0;
    padding: 16px;
    color: rgb(var(--on-surface-variant));
    font-size: 12px;
    text-align: center;
  }

  .audio-tracks {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
</style>
