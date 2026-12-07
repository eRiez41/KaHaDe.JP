<script>
  let { current } = $props()

  const glyph = $derived(current ? (current.kanji || current.hira || '音').slice(0, 1) : '音')
</script>

<div class="audio-cover" aria-hidden="true">
  <span class="audio-cover-ornament">✧</span>
  <span class="audio-cover-glyph" lang="ja">{glyph}</span>
  <span class="audio-cover-ornament">✧</span>
</div>

<style>
  .audio-cover {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    aspect-ratio: 3 / 4;
    width: 100%;
    max-width: 214px;
    margin: 0 auto;
    padding: 16px 0;
    border: 1px solid rgb(var(--outline-variant) / 0.95);
    border-radius: 4px;
    background:
      linear-gradient(180deg, rgb(var(--surface-high) / 0.38), transparent 34%),
      rgb(var(--surface-container));
    box-shadow:
      inset 0 0 0 6px rgb(var(--surface-container)),
      inset 0 0 0 7px rgb(var(--outline-variant) / 0.75);
    overflow: hidden;
  }

  .audio-cover-ornament {
    color: rgb(var(--primary));
    font-size: 13px;
    line-height: 1;
    opacity: 0.9;
  }

  .audio-cover-glyph {
    color: rgb(var(--on-surface));
    font-family: 'Noto Serif JP', 'Noto Sans JP', serif;
    font-size: clamp(3rem, 9vw, 4.6rem);
    font-weight: 500;
    letter-spacing: 0.1em;
    line-height: 1;
    writing-mode: vertical-rl;
  }
</style>
