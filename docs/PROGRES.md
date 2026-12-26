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
- Fase 1: database, RLS, seed (branch `feat/database`)
  - 6 migrasi diterapkan ke proyek dev `bcfofkrgdyxzdzomkjiz`: `20261226131524_skema_inti`, `20261226131613_fungsi_reservasi`, `20261226131645_rls_akses`, `20261226131706_storage_gambar`, `20261226131755_seed_awal`, `20261226132112_perbaikan_advisor`.
  - Skema 11 tabel, enum `peran_pengguna`/`status_reservasi`/`satuan_menu`, constraint anti-bentrok `reservasi_anti_bentrok` dengan `btree_gist`.
  - Fungsi `buat_reservasi` dan `tandai_sudah_bayar`: `security definer`, `search_path = ''`, execute hanya `service_role`; hold WA maksimal 2, limit IP 5/jam, slot 30 menit, DP dari area, kode `W88-YYYYMMDD-XXXX`, token acak 64 hex.
  - RLS aktif di 11 tabel; `anon` hanya SELECT katalog; `authenticated` hanya SELECT; tulis hanya `service_role`. Policy publik/staf digabung per role; `public.rls_auto_enable()` dicabut execute dari `public`, `anon`, `authenticated`.
  - Bucket `gambar`: public, batas 2 MB, MIME JPEG/PNG/WEBP; policy SELECT publik; tanpa policy tulis.
  - Seed: 1 pengaturan, 4 area, 24 meja (`A-08` nonaktif), 21 kategori, 136 menu; menu sudah dicocokkan dengan `docs/menu.csv`; `mode_demo=true`; QRIS/nama penerima/maps/hero masih null.
  - `supabase/peran_admin.sql` berisi template insert/update `profil` pemilik; `scripts/verify-fase1.mjs` dan script `npm run test:db`.
  - Verifikasi: `npm run test:db` lulus (katalog publik, `buat_reservasi`, publishable key ditolak baca reservasi dan RPC, `tandai_sudah_bayar`, cleanup); security advisor bersih; performance advisor hanya INFO unused index (wajar database baru); `lint`, `typecheck`, `test` (0 test), `build`, `format:check` lulus.

## Belum

- Pra-Fase 1 (pemilik):
  - Rotasi secret key Supabase dev (pernah ditempel ke chat), lalu ganti `SUPABASE_SECRET_KEY` di `.env.local` sendiri.
  - Matikan pendaftaran publik di Supabase Auth.
  - Buat satu akun admin dengan peran `pemilik` (merangkap kasir; Auto Confirm, password kuat dan baru, bukan password proyek lama), lalu jalankan `supabase/peran_admin.sql` dengan email akun tersebut.
  - Isi 5 environment variables Vercel (nilai sama dengan `.env.example`; `NEXT_PUBLIC_SITE_URL=https://warung88-rouge.vercel.app`), lalu redeploy.
- Fase 2-8 sesuai `PROMPT_OPENCODE.md`.
- Proyek Supabase `prod` belum dibuat.
- Akun admin (pemilik merangkap kasir) belum ada (cek 2026-12-26: signup publik aktif, 0 user); peran `pemilik` di tabel `profil` diisi setelah akun dibuat.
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
- Fase 1: ID domain `bigint generated always as identity`; `profil.id` UUID merujuk `auth.users.id`; uang integer rupiah; waktu bisnis `Asia/Jakarta`.
- RLS fail-closed: `anon` dan `authenticated` tidak punya hak tulis langsung; semua mutasi lewat server dengan secret key dan cek peran. Policy katalog publik dan staf digabung per role agar tidak ada policy permissive ganda.
- `public.rls_auto_enable()` adalah event trigger bawaan Supabase; execute dicabut dari `public`, `anon`, `authenticated` karena advisor keamanan menandainya. Event trigger tetap berjalan sebagai owner.
- `perbaikan_advisor` menambah index `reservasi_diverifikasi_oleh_idx` dan merapikan policy; advisor performance hanya menyisakan INFO unused index yang belum terpakai di database baru.
- `npm run test:db` hanya untuk dev, memakai fixture reservasi +29 hari di meja aktif berkapasitas >=2, dan menghapus fixture di `finally`. Script ini tidak dijalankan CI karena butuh secret key.
- Pre-order item belum diimplementasikan di `buat_reservasi`; tabel `reservasi_item` sudah siap untuk Fase 7.

## Masalah terbuka

- Menunggu konfirmasi pemilik atas poin ambigu SPEK: batas hold per WA, limit IP, transisi status admin, status efektif EXPIRED, rumus slot, bentuk respons API, akses baca publik, seed area/meja, data asli (QRIS, WA, foto, DP, durasi/jeda).
- Kebijakan DP hangus perlu ditinjau pemilik (risiko UU 8/1999) sebelum tayang publik; tetap `mode_demo`.
- Secret key Supabase pernah ditempel ke chat; rotasi belum dilakukan.
- Pemisahan akun kasir ditunda sampai ada karyawan; dengan satu akun, jejak audit hanya atas nama pemilik.
- RLS untuk `authenticated` staf belum diuji dengan akun nyata karena akun admin belum dibuat; yang sudah diuji adalah akses `anon` dan hak tulis `authenticated` ditolak di level grant.
- Uji balapan dua reservasi serentak belum dijalankan; constraint anti-bentrok sudah aktif dan akan diuji di Fase 2.
- Advisor performance masih menampilkan INFO unused index; index dipertahankan untuk query Fase 2-6.
