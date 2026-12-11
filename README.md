# NXE SkinPost

Aplikasi NXE untuk menjelajahi katalog skin Mobile Legends dan membuat poster koleksi. Frontend dan backend dipisah agar mudah dikembangkan dan dipasang secara mandiri.

## Struktur proyek

```text
frontend/
  index.html, package.json, vite.config.ts
  src/
    App.tsx, main.tsx, index.css
    components/        komponen bersama dan UI
    features/
      catalog/         API dan data katalog
      profile/         API dan komponen profil
      poster/          layout, renderer, OCR, dan sesi poster
    hooks/             hook bersama
    lib/               utilitas lintas fitur
    pages/             halaman beranda, persiapan poster, not-found
  public/assets/       aset publik per kategori
backend/               Express API server
lib/                   Workspace packages: API client, spec, Zod, database
docs/                  Dokumentasi proyek dan referensi desain
```

## Persyaratan

- Node.js 22 atau lebih baru
- pnpm 11.25.0 (sesuai `packageManager` pada `package.json`)
- PostgreSQL untuk backend

## Setup

```bash
pnpm install
cp .env.example .env
```

Isi `DATABASE_URL` pada `.env` dengan koneksi PostgreSQL milikmu. Jangan masukkan file `.env` atau rahasia ke dalam repositori.

## Menjalankan

Alur utama katalog MLBBDex, OCR browser, persiapan poster, dan ekspor PNG berjalan di frontend. Untuk menjalankannya (port default 5173):

```bash
pnpm dev:frontend
```

Backend Express lama tetap tersedia untuk endpoint kesehatan, paket kredit, dan endpoint lookup placeholder. Backend memerlukan `DATABASE_URL` dan port default 3000:

```bash
pnpm dev:backend
```

Backend bukan syarat untuk katalog MLBBDex atau editor poster pada versi ini. Endpoint lookup belum melakukan pemeriksaan kepemilikan akun.

## Build dan pemeriksaan tipe

```bash
pnpm typecheck
pnpm build
```

Frontend menggunakan `/api` untuk permintaan API. Atur proxy `/api` pada server web/deployment agar mengarah ke backend. Variabel `BASE_PATH` dapat dipakai jika frontend dipasang di subpath.

## Keputusan OCR

OCR hanya mencari dua informasi: nama hero dan nama skin. Hasil harus cocok sebagai pasangan dengan katalog; teks lain pada screenshot tidak dipakai. OCR menghasilkan kandidat, bukan bukti kepemilikan; pengguna wajib memeriksa dan memilih sendiri skin yang benar-benar dimiliki. Kategori skin berasal dari metadata katalog, bukan hasil tebakan OCR.

## Status integrasi

- Pengecekan kepemilikan skin otomatis berdasarkan Game ID belum tersedia. Aplikasi tidak meminta Game ID, password, atau kode verifikasi.
- OCR screenshot hanya menghasilkan kandidat nama hero + nama skin. Pengguna harus mengonfirmasi sendiri karena teks pada halaman Shop tidak membuktikan kepemilikan.
- Pembelian paket kredit masih berupa UI informasi dan belum terhubung ke payment gateway.
- Halaman persiapan poster dapat membaca profil dan statistik pemain melalui API Sansekai MLBB Stalk menggunakan Game ID dan Zone ID. Data koleksi per-skin individual tetap tidak disediakan oleh endpoint stalk.

## Sumber data dan katalog skin

Halaman beranda dan persiapan poster memuat katalog dari [MLBBDex Public API](https://mlbbdex.com/id/api-doc) melalui daftar hero lalu detail setiap hero. Artwork skin diambil dari peta `images.skins` berdasarkan ID skin; path relatif diubah menjadi URL penuh. `label` dipakai sebagai kelompok/tag dan `rarity` tetap dipisahkan sebagai tingkat kelangkaan. Jika pemuatan katalog gagal, enam skin lokal hanya menjadi fallback yang ditandai jelas.

Dokumentasi API pada 9 Desember 2026 mencantumkan 133 hero. Data teks bersumber dari Mobile Legends Wiki di bawah CC BY-SA, sehingga aplikasi memberi atribusi ke [Mobile Legends Wiki](https://mobilelegends.fandom.com). Artwork dan nama skin tetap milik Moonton atau pemegang hak terkait.

## OCR dan poster

OCR memakai Tesseract.js di browser. Pencocokan hanya memeriksa nama hero dan nama skin yang berada pada baris yang sama atau berdekatan; harga, diskon, dan teks lain tidak menjadi kriteria. Hasilnya masuk daftar kandidat dalam keadaan belum dipilih.

Layout XML asli disimpan di `docs/design/poster/POSTER_SPEK_MLBB_V5_LUXURY_AMAN.xml`. `frontend/src/features/poster/layouts/legacy-xml-layout.json` berisi kanvas 1080×1920, 50 slot kulit (5 besar + 45 kecil), dan area gambar profil. Slot kosong tetap kosong. Preview dan ekspor PNG memakai `background.png`, artwork, lalu `ornamen.png` sebagai lapisan teratas. Judul, harga, kontak, dan catatan opsional dirender pada area informasi poster.

- `frontend/public/assets/poster/background.png`: latar 9:16.
- `frontend/public/assets/poster/ornamen.png`: overlay ornamen transparan 1080×1920.

Ekspor artwork eksternal bergantung pada izin CORS host gambar. Jika artwork tidak dapat dimuat atau CORS ditolak, ekspor tetap menghasilkan poster dengan placeholder untuk gambar tersebut.

## Menjalankan dan menguji

Node.js 22 atau lebih baru dan pnpm diperlukan. `pnpm dev:frontend` menjalankan UI; beberapa indikator layanan dan paket kredit masih memerlukan backend serta PostgreSQL. Fitur katalog MLBB Dex dan editor poster memerlukan jaringan browser.

Pemeriksaan statis terakhir: 99 file TypeScript/TSX berhasil ditranspilasi tanpa kesalahan sintaks; empat skenario OCR dan tiga skenario normalisasi API tiruan lulus; XML, JSON layout, aset PNG, dan arsip ZIP diperiksa. Build penuh/typecheck dan pengujian browser belum dapat dijalankan karena dependensi proyek belum terpasang di lingkungan audit. Jangan menganggap hal tersebut sebagai bukti build produksi telah lulus.

Draf poster dapat dipulihkan pada tab browser yang sama setelah halaman dimuat ulang. Screenshot yang diunggah tidak disimpan dalam draf; skin terpilih dan metadata poster disimpan di `sessionStorage`. Data tetap lokal pada sesi tab dan tidak dikirim ke server aplikasi.

### Poster template source
The poster frame geometry is sourced from the user-provided `NXE_MLBB_Poster_HTML_CSS.zip` (1080×1920). Its 50 slot positions and per-slot image crop transforms are stored in `frontend/src/features/poster/layouts/html-template-layout.json`. The supplied `ORNAMEN.png` and `BACKGROUND.png` are used as the top ornament layer and background layer.

## Sinkronisasi poster

Preview dan ekspor PNG menggunakan `frontend/src/features/poster/layouts/html-template-layout.json`, hasil ekstraksi geometri dari HTML/CSS template pengguna. Layout XML lama tetap disertakan sebagai referensi, tetapi tidak digunakan oleh ekspor poster terbaru. Aset `/assets/poster/background.png` dan `/assets/poster/ornamen.png` dipakai bersama oleh preview dan ekspor.

Ekspor PNG menggambar profil, crop gambar tiap slot berdasarkan parameter `dx`, `dy`, `width`, dan `height`, label hero/skin, lalu overlay ornamen. Build penuh dan pengujian browser masih harus dilakukan di lingkungan yang sudah memasang dependensi.


### Pemeriksaan aset terakhir (9 Desember 2026)
File unggahan `BACKGROUND.png` ternyata memiliki signature internal WebP meskipun ekstensi `.png`. Untuk mencegah kegagalan decode pada server/browser yang mengandalkan MIME `image/png`, aset tersebut dikonversi ke PNG RGB asli 1080×1920. `ORNAMEN.png` sudah PNG RGBA 1080×1920. Posisi dan transformasi gambar seluruh 50 slot dibandingkan langsung dengan 50 elemen pada HTML sumber dan cocok dalam toleransi pembulatan 0,00002%.


## Render poster (diperbarui)

Preview dan ekspor PNG kini memakai satu mesin canvas: `frontend/src/features/poster/lib/poster-render.ts`. Crop gambar memakai *cover* dengan titik fokus otomatis (tepi, saturasi, alpha) sehingga karakter tetap berada di dalam kotak, tidak lagi memakai angka dx/dy/width/height template. Gambar dimuat dengan CORS; bila host menolak, dipakai proxy gambar (wsrv.nl) agar ekspor tidak kehilangan artwork. Footer poster (kontak, judul, harga) digambar dinamis di atas `ornamen-clean.png` (ornamen tanpa teks footer). Warna bingkai yang dipilih ikut mewarnai bingkai kartu pada hasil ekspor.


## Artwork tag skin

Artwork tag lokal dari paket aset proyek disimpan di `frontend/public/assets/skin-tags/` dan dipetakan melalui `frontend/src/features/catalog/data/skin-tags.ts`. Gambar ditampilkan pada badge tag kartu katalog dan judul kelompok skin saat persiapan poster. Tag yang tidak memiliki pemetaan tetap ditampilkan sebagai teks.


## Deploy ke Vercel

Repository ini menyertakan `vercel.json` untuk deployment frontend sebagai aplikasi Vite statis dari monorepo.

1. Import repository `NewProjekBotpy/Cekskintest` di Vercel.
2. Biarkan **Root Directory** pada direktori repository (`./`), bukan `frontend`.
3. Framework Preset: Vite.
4. Install Command: `pnpm install --frozen-lockfile`.
5. Build Command: `pnpm --filter @nxe/frontend build`.
6. Output Directory: `frontend/dist`.
7. Deploy.

Konfigurasi tersebut hanya menerbitkan frontend. Backend Express dan PostgreSQL tidak ikut dijalankan sebagai bagian deployment ini. Fitur profil Sansekai memanggil endpoint publik dari browser; keberhasilannya bergantung pada ketersediaan API dan kebijakan CORS penyedia. Endpoint backend aplikasi yang menggunakan `/api` memerlukan deployment backend terpisah dan konfigurasi proxy/rewrite yang sesuai.


## Struktur repositori

Kode fitur dikelompokkan di `frontend/src/features/`: `catalog`, `profile`, dan `poster`. Entry point React, komponen bersama, hooks, dan halaman tingkat aplikasi tetap berada di direktori masing-masing. Aset browser dikelompokkan berdasarkan jenis dan domain di `frontend/public/assets/`.

Dokumentasi sumber desain berada di `docs/design/`; catatan proyek dan kebijakan kerja berada di `docs/project/`. Konfigurasi toolchain/deployment tetap di root karena dibaca langsung oleh pnpm, TypeScript, Docker, dan Vercel.
