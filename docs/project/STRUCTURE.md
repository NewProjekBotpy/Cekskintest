# Panduan struktur repositori

## Root
Root hanya untuk konfigurasi toolchain/deployment dan dokumen utama yang perlu mudah ditemukan: manifest pnpm, lockfile, workspace config, TypeScript config, Dockerfile, Vercel config, contoh environment, README, dan metadata repositori.

## Frontend

```text
frontend/
  index.html
  package.json
  vite.config.ts
  public/
    assets/
      brand/
      catalog/featured/
      fonts/
      poster/
      profile-template/
      skin-tags/
    robots.txt
    manus-routes.json
  src/
    App.tsx
    components/ui/
    features/
      catalog/api/
      catalog/data/
      profile/api/
      profile/components/
      poster/layouts/
      poster/lib/
    hooks/
    lib/
    pages/
    index.css
    main.tsx
```

Aturan:
- Logika yang hanya digunakan satu domain masuk ke `features/<domain>`.
- Komponen lintas fitur masuk ke `components/`; komponen dasar tetap di `components/ui/`.
- Halaman tingkat aplikasi tetap di `pages/`.
- Entry point React dan stylesheet global tetap di `src/`.
- Aset yang disajikan langsung oleh Vite berada di `public/assets/<kategori>/`.
- Konfigurasi frontend tetap di root `frontend/`.

## Backend dan workspace libraries
- Rute HTTP dan aplikasi Express tetap di `backend/src/routes` dan `backend/src`.
- Package bersama tetap di `lib/<package>`, dengan sumber di `src/`.
- OpenAPI tetap di `lib/api-spec`; skema database tetap di `lib/db`.

## Dokumentasi dan desain
- Panduan pemakaian, struktur, dan kebijakan kerja ada di `docs/project/`.
- XML, HTML, CSS, dan referensi desain ada di `docs/design/<domain>/`.
- File sumber desain adalah referensi, bukan dependensi runtime.
