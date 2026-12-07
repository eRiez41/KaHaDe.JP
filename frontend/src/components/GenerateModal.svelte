<script>
  import { fade, scale } from 'svelte/transition'

  import { audioGeneration } from '../lib/audio-generation.svelte.js'
  import { generateUi } from '../lib/generate-ui.svelte.js'
  import { kosakataStore } from '../lib/stores/data.svelte.js'

  const isGenerating = $derived(audioGeneration.isGenerating)
  const count = $derived(audioGeneration.count)
  const total = $derived(audioGeneration.total)
  const progress = $derived(audioGeneration.progress)

  const failedItems = $derived(
    audioGeneration.failed.map((failure) => {
      const item = kosakataStore.items.find((entry) => entry.id === failure.id)
      const label =
        failure.kanji?.trim() ||
        failure.hira?.trim() ||
        failure.romaji?.trim() ||
        item?.kanji?.trim() ||
        item?.hira?.trim() ||
        item?.romaji?.trim() ||
        `#${failure.id}`
      return {
        ...failure,
        label,
        meaning: failure.arti?.trim() || item?.arti?.trim() || '',
      }
    }),
  )
  const hasFailed = $derived(failedItems.length > 0)
  const finished = $derived(!isGenerating && total > 0)
  const barWidth = $derived(finished && !hasFailed ? 100 : progress)

  // Close the modal by itself only after a fully successful run. Failures stay
  // on screen so the user can see exactly which kotoba could not be generated.
  let wasGenerating = false
  let closeTimer = null

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  $effect(() => {
    if (isGenerating) {
      // A new run started: make sure an older auto-close cannot fire mid-run.
      wasGenerating = true
      cancelClose()
      return
    }
    if (!wasGenerating) {
      // Nothing to do, and importantly do not cancel a timer that was already
      // scheduled: state.failed swaps in a new array right after a run finishes,
      // which re-runs this effect once more.
      return
    }
    wasGenerating = false
    if (!generateUi.open || hasFailed) {
      return
    }
    cancelClose()
    closeTimer = setTimeout(() => {
      closeTimer = null
      generateUi.closeModal()
    }, 1800)
  })

  $effect(() => () => cancelClose())

  function close() {
    generateUi.closeModal()
  }
</script>

{#if generateUi.open}
  <div
    class="fixed inset-0 z-[95] grid place-items-center px-4"
    in:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="generate-modal-title"
  >
    <button
      type="button"
      class="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      aria-label="Tutup modal generate"
      onclick={close}
    ></button>

    <div
      class="relative w-full max-w-md overflow-hidden rounded-lg border border-outline-variant/80 bg-surface shadow-level-3"
      in:scale={{ start: 0.98, duration: 160 }}
      role="document"
    >
      <div class="flex items-start gap-3 p-5">
        <div
          class="grid h-10 w-10 shrink-0 place-items-center rounded-md border {hasFailed
            ? 'border-error/40 bg-error/10 text-error'
            : 'border-primary/40 bg-primary-container/60 text-primary'}"
        >
          {#if isGenerating}
            <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 0 1 4 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          {:else if hasFailed}
            <svg viewBox="0 0 20 20" class="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path
                d="M10 2a1 1 0 0 1 .9.55l7 12.5A1 1 0 0 1 17 16.5H3a1 1 0 0 1-.9-1.45l7-12.5A1 1 0 0 1 10 2Zm0 4a1 1 0 0 0-1 1v4a1 1 0 1 0 2 0V7a1 1 0 0 0-1-1Zm0 8.5a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"
              />
            </svg>
          {:else}
            <svg viewBox="0 0 20 20" class="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path
                d="M8.2 13.4 4.8 10l-1.4 1.4 4.8 4.8 9-9L15.8 6l-7.6 7.4Z"
              />
            </svg>
          {/if}
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <h2 id="generate-modal-title" class="text-title-md">
            {isGenerating ? 'Membuat Audio' : hasFailed ? 'Sebagian Audio Gagal' : 'Audio Selesai'}
          </h2>
          <p class="text-body-md text-on-surface-variant">
            {#if isGenerating}
              Proses berjalan di latar belakang. Kamu bisa tutup modal ini kapan saja.
            {:else if hasFailed}
              {failedItems.length} dari {total} audio gagal dibuat. Periksa daftar di bawah.
            {:else}
              Semua audio berhasil dibuat. Modal akan menutup sendiri.
            {/if}
          </p>
        </div>

        <button type="button" class="icon-btn -mr-1 -mt-1" aria-label="Tutup" onclick={close}>
          <svg viewBox="0 0 20 20" class="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path
              d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
            />
          </svg>
        </button>
      </div>

      <div class="space-y-3 px-5 pb-5">
        <div class="flex items-center justify-between gap-3">
          <span
            class="font-mono text-[10px] uppercase tracking-[0.12em] {hasFailed
              ? 'text-error'
              : 'text-on-surface-variant'}"
          >
            {isGenerating ? 'Sedang diproses' : hasFailed ? 'Gagal sebagian' : 'Selesai'}
          </span>
          <span class="font-mono text-[10px] tabular-nums tracking-[0.08em] text-on-surface-variant">
            {count}/{total}
          </span>
        </div>

        <div class="h-1.5 overflow-hidden rounded-sm bg-surface-high">
          <div
            class="h-full rounded-sm bg-primary transition-all duration-300 ease-out"
            style={`width: ${barWidth}%`}
          ></div>
        </div>

        {#if hasFailed}
          <div class="overflow-hidden rounded-md border border-error/30">
            <div
              class="border-b border-error/25 bg-error/5 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-error"
            >
              {failedItems.length} kata gagal
            </div>
            <ul class="max-h-44 divide-y divide-outline-variant/40 overflow-auto">
              {#each failedItems as failure (failure.id)}
                <li class="px-3 py-2">
                  <div class="flex items-baseline justify-between gap-3">
                    <span class="min-w-0 break-words font-jp text-sm font-medium">
                      {failure.label}
                    </span>
                    {#if failure.meaning}
                      <span class="min-w-0 truncate text-[11px] text-on-surface-variant">
                        {failure.meaning}
                      </span>
                    {/if}
                  </div>
                  <p class="mt-0.5 break-words text-[11px] leading-snug text-error">
                    {failure.message}
                  </p>
                </li>
              {/each}
            </ul>
          </div>
        {:else if isGenerating}
          <p class="font-mono text-[10px] uppercase tracking-[0.08em] text-on-surface-variant">
            Tunggu sebentar, audio sedang dibuat…
          </p>
        {/if}
      </div>

      <div
        class="flex items-center justify-between gap-3 border-t border-outline-variant/50 px-5 py-3"
      >
        <p class="font-mono text-[9px] uppercase tracking-[0.12em] text-on-surface-variant">
          {#if isGenerating}
            tetap berjalan saat ditutup
          {:else if hasFailed}
            periksa lalu coba lagi
          {:else}
            menutup otomatis…
          {/if}
        </p>
        <button type="button" class="btn btn-outline" onclick={close}>
          {isGenerating ? 'sembunyikan' : 'tutup'}
        </button>
      </div>
    </div>
  </div>
{/if}
