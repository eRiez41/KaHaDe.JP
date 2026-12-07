<script>
  let { item, index, active = false, onPlay } = $props()

  const title = $derived(item.kanji || item.hira || item.arti || 'Tanpa judul')
  const subtitle = $derived(item.kanji && item.hira ? item.hira : item.romaji || '')
  const subtitleIsKana = $derived(Boolean(item.kanji && item.hira))
</script>

<button
  type="button"
  class="audio-track {active ? 'is-active' : ''}"
  onclick={() => onPlay?.(item)}
  aria-label={`Putar ${title}`}
  aria-current={active ? 'true' : undefined}
>
  <span class="audio-track-index" aria-hidden="true">
    {#if active}
      <span class="audio-bars">
        <span></span>
        <span></span>
        <span></span>
      </span>
    {:else}
      {index + 1}
    {/if}
  </span>

  <span class="audio-track-text">
    <span class="audio-track-title" lang="ja">{title}</span>
    {#if subtitle}
      <span class="audio-track-sub" class:is-kana={subtitleIsKana} lang="ja">{subtitle}</span>
    {/if}
    <span class="audio-track-meaning">{item.arti}</span>
  </span>

  <span class="audio-track-direction">JP → ID</span>
  <svg viewBox="0 0 20 20" class="audio-track-play" fill="currentColor" aria-hidden="true">
    <path d="M6 4.5v11a1 1 0 0 0 1.5.9l9-5.5a1 1 0 0 0 0-1.8l-9-5.5A1 1 0 0 0 6 4.5Z" />
  </svg>
</button>

<style>
  .audio-track {
    position: relative;
    display: flex;
    width: 100%;
    align-items: center;
    gap: 11px;
    padding: 8px 10px;
    border-radius: 4px;
    text-align: left;
    transition: background-color 0.15s ease;
  }

  .audio-track:hover {
    background: rgb(var(--on-surface) / 0.04);
  }

  .audio-track.is-active {
    background: rgb(var(--primary-container) / 0.5);
  }

  .audio-track.is-active::before {
    position: absolute;
    top: 8px;
    bottom: 8px;
    left: 0;
    width: 2px;
    background: rgb(var(--primary));
    content: '';
  }

  .audio-track-index {
    display: grid;
    width: 28px;
    height: 28px;
    flex: none;
    place-items: center;
    border: 1px solid rgb(var(--outline-variant) / 0.8);
    border-radius: 3px;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    font-variant-numeric: tabular-nums;
  }

  .audio-track.is-active .audio-track-index {
    border-color: rgb(var(--primary));
    color: rgb(var(--primary));
  }

  .audio-bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
  }

  .audio-bars span {
    width: 2px;
    border-radius: 2px;
    background: currentColor;
    animation: audio-bar 0.9s ease-in-out infinite;
  }

  .audio-bars span:nth-child(1) {
    height: 7px;
  }

  .audio-bars span:nth-child(2) {
    height: 12px;
    animation-delay: 0.12s;
  }

  .audio-bars span:nth-child(3) {
    height: 9px;
    animation-delay: 0.24s;
  }

  @keyframes audio-bar {
    0%,
    100% {
      transform: scaleY(0.55);
    }
    50% {
      transform: scaleY(1);
    }
  }

  .audio-track-text {
    min-width: 0;
    flex: 1;
  }

  .audio-track-title {
    display: block;
    overflow: hidden;
    color: rgb(var(--on-surface));
    font-family: 'Noto Sans JP', 'Cantarell', system-ui, sans-serif;
    font-size: 0.95rem;
    font-weight: 500;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .audio-track-sub {
    display: block;
    overflow: hidden;
    margin-top: 1px;
    color: rgb(var(--on-surface-variant));
    font-size: 11px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .audio-track-sub.is-kana {
    font-family: 'Noto Sans JP', 'Cantarell', system-ui, sans-serif;
  }

  .audio-track-sub:not(.is-kana) {
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.02em;
  }

  .audio-track-meaning {
    display: block;
    overflow: hidden;
    color: rgb(var(--on-surface-variant));
    font-size: 11px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .audio-track-direction {
    display: none;
    flex: none;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
  }

  .audio-track-play {
    width: 15px;
    height: 15px;
    flex: none;
    color: rgb(var(--on-surface-variant));
  }

  @media (min-width: 640px) {
    .audio-track-direction {
      display: block;
    }
  }
</style>
