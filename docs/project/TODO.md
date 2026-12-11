# TODO

- [ ] Profil poster sementara memakai data demo; Game ID/Server tidak menjadi sumber deteksi koleksi.
- [x] OCR disederhanakan: hanya mencocokkan pasangan nama hero + nama skin dari teks screenshot. Teks lain seperti harga, diskon, dan tombol diabaikan; kategori tidak ditebak oleh OCR.
- [x] Sumber skin poster: Sampel lokal dipakai untuk preview dan pencocokan OCR awal. Splash art dan tag skin final akan bersumber hanya dari API MLBB Dex (`https://mlbbdex.com/id/api-doc`). Belum ada backend pengecekan akun, ekspor gambar poster, atau penyimpanan server.
- [x] Website terkelola: Frontend memakai build static dan fallback untuk rute editor.
- [x] Publikasi versi awal: Checkpoint `acbfc9b6c07748f04abc38f12ec580fcb3773bc7` diterbitkan di `https://nxeskinpost-btslnhlp.manus.space`; visibilitas saat itu privat (`owner`).
- [x] Publikasi pembaruan halaman persiapan: Checkpoint `d0aeba1abcac7241725e29c3404e9e938493c5ca` diterbitkan di `https://nxeskinpost-btslnhlp.manus.space`; visibilitas tetap privat (`owner`).

- [ ] Ganti katalog contoh lokal dengan katalog MLBB Dex lengkap dan gunakan metadata katalog untuk kategori skin.
- [x] Terapkan aturan slot poster: 5 slot utama + 45 slot kecil (50 total sesuai XML); skin terpilih diurutkan ke slot dari awal, slot sisanya sengaja dibiarkan kosong tanpa gambar atau teks.
- [x] Integrasi awal katalog MLBBDex: daftar hero diambil dari `/api/v1/heroes`, detail tiap hero dibaca untuk mengambil skin, nama, artwork, dan label/rarity; katalog lokal menjadi fallback.
- [x] Hasil skin yang dikenali ditampilkan sebagai daftar teks per kelompok tag (tanpa kartu gambar); artwork hanya dipakai pada tahap poster.
- [ ] Verifikasi respons API langsung dan lakukan build/typecheck penuh (lingkungan kerja ini tidak memiliki akses jaringan/npm).
- [x] Membaca struktur XML poster: kanvas 1080×1920, area foto profil, dan 50 posisi slot skin diekstrak ke `frontend/src/features/poster/layouts/legacy-xml-layout.json`.
- [x] Menyertakan XML sumber di `docs/design/poster/` sebagai referensi tata letak.
- [ ] Rendering poster final dan ekspor PNG; aset media lokal yang dirujuk XML belum tersedia di arsip sehingga tampilan dekorasi belum dapat direkonstruksi persis.


## Aturan slot kosong (9 Desember 2026)

- Poster selalu memiliki 50 slot sesuai XML: 5 slot besar di bagian atas dan 45 slot kecil (9 kolom × 5 baris).
- Jika pengguna memilih kurang dari 50 skin, slot terisi dari urutan pertama; slot sisanya dibiarkan kosong.
- Preview tidak lagi mengisi slot kosong dengan skin demo. Profil tetap menggunakan data demo.

## Poster rendering update (9 Dec 2026)
- Poster preview now uses the source XML's 1080x1920 (9:16) canvas ratio.
- All 50 skin image slots are positioned from `frontend/src/features/poster/layouts/legacy-xml-layout.json` using each slot's own x/y/width/height.
- The five top slots retain their larger XML dimensions; the 45 lower slots retain their smaller XML dimensions. No shared CSS grid sizing is used.
- Empty slots remain transparent/empty.
- Filled slots show MLBB Dex artwork URL plus hero name and skin name.
- Profile defaults to demo values; Game ID is hidden by default.
- API normalization uses MLBB Dex hero detail data. Runtime API response and full production build still require live environment verification.


## 10. Penyempurnaan OCR dan katalog MLBBDex (9 Desember 2026)
- OCR sekarang memasangkan nama hero dan skin pada baris yang sama atau berdekatan, bukan sekadar menemukan keduanya di bagian mana pun dalam satu screenshot. Ini mengurangi pasangan keliru saat satu gambar memuat beberapa kartu skin.
- Tetap hanya memproses nama hero dan nama skin; harga, diskon, dan teks lain tidak dipakai sebagai kriteria pencocokan.
- Normalisasi katalog memisahkan rarity (rarity/tier) dari tag/seri (label/tag/series), sehingga pengelompokan daftar tidak lagi menganggap rarity sebagai tag secara otomatis.
- Tag ikut disimpan ke draf. Atribusi sumber Mobile Legends Wiki dan kepemilikan artwork Moonton/pemegang hak ditampilkan pada halaman persiapan.
- Validasi langsung API belum berhasil karena lingkungan kerja tidak memiliki akses DNS/jaringan. Typecheck juga belum dapat dijalankan karena dependensi proyek (termasuk @types/node dan vite/client) belum terpasang.

## 11. Ekspor poster PNG (9 Desember 2026)
- [x] Menambahkan tombol ekspor PNG berukuran 1080×1920 pada halaman persiapan.
- [x] Ekspor merender 50 posisi slot dari `poster-layout.json`; lima slot besar dan 45 slot kecil tetap memakai koordinat/dimensi XML.
- [x] Slot tanpa pilihan tetap kosong; slot terisi menampilkan artwork (jika URL tersedia), nama hero, dan nama skin.
- [x] Menyertakan bingkai warna, judul, jumlah slot, dan harga pada PNG.
- [ ] Belum sama persis dengan desain XML: gambar latar/dekorasi asli yang dirujuk XML belum tersedia sebagai aset gambar.
- [ ] Pengambilan artwork lintas domain bergantung pada izin CORS dari host gambar; jika host menolak, ekspor akan menampilkan pesan gagal.
- [ ] Typecheck/build belum dapat diverifikasi karena dependensi `@types/node` dan `vite/client` tidak tersedia di lingkungan ini.


## 12. Final hardening (9 Desember 2026)
- [x] OCR hasilnya menjadi kandidat, bukan otomatis dianggap skin milik pengguna. Kandidat harus dipilih secara manual setelah diperiksa; screenshot Shop tidak membuktikan kepemilikan.
- [x] Memperbaiki pemetaan artwork MLBBDex: API mengirim URL gambar pada `images.skins` berdasarkan ID skin, dengan path relatif terhadap domain MLBBDex.
- [x] Penambahan skin manual tidak lagi menggunakan URL screenshot sebagai artwork.
- [x] Batas pilihan poster ditegakkan maksimal 50 skin.
- [x] Ekspor PNG tetap membuat poster dan label bila host artwork menolak pemuatan gambar/CORS.
- [x] URL sementara ekspor diberi waktu sebelum dilepas agar unduhan browser sempat dimulai.
- [x] Tombol penyimpanan diberi label sesuai perilaku aktual (simpan draf), tidak lagi mengklaim berpindah ke editor yang belum dibuat.
- [x] Validasi struktur JSON layout dan parsing XML berhasil; 50 slot unik ditemukan pada kanvas 1080×1920.
- [ ] Build/typecheck penuh belum dapat dilakukan: `@types/node`, `vite/client`, dan pnpm tidak tersedia; Corepack gagal mengunduh pnpm karena DNS registry npm tidak dapat dijangkau.
- [ ] Pengujian browser ekspor PNG dan fetch live dari dalam aplikasi masih memerlukan lingkungan dengan jaringan dan dependensi terpasang.
- [ ] Dekorasi/background asli XML belum dapat direkonstruksi tanpa gambar sumber eksternal yang dirujuk XML.


## Pembaruan aset template (9 Desember 2026)

- [x] Integrasikan `BACKGROUND.png` sebagai latar poster.
- [x] Integrasikan `ORNAMEN.png` sebagai overlay ornamen pada preview dan ekspor PNG.
- [x] Urutan render: latar → artwork dan label skin → ornamen template.
- [ ] Uji visual di browser/perangkat nyata; build dan runtime API tetap perlu diverifikasi dengan dependensi dan jaringan tersedia.


## 13. Audit integrasi dan hardening lanjutan (9 Desember 2026)
- [x] Beranda tidak lagi meminta Game ID/Server; editor langsung dibuka dengan profil demo.
- [x] Beranda dan halaman persiapan menggunakan loader katalog MLBBDex yang sama.
- [x] Beranda menampilkan katalog bertahap 24 item, pencarian dan filter, serta label fallback bila API gagal.
- [x] Loader katalog tidak lagi menandai data parsial sebagai katalog aktif: kegagalan detail hero membatalkan pemuatan dan mengaktifkan fallback yang diberi label.
- [x] Request detail katalog dihentikan jika halaman dibongkar atau satu request gagal.
- [x] Upload OCR dibatasi PNG/JPG/WEBP dan 15 MB per gambar; pemindaian menunggu katalog selesai dimuat.
- [x] Penambahan manual mengaktifkan kembali skin duplikat, bukan membuat entri kedua.
- [x] Draf dapat disimpan jika skin dipilih melalui OCR atau ditambahkan manual.
- [x] Informasi demo tidak lagi menampilkan ID/Server palsu; area profil XML memakai gambar demo katalog.
- [x] Judul, harga, kontak, dan catatan tampil di preview dan ekspor PNG.
- [x] Gambar katalog yang tidak tersedia menggunakan fallback visual, bukan ikon gambar rusak.
- [x] Audit sintaks TypeScript/TSX: 99 file ditranspilasi, 0 kesalahan sintaks.
- [x] Uji unit OCR: 4 kasus lulus (pasangan nama, multi-kartu, pasangan silang, dan teks harga).
- [x] Uji normalisasi MLBBDex tiruan: 3 pemeriksaan lulus (jumlah, ID ke URL artwork, pemisahan tag/rarity).
- [ ] Typecheck penuh/build Vite/Express belum berjalan karena dependensi `node_modules` tidak tersedia.
- [ ] Seluruh 133 detail hero belum diuji dari browser produksi; dokumentasi API dan satu detail hero aktual telah diperiksa.
- [ ] Ekspor PNG dan tampilan responsif belum diuji pada browser/perangkat nyata.
- [ ] Pengecekan kepemilikan otomatis dan payment gateway tetap di luar cakupan implementasi ini.
- [x] Uji penyimpanan draf: 5 kasus lulus (simpan, restore, mempertahankan HTTPS, menolak URL tidak aman, profil demo).
- [x] Halaman depan tidak lagi menampilkan paket kredit/pembelian yang belum aktif; batasan layanan dijelaskan langsung.
- [ ] Backend lama masih berisi endpoint lookup placeholder dan paket kredit; tidak dipakai oleh alur utama frontend saat ini.

## 2026-12-09 — Integrasi bingkai HTML/CSS poster pengguna
- Menggunakan `NXE_MLBB_Poster_HTML_CSS.zip` sebagai sumber geometri bingkai poster, bukan perkiraan layout XML lama.
- Mengekstrak geometri profil dan 50 slot, termasuk titik tengah, lebar/tinggi, serta transform crop gambar per slot.
- Menggunakan `ORNAMEN.png` dan `BACKGROUND.png` unggahan terbaru sebagai lapisan poster.
- Lapisan urutan: background, profil, artwork skin, metadata footer, lalu ornamen/nomor slot di atas.
- Slot kosong tidak dirender sehingga area slot tetap transparan dan nomor/bingkai dari ornamen tetap terlihat.
- Build browser dan visual regression masih perlu dijalankan pada lingkungan dengan dependensi terpasang.

## 14. Sinkronisasi preview dan ekspor poster (9 Desember 2026)
- [x] Memperbaiki ekspor PNG yang sebelumnya masih membaca `poster-layout.json` (layout XML lama), sementara preview sudah membaca `poster-template-layout.json` (HTML/CSS terbaru).
- [x] Preview dan ekspor sekarang menggunakan geometri profil dan 50 slot dari `poster-template-layout.json`.
- [x] Ekspor mengikuti transformasi crop per-slot (`dx`, `dy`, `width`, `height`) dari HTML/CSS, bukan `drawCover` generik pada seluruh slot.
- [x] Background dan ornamen PNG yang sama dipakai pada preview dan ekspor; ornamen digambar paling akhir.
- [x] Slot terpilih tanpa URL artwork tetap menampilkan bidang fallback dan label nama hero/skin, bukan hilang diam-diam.
- [x] Pemeriksaan transpilasi TSX untuk `poster-prepare.tsx`: 0 diagnostic sintaks.
- [x] Pemeriksaan sumber template: 1080×1920, 50 elemen skin pada HTML, 50 slot berurutan pada JSON, aturan CSS `translate(-50%, -50%)` dan `object-fit: cover` terdeteksi.
- [ ] Build Vite/typecheck proyek penuh dan uji unduhan PNG di browser nyata masih belum dijalankan karena dependensi runtime belum dipasang.

## 15. Penyempurnaan kesetaraan render (9 Desember 2026)
- [x] Memperbaiki pengaktifan ulang skin manual duplikat: sebelumnya pencarian mendeteksi key item yang sudah ada tetapi update memakai key baru buatan, sehingga item OCR yang sama tidak selalu terpilih kembali.
- [x] Menambahkan highlight gradien atas pada renderer Canvas agar mendekati pseudo-element `::after` pada `poster.css`.
- [ ] Tetap perlu visual regression browser untuk membandingkan preview React dan hasil PNG aktual pada ukuran 1080×1920.

- [x] Memperbaiki format internal aset background: file berekstensi PNG sebelumnya ternyata WebP; kini dikonversi ke PNG asli 1080×1920 agar konsisten dengan MIME dan nama file.
- [x] Membandingkan koordinat kotak dan transformasi crop seluruh 50 slot JSON dengan sumber HTML; seluruh 100 set nilai cocok dalam toleransi pembulatan.
- [ ] Pengujian end-to-end browser tetap menunggu instalasi dependensi; Chromium headless pada lingkungan audit tidak selesai dalam batas waktu.
