# Progres Warung 88

Diperbarui: 2026-12-26

## Selesai

- Fase 0: setup repo dan tooling
  - Repo git lokal di branch `feat/setup` (belum ada commit ke `main`).
  - Salinan proyek lama di `legacy/` (39 file, tanpa `legacy/uploads/bukti`), di-.gitignore.
  - Next.js 16.5.3 + TypeScript strict + Tailwind CSS v4 di `src/`, `agentRules: false` di `next.config.ts`.
  - ESLint, Prettier, Vitest, Zod, `@supabase/supabase-js` terpasang.
  - `.env.example`, `.env.local` (lokal, tidak di-commit), `.gitignore`, `.prettierignore`, `vitest.config.ts`.
  - `README.md`, halaman ini, `.github/workflows/ci.yml` (lint, typecheck, test, build).
- Supabase: proyek dev `bcfofkrgdyxzdzomkjiz` dipakai untuk `.env.local`.
- Verifikasi lokal: `lint`, `typecheck`, `test` (0 test, lulus), `format:check`, `build` lulus; `build` tanpa `.env.local` juga lulus (siap untuk CI tanpa secret).
- Branch `feat/setup` di-push ke `https://github.com/akunpeskelimaaa-create/warung88`; CI GitHub Actions lulus (lint, typecheck, test, build).

## Belum

- Fase 1: migrasi database, fungsi, RLS, bucket Storage, seed, uji publishable key.
- Fase 2-8 sesuai `PROMPT_OPENCODE.md`.
- Proyek Supabase `prod` belum dibuat.
- Akun pemilik dan kasir di Supabase Auth dan pengisian peran di tabel `profil` (menunggu Fase 1).
- Deploy Vercel dan pengisian environment variables.

## Keputusan

- Semua pekerjaan di `warung88-opencode`; folder lama tidak disentuh.
- `legacy/` disalin ke disk tetapi di-.gitignore karena berisi password plaintext dan data lama; `uploads/bukti` (bukti transfer asli) tidak disalin.
- Usulan default untuk poin ambigu SPEK dipakai sampai pemilik memutuskan lain (lihat ringkasan Fase 0).
- CI memakai Node 22; lokal Node 26. `@types/node` dinaikkan ke ^22 agar cocok dengan Vitest 5.
- `typecheck` menjalankan `next typegen` lebih dulu supaya tipe route tersedia di CI tanpa build.
- `vitest.config.ts` memakai `passWithNoTests: true` sementara (dicabut di Fase 2 saat test pertama ada).
- `@supabase/ssr` ditunda ke Fase 5, `server-only` ke Fase 1.

## Masalah terbuka

- Menunggu konfirmasi pemilik atas poin ambigu SPEK: batas hold per WA, limit IP, transisi status admin, status efektif EXPIRED, rumus slot, bentuk respons API, akses baca publik, seed area/meja, data asli (QRIS, WA, foto, DP, durasi/jeda).
- Kebijakan DP hangus perlu ditinjau pemilik (risiko UU 8/1999) sebelum tayang publik; tetap `mode_demo`.
- Secret key Supabase pernah ditempel ke chat; sebaiknya dirotasi setelah setup selesai.
