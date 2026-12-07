# Histori Pengerjaan — Menu Perubahan Kata

Terakhir diperbarui: 28 November 2026

## Ringkasan

Seluruh 15 item roadmap di menu **Perubahan Kata** sudah aktif dan dapat dipakai. Dua modul lama (`ます → て`, `ます → ない`) tetap dipertahankan, sedangkan 13 modul lain dibangun di atas satu mesin konjugasi bersama. Menu Kanji juga sudah dirapikan dan tidak terganggu oleh perubahan ini.

Semua input divalidasi ke kamus backend (`/api/lookup`). Kata yang tidak ada di kamus ditolak dengan pesan yang jelas, dan setiap bentuk yang ditampilkan punya arti Indonesianya sendiri (bukan satu arti untuk semua baris).

Mulai 1 November 2026, menu **Kanji** dipecah menjadi dua sub-menu: **Kanji dari Bab** (rekap lama) dan **Kanji Lesson** (bank kanji mandiri), masing-masing dengan **flashcard** otomatis. Detailnya ada di bagian *Update 1 November 2026* di bawah.

Status akhir:

- `npm run build` lolos.
- Uji matriks konjugasi: 0 kegagalan (lebih dari 100 kombinasi kata × modul).
- Uji UI end-to-end: 28 kasus sukses + 5 kasus penolakan, 0 kegagalan, 0 error console.
- Backend, Vite, dan ngrok berjalan normal.

## Update 1 November 2026 — Menu Kanji: Bab & Lesson

### Yang berubah

- Menu **Kanji** sekarang punya dua sub-menu dengan judul yang lebih jelas:
  - **Kanji dari Bab — Rekap otomatis dari kosakata.** Perilaku lama dipertahankan: filter bab, mode **Kata** / **Karakter**, pagination, dan modal contoh kata.
  - **Kanji Lesson — Bank kanji mandiri.** Data terpisah dari kosakata bab dengan field `kanji`, `hira` / `kata`, `romaji`, dan `arti`.
- **Kanji Lesson** mendukung tambah, edit, hapus, pencarian, pagination, dan import JSON. Kontrol tulis hanya muncul untuk admin, konsisten dengan halaman lain.
- **Flashcard** tersedia di kedua sub-menu dan dibuat otomatis dari data yang sedang aktif:
  - kartu depan menampilkan kanji, kartu belakang menampilkan hira, romaji, arti, dan bab (bila ada);
  - tombol sebelumnya/berikutnya, balik kartu, acak, dan ulang;
  - navigasi keyboard `←` `→`, balik kartu dengan spasi, tutup dengan `Esc`;
  - progress bar dan indikator posisi kartu.

### Backend

- Migrasi baru `backend/internal/db/migration/0002_kanji_lesson.sql` membuat tabel `kanji_lesson` + index pada kolom `kanji`.
- Model, repository, service, dan handler baru:
  - `backend/internal/models/kanji_lesson.go`
  - `backend/internal/db/kanji_lesson.go`
  - `backend/internal/services/kanji_lesson.go`
  - `backend/internal/handlers/kanji_lesson.go`
- Endpoint baru di bawah `/api`:
  - `GET /kanji-lessons`
  - `POST /kanji-lessons`
  - `POST /kanji-lessons/import`
  - `PATCH /kanji-lessons/:id`
  - `DELETE /kanji-lessons/:id`
- Validasi lesson memakai aturan kosakata yang sudah ada (kanji & arti wajib, batas panjang field). Import maksimal 500 baris, baris tidak valid dilewati dan dilaporkan per baris.
- `RegisterRoutes`, `main.go`, dan setup test diperbarui. `go test ./...` lolos, termasuk test CRUD, import, dan validasi lesson.

### Frontend

- `frontend/src/routes/Kanji.svelte` dirampingkan menjadi tab host; isi tiap sub-menu dipindah ke komponen terpisah agar tetap di bawah 200 baris per komponen.
- Komponen baru di `frontend/src/components/kanji/`:
  - `KanjiBabPanel.svelte`, `KanjiBabToolbar.svelte`, `KanjiBabWordTable.svelte`, `KanjiBabCharTable.svelte`
  - `KanjiLessonPanel.svelte`, `KanjiLessonToolbar.svelte`, `KanjiLessonTable.svelte`, `KanjiLessonFormModal.svelte`, `KanjiLessonImportModal.svelte`
  - `KanjiFlashcards.svelte`, `KanjiFlashcardFace.svelte`
- API client baru di `frontend/src/lib/api.js`: `getKanjiLessons`, `createKanjiLesson`, `updateKanjiLesson`, `deleteKanjiLesson`, `importKanjiLessons`.
- Import lesson memakai ulang shell, upload, preview, progress, dan result yang sudah ada:
  - `ImportUploadStep` sekarang menerima `template`, `templateFileName`, dan `placeholder`;
  - `ImportPreviewStep` dan `ImportResultStep` menerima `noun` agar teks menjadi “Import 1 Kanji” / “1 kanji berhasil di-import”;
  - `prepareImportRows` menerima `existingLabel` untuk pesan duplikat yang sesuai konteks.
- `extractImportItems` menerima array langsung atau objek dengan field `kosakata`, `items`, `kanjiLessons`, atau `lessons`.

### Pengujian

- `npm run build` lolos.
- Uji API langsung: create, list, update, import (1 valid + 1 invalid), delete, dan validasi 400 berjalan sesuai harapan. Data uji dihapus kembali sehingga tabel lesson bersih.
- Uji UI end-to-end dengan Chrome headless + CDP, semua lolos:
  - dua tab Kanji tampil dan data bab termuat (835 kata ber-kanji dari 1.169 kata);
  - flashcard bab bisa dibuka, dibalik, dan ditutup;
  - mode admin memunculkan kontrol Lesson;
  - tambah, edit, hapus kanji lesson lewat UI berhasil;
  - import JSON lesson sampai selesai dan data muncul di tabel;
  - flashcard lesson terbuka dari data lesson;
  - layout mobile 390 px tidak meluber horizontal;
  - tidak ada error console selama pengujian.

### Grup Lesson (lanjutan)

- **Kanji Lesson** sekarang dikelompokkan per lesson bernama: **Lesson 1..N**. User membuat lesson dulu, lalu menambahkan atau meng-import kanji ke dalamnya.
- Migrasi `backend/internal/db/migration/0003_lesson_group.sql` membuat tabel `lesson`, menambah kolom `kanji_lesson.lesson_id` + index, dan memindahkan entri lama tanpa grup ke **Lesson 1** agar data lama tidak hilang.
- Model, repository, service, dan handler baru: `models/lesson.go`, `db/lesson.go`, `services/lesson.go`, `handlers/lesson.go`.
- Endpoint grup lesson:
  - `GET /lessons` — daftar lesson + `countKanji`;
  - `POST /lessons` — buat lesson;
  - `PATCH /lessons/:id` — rename lesson;
  - `DELETE /lessons/:id` — hapus lesson beserta seluruh kanji di dalamnya (cascade eksplisit dalam transaksi).
- `GET /kanji-lessons?lessonId=` memfilter entri per lesson. Create/update/import memvalidasi `lessonId`; import menerima `lessonId` di level request atau per baris.
- Dropdown **Semua Lesson + Lesson 1..N** di halaman Kanji Lesson menampilkan jumlah kanji per lesson. Kolom **Lesson** hanya muncul saat **Semua Lesson** dipilih.
- Form **Tambah Kanji** punya selector lesson tujuan (default mengikuti lesson aktif), dan tombol **Import JSON** nonaktif saat **Semua Lesson** dipilih agar import selalu jelas targetnya.
- Rename dan hapus lesson tersedia untuk admin lewat toolbar. Flashcard memakai data lesson aktif dan judulnya menyebut nama lesson.
- State dan aksi lesson dipisah ke `frontend/src/lib/kanji-lesson-store.svelte.js` dan `frontend/src/lib/kanji-lesson-actions.js`; komponen dipecah lagi (`KanjiLessonContent`, `KanjiLessonModals`, `KanjiLessonFields`) agar semuanya tetap di bawah 200 baris.

### Catatan desain

- Grup lesson memakai relasi `kanji_lesson.lesson_id`; entri lama dimigrasikan ke **Lesson 1** agar tetap terlihat.
- Flashcard memakai data yang sedang aktif: hasil filter bab di sub-menu Bab, dan hasil filter lesson + pencarian di sub-menu Lesson.

## Update 4 November 2026 — Access Log Realtime

### Yang berubah

- Setiap perpindahan halaman di app sekarang mengirim beacon ringan ke `POST /api/visit`.
- Backend mencatat satu baris log `msg=visit` berisi:
  - IP asli pengunjung (dibaca dari `X-Forwarded-For` yang diteruskan ngrok + Vite);
  - halaman yang dibuka (mis. `#/kanji`, `#/bab/3`, `#/ubah-kata/masu-te`);
  - device (`Mobile` / `Tablet` / `Desktop`), OS, dan browser hasil parsing user-agent;
  - model perangkat asli saat tersedia (mis. `SM-S918B`, `Pixel 8`) lewat User-Agent Client Hints;
  - lokasi perkiraan dari IP dalam format `Kota, Negara` (lookup `ipwho.is`, di-cache 6 jam).
- Log ditulis ke stdout backend, jadi langsung terlihat realtime di terminal.
- Output sengaja dibuat satu baris per kunjungan: jam, IP, halaman, device + model, lokasi.

### Cara melihat

```bash
./scripts/access-log.sh
# atau kalau lokasi log berbeda:
./scripts/access-log.sh /path/ke/backend.log
```

Contoh output:

```
09:31:22  157.20.121.55  #/kanji  Mobile/Android/Chrome (SM-S918B)  Jakarta, Indonesia
09:31:28  157.20.121.55  #/dashboard  Desktop/Windows/Edge  Jakarta, Indonesia
```

### Teknis

- `frontend/src/lib/visit-log.js` mengirim beacon lewat `navigator.sendBeacon` (fallback `fetch` + `keepalive`), dengan dedupe agar tidak dobel. Model perangkat diambil sekali per page load lewat `navigator.userAgentData.getHighEntropyValues(['model', ...])` (dengan timeout 1,2 detik agar navigasi tetap cepat).
- `frontend/src/App.svelte` memanggil `logVisit()` setiap `route` berubah.
- `frontend/vite.config.js` memakai `xfwd: true` pada proxy `/api` agar IP asli dari ngrok tidak hilang.
- `backend/internal/handlers/visit.go` menangani beacon, memilih IP dari `X-Forwarded-For` / `X-Real-IP` / remote address, mem-parsing user-agent tanpa dependency baru, dan me-resolve lokasi lewat `ipwho.is` dengan cache + timeout 2 detik. IP privat/lokal tidak di-lookup. Model diambil dari Client Hints, dengan fallback ke model di user-agent Android bila tidak disamarkan (`K`).
- iOS Safari/Firefox tidak menyediakan model lewat Client Hints, jadi tetap tampil tanpa model.
- `scripts/access-log.sh` + `scripts/access-log.py` mem-format log menjadi satu baris per kunjungan agar enak dibaca realtime.

### Pengujian

- `go build`, `go vet`, dan `go test ./...` lolos (termasuk test beacon, prioritas `X-Forwarded-For`, parsing user-agent Android/iPhone/Windows/Linux, pemilihan model dari Client Hints/user-agent, dan skip lookup untuk IP privat).
- `npm run build` lolos.
- Uji langsung: beacon via backend (`203.0.113.9`), via proxy Vite (`198.51.100.7`), dan via URL ngrok mencatat IP publik asli (`157.20.121.55`).
- Uji model: payload `model=SM-S918B` tampil sebagai `Mobile/Android/Chrome (SM-S918B)`; UA Android tanpa hint menampilkan `(Pixel 8)`; browser desktop tetap tanpa model.
- Uji browser headless: membuka `#/kanji` memicu log visit dengan halaman yang benar.

## Update 4 November 2026 — Audio di Kanji Lesson

### Yang berubah

- Sub-menu **Kanji Lesson** sekarang punya audio seperti menu Bab: **Play All**, **Generate All** (khusus admin), **Download Audio**, dan tombol putar/generate per baris.
- Setiap entri kanji lesson menyimpan dua MP3: Jepang dan Indonesia.
  - Teks Jepang diambil dari `hira`, fallback ke `kanji` bila `hira` kosong.
  - Teks Indonesia diambil dari `arti`.
- Generate bisa per item atau semua item dalam lesson yang sedang dipilih. **Semua Lesson** berarti seluruh kanji lesson.
- Download menggabungkan semua audio yang sudah siap untuk lesson aktif (atau semua lesson bila **Semua Lesson** dipilih), urut Jepang lalu Indonesia per entri.
- Tabel menampilkan status audio (`Siap` / `Belum` / `Gagal`); tombol putar aktif hanya saat audio siap. Admin bisa membuat ulang audio lewat tombol di kolom Audio.
- Menghapus kanji atau lesson ikut mengeluarkan item terkait dari antrean player agar tidak memutar audio yang sudah hilang.

### Teknis

- Migrasi `backend/internal/db/migration/0004_kanji_audio.sql` menambah `audio_jp`, `audio_id`, dan `audio_status` ke `kanji_lesson`, plus index `idx_kanji_lesson_audio`.
- Endpoint baru:
  - `POST /api/tts/kanji/generate` — body `{ "ids": [...] }`, maksimal 100 ID per request.
  - `GET /api/kanji-audio/:id/:lang` — menyajikan MP3 (`jp` / `id`).
  - `POST /api/download/kanji-audio/:lessonId` — gabungan audio; `lessonId=0` berarti semua lesson.
- File audio memakai nama `kanji-{id}-{lang}.mp3` di folder `storage/audio`, terpisah dari audio kosakata agar ID yang sama tidak bertabrakan.
- `backend/internal/services/kanji_audio.go` menangani generate, fallback teks, penyimpanan atomik, cleanup saat gagal, dan penyajian file.
- `backend/internal/services/kanji_audio_merge.go` menggabungkan audio siap dengan `ffmpeg concat`.
- Frontend: `kanji-audio-generation.svelte.js` mengatur progres generate per item, `kanji-lesson-store.svelte.js` menyimpan jumlah audio siap + `applyGenerated`, dan `player-tracks.js` memakai `audio.jp` / `audio.id` (URL relatif diprefiks `API_BASE_URL`) sehingga player bisa memutar audio kanji maupun kosakata.

### Pengujian

- `go test ./...` lolos, termasuk test generate dua bahasa, fallback `hira` → `kanji`, cleanup saat gagal, validasi merge, serta endpoint generate/serve kanji.
- `npm run build` lolos.
- Verifikasi live: migrasi `0004_kanji_audio.sql` diterapkan, generate item `13` menghasilkan `/api/kanji-audio/13/jp` + `/id` dengan status `ready`, file MP3 valid, dan download gabungan lesson `5` menghasilkan MP3 lewat `ffmpeg`.

## Update 10 November 2026 — Audio Player Full-Screen

### Yang berubah

- Menu baru **Audio** (`#audio`) berupa pemutar full-screen: cover, judul + arti, seek bar, tombol sebelumnya/putar-berikutnya, **Shuffle**, **Repeat** (mati → semua → satu), dan pilihan kecepatan 0.5x–1.5x.
- Dua tab terpisah: **Bab** dan **Kanji (Lesson)**. Tiap tab berisi accordion grup dengan jumlah audio siap.
- Ada **Putar Semua** (semua grup di tab aktif), **Putar Pilihan** (hanya grup yang dicentang), tombol putar per grup, dan putar per track.
- 1 track = 1 kosakata/kanji. Engine memutar audio Jepang lalu Indonesia secara otomatis; label bahasa (`Jepang` / `Indonesia`) dan posisi `x/total` tampil di stage.
- Hanya item dengan `audioStatus === 'ready'` yang masuk daftar dan antrean.
- Playback tetap sinkron dengan **Mini Player**: memutar di `#audio` lalu pindah ke `#bab`/`#kanji` melanjutkan track yang sama, dan kembali ke `#audio` menampilkan state terkini. Mini Player disembunyikan hanya saat berada di halaman Audio.

### Teknis

- Tidak ada engine audio baru dan tidak ada `<audio>` kedua. Halaman Audio mengendalikan instance `player.js` yang sudah dipakai Mini Player.
- `frontend/src/lib/stores/audio-library.svelte.js` menangani daftar grup, cache item per grup, status loading/error, seleksi grup, dan filter audio siap.
- Lazy load: daftar bab/lesson diambil lebih dulu (`GET /api/bab` atau `GET /api/lessons`); kosakata/kanji baru diambil saat accordion grup dibuka (`GET /api/bab/:id/kosakata` atau `GET /api/kanji-lessons?lessonId=...`). Saat **Putar Semua**, item grup diambil paralel sesuai kebutuhan.
- `frontend/src/lib/player.js`: tambah `playAt(items, itemId)` (mulai dari track tertentu), `toggleShuffle`, `cycleRepeat`, penanganan repeat `all`/`one`, dan restart antrean yang menghormati shuffle.
- `frontend/src/lib/player-core.js`: metadata track dipertahankan saat antrean di-refresh/di-remove dan current entry disinkronkan ulang setelah urutan antrean berubah.
- `frontend/src/lib/player-tracks.js`: metadata tambahan `sourceType`, `groupId`, `groupName`, dan `trackKey` diteruskan ke entry antrean.
- `frontend/src/lib/stores/player.js`: state baru `shuffle` dan `repeat`.
- Komponen dipecah agar tetap kecil: `routes/AudioPlayer.svelte`, `components/audio/AudioPlayerStage.svelte`, `AudioPlaylist.svelte`, `AudioGroup.svelte`, `AudioTrackRow.svelte`, dan `AudioCover.svelte`.
- `frontend/src/App.svelte`: route `audio`, entri navigasi atas & bawah, ikon inline (tanpa dependency ikon baru), dan `MiniPlayer` yang tidak dirender di `#audio`.
- Tanpa perubahan backend; endpoint dan path audio yang sudah ada dipakai ulang.

### Pengujian

- `npm run build` lolos; `npm test` 120/120 lolos.
- `go vet ./...` dan `go test ./...` lolos (backend tidak berubah).
- Headless Chrome pada lebar 375, 768, dan 1280 px: tidak ada overflow horizontal; layout mobile menaruh stage di atas playlist, desktop dua kolom.
- Lazy load terverifikasi lewat resource timing: setelah membuka accordion **Bab 20**, hanya `/api/bab/20/kosakata` yang diambil.
- Sinkronisasi Mini Player terverifikasi: `#audio` → `#bab` → `#audio` mempertahankan track, posisi, dan kecepatan.
- Alur pilihan terverifikasi: **Putar Pilihan (1)** hanya memakai grup yang dicentang dan menampilkan `1/22`.
- Shuffle, siklus repeat (`Repeat mati` → `Ulang semua`), dan kecepatan `1.5x` (tersimpan di settings) terverifikasi.

## Update 23 November 2026 — Perubahan Kata: bentuk input diperluas

### Masalah

Banyak kata yang dilaporkan "tidak terdeteksi". Diagnosis menunjukkan kamus bukan penyebab utama: dari 60 kata baku di kosakata, 49 mengembalikan 200 (10 sisanya adalah placeholder seperti `~さん` / `~人`, 1 transient 502). Probe `analyzeWord` menemukan 6 kegagalan: `分かりました`, `持っています`, `知っています`, `高くない`, `良かった`, `便利な`.

Akar masalahnya di lapisan deteksi:

- `分かりました` sudah di-reverse menjadi `分かる` dengan benar, tetapi `matchesInput` membandingkannya dengan `forms.masu` (`わかります`), bukan `forms.mashita` (`わかりました`).
- `持っています` / `知っています` dibaca sebagai bentuk ます biasa karena diakhiri `ます`, sehingga menghasilkan kamus palsu seperti `持ってう`.
- Infleksi adjektiva (`くない`, `かった`, `な`, `だった`, …) tidak punya aturan reverse sama sekali.
- `〜なかった`, `〜ません`, dan `〜ませんでした` juga ternyata salah cocok dengan tabel `forms`.

### Yang berubah

- `detectForm.js`: menambah label untuk `mashita`, `masen`, `masendeshita`, `nakatta`, `teiru`/`teita`, dan infleksi adjektiva. Logika deteksi lama tidak diubah.
- `reverse.js`: setiap kandidat sekarang boleh membawa kunci `form` sendiri. Polite ます (`ました`/`ません`/`ませんでした`), `なかった`, dan `ている`/`ていた` (termasuk `でいる`, bentuk sopan `ています`/`ていました`) punya kandidat terarah.
- `reverseAdjective.js` (baru): menghasilkan kandidat kamus adjektiva dari akhiran `くない`, `くなかった`, `かった`, `くて`, `くなくて`, `な`, `だった`, `じゃない`, `じゃなかった`, `でした`. Kandidat yang salah tetap ditolak oleh lookup Jisho.
- `validate.js`: `matchesInput` memakai pemetaan form → kunci tabel `forms`; bentuk `ている` diturunkan dari `forms.te`. Input kanji memakai jalur kanji lebih dulu, dengan jalur hira hanya sebagai fallback bila jalur pertama tidak menemukan kata (mencegah kandidat tambahan seperti `もう` / `漏る` pada `持っています`).
- `InputSection.svelte`: hint dan contoh diperbarui (`分かりました`, `持っています`, `高くない`, `便利な`).

### Pengujian

- `npm test`: 138/138 lolos (15 test baru: polite ます, progressive, dan infleksi adjektiva). `npm run build` lolos.
- Probe Jisho sungguhan di browser: 35/35 kata lolos, termasuk 6 kata yang sebelumnya gagal dan seluruh turunannya (`分かりませんでした`, `たかくなかった`, `便利じゃない`, `死んでいます`, `勉強しています`, dll).
- UI `#ubah-kata` diverifikasi di headless Chrome: label input menampilkan "Bentuk ました", "Bentuk ています", "Bentuk くない (adjektiva-i)", "Bentuk な (adjektiva-na)"; tabel hasil dan romaji tampil normal tanpa overflow.

### Catatan

Kamus backend sengaja tidak diubah pada tahap ini. Fallback kamus lokal / dataset JMdict masih terbuka sebagai tahap berikutnya bila masih ada kata yang tidak ditemukan.

### Lanjutan: suru-noun (`shitsumon` / `しつもん` / `質問`)

User melaporkan `shitsumon` masih "kata tidak ada di kamus". Penelusuran menunjukkan `/api/lookup?q=しつもん` dan `?q=質問` keduanya **200** (Jisho: 質問, N5, `Noun` + `Suru verb`); langsung ke Jisho juga 200. Yang gagal adalah klasifikasi: karena ada POS `Suru verb`, kata dibaca sebagai `しつもんする`, lalu `matchesInput` menolak input polos `しつもん` yang tidak mengandung `する`.

Perbaikannya:

- `classify.js`: `preferNoun` membuat suru-noun dibaca sebagai kata benda bila diperlukan.
- `validate.js`: suru-noun bentuk kamus kini menghasilkan dua kandidat — kata benda dulu, lalu `〜する`. Jika lookup hira `〜する` tidak ada, nama kanji diambil dari lookup noun lalu dipakai sebagai `漢字する` (Jisho tidak konsisten: `しつもんする` 200, tetapi `そうじする` 404 sedangkan `掃除する` 200).
- `reverse.js`: akhiran hira `〜じ` (`そうじ`) kini dikenali sebagai calon suru-noun, dan `〜し` pada bentuk ます juga menghasilkan kandidat `noun + する` (Jisho yang memutuskan mana yang benar, sehingga `はなします` tetap `はなす`).
- `validate.test.js`: 3 test baru: pasangan noun/verb, infleksi `しつもんします`/`して`/`しない`, dan regresi `はなします`.

Verifikasi akhir: `npm test` **141/141**, `npm run build` lolos, probe Jisho **35/35** (termasuk `しつもん`, `質問`, `べんきょう`, `勉強`, `運動`, `掃除`, `そうじして`, dan `はなします`), dan UI `#ubah-kata` menampilkan dua tab **Noun** + **Irregular** untuk `shitsumon`/`しつもん`/`質問` tanpa error. Backend/kamus tetap tidak diubah.

## Update 23 November 2026 — Bab: Minna 1 & Minna 2

### Yang berubah

- Menu **Bab** diganti menjadi **Kotoba** pada navigasi atas/bawah, judul halaman daftar, statistik, dan empty state. Route tetap `#bab`; tombol "Tambah Bab" dan field API tidak berubah.
- Halaman daftar Bab sekarang punya tab **Minna 1** dan **Minna 2** di bagian atas.
- Pengelompokan memakai nomor pada nama bab: **1–25 → Minna 1**, **26–50 → Minna 2**. ID bab tidak dipakai karena data lama tidak selalu urut (mis. `id 14` bernama "Bab 13").
- Tab menampilkan jumlah bab di masing-masing grup; statistik bab/kata/audio di header mengikuti tab aktif.
- Tab awal adalah **Minna 1** dan pilihan terakhir disimpan di `localStorage` (`bab-minna`), jadi tetap tersimpan saat pindah halaman.
- Sortir dan mode tampilan (card/list) tetap berlaku di dalam tab aktif.
- Empty state khusus untuk Minna 2: menjelaskan bahwa bab memakai nomor 26–50 dan menyediakan tombol Tambah Bab untuk admin.

### Teknis

- Helper baru `frontend/src/lib/bab-group.js`: parsing nomor bab, penentuan grup, filter, hitungan per grup, dan load/save preferensi tab.
- `frontend/src/routes/BabList.svelte` memakai helper tersebut untuk membatasi daftar sebelum di-sort dan dirender; tidak ada perubahan backend maupun API.
- Test unit baru `frontend/src/lib/bab-group.test.js` (3 kasus) mencakup parsing nama, pengelompokan, dan kekebalan terhadap ID yang tidak urut.

### Pengujian

- `npm run build` lolos; `npm test` 123/123 lolos (termasuk 3 test baru).
- Headless Chrome pada lebar 375, 768, dan 1280 px: tab default Minna 1 menampilkan 25 bab / 1365 kata / 1365 audio; setelah pindah ke Minna 2 menampilkan empty state dan 0 bab; pilihan tab bertahan setelah reload; tidak ada overflow horizontal; tidak ada error console.

## Update 27 November 2026 — Admin mode & persistensi tampilan

### Masalah

- Trigger admin mode dulunya tap 2× ikon theme. Karena tombol yang sama juga mengganti tema, tap pertama mengubah tema dan sering mengganggu deteksi tap kedua.
- Setelah login admin, aplikasi selalu memaksa hash ke `#settings` walaupun admin dipicu dari halaman lain (mis. `#ubah-kata`).
- `handleThemeTap` juga memanggil `window.location.reload()` saat logout, yang ikut menghapus state halaman.
- Saat HP sleep lalu dibuka lagi (dan sesekali di desktop), halaman kembali ke awal: input Perubahan Kata hilang dan Kanji Lesson kembali ke “Semua Lesson”.

### Yang berubah

- `App.svelte`: trigger admin dipindah ke logo **KaHaDe.JP**. Tap 2× logo membuka dialog password bila belum admin, dan mengeluarkan mode admin bila sudah admin. Tombol theme sekarang murni mengganti terang/gelap.
- Navigasi home dari logo tetap ada, tetapi ditunda ~400 ms supaya tap kedua sempat terdeteksi; tap ganda tidak pernah memindahkan halaman.
- `handleAdminLogin` tidak lagi mengubah hash/route — halaman tempat user mentrigger admin tetap dipertahankan. Nav atas/bawah dan kontrol admin mengikuti `auth.isAdmin` secara reaktif, tanpa reload.
- Helper baru `frontend/src/lib/ui-state.js`: baca/tulis JSON di `localStorage` dengan namespace `kahade:ui:` dan fallback aman bila storage tidak tersedia.
- `UbahKata.svelte`: input, tab kandidat aktif, pin, dan grup yang dibuka disimpan. Saat halaman dipasang ulang, input lama otomatis dianalisis lagi tanpa scroll paksa atau toast error.
- `Kanji.svelte` + `kanji-lesson-store.svelte.js` + `KanjiLessonPanel.svelte`: tab Kanji, lesson terpilih, query, dan halaman disimpan. Reset ke halaman 1 hanya terjadi saat lesson/query benar-benar berubah, bukan saat restore pertama.

### Pengujian

- `npm run build` lolos; `npm test` **144/144** (3 test baru untuk `ui-state`).
- Headless Chrome desktop: tap 2× logo membuka dialog di `#ubah-kata`; setelah password diterima hash tetap `#ubah-kata` dan menu Settings muncul; tombol theme mengubah `dark` tanpa pindah halaman; tap 2× logo lagi mengeluarkan admin tanpa reload; tap tunggal logo tetap ke `#dashboard`.
- Setelah refresh: input `しつもん` + hasil Noun/Irregular kembali; lesson Kanji `20` dan tab “Kanji Lesson” kembali.
- Headless Chrome 375 px: dialog admin terbuka, hash tetap `#ubah-kata`, menu Settings muncul di navigasi bawah, tanpa overflow horizontal.

## Update 28 November 2026 — Perubahan Kata: bentuk turunan diperluas

### Masalah

User melaporkan bank kata masih terasa kurang. Probe 57 kata di `analyzeWord` menunjukkan **37 lolos / 20 gagal**: seluruh kegagalan adalah bentuk turunan yang belum punya jalur reverse (`たべたい`, `たべたら`, `たべれば`, `たべさせる`, `たべろ`, `たべよう`, `たべなさい`, `たべないで`, `たべなくて`, `たべちゃった`, `たべながら`, `たべたり`, `たかそう`, `たかすぎる`, `行ったら`, `行けば`, `行かせる`, `来させる`, `勉強したい`, `勉強したら`). Karena tidak dikenali, kata jatuh ke jalur kamus polos dan Jisho menerima entri yang kebetulan sama tulisannya: `行きたい` → 生き体, `行ける` → 生ける, `たべられる` → 食べられる.

### Yang berubah

- `reverse.js`: rule reverse baru untuk `たい`, `たら`, `たり`, `ば`, potensial/pasif (`られる`, `できる`, a-dan+`れる`), kausatif (`させる`), kausatif-pasif (`させられる`), volitional (`よう` / o-dan+`う`), imperatif (`ろ`, `しろ`, `こい`), `なさい`, `ないで`, `なくて`, `ながら`, contraction `ちゃった`/`じゃった`, `そう`, dan `すぎる`.
- Stem turunan memakai ulang jalur `ます` yang sudah teruji (`たべたい` → `たべます` → `たべる`; `べんきょうしよう` → `べんきょうします` → `べんきょうする`), jadi aturan godan/ichidan/suru tidak diduplikasi.
- `conjugate.js`: tabel `forms` setiap verba kini punya `nasai`, `nagara`, `sugiru`, `tari`, dan `chatta` supaya `matchesInput` bisa membandingkan dengan tulisan asli pengguna.
- `reverseAdjective.js`: kandidat `そう` dan `すぎる` untuk adjektiva-i/na ditambahkan, termasuk `よさそう`.
- `validate.js`: fallback kamus polos **hanya** dipakai bila semua kandidat turunan gagal. Ini yang mencegah `いける` / `いきたい` / `たべられる` jatuh ke entri Jisho yang salah. `FORM_KEYS` dan `matchesInput` diperluas untuk kunci bentuk baru.
- `detectForm.js`: label untuk 19 bentuk baru (mis. "Bentuk たい", "Bentuk kausatif", "Bentuk potensial") agar UI menampilkan form yang benar.
- `normalize.js`: override baca untuk `来させる` → `こさせる`, `来させられる` → `こさせられる`, `来られる` → `こられる` (kuromoji salah membaca sebagai `きた-`).
- Regresi sengaja dijaga: `かえる` tetap tiga kandidat (潜在 rule `え` tidak dipakai agar tidak berubah jadi 買う), `たべる` tetap kata kamus, dan `はなします` tetap `はなす`.

### Pengujian

- `npm test` **174/174** (33 test baru di `reverse.test.js` dan 2 di `validate.test.js`), `npm run build` lolos.
- Probe browser sungguhan: **57/57** lolos (dulu 37/57). `行きたい`, `行ける`, dan `たべられる` kini masing-masing menjadi `行く`, `行く`, dan `たべる` dengan label bentuk yang tepat.
- UI `#ubah-kata` di headless Chrome: `たべたい` → **たべる / Bentuk たい**, `たべさせる` → **Bentuk kausatif**, `たかそう` → **たかい / Bentuk そう**, `行ける` → **いく / Bentuk potensial**, `来させる` → **くる / Bentuk kausatif**. Nol error console.
- Backend, kamus, dan JMdict fallback masih sengaja tidak disentuh.

## Update 7 Desember 2026 — Visual editorial, audio, dan push

### Yang berubah

- Tema visual editorial: heading **Georgia**, body **Cantarell**, label/romaji/angka **Roboto Mono**, data Jepang **Noto Sans JP**, art kanji **Noto Serif JP**. Tema **Sage** ditambahkan sebagai opsi; default tetap **orange**.
- Dashboard dirombak mengikuti referensi `astra.philiaspace.my.id`: hero `✧`, kartu menu 3:4, statistik dan daftar bab bergaya editorial.
- Halaman `#audio` baru: stage pemutar, cover vertikal, playlist Bab/Kanji, pilihan grup, shuffle/repeat/speed, dan tetap sinkron dengan Mini Player.
- Generate modal menampilkan progres nyata, mempertahankan hitungan akhir, auto-close hanya saat sukses, dan mendaftar kotoba yang gagal.
- Permukaan modal diratakan; tabel, form, dan matriks memakai tipografi mono untuk data.
- Tab **Minna 1 / Minna 2** ditambahkan di halaman Kotoba, dan tab **Kanji Lesson** jadi pilihan awal dengan tabel kartu di mobile.

### Commit

| Commit | Isi |
|--------|-----|
| `830cb77` | Perluas reverse engine Perubahan Kata + docs |
| `0ebfbe3` | Halaman audio, store playlist, dan perbaikan GenerateModal |
| `888ecb3` | Visual editorial, font baru, dan tema Sage |
| `2ab2414` | Tab Minna 1 / Minna 2 di halaman Kotoba |
| `01c1e88` | Default tab Kanji Lesson + tabel mobile |
| `bcbe92b` | Access log realtime via `POST /api/visit` |

### Pengujian

- `npm test` **174/174** dan `npm run build` lolos.
- `go test ./...` lolos untuk access log.
- Headless Chrome `#audio`: 33 grup / 69 track, tanpa error console atau overflow horizontal (1440px dan 500px).
- Generate sukses auto-close ~1,85 detik; simulasi gagal tetap terbuka dan menampilkan `逃げます / Melarikan diri / Gagal uji coba (simulasi).`

## Status Roadmap

| # | Modul | Bab | Status | Hasil utama |
|---|-------|-----|--------|-------------|
| 1 | ます ⇄ 辞書形 | 9 & 14 | Aktif | Bolak-balik bentuk kamus ↔ ます (arah terdeteksi otomatis) |
| 2 | Adjektiva-i | 8 & 12 | Aktif | くて / かった / くない / く / ければ / そう / すぎる |
| 3 | Adjektiva-na | 8 & 12 | Aktif | で / だった / じゃない / な / に / なら / そう / すぎる |
| 4 | ます → て | 14 | Aktif | て形 + variasi sopan |
| 5 | ます → ない | 17 | Aktif | ない形 + variasi sopan |
| 6 | ます → た | 19 | Aktif | た形 (lampau biasa) |
| 7 | ます → 条件形 (~たら) | 25 | Aktif | たら / なかったら |
| 8 | ます → 可能形 | 27 | Aktif | 可能形 (bisa melakukan) |
| 9 | ます → 意向形 | 31 | Aktif | 意向形 (mari / akan) |
| 10 | ます → 命令形 | 33 | Aktif | 命令形 |
| 11 | ます → 条件形 (~えば) | 35 | Aktif | えば / なければ |
| 12 | ます → 受身形 | 37 | Aktif | 受身形 (pasif) + negatif/lampau/sopan |
| 13 | ます → 使役形 | 48 | Aktif | 使役形 (menyuruh) + bentuk singkat Godan |
| 14 | ます → 使役受身形 | 48 | Aktif | 使役受身 (disuruh) + bentuk singkat Godan |
| 15 | ます → 敬語 | 49–50 | Aktif | Sonkeigo, kenjougo, dan permintaan hormat |

## Yang Dikerjakan

### 1. Mesin konjugasi bersama

Daripada menulis analyzer baru untuk setiap modul, konjugasi verba disatukan di `src/lib/conjugation/`:

- `masuBase.js` — membaca input (romaji/hiragana/katakana/kanji), menentukan stem ます dan golongan verba (Godan / Ichidan / Irregular), termasuk pengecualian seperti 帰る, 入る, 走る, 切る, 知る.
- `verbForms.js` — tabel bentuk lengkap untuk semua modul (termasuk ある dan verba する), ditambah pasangan sonkeigo/kenjougo tidak beraturan.
- `verbBuild.js` — menyusun hasil akhir: bentuk utama, daftar bentuk, pola umum, catatan, dan arti per bentuk.
- `verbModulesA.js` / `verbModulesB.js` — metadata dan materi penjelasan tiap modul (dipisah agar tiap file tetap di bawah batas ukuran).
- `keigo.js` — tabel pasangan sonkeigo/kenjougo khusus (行く, 来る, いる, 食べる, 飲む, 見る, 言う, 聞く, 会う, 知る, 思う, 読む, もらう, する, ある).
- `validateVerbModule.js` — validasi ke kamus backend + deteksi kata benda + する.

Karena satu mesin dipakai bersama, perbaikan aturan otomatis berlaku untuk semua modul verba.

### 2. Modul verba baru (10 modul)

`masu-ta`, `masu-tara`, `masu-kanou`, `masu-ishou`, `masu-meirei`, `masu-eba`, `masu-ukemi`, `masu-shieki`, `masu-shiekiukemi`, dan `masu-keigo`.

Setiap modul menampilkan:

- bentuk utama (di-highlight),
- bentuk negatif, lampau, dan sopan bila relevan,
- arti Indonesia per bentuk (mis. `のませられる` → “disuruh minum”),
- pola umum dan catatan aturan,
- label golongan verba dan penanda pengecualian.

### 3. Modul kamus dua arah

`masu-jisho` memakai `dictionaryVerb.js` + `jisho.js`:

- Input berakhiran ます → bentuk kamus.
- Input bentuk kamus → bentuk ます.
- Arah ditentukan dari akhiran input, bukan dari tebakan pengguna.
- Klasifikasi Godan/Ichidan untuk arah kamus → ます memakai `partsOfSpeech` dari backend, sehingga 帰る dan 変える tidak tertukar.

### 4. Modul adjektiva

`adjectives.js`, `validateAdjective.js`, dan `adjectiveModules.js` menangani:

- Adjektiva-i: くない, かった, くなかった, くて, く, ければ, そう, すぎる.
- Adjektiva-na: じゃない, だった, じゃなかった, で, な, に, なら, そう, すぎる.
- いい / かっこいい memakai stem よ- (よくない, よかった, かっこよさそう), sedangkan かわいい tetap teratur.
- Input `だ` / `です` pada adjektiva-na boleh disertakan atau tidak.
- Validasi kelas kata memakai backend (`I-adjective`, `Na-adjective`), dengan pengecualian eksplisit seperti 大変 yang di kamus ditandai adverb.

### 5. Arti per bentuk dan koreksi arti menyesatkan

- `fixVerbMeaning` menyatukan koreksi arti untuk ある, くる/来る, dan いる/居る.
- Override adjektiva: 元気 → sehat, 静か → tenang, 便利 → praktis, 好き → suka, 嫌い → benci, 下手 → lemah, 大丈夫 → baik-baik saja, 大変 → berat, いい → bagus, かっこいい → keren, かわいい → lucu.
- Hanya arti pertama/utama kamus yang ditampilkan, sesuai permintaan.
- Glos pasif memakai fallback “bentuk pasif dari …” agar tidak menghasilkan kalimat aneh seperti “mengalami ada”.

### 6. UI

- `VerbFormExplanation.svelte` — kartu penjelasan generik (collapsible) untuk modul baru.
- `VerbFormResult.svelte` — kartu hasil generik: input → hasil, arti utama, kelas kata, penjelasan, daftar bentuk lengkap, pola umum, catatan.
- `ubahKataModules.js` — satu registry untuk ke-15 modul; `UbahKataDetail.svelte` tinggal memanggil registry.
- `UbahKata.svelte` — semua kartu roadmap berstatus **Aktif**.
- `App.svelte` — semua ID modul terdaftar di `UB_KATA_SUBS`.
- Navigasi antar modul memakai key per sub-route sehingga hasil modul sebelumnya tidak tertinggal.
- **Splash screen pembuka** di `index.html`: logo + animasi bar singkat yang memudar setelah aplikasi siap (menghormati `prefers-reduced-motion`).
- **Tabel subab mengikuti baris yang sedang diputar.** Saat Play All berjalan, tabel otomatis menggulir agar baris aktif tetap terlihat. Hanya area tabel yang bergulir (bukan halaman), posisi sticky header diperhitungkan, dan animasi dimatikan bila `prefers-reduced-motion` aktif. Helper-nya ada di `frontend/src/lib/scroll-active-row.js`.
- **Dashboard dibuat transparan soal total.** Angka memakai pemisah ribuan (mis. 1.169), persentase audio tidak lagi dibulatkan menjadi 100% saat masih ada audio yang kurang (mis. 99,8%), dan ada panel **Rincian 20 bab** berisi jumlah kata/audio per bab. Total dashboard memang penjumlahan seluruh bab; datanya sudah dicocokkan dengan isi database (20 bab, 1.169 kata, 1.167 audio).
- **Tulisan “Lewati ke konten” tidak lagi berkedip saat reload.** Penyebabnya adalah tautan skip-to-content tampil tanpa gaya sebelum Tailwind dimuat. Sekarang gayanya ditulis inline di `index.html` sehingga tetap tersembunyi, dan hanya muncul saat difokuskan dengan keyboard.

### 7. Kanji dan backend

- Menu Kanji dirapikan: dropdown bab, tabel kosakata, dan modal `KanjiWordModal.svelte`.
- Bug query kamus di backend diperbaiki dengan `strings.Clone` (`backend/internal/services/dictionary.go`), lalu backend dijalankan ulang.
- `あります` yang tidak ditemukan langsung di kamus dipetakan ke `ある`.
- `いい` yang di kamus terbaca sebagai entri lain dinormalkan ke pencarian `よい`.

### 8. Perbaikan bug yang ditemukan saat pengujian

- `べんきょうします` (dan kata benda + する lain) kini dikenali sebagai verba irregular, bukan Godan.
- `あります` → ない dan bentuk sopan negatifnya benar.
- Bentuk turunan yang sebelumnya salah dibentuk: `ukemiPast`, `shiekiPast`, `shiekiukemiPast`, `ishouPolite`, dan permintaan hormat (`召し上がってください`, `いらっしゃってください`, `ご覧になってください`).
- `conjugateAll` menormalkan `inputHira` → `hira` dan membangun ulang bentuk ます untuk input bentuk kamus.
- Bentuk pendek kausatif hanya ditampilkan untuk verba Godan (tidak lagi muncul kosong untuk Ichidan).
- Key duplikat pada daftar pola diperbaiki agar tidak memicu error render.

## Pengujian

### Uji matriks konjugasi

Mencakup verba Godan, Ichidan, irregular, kata benda + する, dan adjektiva:

- て形: はなして, のんで, かって, まって, しんで, あそんで, よんで, かえって, いって, して, べんきょうして.
- た形, たら, 可能, 意向, 命令, えば, 受身, 使役, 使役受身, keigo.
- Penolakan input yang salah (mis. bentuk kamus pada modul ます).
- Adjektiva: たかい, いい, かっこいい, かわいい, げんき, きれい, しずか.
- Hasil: **0 kegagalan**.

### Uji UI end-to-end (headless Chrome)

- 28 kasus sukses lintas 15 modul: `たべる`, `食べます`, `帰る`, `変える`, `たかい`, `いい`, `高い`, `げんき`, `元気だ`, `きれい`, `あります`, `行きます`, `勉強します`, `飲みます`, dan bentuk utama tiap modul.
- 5 kasus penolakan: `あああ`, `きれい` di modul adjektiva-i, `食べる` di adjektiva-na, `たべる` di ます→た, `たかくない` (sudah terkonjugasi).
- Roadmap: 15 kartu, 15 “Aktif”, 0 “Segera”.
- Halaman Kanji: dropdown 16 pilihan, tabel 100 baris.
- Hasil: **0 kegagalan, 0 error console**.

### Build dan deployment

- `npm run build` berhasil.
- `https://defog-shrank-suffix.ngrok-free.dev` merespons 200 untuk aplikasi.
- `/api/lookup?q=食べる` lewat ngrok mengembalikan `{"success":true,...}`.

## Batasan yang Masih Ada

Hal-hal berikut bukan bug yang menghalangi, tetapi perlu diketahui:

1. **Terjemahan otomatis.** Arti diambil dari definisi pertama kamus, lalu diterjemahkan otomatis. Beberapa hasil masih kaku atau kurang natural (mis. 面白い → “menarik”, かわいい → “lucu”). Daftar override manual menutup kata-kata yang paling sering salah, tetapi kata baru akan memakai hasil kamus apa adanya.
2. **Glos bentuk turunan bersifat formula.** Pasif dan kausatif memakai pola “bentuk pasif dari X”, “menyuruh X”, “disuruh X”, tanpa pelaku (に/によって) atau konteks kalimat. Ini disengaja agar tidak menebak, tetapi belum menghasilkan kalimat Indonesia yang sepenuhnya natural.
3. **Ambiguitas kana.** Input kana seperti `かえる` bisa berarti 帰る / 変える / 蛙. Aplikasi memilih entri kamus yang cocok dan menandai `Kana ambigu` bila perlu, tetapi belum ada dialog pemilihan arti. Untuk hasil pasti, masukkan kanji.
4. **Verba -iru / -eru yang jarang.** Penentuan Godan vs Ichidan memakai aturan lokal + daftar pengecualian + `partsOfSpeech` backend. Verba langka di luar daftar bisa salah golongan; validasi kamus tetap mencegah kata yang tidak ada.
5. **Keigo disederhanakan.** Pasangan tidak beraturan hanya untuk verba umum. Verba lain memakai pola お + stem + になる / する, yang tidak selalu tepat untuk semua konteks honorifik.
6. **`あります`.** Bentuk pasifnya (`あられる`) sangat jarang dipakai dalam bahasa Jepang nyata; ditampilkan sebagai bentuk mekanis dengan glos “bentuk pasif dari ada”.
7. **Adjektiva.** Beberapa adjektiva-na ditandai kamus sebagai adverb/noun (mis. 大変); saat ini ditangani lewat daftar pengecualian. Adjektiva lain dengan tag serupa bisa ikut ditolak bila tidak ada di daftar.
8. **Belum ada riwayat 50 entri.** State halaman terakhir (input, tab, lesson, halaman) kini disimpan di `localStorage`, tetapi daftar riwayat analisis belum ada.

## Saran Pengembangan Berikutnya

Prioritas tinggi:

1. **Dialog disambiguasi kana** untuk input seperti `かえる`, `きる`, `いる` — tampilkan 2–3 kandidat kanji beserta artinya, lalu pengguna memilih.
2. **Tes otomatis di repo** (Vitest/Playwright) untuk matriks konjugasi dan alur UI, agar regresi tidak hanya dicek manual.
3. **Perbaiki template glos** pasif/kausatif dengan pelaku opsional, mis. “dipukul (oleh …)”, dan sediakan kamus frasa Indonesia yang lebih natural.

Prioritas menengah:

4. **Modul tambahan** yang sering diminta: bentuk `～たい`, `～ながら`, `～たり`, `～ている` (aspek), imperatif negatif `～な`, serta pasangan verba transitif/intransitif.
5. **Riwayat analisis** (localStorage, 50 entri) + tombol hapus riwayat.
6. **Latihan/kuis** per bab: tampilkan bentuk ます, pengguna mengetik bentuk target, lalu dinilai otomatis.
7. **TTS per bentuk**: tombol audio pada setiap kartu bentuk (backend TTS sudah tersedia).

Prioritas rendah:

8. Label bentuk dalam bahasa Indonesia sepenuhnya (sekarang masih campur istilah Jepang seperti Sonkeigo/Kenjougo, yang sengaja dipertahankan karena dipakai di buku Minna no Nihongo).
9. Mode gelap/terang dan aksesibilitas keyboard untuk kartu hasil (sebagian sudah berjalan; perlu audit menyeluruh).
10. Dukungan input kalimat penuh (bukan hanya satu kata) dengan pemilihan token.

## Cara Menjalankan

Backend:

```bash
export PATH="$HOME/.local/go/bin:$PATH"
cd backend
go run .
```

Frontend:

```bash
cd frontend
npm install
npm run dev -- --host
```

Build produksi:

```bash
cd frontend
npm run build
```

Deploy ngrok (setelah Vite berjalan di port 5173):

```bash
ngrok http 5173
```

## File Penting

| File | Fungsi |
|------|--------|
| `frontend/src/lib/ubahKataModules.js` | Registry 15 modul + validator |
| `frontend/src/routes/UbahKataDetail.svelte` | Halaman detail modul (generik) |
| `frontend/src/routes/UbahKata.svelte` | Daftar roadmap |
| `frontend/src/lib/conjugation/masuBase.js` | Analisis input & golongan verba |
| `frontend/src/lib/conjugation/verbForms.js` | Tabel konjugasi & glos |
| `frontend/src/lib/conjugation/verbBuild.js` | Penyusunan hasil per modul |
| `frontend/src/lib/conjugation/verbModulesA.js` | Materi modul verba baru 1–6 |
| `frontend/src/lib/conjugation/verbModulesB.js` | Materi modul verba baru 7–11 |
| `frontend/src/lib/conjugation/keigo.js` | Pasangan sonkeigo/kenjougo |
| `frontend/src/lib/conjugation/dictionaryVerb.js` + `jisho.js` | Modul kamus dua arah |
| `frontend/src/lib/conjugation/adjectives.js` | Konjugasi adjektiva |
| `frontend/src/lib/conjugation/validateAdjective.js` | Validasi kelas kata adjektiva |
| `frontend/src/components/ubah-kata/VerbFormExplanation.svelte` | Penjelasan generik |
| `frontend/src/components/ubah-kata/VerbFormResult.svelte` | Hasil generik |
| `frontend/src/routes/Kanji.svelte` | Host tab **Kanji dari Bab** & **Kanji Lesson** |
| `frontend/src/components/kanji/KanjiBabPanel.svelte` | Panel rekap kanji dari kosakata bab |
| `frontend/src/components/kanji/KanjiLessonPanel.svelte` | Panel bank kanji lesson (CRUD + import + audio) |
| `frontend/src/components/kanji/KanjiFlashcards.svelte` | Flashcard otomatis untuk kedua sub-menu |
| `frontend/src/lib/kanji-audio-generation.svelte.js` | State & progres generate audio kanji lesson |
| `backend/internal/handlers/kanji_lesson.go` | Endpoint `/api/kanji-lessons` |
| `backend/internal/services/kanji_audio.go` | Generate & sajikan audio kanji lesson |
| `backend/internal/services/kanji_audio_merge.go` | Gabung audio siap per lesson |
| `backend/internal/db/migration/0002_kanji_lesson.sql` | Skema tabel `kanji_lesson` |
| `backend/internal/db/migration/0004_kanji_audio.sql` | Kolom & index audio kanji lesson |
| `backend/internal/services/dictionary.go` | Perbaikan query kamus (`strings.Clone`) |
