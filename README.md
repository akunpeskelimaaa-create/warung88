# Warung 88

Web reservasi meja dan katalog menu Warung 88 (Binjai). Spesifikasi lengkap ada di [`docs/SPEK.md`](docs/SPEK.md), aturan kerja di [`AGENTS.md`](AGENTS.md).

Proyek Vercel: `https://warung88-rouge.vercel.app` (environment variables dan branch produksi diatur di dashboard Vercel).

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
| `npm run test:db`      | Uji database dev dengan `.env.local`    |
| `npm run format`       | Rapikan format dengan Prettier          |
| `npm run format:check` | Cek format tanpa mengubah file          |

## Environment

Variabel di `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: boleh terbaca browser.
- `SUPABASE_SECRET_KEY`: hanya server, jangan pernah diekspos ke browser.
- `IP_HASH_SALT`: garam HMAC-SHA256 untuk hash IP reservasi dan rombongan (acak, minimal 32 byte). Contoh membuat: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `NEXT_PUBLIC_SITE_URL`: URL publik situs, misalnya `https://warung88-rouge.vercel.app` di produksi.

`.env.local` tidak masuk git. Jangan menulis secret ke kode, seed, atau commit. Environment variables Vercel harus diisi sebelum deploy; tanpa itu aplikasi tidak bisa membaca Supabase.

## Database

Migrasi ada di `supabase/migrations/` dan diterapkan ke proyek Supabase lewat MCP Supabase. Isinya: 11 tabel, fungsi reservasi dan admin `security definer`, RLS, bucket Storage `gambar`, seed 136 menu, serta pengamanan Fase 8: CHECK/trigger panjang teks reservasi (nama ≤80, catatan ≤300) dan RPC `kirim_permintaan_rombongan` dengan rate limit 5 permintaan/jam per IP (hash IP). Jangan mengubah migrasi yang sudah dijalankan; buat migrasi baru.

- `npm run test:db` menjalankan `scripts/verify-fase1.mjs`: cek katalog publik, buat reservasi uji, pastikan publishable key ditolak membaca reservasi dan memanggil RPC, uji `tandai_sudah_bayar`, lalu hapus fixture. Hanya untuk dev.
- Setelah akun admin dibuat di Supabase Auth, ganti email placeholder di `supabase/peran_admin.sql` lalu jalankan di SQL Editor untuk memberi peran `pemilik`.
- Jangan menjalankan `test:db` di produksi.

## Arsitektur

- Halaman publik ada di `src/app/(publik)/`, API di `src/app/api/`, panel admin di `src/app/admin/(panel)/`. Logika bisnis dan akses data ada di `src/lib/` (`reservasi`, `rombongan`, `katalog`, `admin`, `laporan`, `log`).
- `src/proxy.ts` hanya me-refresh sesi Supabase untuk `/admin/:path*`; otorisasi tetap dicek di server action, service, dan RPC (peran `pemilik`/`kasir` dicek ulang di server).
- RLS aktif di semua tabel `public`: `anon` hanya membaca katalog aktif; `authenticated` hanya membaca data sesuai RLS; semua penulisan lewat server dengan `SUPABASE_SECRET_KEY` dan RPC `security definer` (execute hanya `service_role`). Bucket Storage `gambar` publik untuk dibaca; upload hanya lewat server dengan validasi magic bytes dan ukuran.
- Rate limit berbasis database: reservasi dibatasi 2 hold per nomor WA dan 5 reservasi/jam per IP; permintaan rombongan dibatasi 5/jam per IP lewat RPC dengan advisory lock. IP di-hash HMAC dengan `IP_HASH_SALT`.
- Header keamanan (`X-Frame-Options`, CSP minimal, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, `poweredByHeader: false`) diatur di `next.config.ts`. Aplikasi tidak memakai fitur khusus Vercel (tanpa Cron/KV/Blob) agar tetap portabel.
- Daftar uji manual untuk pemilik ada di [`docs/UJI_MANUAL.md`](docs/UJI_MANUAL.md).

## Deploy Vercel

1. Isi 5 environment variables di Vercel Project Settings (nama sama seperti `.env.example`; `NEXT_PUBLIC_SITE_URL=https://warung88-rouge.vercel.app`).
2. Pastikan branch yang akan dirilis sudah di-push dan Production Branch Vercel mengarah ke branch rilis (branch `main` belum ada; Production Branch saat ini masih `feat/setup`).
3. Deploy, lalu cek `/api/health`, header keamanan, login admin, dan alur reservasi/rombongan di domain Vercel. Migrasi database diterapkan terpisah lewat MCP Supabase, bukan oleh build Vercel.

## Backup dan pemulihan

- Backup database: gunakan fitur backup Supabase jika tersedia di paket, atau `pg_dump` dengan connection string database dari dashboard Supabase (simpan di luar repo).
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file=warung88-backup.dump
  pg_restore --dbname "$DATABASE_URL_TUJUAN" warung88-backup.dump
  ```
- Backup file upload: unduh bucket Storage `gambar` (foto menu, QRIS, hero) secara berkala; file ini tidak ikut `pg_dump`.
- Uji restore ke proyek Supabase terpisah sebelum dibutuhkan. Jangan mengandalkan repo git atau folder `legacy/` sebagai backup; `legacy/` berisi data lama dan harus dihapus sebelum rilis.
- Simpan backup di luar repo dan jangan pernah commit file dump atau connection string.

## Struktur

```
src/app/        halaman dan route handler (App Router)
src/lib/        logika bisnis dan akses data (fase berikutnya)
supabase/       migrasi database dan SQL peran admin
scripts/        skrip uji database dev
docs/           SPEK.md, menu.csv, PROGRES.md
legacy/         salinan proyek lama, referensi lokal saja (di-.gitignore, jangan di-import)
.github/        workflow CI: lint, typecheck, test, build
```

Progres pengerjaan per fase dicatat di [`docs/PROGRES.md`](docs/PROGRES.md).

## CI

GitHub Actions menjalankan `lint`, `typecheck`, `test`, dan `build` untuk push ke `main`, `feat/**`, `fix/**`, dan setiap pull request. Build CI tidak memakai secret.
