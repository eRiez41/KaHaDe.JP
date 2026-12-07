<script>
  import { onMount } from 'svelte'

  import { auth } from '../lib/auth.svelte.js'
  import { API_BASE_URL, downloadBabAudio, getHealth, getKosakataList } from '../lib/api.js'
  import { player } from '../lib/player.js'
  import { babStore, loadBabs } from '../lib/stores/data.svelte.js'
  import { toast } from '../lib/toast.svelte.js'

  let health = $state(null)
  let healthStatus = $state('loading')
  let healthError = $state('')
  let playingAll = $state(false)
  let downloadingId = $state(null)
  const isAdmin = $derived(auth.isAdmin)

  const numberFormat = new Intl.NumberFormat('id-ID')

  const babs = $derived(babStore.items)
  const totalBab = $derived(babs.length)
  const totalKata = $derived(babs.reduce((sum, bab) => sum + bab.countKosakata, 0))
  const totalAudio = $derived(babs.reduce((sum, bab) => sum + bab.audioReadyCount, 0))
  const audioRatio = $derived(totalKata ? (totalAudio / totalKata) * 100 : 0)
  const audioPercent = $derived(
    totalKata === 0 || totalAudio === totalKata
      ? Math.round(audioRatio)
      : Math.round(audioRatio * 10) / 10,
  )
  const audioPercentLabel = $derived(
    Number.isInteger(audioPercent) ? String(audioPercent) : audioPercent.toFixed(1).replace('.', ','),
  )

  const menuItems = $derived([
    {
      key: 'bab',
      label: 'Kotoba',
      kanji: '言葉',
      desc: 'Kosakata per bab, lengkap dengan audio dan latihan mendengar.',
    },
    {
      key: 'kanji',
      label: 'Kanji',
      kanji: '漢字',
      desc: 'Bentuk, bacaan, dan contoh kata untuk setiap kanji.',
    },
    {
      key: 'audio',
      label: 'Audio',
      kanji: '音声',
      desc: 'Putar dan unduh audio kosakata dari seluruh koleksi.',
    },
    {
      key: 'ubah-kata',
      label: 'Perubahan Kata',
      kanji: '変化',
      desc: 'Ubah bentuk kata kerja dan adjektiva, lalu lihat polanya.',
    },
    ...(isAdmin
      ? [
          {
            key: 'settings',
            label: 'Pengaturan',
            kanji: '設定',
            desc: 'Atur tema, suara, dan koneksi aplikasi.',
          },
        ]
      : []),
  ])
  const homeCols = $derived(Math.min(menuItems.length, 5))

  const sortedBabs = $derived(
    [...babs].sort((a, b) =>
      String(a.nama).localeCompare(String(b.nama), 'id', { numeric: true }),
    ),
  )

  const recentBabs = $derived(
    [...babs]
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      .slice(0, 3),
  )

  const formatNumber = (value) => numberFormat.format(value ?? 0)

  onMount(() => {
    loadBabs()
    loadHealth()
  })

  async function loadHealth() {
    healthStatus = 'loading'
    healthError = ''
    try {
      health = await getHealth()
      healthStatus = 'success'
    } catch (error) {
      health = null
      healthError = error?.message || 'Gagal terhubung ke backend.'
      healthStatus = 'error'
    }
  }

  function openCreate() {
    window.dispatchEvent(new CustomEvent('open-bab-form', { detail: { mode: 'create' } }))
  }

  function percent(bab) {
    return bab.countKosakata ? Math.round((bab.audioReadyCount / bab.countKosakata) * 100) : 0
  }

  async function playAll() {
    if (playingAll) {
      return
    }
    playingAll = true
    try {
      const lists = await Promise.all(babs.map((bab) => getKosakataList(bab.id)))
      const items = lists.flat().filter((item) => item.audioStatus === 'ready')
      if (items.length === 0) {
        toast.info('Belum ada audio siap di semua bab.')
        return
      }
      player.playAll(items)
    } catch (error) {
      toast.error(error?.message || 'Gagal memuat audio.')
    } finally {
      playingAll = false
    }
  }

  async function playBab(bab) {
    try {
      const items = await getKosakataList(bab.id)
      if (!items.some((item) => item.audioStatus === 'ready')) {
        toast.info('Belum ada audio siap di bab ini.')
        return
      }
      player.playAll(items)
    } catch (error) {
      toast.error(error?.message || 'Gagal memuat audio bab.')
    }
  }

  async function downloadBab(bab) {
    if (downloadingId) {
      return
    }
    downloadingId = bab.id
    try {
      const filename = await downloadBabAudio(bab.id)
      toast.success(`Download ${filename} dimulai.`)
    } catch (error) {
      toast.error(error?.message || 'Gagal download audio.')
    } finally {
      downloadingId = null
    }
  }
</script>

<section class="home">
  <header class="home-hero">
    <span class="home-ornament" aria-hidden="true">✧</span>
    <h1>Mau belajar apa hari ini?</h1>
    <p>Pilih menu untuk mulai. Koleksi, audio, dan latihan ada dalam satu tempat.</p>
  </header>

  <nav class="home-grid" style={`--home-cols: ${homeCols}`} aria-label="Menu utama">
    {#each menuItems as item (item.key)}
      <a class="home-card" href={`#${item.key}`}>
        <span class="home-card-art" aria-hidden="true">
          <span class="home-card-ornament">✧</span>
          <span class="home-card-kanji" lang="ja">{item.kanji}</span>
          <span class="home-card-ornament">✧</span>
        </span>
        <span class="home-card-caption">
          {item.label}
          <span aria-hidden="true">↗</span>
        </span>
        <span class="home-card-desc">{item.desc}</span>
      </a>
    {/each}
  </nav>

  {#if babStore.status === 'error'}
    <article class="home-panel home-panel--error" role="alert">
      <div>
        <span class="home-eyebrow">Koleksi</span>
        <h2>Gagal memuat data bab</h2>
        <p>{babStore.error}</p>
      </div>
      <button type="button" class="btn btn-outline" onclick={loadBabs}>coba lagi</button>
    </article>
  {:else}
    <section class="home-section" id="ringkasan" aria-labelledby="ringkasan-title">
      <div class="home-section-head">
        <div>
          <span class="home-eyebrow">Ringkasan</span>
          <h2 id="ringkasan-title">Koleksi kamu</h2>
        </div>
        <div class="home-actions">
          {#if isAdmin}
            <button type="button" class="btn btn-primary" onclick={openCreate}>
              <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1Z" />
              </svg>
              bab baru
            </button>
            <a href="#bab" class="btn btn-outline">kelola</a>
          {:else}
            <a href="#bab" class="btn btn-primary">lihat bab</a>
          {/if}
          <button
            type="button"
            class="btn btn-outline"
            disabled={totalAudio === 0 || playingAll}
            onclick={playAll}
          >
            {playingAll ? 'memuat…' : 'putar semua'}
          </button>
        </div>
      </div>

      <div class="home-stats">
        <article class="home-stat">
          <span class="home-stat-label">Bab</span>
          <span class="home-stat-value">
            {babStore.status === 'loading' && totalBab === 0 ? '—' : formatNumber(totalBab)}
          </span>
          <span class="home-stat-note">Bab tersimpan</span>
        </article>

        <article class="home-stat">
          <span class="home-stat-label">Kata</span>
          <span class="home-stat-value">
            {babStore.status === 'loading' && totalKata === 0 ? '—' : formatNumber(totalKata)}
          </span>
          <span class="home-stat-note">Kosakata Jepang</span>
        </article>

        <article class="home-stat">
          <span class="home-stat-label">Audio siap</span>
          <span class="home-stat-value">
            {audioPercentLabel}%
            <small>{formatNumber(totalAudio)}/{formatNumber(totalKata)}</small>
          </span>
          <div class="home-stat-bar" aria-hidden="true">
            <div style={`width: ${audioRatio}%`}></div>
          </div>
        </article>
      </div>
    </section>

    <section class="home-section" aria-labelledby="recent-bab">
      <div class="home-section-head">
        <div>
          <span class="home-eyebrow">Terakhir</span>
          <h2 id="recent-bab">Bab terakhir</h2>
        </div>
        <a href="#bab" class="home-link">lihat semua ↗</a>
      </div>

      {#if babStore.status === 'loading' && babs.length === 0}
        <div class="home-bab-grid" aria-busy="true">
          {#each [1, 2, 3] as skeleton (skeleton)}
            <div class="home-bab home-bab--skeleton">
              <div class="skeleton h-5 w-2/3"></div>
              <div class="skeleton h-3 w-1/3"></div>
              <div class="skeleton h-9 w-full"></div>
            </div>
          {/each}
        </div>
      {:else if babs.length === 0}
        <div class="home-empty">
          <span class="home-empty-ornament" aria-hidden="true">✧</span>
          <h2>Belum ada bab</h2>
          <p>{isAdmin ? 'Mulai dengan membuat bab pertama.' : 'Belum ada bab yang tersedia.'}</p>
          {#if isAdmin}
            <button type="button" class="btn btn-primary" onclick={openCreate}>tambah bab</button>
          {:else}
            <a href="#bab" class="btn btn-primary">lihat bab</a>
          {/if}
        </div>
      {:else}
        <div class="home-bab-grid">
          {#each recentBabs as bab (bab.id)}
            <article class="home-bab">
              <div class="home-bab-top">
                <a href={`#bab/${bab.id}`} class="home-bab-name">{bab.nama}</a>
                <span class="home-bab-count">{formatNumber(bab.countKosakata)} kata</span>
              </div>

              <div class="home-bab-meta">
                <span>Audio</span>
                <span class="tabular-nums">
                  {formatNumber(bab.audioReadyCount)}/{formatNumber(bab.countKosakata)}
                </span>
              </div>
              <div class="home-bab-bar" aria-hidden="true">
                <div style={`width: ${percent(bab)}%`}></div>
              </div>

              <div class="home-bab-actions">
                <a href={`#bab/${bab.id}`} class="btn btn-tonal home-bab-btn">buka</a>
                <button
                  type="button"
                  class="icon-btn home-icon"
                  disabled={bab.audioReadyCount === 0}
                  onclick={() => playBab(bab)}
                  title="Play All"
                  aria-label={`Putar audio ${bab.nama}`}
                >
                  <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
                    <path d="M6 4.5v11a1 1 0 0 0 1.5.9l9-5.5a1 1 0 0 0 0-1.8l-9-5.5A1 1 0 0 0 6 4.5Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="icon-btn home-icon"
                  disabled={bab.audioReadyCount === 0 || downloadingId === bab.id}
                  onclick={() => downloadBab(bab)}
                  title="Download audio"
                  aria-label={`Download audio ${bab.nama}`}
                >
                  <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
                    <path d="M10 2a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L9 11.6V3a1 1 0 0 1 1-1Z" />
                  </svg>
                </button>
              </div>
            </article>
          {/each}
        </div>
      {/if}
    </section>

    {#if babs.length > 0}
      <details class="home-all">
        <summary>
          <span>Semua bab</span>
          <span class="home-all-meta">
            {formatNumber(totalBab)} bab · {formatNumber(totalKata)} kata
          </span>
        </summary>
        <ul class="home-all-list">
          {#each sortedBabs as bab (bab.id)}
            <li>
              <a href={`#bab/${bab.id}`}>{bab.nama}</a>
              <span>{formatNumber(bab.countKosakata)} kata · {formatNumber(bab.audioReadyCount)} audio</span>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  {/if}

  {#if isAdmin}
    <article class="home-panel">
      <div class="home-panel-head">
        <div>
          <span class="home-eyebrow">Sistem</span>
          <h2>Koneksi backend</h2>
          <p>
            Endpoint:
            <code>{API_BASE_URL || 'same-origin'}/api/health</code>
          </p>
        </div>
        <button
          type="button"
          class="btn btn-outline"
          onclick={loadHealth}
          disabled={healthStatus === 'loading'}
        >
          {healthStatus === 'loading' ? 'memeriksa…' : 'cek ulang'}
        </button>
      </div>

      <div class="home-health" aria-live="polite">
        {#if healthStatus === 'loading'}
          <span class="chip">
            <span class="home-dot animate-pulse"></span>
            memeriksa koneksi…
          </span>
        {:else if healthStatus === 'success'}
          <div class="space-y-1.5">
            <span class="chip text-status-ready">
              <span class="home-dot bg-current"></span>
              terhubung ke {health.service} v{health.version}
            </span>
            <p>Status: {health.status} · Waktu server: {new Date(health.time).toLocaleString('id-ID')}</p>
          </div>
        {:else}
          <div class="space-y-1.5">
            <span class="chip text-error">
              <span class="home-dot bg-current"></span>
              gagal terhubung ke backend
            </span>
            <p class="text-error">{healthError}</p>
          </div>
        {/if}
      </div>
    </article>
  {/if}

  <footer class="home-foot">
    <span>KaHaDe.JP</span>
    <p>Kata hapalan dengar Japan — koleksi kosakata, kanji, audio, dan perubahan kata.</p>
  </footer>
</section>

<style>
  .home {
    --home-muted: rgb(var(--on-surface-variant));
    --home-primary: rgb(var(--primary));
    --home-line: rgb(var(--outline-variant));
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding-bottom: 22px;
  }

  .home-hero {
    padding: clamp(4px, 1.8vw, 26px) 0 clamp(24px, 4vw, 44px);
    text-align: center;
  }

  .home-ornament {
    display: block;
    color: var(--home-primary);
    font-family: 'Cantarell', 'Noto Sans JP', system-ui, sans-serif;
    font-size: 24px;
    line-height: 1;
  }

  .home-hero h1 {
    margin: 13px 0 10px;
    color: rgb(var(--on-surface));
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: clamp(1.9rem, 4vw, 2.55rem);
    font-weight: 400;
    line-height: 1.18;
    letter-spacing: -0.012em;
  }

  .home-hero p {
    max-width: 54ch;
    margin: 0 auto;
    color: var(--home-muted);
    font-size: 13px;
    line-height: 1.6;
  }

  .home-grid {
    display: grid;
    grid-template-columns: repeat(var(--home-cols, 4), minmax(0, 1fr));
    gap: 18px;
    max-width: 1100px;
    margin: 0 auto;
  }

  .home-card {
    display: block;
    min-width: 0;
    color: inherit;
    text-decoration: none;
  }

  .home-card-art {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    aspect-ratio: 3 / 4;
    padding: 20px 0;
    border: 1px solid rgb(var(--outline-variant) / 0.95);
    border-radius: 4px;
    background:
      linear-gradient(180deg, rgb(var(--surface-high) / 0.38), transparent 34%),
      rgb(var(--surface-container));
    box-shadow:
      0 14px 32px rgb(0 0 0 / 0.16),
      inset 0 0 0 7px rgb(var(--surface-container)),
      inset 0 0 0 8px rgb(var(--outline-variant) / 0.75);
    transition:
      border-color 0.25s ease,
      box-shadow 0.25s ease,
      transform 0.25s ease;
  }

  .home-card:hover .home-card-art {
    border-color: rgb(var(--primary) / 0.9);
    box-shadow:
      0 20px 46px rgb(0 0 0 / 0.26),
      inset 0 0 0 7px rgb(var(--surface-container)),
      inset 0 0 0 8px rgb(var(--primary));
    transform: translateY(-6px);
  }

  .home-card-kanji {
    color: rgb(var(--on-surface));
    font-family: 'Cantarell', 'Noto Serif JP', 'Noto Sans JP', serif;
    font-size: clamp(42px, 5.1vw, 68px);
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.12em;
    writing-mode: vertical-rl;
    transition: color 0.25s ease;
  }

  .home-card:hover .home-card-kanji {
    color: var(--home-primary);
  }

  .home-card-ornament {
    color: var(--home-primary);
    font-size: 15px;
    line-height: 1;
    opacity: 0.9;
  }

  .home-card-caption {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 12px 4px 0;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    line-height: 1.4;
    text-transform: uppercase;
    transition: color 0.2s ease;
  }

  .home-card:hover .home-card-caption {
    color: var(--home-primary);
  }

  .home-card-desc {
    display: block;
    margin: 5px 4px 0;
    color: var(--home-muted);
    font-size: 11px;
    line-height: 1.55;
  }

  .home-section {
    margin-top: clamp(36px, 5vw, 60px);
  }

  .home-section-head,
  .home-panel-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 18px;
    margin-bottom: 16px;
  }

  .home-eyebrow {
    display: block;
    margin-bottom: 5px;
    color: var(--home-primary);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    line-height: 1;
    text-transform: uppercase;
  }

  .home-section h2,
  .home-panel h2 {
    margin: 0;
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: clamp(1.35rem, 2.4vw, 1.7rem);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }

  .home-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .home-link {
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    text-decoration: none;
    text-transform: uppercase;
    transition: color 0.2s ease;
  }

  .home-link:hover {
    color: var(--home-primary);
  }

  .home-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border-top: 1px solid var(--home-line);
    border-bottom: 1px solid var(--home-line);
  }

  .home-stat {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    padding: 22px 20px 20px;
  }

  .home-stat + .home-stat {
    border-left: 1px solid var(--home-line);
  }

  .home-stat-label {
    color: var(--home-primary);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }

  .home-stat-value {
    color: rgb(var(--on-surface));
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: clamp(2rem, 3.8vw, 3rem);
    font-weight: 400;
    line-height: 1.05;
    letter-spacing: -0.02em;
  }

  .home-stat-value small {
    margin-left: 5px;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 11px;
    letter-spacing: 0;
  }

  .home-stat-note {
    color: var(--home-muted);
    font-size: 12px;
  }

  .home-stat-bar,
  .home-bab-bar {
    overflow: hidden;
    height: 2px;
    margin-top: 10px;
    background: rgb(var(--outline-variant) / 0.8);
  }

  .home-stat-bar > div,
  .home-bab-bar > div {
    height: 100%;
    background: rgb(var(--primary));
  }

  .home-bab-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .home-bab {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 16px;
    border: 1px solid var(--home-line);
    border-radius: 6px;
    background: rgb(var(--surface-container) / 0.72);
  }

  .home-bab-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .home-bab-name {
    min-width: 0;
    overflow-wrap: anywhere;
    color: rgb(var(--on-surface));
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: 1.08rem;
    font-weight: 400;
    line-height: 1.25;
    text-decoration: none;
  }

  .home-bab-name:hover {
    color: var(--home-primary);
  }

  .home-bab-count {
    flex: none;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .home-bab-meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin-top: 14px;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .home-bab-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: auto;
    padding-top: 14px;
  }

  .home-bab-btn {
    min-height: 34px;
    flex: 1;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
    background: transparent;
    font-size: 10px;
  }

  .home-icon {
    width: 34px;
    height: 34px;
    border: 1px solid rgb(var(--outline-variant) / 0.9);
  }

  .home-bab--skeleton {
    gap: 12px;
    min-height: 162px;
  }

  .home-empty {
    padding: 34px 20px;
    border: 1px dashed var(--home-line);
    border-radius: 6px;
    text-align: center;
  }

  .home-empty-ornament {
    display: block;
    margin-bottom: 8px;
    color: var(--home-primary);
    font-size: 18px;
  }

  .home-empty h2 {
    margin: 0 0 4px;
    font-family: Georgia, 'Times New Roman', 'Noto Sans JP', serif;
    font-size: 1.4rem;
    font-weight: 400;
  }

  .home-empty p {
    margin: 0 0 14px;
    color: var(--home-muted);
    font-size: 13px;
  }

  .home-all {
    margin-top: 22px;
    border-top: 1px solid var(--home-line);
    border-bottom: 1px solid var(--home-line);
  }

  .home-all summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 14px 2px;
    cursor: pointer;
    color: rgb(var(--on-surface));
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    list-style: none;
    text-transform: uppercase;
  }

  .home-all summary::-webkit-details-marker {
    display: none;
  }

  .home-all-meta {
    color: var(--home-muted);
    letter-spacing: 0.06em;
  }

  .home-all-list {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 2px 28px;
    margin: 0;
    padding: 4px 2px 18px;
    list-style: none;
  }

  .home-all-list li {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 0;
    border-bottom: 1px solid rgb(var(--outline-variant) / 0.45);
    font-size: 12px;
  }

  .home-all-list a {
    min-width: 0;
    overflow: hidden;
    color: rgb(var(--on-surface));
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .home-all-list a:hover {
    color: var(--home-primary);
  }

  .home-all-list span {
    flex: none;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .home-panel {
    margin-top: clamp(32px, 4vw, 52px);
    padding: 20px;
    border: 1px solid var(--home-line);
    border-radius: 6px;
    background: rgb(var(--surface-container) / 0.55);
  }

  .home-panel--error {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 18px;
    margin-top: 32px;
  }

  .home-panel h2 {
    font-size: 1.25rem;
  }

  .home-panel p {
    margin: 6px 0 0;
    color: var(--home-muted);
    font-size: 12px;
  }

  .home-panel code {
    padding: 1px 5px;
    border: 1px solid var(--home-line);
    border-radius: 3px;
    background: rgb(var(--surface) / 0.5);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
  }

  .home-health {
    margin-top: 16px;
  }

  .home-health p {
    margin: 6px 0 0;
    font-size: 11px;
  }

  .home-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--home-muted);
  }

  .home-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    margin-top: clamp(38px, 5vw, 64px);
    padding-top: 18px;
    border-top: 1px solid var(--home-line);
  }

  .home-foot span {
    color: var(--home-primary);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }

  .home-foot p {
    margin: 0;
    color: var(--home-muted);
    font-family: 'Roboto Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.02em;
    text-align: right;
  }

  @media (max-width: 860px) {
    .home-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px 14px;
    }

    .home-card:last-child:nth-child(odd) {
      grid-column: 1 / -1;
      width: calc(50% - 7px);
      justify-self: center;
    }

    .home-card-kanji {
      font-size: clamp(40px, 9vw, 62px);
    }

    .home-bab-grid {
      grid-template-columns: 1fr;
    }

    .home-all-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 620px) {
    .home-hero {
      padding-top: 2px;
    }

    .home-section-head,
    .home-panel-head,
    .home-panel--error {
      align-items: flex-start;
      flex-direction: column;
    }

    .home-actions {
      justify-content: flex-start;
    }

    .home-stats {
      grid-template-columns: 1fr;
    }

    .home-stat + .home-stat {
      border-top: 1px solid var(--home-line);
      border-left: 0;
    }

    .home-stat {
      padding: 16px 2px;
    }

    .home-all-list {
      grid-template-columns: 1fr;
    }

    .home-foot {
      align-items: flex-start;
      flex-direction: column;
      gap: 8px;
    }

    .home-foot p {
      text-align: left;
    }
  }
</style>
