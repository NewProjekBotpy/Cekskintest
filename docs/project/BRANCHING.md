# Kebijakan branch GitHub

Tanggal audit: 11 Desember 2026  
Repositori: `NewProjekBotpy/Cekskintest`

## Sumber utama
- `main` adalah branch utama dan satu-satunya sumber rilis.
- Jangan mengembangkan fitur langsung pada `main`.
- Setiap pekerjaan baru dibuat dari HEAD `main` dalam branch pendek sesuai jenis pekerjaannya.
- Perubahan masuk ke `main` melalui Pull Request setelah pemeriksaan diff dan pengujian.

## Pola nama
- `feat/<nama-fitur>` untuk penambahan fitur.
- `fix/<nama-masalah>` untuk perbaikan bug.
- `chore/<nama-pekerjaan>` untuk pemeliharaan, refactor, dokumentasi, dan penataan.
- `docs/<nama-topik>` untuk dokumentasi saja.
- Gunakan huruf kecil dan tanda hubung; hindari pola campuran seperti `fix-...` dan `fix/...`.

## Siklus kerja
1. Sinkronkan `main` sebelum membuat branch.
2. Satu branch hanya untuk satu tujuan yang jelas.
3. Jangan menggabungkan branch lama yang tertinggal tanpa meninjau commit dan diff-nya.
4. Jalankan pemeriksaan yang relevan, lalu buka PR ke `main`.
5. Setelah PR selesai, bersihkan branch kerja setelah memastikan tidak lagi dibutuhkan.

## Hasil audit branch
Pada audit 11 Desember 2026, tidak ada Pull Request terbuka. Branch fitur lama memiliki riwayat yang berbeda dan mayoritas tertinggal jauh dari `main`. Perilaku penting dari branch tersebut sudah terwakili dalam implementasi `main` yang lebih baru, termasuk OCR contact sheet, staged batch queue, validasi katalog, banner profil, avatar default, dan pengurutan rarity.

Branch lama tidak ditimpa atau dihapus dalam perubahan ini. Koneksi GitHub yang digunakan untuk audit ini tidak menyediakan operasi penghapusan branch. Jangan melanjutkan pekerjaan baru di branch legacy; gunakan pola branch di atas.
