<script>
  import AudioPlayerStage from '../components/audio/AudioPlayerStage.svelte'
  import AudioPlaylist from '../components/audio/AudioPlaylist.svelte'
</script>

<section class="space-y-5">
  <header class="space-y-2">
    <h1 class="text-headline-lg font-bold tracking-tight sm:text-headline-xl">Audio</h1>
    <p class="max-w-2xl text-body-md text-on-surface-variant">
      Putar kosakata per bab atau lesson. Setiap track memutar audio Jepang lalu Indonesia secara
      berurutan, dan tetap sinkron dengan Mini Player saat kamu pindah halaman.
    </p>
  </header>

  <div
    class="grid gap-4 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:items-start md:gap-5"
  >
    <div class="order-1 md:order-2">
      <AudioPlayerStage />
    </div>
    <div class="order-2 md:order-1 md:sticky md:top-20">
      <AudioPlaylist />
    </div>
  </div>
</section>
