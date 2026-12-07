<script>
  import { player } from '../../lib/player.js'
  import { settings } from '../../lib/settings.js'
  import { playerState } from '../../lib/stores/player.js'
  import AudioCover from './AudioCover.svelte'

  const speeds = [0.5, 0.75, 1, 1.25, 1.5]

  const state = $derived($playerState)
  const current = $derived(state.current)
  const title = $derived(current?.kanji || current?.hira || current?.arti || '')
  const kana = $derived(current?.kanji ? current?.hira || '' : '')
  const speed = $derived(Number($settings.speed) || 1)
  const repeatLabel = $derived(
    state.repeat === 'all' ? 'Ulang semua' : state.repeat === 'one' ? 'Ulang satu' : 'Repeat mati',
  )
  const statusText = $derived(
    state.status === 'loading'
      ? 'Memuat audio...'
      : state.status === 'finished'
        ? 'Selesai · putar ulang'
        : state.status === 'error'
          ? state.error
          : state.status === 'paused'
            ? 'Dijeda'
            : '',
  )

  function seek(event) {
    player.seek(Number(event.currentTarget.value) / 100)
  }

  function setSpeed(value) {
    settings.persist({ ...$settings, speed: value })
  }

  function formatTime(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0))
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }
</script>

<section class="audio-stage" aria-label="Pemutar audio">
  <div class="audio-stage-head">
    <span class="audio-eyebrow">Sedang diputar</span>
    {#if current}
      <span class="audio-index">{state.position}/{state.total}</span>
    {/if}
  </div>

  <AudioCover {current} />

  {#if current}
    <div class="audio-meta">
      <span class="audio-chip">{current.label}</span>
      {#if current.groupName}
        <span class="audio-group">{current.groupName}</span>
      {/if}
    </div>

    <div class="audio-title-block">
      <h2 class="audio-title" lang="ja">{title}</h2>
      {#if kana}
        <p class="audio-kana" lang="ja">{kana}</p>
      {/if}
      <p class="audio-meaning">{current.arti}</p>
    </div>

    <div class="audio-seek">
      <input
        type="range"
        min="0"
        max="100"
        step="0.1"
        value={state.progress}
        oninput={seek}
        class="audio-range"
        aria-label="Posisi audio"
        disabled={!state.duration}
      />
      <div class="audio-times">
        <span>{formatTime(state.currentTime)}</span>
        <span>{formatTime(state.duration)}</span>
      </div>
    </div>

    <div class="audio-controls">
      <button
        type="button"
        class="icon-btn audio-toggle {state.shuffle ? 'is-active' : ''}"
        onclick={() => player.toggleShuffle()}
        aria-pressed={state.shuffle}
        aria-label={state.shuffle ? 'Matikan acak' : 'Acak antrean'}
        title={state.shuffle ? 'Acak aktif' : 'Acak'}
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M16 3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0V5.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L18.6 4H17a1 1 0 0 1-1-1ZM3 6a1 1 0 0 1 1-1h3.2a1 1 0 0 1 .8.4l9 12a1 1 0 0 0 .8.4H21a1 1 0 1 1 0 2h-3.2a1 1 0 0 1-.8-.4l-9-12a1 1 0 0 0-.8-.4H4a1 1 0 0 1-1-1Zm14.3 10.3 4.3 4.3a1 1 0 0 1-1.4 1.4L16 17.7a1 1 0 0 1 1.3-1.4ZM3 18a1 1 0 0 1 1-1h3.2a1 1 0 0 1 .8.4l1.6 2.1a1 1 0 0 1-1.6 1.2L6.6 19H4a1 1 0 0 1-1-1Z" />
        </svg>
      </button>

      <button
        type="button"
        class="icon-btn audio-toggle"
        onclick={() => player.previous()}
        aria-label="Sebelumnya"
        title="Sebelumnya"
      >
        <svg viewBox="0 0 24 24" class="h-6 w-6" fill="currentColor" aria-hidden="true">
          <path d="M18 5.5v13a1 1 0 0 1-1.5.9l-10-6.5a1 1 0 0 1 0-1.8l10-6.5A1 1 0 0 1 18 5.5Z" />
          <rect x="4" y="5" width="2.5" height="14" rx="1" />
        </svg>
      </button>

      <button
        type="button"
        class="audio-play"
        onclick={() => player.toggle()}
        aria-label={state.playing ? 'Jeda' : 'Putar'}
        title={state.playing ? 'Jeda' : 'Putar'}
      >
        {#if state.playing}
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="currentColor" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1.2" />
            <rect x="14" y="5" width="4" height="14" rx="1.2" />
          </svg>
        {:else}
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="currentColor" aria-hidden="true">
            <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5Z" />
          </svg>
        {/if}
      </button>

      <button
        type="button"
        class="icon-btn audio-toggle"
        onclick={() => player.next()}
        aria-label="Berikutnya"
        title="Berikutnya"
      >
        <svg viewBox="0 0 24 24" class="h-6 w-6" fill="currentColor" aria-hidden="true">
          <path d="M6 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 6 5.5Z" />
          <rect x="17.5" y="5" width="2.5" height="14" rx="1" />
        </svg>
      </button>

      <button
        type="button"
        class="icon-btn audio-toggle {state.repeat !== 'off' ? 'is-active' : ''}"
        onclick={() => player.cycleRepeat()}
        aria-pressed={state.repeat !== 'off'}
        aria-label={repeatLabel}
        title={repeatLabel}
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M7 7h10.2l-1.6-1.6a1 1 0 0 1 1.4-1.4l3.3 3.3a1 1 0 0 1 0 1.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L17.2 9H7a2 2 0 0 0-2 2 1 1 0 1 1-2 0 4 4 0 0 1 4-4Zm10 10H6.8l1.6 1.6a1 1 0 1 1-1.4 1.4l-3.3-3.3a1 1 0 0 1 0-1.4l3.3-3.3a1 1 0 0 1 1.4 1.4L6.8 15H17a2 2 0 0 0 2-2 1 1 0 1 1 2 0 4 4 0 0 1-4 4Z" />
        </svg>
        {#if state.repeat === 'one'}
          <span class="audio-repeat-one">1</span>
        {/if}
      </button>
    </div>

    <div class="audio-foot">
      <div class="audio-foot-head">
        <span>Kecepatan</span>
        <span>{state.shuffle ? 'Acak aktif' : 'Urutan normal'}</span>
      </div>
      <div class="audio-speeds" role="group" aria-label="Kecepatan audio">
        {#each speeds as value (value)}
          <button
            type="button"
            class="audio-speed {speed === value ? 'is-active' : ''}"
            aria-pressed={speed === value}
            onclick={() => setSpeed(value)}
          >
            {value}x
          </button>
        {/each}
      </div>
      {#if statusText}
        <p class="audio-status {state.status === 'error' ? 'is-error' : ''}" aria-live="polite">
          {statusText}
        </p>
      {/if}
    </div>
  {:else}
    <div class="audio-empty">
      <h2>Pilih lagu dari daftar</h2>
      <p>
        Buka bab atau lesson di daftar putar, lalu tekan salah satu kata untuk mulai mendengar
        Jepang dan Indonesia.
      </p>
    </div>
  {/if}
</section>

<style>
  .audio-stage {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 18px;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
    border-radius: 8px;
    background: rgb(var(--surface-container) / 0.6);
  }

  .audio-stage-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .audio-eyebrow,
  .audio-index,
  .audio-chip,
  .audio-group,
  .audio-times,
  .audio-foot-head,
  .audio-status {
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-weight: 400;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .audio-eyebrow {
    color: rgb(var(--primary));
    font-size: 10px;
    letter-spacing: 0.16em;
  }

  .audio-index {
    color: rgb(var(--on-surface-variant));
    font-size: 10px;
    font-variant-numeric: tabular-nums;
  }

  .audio-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-align: center;
  }

  .audio-chip {
    padding: 3px 8px;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
    border-radius: 3px;
    color: rgb(var(--on-surface-variant));
    font-size: 9px;
  }

  .audio-group {
    min-width: 0;
    color: rgb(var(--on-surface-variant));
    font-size: 9px;
    letter-spacing: 0.04em;
    text-transform: none;
  }

  .audio-title-block {
    min-width: 0;
    text-align: center;
  }

  .audio-title {
    margin: 0;
    overflow-wrap: anywhere;
    color: rgb(var(--on-surface));
    font-family: 'Noto Sans JP', 'Cantarell', system-ui, sans-serif;
    font-size: clamp(1.5rem, 4vw, 1.9rem);
    font-weight: 500;
    line-height: 1.25;
  }

  .audio-kana {
    margin: 4px 0 0;
    overflow-wrap: anywhere;
    color: rgb(var(--on-surface-variant));
    font-family: 'Noto Sans JP', 'Cantarell', system-ui, sans-serif;
    font-size: 0.95rem;
    font-weight: 400;
  }

  .audio-meaning {
    margin: 6px 0 0;
    overflow-wrap: anywhere;
    color: rgb(var(--on-surface-variant));
    font-size: 13px;
    line-height: 1.5;
  }

  .audio-seek {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .audio-range {
    width: 100%;
    height: 3px;
    cursor: pointer;
    accent-color: rgb(var(--primary));
  }

  .audio-range:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .audio-times {
    display: flex;
    justify-content: space-between;
    color: rgb(var(--on-surface-variant));
    font-size: 9px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.06em;
  }

  .audio-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .audio-toggle {
    border: 1px solid transparent;
  }

  .audio-toggle.is-active {
    border-color: rgb(var(--primary) / 0.55);
    background: rgb(var(--primary-container) / 0.6);
    color: rgb(var(--on-primary-container));
  }

  .audio-play {
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    border-radius: 4px;
    background: rgb(var(--primary));
    color: rgb(var(--on-primary));
    transition:
      transform 0.15s ease,
      filter 0.15s ease;
  }

  .audio-play:hover {
    filter: brightness(1.06);
  }

  .audio-play:active {
    transform: scale(0.97);
  }

  .audio-repeat-one {
    position: absolute;
    top: 3px;
    right: 3px;
    display: grid;
    place-items: center;
    width: 15px;
    height: 15px;
    border-radius: 3px;
    background: rgb(var(--primary));
    color: rgb(var(--on-primary));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    font-weight: 500;
  }

  .audio-foot {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .audio-foot-head {
    display: flex;
    justify-content: space-between;
    color: rgb(var(--on-surface-variant));
    font-size: 9px;
    letter-spacing: 0.06em;
  }

  .audio-speeds {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
  }

  .audio-speed {
    min-height: 34px;
    border: 1px solid rgb(var(--outline-variant) / 0.8);
    border-radius: 3px;
    color: rgb(var(--on-surface-variant));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.02em;
    transition:
      border-color 0.15s ease,
      color 0.15s ease;
  }

  .audio-speed:hover {
    border-color: rgb(var(--outline));
    color: rgb(var(--on-surface));
  }

  .audio-speed.is-active {
    border-color: rgb(var(--primary));
    background: rgb(var(--primary-container) / 0.75);
    color: rgb(var(--on-primary-container));
  }

  .audio-status {
    margin: 0;
    color: rgb(var(--on-surface-variant));
    font-size: 9px;
    letter-spacing: 0.04em;
    text-align: center;
    text-transform: none;
  }

  .audio-status.is-error {
    color: rgb(var(--error));
  }

  .audio-empty {
    padding: 12px 4px 4px;
    text-align: center;
  }

  .audio-empty h2 {
    margin: 0;
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: 1.35rem;
    font-weight: 400;
  }

  .audio-empty p {
    max-width: 36ch;
    margin: 6px auto 0;
    color: rgb(var(--on-surface-variant));
    font-size: 12px;
    line-height: 1.55;
  }
</style>
