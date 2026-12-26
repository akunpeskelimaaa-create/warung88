# Warung 88

Web reservasi meja dan katalog menu Warung 88 (Binjai). Spesifikasi lengkap ada di [`docs/SPEK.md`](docs/SPEK.md), aturan kerja di [`AGENTS.md`](AGENTS.md).

## Stack

- Next.js 16 (App Router, Turbopack) + TypeScript strict
- Tailwind CSS v4
- Supabase (Postgres, Auth, Storage)
- Zod, Vitest, ESLint, Prettier

## Menjalankan lokal

Prasyarat: Node.js 22 atau lebih baru dan npm.

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Buka http://localhost:3000.

## Script

| Perintah               | Fungsi                                  |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Server pengembangan                     |
| `npm run build`        | Build produksi                          |
| `npm run start`        | Jalankan hasil build                    |
| `npm run lint`         | ESLint                                  |
| `npm run typecheck`    | Generate tipe route lalu `tsc --noEmit` |
| `npm run test`         | Vitest                                  |
| `npm run format`       | Rapikan format dengan Prettier          |
| `npm run format:check` | Cek format tanpa mengubah file          |

## Environment

Variabel di `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: boleh terbaca browser.
- `SUPABASE_SECRET_KEY`: hanya server, jangan pernah diekspos ke browser.
- `IP_HASH_SALT`: garam untuk hash IP (acak, minimal 32 byte).
- `NEXT_PUBLIC_SITE_URL`: URL publik situs.

`.env.local` tidak masuk git. Jangan menulis secret ke kode, seed, atau commit.

## Struktur

```
src/app/        halaman dan route handler (App Router)
src/lib/        logika bisnis dan akses data (fase berikutnya)
docs/           SPEK.md, menu.csv, PROGRES.md
legacy/         salinan proyek lama, referensi lokal saja (di-.gitignore, jangan di-import)
.github/        workflow CI: lint, typecheck, test, build
```

Progres pengerjaan per fase dicatat di [`docs/PROGRES.md`](docs/PROGRES.md).

## CI

GitHub Actions menjalankan `lint`, `typecheck`, `test`, dan `build` untuk push ke `main`, `feat/**`, `fix/**`, dan setiap pull request. Build CI tidak memakai secret.
