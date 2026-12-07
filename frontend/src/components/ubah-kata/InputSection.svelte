<script>
  let { value = $bindable(''), loading = false, onAnalyze, onExample } = $props()

  const examples = [
    'たべる',
    'たべます',
    '分かりました',
    '持っています',
    'のんで',
    'かえる',
    'がくせい',
    'たかい',
    '高くない',
    'げんき',
    '便利な',
  ]

  function handleKeydown(event) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (!loading && value.trim()) {
      onAnalyze?.()
    }
  }
</script>

<section class="uk-card uk-input-card" aria-labelledby="uk-input-label">
  <div class="uk-input-grid">
    <div>
      <label id="uk-input-label" class="uk-label" for="uk-input">Kata Jepang / Romaji</label>
      <input
        id="uk-input"
        class="uk-input"
        type="text"
        bind:value
        placeholder="contoh: たべる, tabemasu, 食べます"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        onkeydown={handleKeydown}
      />
      <p class="uk-hint">
        Satu kata saja. Kana, kanji, atau romaji. Bentuk kamus, ます/ました/ません, ている, て/た/ない,
        atau infleksi adjektiva.
      </p>
    </div>
    <button
      type="button"
      class="uk-button-primary"
      onclick={() => onAnalyze?.()}
      disabled={loading || !value.trim()}
    >
      {loading ? 'Menganalisis…' : 'Analisis'}
    </button>
  </div>

  <div class="uk-example-row">
    <span class="uk-example-label">Coba</span>
    {#each examples as example (example)}
      <button
        type="button"
        class="uk-example"
        onclick={() => onExample?.(example)}
        disabled={loading}
      >
        {example}
      </button>
    {/each}
  </div>
</section>
