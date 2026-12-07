# PERUBAHAN_KATA_V2.MD — Spesifikasi Menu Perubahan Kata (Rewrite)

Dokumen ini adalah spesifikasi final untuk menu **Perubahan Kata**
versi baru di KaHaDe JP. Ini adalah **rewrite total** dari sistem
15 modul lama (`ubah_kata.md`).

Referensi:
- app.md         → spesifikasi UI/UX utama
- tech-stack.md  → tech stack & library
- rules.md       → aturan kerja agent
- push.md        → aturan commit/push
- ui3.md         → design system (Pastel Neo-Brutalism)
- ubah_kata.md   → LEGACY (v1, 15 modul) — di-hide, jangan dihapus

Prioritas konflik: app.md > perubahan_kata_v2.md > ui3.md > tech-stack.md

============================================================
1. TUJUAN
============================================================

Membangun sistem konjugasi Jepang yang:
- Menerima **satu input** (bentuk apapun).
- Otomatis mendeteksi kelas kata & golongan verba.
- Menampilkan **semua bentuk konjugasi** dalam 2-3 tabel.
- Bisa dikembangkan tanpa ubah struktur utama.

Pengguna tidak perlu memilih modul dulu. Input sekali → semua
bentuk keluar.

Target coverage v2.0: **Minna no Nihongo Shokyuu I Bab 1–20**.

============================================================
2. ALUR KERJA
============================================================

1. User input kata (kamus/masu/te/ta/nai — Fase 1).
2. Sistem normalisasi input (romaji→hira, katakana→hira,
   kanji→reading via kuromoji).
3. Sistem deteksi **bentuk input** (kamus? masu? te? ta? nai?).
4. Sistem **reverse** ke bentuk kamus.
5. Sistem cek ke Jisho API (`/api/lookup`) untuk:
   - Validasi kata ada di kamus
   - Ambil `partsOfSpeech` (Godan/Ichidan/Irregular/Adjective/Noun)
   - Ambil arti (Inggris → translate Indonesia)
6. Kalau **ambigu** (mis. `かえる` = 帰る/変える/蛙):
   tampilkan tab di atas hasil, default = yang paling common.
7. Engine konjugasi (lokal) generate **semua bentuk** dari kamus.
8. Render 3 tabel:
   - Tabel 1: Sopan + Biasa (always open)
   - Tabel 2: Pinned forms (open kalau ada yang di-pin)
   - Tabel 3: Sisa pola (collapsed per grup)

============================================================
3. SUMBER DATA — JISHO API
============================================================

Jisho API **hanya sebagai sumber info dasar**, BUKAN mesin
konjugasi. Konjugasi = engine lokal.

Endpoint: `GET https://jisho.org/api/v1/search/words?keyword={q}`
(dipanggil via backend Go proxy `GET /api/lookup?q=`, karena
Jisho tidak punya CORS).

Field yang dipakai:
- `japanese[].word` → kanji
- `japanese[].reading` → hiragana
- `senses[].english_definitions` → arti (Inggris)
- `senses[].parts_of_speech` → kelas kata & golongan verba
- `jlpt` → level

Tidak ada API konjugasi eksternal. Engine lokal wajib.

============================================================
4. KLASIFIKASI KATA
============================================================

Empat kelas:
1. **Meishi** (kata benda)
2. **I-keiyoushi** (kata sifat-i) — akhiran い, kecuali きれい
3. **Na-keiyoushi** (kata sifat-na) — pakai な saat menerangkan
4. **Doushi** (kata kerja):
   - **Godan** (Grup 1)
   - **Ichidan** (Grup 2)
   - **Fukisoku** (Grup 3): する, くる

Deteksi **bukan** dari akhiran saja. Wajib:
1. Cek Jisho `parts_of_speech` (paling akurat).
2. Fallback ke exception dictionary (`masuBase.js` salvage).
3. Baru fallback ke heuristik akhiran.

Pengecualian wajib di-hardcode (dari `masuBase.js` lama):
- Godan terlihat Ichidan: 帰る, 入る, 走る, 切る, 知る,
  要る, 減る, 滑る, 蹴る, 混じる, 限る, 焦る, 握る,
  座る, 光る, 怒る, 困る, 伸びる, 浴びる, 詫びる.
- Pengecualian te-form: 行く → 行って (bukan 行いて).
- する dalam compound (べんきょうする, さんぽする, dll)
  diperlakukan sebagai **Irregular** (verba + する), bukan Godan.
- Adjektiva: いい → stem よ- (よくない, よかった).
- かっこいい → stem かっこよ-.

============================================================
5. AMBIGUITAS — TAB DI ATAS HASIL
============================================================

Kalau input ambigu (kana-only atau multi-kelas), tampilkan
**tab** di atas Tabel 1.

Format tab: **Kanji / Romaji / Golongan** (kanji besar, romaji
& golongan kecil di bawah).

Contoh untuk input `かえる`:

┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│ 帰る │ │ 変える │ │ 蛙 │
│ kaeru │ │ kaeru │ │ kaeru │
│ Godan │ │ Ichidan │ │ Noun │
└─────────────┘ └─────────────┘ └─────────────┘
↑ aktif (border tebal)
text


Aturan:
- Default tab aktif = **yang paling common** (Jisho sort,
  ambil index 0).
- Kalau kandidat > 5: **scroll horizontal**.
- Klik tab → **semua tabel berubah** ke konjugasi kandidat itu.
- Kandidat difilter: buang entri yang `word`-nya kosong
  (kana-only duplikat).

Kalau input **tidak ambigu** (mis. `食べる`), tab **tidak muncul**.

============================================================
6. REVERSE CONJUGATION — FASE 1
============================================================

Fase 1 support reverse dari **5 bentuk**:

| Bentuk Input | Contoh | Reverse ke |
|---|---|---|
| Kamus | たべる | たべる |
| Masu | たべます | たべる |
| Te | たべて | たべる |
| Ta | たべた | たべる |
| Nai | たべない | たべる |

**Tidak** support di Fase 1 (nanti di Fase 2+):
- Passive (たべられる) — ambigu dengan potential
- Causative (たべさせる)
- Conditional (たべれば)
- Volitional (たべよう)
- Imperative (たべろ)

Deteksi bentuk input:
- Akhiran ます → masu-form
- Akhiran て/で → te-form
- Akhiran た/だ → ta-form
- Akhiran ない/なかった → nai-form
- Akhiran る/う/く/ぐ/す/つ/ぬ/ぶ/む (vokal u) → kamus
- Kalau tidak match → error: "Bentuk input tidak dikenali"

Setelah deteksi bentuk, reverse ke kamus pakai aturan
kebalikan (Godan/Ichidan/Irregular + exception dictionary).

============================================================
7. FORMAT OUTPUT
============================================================

Semua hasil wajib format:

Hiragana/Katakana (Romaji)
text


Contoh:
- たべる (taberu)
- たべます (tabemasu)
- たべて (tabete)

Aturan:
- **Wapuro romaji** (toukyou, bukan tōkyō).
- **Tanpa kanji** di tampilan hasil (v2.0). Kanji = fitur nanti.
- Arti bahasa Indonesia (1 arti saja, tidak perlu tanda
  sopan/biasa — politeness sudah kelihatan dari bentuk).
- Input & output terima hira/kata/kanji/romaji.

============================================================
8. STRUKTUR TABEL HASIL
============================================================

## 8A. Tabel 1 — Sopan + Biasa (ALWAYS OPEN)

Selalu terbuka di paling atas. 8 baris:

| Kategori | Nama Bentuk | Hasil Jepang | Romaji |
|---|---|---|---|
| Sopan | Positif non-lampau | たべます | tabemasu |
| Sopan | Negatif non-lampau | たべません | tabemasen |
| Sopan | Positif lampau | たべました | tabemashita |
| Sopan | Negatif lampau | たべませんでした | tabemasen deshita |
| Biasa | Positif non-lampau | たべる | taberu |
| Biasa | Negatif non-lampau | たべない | tabenai |
| Biasa | Positif lampau | たべた | tabeta |
| Biasa | Negatif lampau | たべなかった | tabenakatta |

Bentuk disesuaikan kelas kata (verba/adjektiva-i/adjektiva-na/nomina).

## 8B. Tabel 2 — Pinned (OPEN kalau ada yang di-pin)

Tabel untuk bentuk-bentuk yang **di-pin user**.

Kolom: **Nama Bentuk | Hasil Jepang | Romaji | Arti | Keterangan**

- Default: **kosong** (tabel tidak muncul kalau belum ada pin).
- Muncul kalau user centang minimal 1 checkbox di Tabel 3.
- Baris yang di-pin **pindah** dari Tabel 3 ke Tabel 2
  (bukan duplikat).
- Unpin (uncheck) → baris kembali ke Tabel 3.

## 8C. Tabel 3 — Sisa Pola (COLLAPSED PER GRUP)

Sisa bentuk yang belum di-pin, dikelompokkan per grup,
**collapsed by default**.

Grup:
- **Bentuk Dasar**: masu-stem, te-form, nai-form, ta-form,
  nakatta-form, dictionary-form
- **Pola ~te**: ている, てください, てもいい, てはいけない,
  てから, てしまう
- **Pola ~tai**: たい, たくない, たかった, たくなかった
- **Pola ~nai**: ないでください, なければなりません,
  なくてもいい
- **Pola ~koto**: ことができる, ことがある, ことにした,
  ことにする
- **Pola ~mae/ato**: まえに, あとで
- **Pola ~ri**: たり~たりする
- **Pola ~ni**: にいく, になる
- **Lainnya**: ながら, ば, たら, なら, させる, られる, させる
  (kalau ada di pattern DB)

Kolom Tabel 3: **☐ | Nama Bentuk | Hasil Jepang | Romaji | Arti | Keterangan**

- Checkbox di kolom pertama → pin/unpin.
- Klik header grup → collapse/expand.
- Default: semua grup collapsed, kecuali "Bentuk Dasar"
  (bisa dibuka default).

## 8D. "Show First" — Pin Per Bentuk

Bukan dropdown grup, bukan radio. **Checkbox per bentuk**
langsung di baris Tabel 3.

Contoh:

▼ Grup: Pola ~te
☐ ている たべている tabeteiru sedang makan
☑ てください たべてください tabete kudasai tolong makan
☐ てもいい たべてもいい tabete mo ii boleh makan
text


Yang dicentang → pindah ke Tabel 2. Yang di-uncheck di
Tabel 2 → balik ke Tabel 3 (posisi semula).

============================================================
9. POLA SLOT — FORMAT HASIL
============================================================

Untuk pola kayak `Dictionary + こと が できる`, output
**full conjugated**, bukan template mentah.

Contoh untuk たべる:

| Nama Bentuk | Hasil Jepang | Romaji | Arti |
|---|---|---|---|
| Dictionary + ことができる | たべることができる | taberu koto ga dekiru | bisa makan |
| Dictionary + ことがある | たべることがある | taberu koto ga aru | pernah makan |
| て形 + いる | たべている | tabeteiru | sedang makan |

**Bukan:**
- ❌ `たべる + ことができる` (template mentah)
- ❌ `..... ことができる` (kosong)

Kolom "Nama Bentuk" = template (`Dictionary + ことができる`).
Kolom "Hasil Jepang" = full (`たべることができる`).
Kolom "Arti" = arti natural (`bisa makan`).

**Grammar Pattern Database** = file JSON statis di
`frontend/src/lib/conjugation/patterns.json`.

Struktur per pattern:

```json
{
  "id": "te_iru",
  "category": "verb",
  "group": "Pola ~te",
  "name": "て形 + いる",
  "base_form": "te",
  "suffix": "いる",
  "result_template": "{te_form}いる",
  "meaning": "sedang {verb}",
  "note": "menyatakan aksi sedang berlangsung",
  "reference": "Minna Bab 15",
  "level": "N5",
  "status": "available",
  "min_phase": 1
}

Field status: available / planned / deprecated.
Field min_phase: 1 (Fase 1), 2 (Fase 2), dst — untuk
feature gating.

Setiap pattern punya id unik (bagian 10 spec lama).

============================================================

    ENGINE KONJUGASI — ATURAN
    ============================================================

    Setiap kelas kata punya aturan konjugasi sendiri.

    Setiap golongan verba punya aturan konversi sendiri.

    Jangan konjugasi dari akhiran saja — wajib cek kelas kata
    dulu.

    Kata tidak beraturan (行く, する, くる, いい, かっこいい)
    punya aturan khusus.

    Bentuk yang tidak berlaku untuk kelas kata tertentu
    tidak ditampilkan (mis. たい hanya untuk verba, bukan
    adjektiva).

    Support konjugasi dari bentuk turunan (mis. te-form +
    いる) — engine harus bisa chain.

    Setiap pattern punya identitas unik (id) — tidak duplikat.

    Bisa nambah pattern baru tanpa ubah struktur engine
    (cukup edit patterns.json).

Bentuk yang tidak natural (mis. passive dari ある = あられる)
di-hide atau dikasih label ⚠ sangat jarang.

============================================================

    KOMPONEN MODULAR
    ============================================================

text

frontend/src/lib/conjugation/
├── engine/
│   ├── normalize.js       — romaji/katakana → hira, kanji → reading
│   ├── detectForm.js      — deteksi bentuk input (kamus/masu/te/ta/nai)
│   ├── reverse.js         — reverse ke bentuk kamus
│   ├── classify.js        — kelas kata & golongan verba
│   ├── conjugate.js       — engine utama (generate semua bentuk)
│   └── exceptions.js      — Godan-terlihat-Ichidan, 行く, する, いい
├── patterns.json          — grammar pattern database
├── patternsLoader.js      — load & filter patterns by kelas/phase
├── masuBase.js            — SALVAGE dari v1 (analisis golongan)
├── keigo.js               — SALVAGE dari v1 (pasangan sonkeigo/kenjougo)
├── adjectives.js          — SALVAGE dari v1 (konjugasi adjektiva-i/na)
├── validateAdjective.js   — SALVAGE dari v1
├── jisho.js               — SALVAGE dari v1 (lookup, kalau relevan)
├── validate.js            — validasi ke Jisho (`/api/lookup`)
└── index.js               — entry point

Yang dibuang (dari v1):

    verbForms.js, verbBuild.js (rewrite total)

    verbModulesA.js, verbModulesB.js (metadata modul lama)

    masuToTe.js, masuToNai.js (diganti engine baru)

    dictionaryVerb.js (rewrite, kecuali ada logic reverse yg bisa salvage)

    validateVerbModule.js (rewrite)

Yang di-hide (v1 15 modul):

    Route #ubah-kata/masu-te, #ubah-kata/masu-nai, dll
    tidak di-route di App.svelte.

    Komponen MasuTeExplanation.svelte, MasuNaiExplanation.svelte,
    dll tetap ada di repo (jangan hapus), tapi tidak di-import.

    File ubah_kata.md (v1) tetap ada sebagai referensi legacy.

============================================================

    UI COMPONENTS
    ============================================================

text

frontend/src/routes/
├── UbahKata.svelte          — halaman utama (input + hasil)
└── UbahKataDetail.svelte    — DIHIDE (v1 legacy)

frontend/src/components/ubah-kata/
├── ConjugationTabs.svelte   — tab ambiguitas
├── MainTable.svelte         — Tabel 1 (sopan+biasa)
├── PinnedTable.svelte       — Tabel 2 (pinned forms)
├── GroupedTable.svelte      — Tabel 3 (collapsed per grup)
├── GroupSection.svelte      — section collapsible per grup
├── FormRow.svelte           — baris bentuk (checkbox + data)
└── InputSection.svelte      — input + tombol analisis

State (Svelte 5 runes):
js

let input = $state('');
let result = $state(null);       // { kandidat: [...], aktif: 0,
                                 //   konjugasi: {...} }
let pinned = $state([]);         // array id bentuk yang di-pin
let loading = $state(false);
let error = $state(null);

============================================================

    DESIGN (ui3.md — Pastel Neo-Brutalism)
    ============================================================

    Tab ambiguitas: card dengan border 3px --ink,
    shadow-sm. Aktif = border tebal + BG --butter.

    Tabel 1: BG --surface, border 3px --ink, shadow-md.

    Tabel 2: BG --surface, border 3px --ink, shadow-md,
    header BG --mint (menandakan "pinned").

    Tabel 3: grup header BG --lilac (collapsed) atau
    --butter (expanded). Baris BG --surface.

    Checkbox pin: 24x24, border 2px --ink, BG --mint kalau
    checked.

    Tombol "Analisis": BG --butter, border 4px --ink,
    shadow-lg.

    Badge golongan: Godan = --sky, Ichidan = --mint,
    Irregular = --lilac, Adjective = --peach, Noun = --rose.

============================================================

    FASE IMPLEMENTASI
    ============================================================

Fase 1 (sekarang)

    Input: kamus, masu, te, ta, nai

    Reverse 5 bentuk → kamus

    Engine konjugasi: semua bentuk Bab 1–20

    Tabel 1, 2, 3 (pin per bentuk, collapse per grup)

    Tab ambiguitas

    Pattern DB JSON (minimal 25 pattern Bab 1–20)

    Testing: minimal 50 kombinasi

    Hide 15 modul lama

Fase 2 (setelah Fase 1 stabil)

    Input tambahan: passive, causative, conditional, volitional

    Pattern tambahan Bab 21–25 (Minna Shokyuu II awal)

    Riwayat analisis (localStorage, 50 entri)

    TTS per bentuk (tombol audio)

Fase 3 (nanti)

    Pattern JLPT N4–N1

    Contoh kalimat (Tatoeba)

    Export hasil (JSON / PDF)

    Kanji di output

============================================================

    TESTING (WAJIB FASE 1)
    ============================================================

Setup Vitest di frontend/.

Coverage minimal:

    Reverse detection: 5 bentuk × 3 golongan verba
    = 15 test case.

    Konjugasi per golongan: Godan, Ichidan, Irregular
    × 10 bentuk utama = 30 test case.

    Pengecualian: 行く, 帰る, する, くる, いい,
    かっこいい, ある = 7 test case.

    Adjektiva: i & na × 10 bentuk = 20 test case.

    Pattern slot: 5 pattern × 3 kelas = 15 test case.

Total: ~87 test case.

Contoh:
js

test('たべる + te_iru = たべている', () => {
  expect(conjugate('たべる', 'te_iru')).toBe('たべている');
});

test('のむ + te_form = のんで', () => {
  expect(conjugate('のむ', 'te_form')).toBe('のんで');
});

test('いく + te_form = いって (pengecualian)', () => {
  expect(conjugate('いく', 'te_form')).toBe('いって');
});

test('reverse: たべて → kamus たべる', () => {
  expect(reverseToKamus('たべて').kamus).toBe('たべる');
});

test('reverse: かえる ambigu', () => {
  expect(reverseToKamus('かえる').kandidat).toHaveLength(3);
});

Jalankan: npm test → semua harus hijau.

============================================================

    EDGE CASES
    ============================================================

Kasus	Handling
Input kosong	Disable tombol
Input > 50 karakter	Reject
Input bukan Jepang/latin	Reject
Input kata yang tidak ada di Jisho	Tampilkan toast "Kata tidak ditemukan di kamus"
Input bentuk turunan (te/ta/nai)	Reverse ke kamus dulu
Input ambigu (かえる, きる, いる)	Tampilkan tab
Input katakana	Konversi → hira, tampilkan 3 bentuk
Kuromoji gagal load	Fallback ke Jisho reading
Jisho timeout	Toast "Koneksi ke kamus gagal, coba lagi"
Compound する (べんきょうする)	Perlakuan Irregular
Passive dari ある (あられる)	Hide atau label "⚠ sangat jarang"
Pattern tidak berlaku untuk kelas	Jangan tampilkan
Pin > 10 bentuk	Warning "Pin maksimal 10" (opsional)

============================================================

    YANG BERUBAH DARI V1
    ============================================================

Aspek	V1 (15 modul)	V2 (rewrite)
Input	Pilih modul dulu	Input sekali, semua bentuk keluar
Output	1 bentuk per modul	3 tabel (sopan+biasa, pinned, sisa)
Ambiguitas	Cuma warning	Tab interaktif
Pattern DB	Hardcoded di JS	JSON statis
Reverse	Gak ada	5 bentuk (Fase 1)
Testing	Ad-hoc manual	Vitest 50+ kombinasi
Pin	Gak ada	Checkbox per bentuk
Hide	—	15 modul lama di-hide

============================================================

    CATATAN IMPLEMENTASI
    ============================================================

    Kuromoji lazy load — jangan block initial render.

    Cache Jisho di SQLite (lookup_cache) — TTL 30 hari.

    Pattern DB di-load sekali saat mount, filter
    berdasarkan kelas kata & min_phase.

    Reverse engine harus support semua golongan verba
    (Godan, Ichidan, Irregular) + exception.

    Salvage: masuBase.js dan keigo.js dari v1 jangan
    di-rewrite kalau masih relevan — cek dulu, baru hapus kalau
    logic-nya udah tergantikan.

    Hide 15 modul: hapus route di App.svelte
    (UB_KATA_SUBS dan ubahKataModules.js), tapi file
    komponen tetap ada di repo.

    Jangan hapus ubah_kata.md (v1) — jadi referensi legacy.

    Commit & push ikuti push.md. Wajib tanya user
    sebelum commit. Update tunggakan_kerja.txt tiap
    mulai/selesai task.

============================================================

    DEFINISI SELESAI (FASE 1)
    ============================================================

Fase 1 dianggap selesai kalau:

    □

    Input 5 bentuk (kamus, masu, te, ta, nai) berfungsi
    □

    Reverse ke kamus akurat untuk 3 golongan + exception
    □

    Tabel 1, 2, 3 render benar
    □

    Pin/unpin per bentuk berfungsi (pindah antar tabel)
    □

    Collapse per grup berfungsi
    □

    Tab ambiguitas berfungsi untuk かえる, きる, いる
    □

    Pattern DB minimal 25 pattern Bab 1–20
    □

    Vitest: 50+ test case hijau
    □

    15 modul lama ter-hide (gak di-route)
    □

    masuBase.js, keigo.js, adjectives.js masih dipakai
    □

    UI sesuai ui3.md (Pastel Neo-Brutalism)
    □

    Dark mode dites
    □

    Mobile (375px) dites
    □

    User konfirmasi "oke, lanjut"

============================================================
SELESAI
============================================================