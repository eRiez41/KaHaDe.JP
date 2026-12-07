# AUDIOPLAYER.MD — Spesifikasi Menu Audio Player

Dokumen ini adalah spesifikasi untuk fitur baru "Audio Player" (Full-Screen Music Player) di KaHaDe JP.

Referensi:
- app.md        → flow/UX utama
- rules.md      → aturan kerja agent
- ui.md         → Design System (Material 3 Expressive)
- push.md       → aturan commit/push

============================================================
1. TUJUAN & PRINSIP UTAMA
============================================================

Menyediakan antarmuka pemutar musik (seperti Spotify/Apple Music) untuk memutar audio kosakata secara berurutan (JP → ID) dengan kontrol penuh (Shuffle, Repeat, Speed, Seek).

PRINSIP EMAS (WAJIB):
1. JANGAN buat audio engine baru dari nol. Menu ini adalah "UI Full-Screen" yang mengendalikan state dari `player.js` (Mini Player) yang sudah ada.
2. Jika user memutar lagu di halaman ini, lalu pindah ke halaman Bab, Mini Player di bawah HARUS tetap berjalan dan sinkron.
3. Hanya tampilkan kosa kata yang `audio_status === 'ready'`. Jika belum ready, jangan masukkan ke list.

============================================================
2. STRUKTUR UI & LAYOUT
============================================================

Menu baru di top nav: "Audio" (atau "Player").

## 2A. Layout Desktop (≥ 768px)
- Layout 2 Kolom.
- Kolom Kiri (Sidebar/Playlist):
  - Tab: "Bab" | "Kanji (Lesson)".
  - List grup (Accordion). Jika diklik, memanjang menampilkan daftar track.
- Kolom Kanan (Player Area):
  - Cover art besar (bisa pakai ilustrasi default atau pattern).
  - Judul Track (Kanji / Hiragana).
  - Arti (Indonesia).
  - Progress bar (Seek).
  - Kontrol (Prev, Play/Pause, Next, Shuffle, Repeat).
  - Speed toggle (0.5x - 1.5x).

## 2B. Layout Mobile (< 768px)
- Stack vertikal (Full-screen).
- Bagian atas: Player Area (Info track + Kontrol utama + Seek).
- Bagian bawah: List Playlist (Tab Bab/Kanji, Accordion).
- (Mini Player di App.svelte disembunyikan saat berada di halaman ini, karena fungsinya sudah digantikan UI full-screen ini).

============================================================
3. LOGIKA DATA & LOADING (EFISIENSI)
============================================================

- Gunakan komponen **Accordion (Collapse/Expand)** untuk grup (Bab atau Lesson).
- **Lazy Load**: Data kosa kata baru di-fetch dari backend (`/api/bab/:id/kosakata`) SAAT user mengklik grup tersebut. Jangan fetch semua di awal.
- **Tab 1: Bab** → Fetch `GET /api/bab`.
- **Tab 2: Kanji** → Fetch `GET /api/kanji-lessons` (atau endpoint terkait).
- Filter array di frontend: `kosakata.filter(k => k.audioStatus === 'ready')`.

============================================================
4. LOGIKA PLAYBACK (ANTREAN)
============================================================

- **Definisi 1 Track**: 1 track di UI = 1 kosa kata. Namun di engine `player.js`, 1 track ini dipecah otomatis menjadi 2 file audio (JP lalu ID).
- **Urutan (Sequential)**:
  - Jika user klik Play di "Bab 3", engine akan memutar semua track di Bab 3 secara berurutan (JP-1 → ID-1 → JP-2 → ID-2 ...).
  - Jika Bab 3 habis, otomatis lanjut ke Bab 4 (jika urutannya sedang Repeat All atau jika user memilih mode "Play All").
- **Seleksi Multiple**:
  - User bisa mencentang (checkbox) beberapa Bab/Lesson untuk dimasukkan ke antrean (Playlist Selection).
  - Jika tidak ada yang dicentang, dan user menekan Play, maka sistem akan memutar semua (Play All).

============================================================
5. FITUR PLAYER (SPOTIFY-LIKE)
============================================================

- **Play/Pause**: Tombol utama.
- **Next/Prev**: Pindah track. (Prev: jika detik > 3, restart track; jika < 3, mundur ke track sebelumnya).
- **Seek Bar**: Bisa diklik/digeser. Karena 1 track terdiri dari 2 file (JP + ID), progress bar di UI merepresentasikan gabungan keduanya (atau bisa juga progress bar dinamis yang berubah saat masuk ke bagian ID).
- **Shuffle (Acak)**: Mengacak urutan track di antrean saat ini.
- **Repeat**:
  - `Off` (berhenti di akhir antrean).
  - `Repeat All` (ulang dari awal).
  - `Repeat One` (ulang track saat ini).
- **Speed Control**: 0.5x, 0.75x, 1.0x, 1.25x, 1.5x. (Berguna untuk latihan mendengar).

============================================================
6. SINKRONISASI STATE (SVELTE 5)
============================================================

Gunakan store global `player.js` yang sudah ada. Tambahkan state/derived baru jika perlu:
- `queue`: Array objek `{ type: 'bab'|'kanji', groupId, trackId, title, arti, audioJP, audioID }`.
- `currentIndex`: Posisi track saat ini.
- `isPlaying`, `isShuffle`, `repeatMode`, `speed`.

Saat halaman Audio Player dibuka:
- Baca `player.js` state.
- Jika sedang memutar lagu, tampilkan info lagu tersebut.
- Jika belum, tampilkan layar kosong ("Pilih lagu dari daftar").

============================================================
7. EDGE CASES
============================================================

| Kasus | Penanganan |
|---|---|
| Bab/Lesson kosong (0 kata) | Tampilkan teks "Belum ada audio". |
| Kosa kata belum generate audio | Jangan dimasukkan ke list/antrean. |
| Lagu habis di ujung antrean | Jika Repeat All, putar dari awal. Jika Repeat Off, berhenti. |
| User ganti tab (Bab ke Kanji) saat sedang memutar | Audio TETAP berjalan. UI tab berubah, tapi Player Area di kanan/atas tetap sinkron. |
| Ganti kecepatan (speed) saat lagu berjalan | `audio.playbackRate` langsung berubah tanpa henti. |

============================================================
8. DESIGN SYSTEM (ui.md)
============================================================

- Mengikuti tema Material 3 Expressive (warm orange).
- Sidebar/Playlist: BG surface, border subtle, hover state pada list.
- Player Area: Layout bersih, tipografi besar (Roboto Flex) untuk judul track.
- Tombol Kontrol: Gunakan Icon Button (Material Symbols) dengan *touch target* minimal 44x44px.
- Seek Bar: Slider dengan warna primary (warm orange).
- Tab Bab/Kanji: Segmented buttons.

============================================================
9. LANGKAH IMPLEMENTASI (FASE)
============================================================

Fase 1 (Core UI & Playback):
- Buat route `#audio`.
- Tampilan Tab (Bab/Kanji) dengan Accordion.
- Fetch data & filter `audio_status === 'ready'`.
- Integrasi tombol Play dengan `player.js` engine (JP -> ID).
- Player Area (Info, Play/Pause, Next/Prev, Seek).

Fase 2 (Advanced Controls):
- Shuffle & Repeat modes.
- Speed Control.
- Playlist Selection (Checkbox).

============================================================
SELESAI
============================================================