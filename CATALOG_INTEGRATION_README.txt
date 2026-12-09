CEKSKIN MLBB — KATALOG TERINTEGRASI

Data katalog:
- 1.062 skin
- 133 nama hero unik muncul pada daftar skin terintegrasi.
- Catatan: angka 134 hero pada sumber pengumpulan belum dapat diverifikasi dari paket ini karena data hero terpisah tidak disertakan.
- Sumber: MLBBDex (sesuai file catalog_clean.json yang diberikan)
- 6 skin tidak memiliki image_url pada sumber; tidak dipasangkan dengan gambar skin lain.
- ID skin disimpan dengan key gabungan hero_slug + skin_id agar tidak bentrok antar-hero.

Integrasi:
- API GET /api/skins sekarang membaca katalog bawaan dari
  artifacts/api-server/src/data/catalog.ts, bukan data contoh di database.
- Search hero/skin dan filter tag tetap menggunakan endpoint yang sama.
- Tampilan katalog menampilkan seluruh hasil, tidak dibatasi enam kartu.
- Desain React/Tailwind asli tetap dipertahankan.

Catatan:
- Endpoint cek Game ID masih belum terhubung ke provider asli.
- Paket kredit dan fitur lain tetap mengikuti implementasi proyek awal.

Perbaikan QA 9 Desember 2026:
- imageUrl kini opsional pada kontrak OpenAPI/Zod karena 6 skin tidak memiliki URL gambar.
- Kode poster tidak memuat URL yang kosong.
- Lihat QA_REVIEW_2026-12-09.md untuk hasil audit, batas pengujian, dan fitur yang belum aktif.
