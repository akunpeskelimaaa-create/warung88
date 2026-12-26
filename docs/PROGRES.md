# Progres Warung 88

Diperbarui: 2026-12-26

## Selesai

- Fase 0: setup repo dan tooling
  - Repo git lokal di branch `feat/setup` (belum ada branch `main`).
  - Salinan proyek lama di `legacy/` (39 file, tanpa `legacy/uploads/bukti`), di-.gitignore.
  - Next.js 16.5.3 + TypeScript strict + Tailwind CSS v4 di `src/`, `agentRules: false` di `next.config.ts`.
  - ESLint, Prettier, Vitest, Zod, `@supabase/supabase-js` terpasang.
  - `.env.example`, `.env.local` (lokal, tidak di-commit), `.gitignore`, `.prettierignore`, `vitest.config.mts`.
  - `README.md`, halaman ini, `.github/workflows/ci.yml` (lint, typecheck, test, build).
- Supabase: proyek dev `bcfofkrgdyxzdzomkjiz` dipakai untuk `.env.local`.
- Verifikasi lokal: `lint`, `typecheck`, `test` (0 test, lulus), `format:check`, `build` lulus; `build` tanpa `.env.local` juga lulus (siap untuk CI tanpa secret).
- Branch `feat/setup` di-push ke `https://github.com/akunpeskelimaaa-create/warung88`; CI GitHub Actions lulus (lint, typecheck, test, build).
- Vercel: proyek terhubung ke repo GitHub di atas; Production Branch `feat/setup`; deployment `docs: perbarui progres fase 0` berstatus Ready di `https://warung88-rouge.vercel.app` (deployment: `warung88-lawl4hs1j-akunpeskelimaaa-3684s-projects.vercel.app`). Environment variables Vercel belum diisi.
- Lingkungan OpenCode (global, di luar repo): MCP `supabase` remote write-enabled untuk proyek dev sudah OAuth dan `connected`; skill global `supabase` dan `supabase-postgres-best-practices` terpasang di `~/.agents/skills`. Restart OpenCode agar tool MCP dan skill termuat di sesi.

## Belum

- Pra-Fase 1 (pemilik):
  - Rotasi secret key Supabase dev (pernah ditempel ke chat), lalu ganti `SUPABASE_SECRET_KEY` di `.env.local` sendiri.
  - Matikan pendaftaran publik di Supabase Auth.
  - Buat satu akun admin dengan peran `pemilik` (merangkap kasir; Auto Confirm, password kuat dan baru, bukan password proyek lama).
  - Isi 5 environment variables Vercel (nilai sama dengan `.env.example`; `NEXT_PUBLIC_SITE_URL=https://warung88-rouge.vercel.app`), lalu redeploy.
- Fase 1: migrasi database, fungsi, RLS, bucket Storage, seed, uji publishable key.
- Fase 2-8 sesuai `PROMPT_OPENCODE.md`.
- Proyek Supabase `prod` belum dibuat.
- Akun admin (pemilik merangkap kasir) belum ada (cek 2026-12-26: signup publik aktif, 0 user); peran `pemilik` di tabel `profil` diisi setelah Fase 1.
- Branch `main` belum ada; Production Branch Vercel masih `feat/setup`.

## Keputusan

- Semua pekerjaan di `warung88-opencode`; folder lama tidak disentuh.
- `legacy/` disalin ke disk tetapi di-.gitignore karena berisi password plaintext dan data lama; `uploads/bukti` (bukti transfer asli) tidak disalin.
- CI memakai Node 22; lokal Node 26. `@types/node` dinaikkan ke ^22 agar cocok dengan Vitest 5.
- `typecheck` menjalankan `next typegen` lebih dulu supaya tipe route tersedia di CI tanpa build.
- `vitest.config.mts` memakai `passWithNoTests: true` sementara (dicabut di Fase 2 saat test pertama ada).
- `@supabase/ssr` ditunda ke Fase 5, `server-only` ke Fase 1.
- MCP Supabase sengaja write-enabled (tanpa `read_only=true`) agar migrasi Fase 1 bisa dijalankan lewat MCP; ubah URL di `~/.config/opencode/opencode.json` kalau mau read-only.
- Vercel Production Branch = `feat/setup` sementara karena `main` belum ada; pindahkan ke `main` setelah branch itu dibuat.
- Pemilik dan kasir digabung: satu akun Auth dengan peran `pemilik` (SPEK bagian 9: pemilik mencakup semua hak kasir). Enum `kasir` tetap dipertahankan untuk karyawan nanti; tidak ada perubahan skema. Fase 1 cukup menulis SQL peran untuk satu akun (`pemilik`). Konsekuensi: log aktivitas tidak bisa membedakan aksi pemilik vs kasir, jadi pakai password kuat, jangan dibagikan, dan signup publik tetap mati.
- Usulan default untuk poin ambigu SPEK dipakai sampai pemilik memutuskan lain:
  - Batas hold per nomor WA: reservasi `PENDING_PAYMENT` yang belum lewat batas waktu + `WAITING_CONFIRMATION`.
  - Limit IP: jumlah reservasi berhasil per jam per `ip_hash`.
  - Kedua limit mengembalikan `429 TERLALU_BANYAK`.
  - Transisi admin: tolak, batalkan, selesaikan; pulihkan `EXPIRED` ke `CONFIRMED`; tandai DP dikembalikan pada `REJECTED`/`CANCELLED`.
  - Status efektif `EXPIRED` untuk baris yang sudah lewat batas.
  - Slot: `jam_buka` sampai `jam_tutup - durasi` tiap 30 menit; syarat mulai >= now + 60 menit; tanggal <= today + `maks_hari`; zona Asia/Jakarta.
  - Anon hanya SELECT katalog: `kategori_menu`, `menu`, `area` aktif, `meja` aktif.
  - Seed: 4 area + 24 meja dari `legacy/database/warung88.sql` (`A-08` aktif=false); DP awal 100.000; `mode_demo=true`; deskripsi area ditulis ulang tanpa klaim.

## Masalah terbuka

- Menunggu konfirmasi pemilik atas poin ambigu SPEK: batas hold per WA, limit IP, transisi status admin, status efektif EXPIRED, rumus slot, bentuk respons API, akses baca publik, seed area/meja, data asli (QRIS, WA, foto, DP, durasi/jeda).
- Kebijakan DP hangus perlu ditinjau pemilik (risiko UU 8/1999) sebelum tayang publik; tetap `mode_demo`.
- Secret key Supabase pernah ditempel ke chat; rotasi belum dilakukan.
- Pemisahan akun kasir ditunda sampai ada karyawan; dengan satu akun, jejak audit hanya atas nama pemilik.
