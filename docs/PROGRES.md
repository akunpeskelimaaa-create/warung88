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
- Fase 2: logika dan API reservasi (branch `feat/api-reservasi`, dari `feat/database`; commit lokal, belum di-push)
  - Dependency `server-only` ditambahkan; `src/lib/supabase/admin.ts` membuat admin client secara lazy dan hanya untuk server.
  - Endpoint: `GET /api/health`, `GET /api/ketersediaan`, `POST /api/reservasi`, `GET /api/reservasi/[token]`, `POST /api/reservasi/[token]/sudah-bayar`; semua respons memakai `Cache-Control: no-store` dan error `{error:{kode,pesan}}`.
  - Logika murni di `src/lib/reservasi/aturan.ts`: overlap `[mulai, terkunci_sampai)`, waktu `Asia/Jakarta`, validasi slot/tanggal tutup/batas hari, normalisasi WA, status meja (`terlalu_kecil` menang atas `terisi`).
  - `src/lib/reservasi/ip.ts`: ambil IP dari `x-forwarded-for` pertama lalu `x-real-ip`, hash HMAC-SHA256 dengan `IP_HASH_SALT`.
  - `src/lib/reservasi/layanan.ts`: query ketersediaan, panggil RPC `buat_reservasi`/`tandai_sudah_bayar`, mapping error RPC ke 404/409/410/422/429, status efektif `EXPIRED`; `src/lib/http.ts` untuk respons dan log JSON.
  - `POST /api/reservasi`: validasi Zod, tolak `items` non-kosong dengan 422 `"pre-order belum tersedia"`, wajib `setuju: true`, normalisasi WA, hash IP, panggil RPC.
  - `GET /api/ketersediaan`: validasi query, tolak tanggal tutup/waktu lampau/terlalu jauh/slot invalid, filter meja dan area aktif, abaikan `PENDING_PAYMENT` yang sudah lewat waktu.
  - `GET /api/reservasi/[token]`: hanya data reservasi terkait, tanpa `id`/`token`/`meja_id`/`ip_hash`/`diverifikasi_oleh`; token <32 karakter dianggap 404.
  - Test: 23 lulus (11 unit, 12 integration terhadap database dev nyata), termasuk dua POST serentak -> satu 201 dan satu 409 `MEJA_TERISI`, hold kedaluwarsa, limit 2 hold per WA, limit 5 reservasi per IP per jam, batas 18.00/20.00/20.15, tanggal tutup, waktu lampau, dan validasi input. Integration test otomatis skip jika env tidak lengkap.
  - `passWithNoTests` dicabut; `vitest.setup.ts` memuat `.env.local` bila ada; timeout test 30 detik; alias `server-only` untuk Vitest.
  - Verifikasi: `lint`, `typecheck`, `test` (23 lulus), `build`, `format:check`, dan `test:db` lulus. Build menghasilkan 5 route API dinamis.

## Belum

- Pra-Fase 1 (pemilik):
  - Rotasi secret key Supabase dev (pernah ditempel ke chat), lalu ganti `SUPABASE_SECRET_KEY` di `.env.local` sendiri.
  - Matikan pendaftaran publik di Supabase Auth.
  - Buat satu akun admin dengan peran `pemilik` (merangkap kasir; Auto Confirm, password kuat dan baru, bukan password proyek lama), lalu jalankan `supabase/peran_admin.sql` dengan email akun tersebut.
  - Isi 5 environment variables Vercel (nilai sama dengan `.env.example`; `NEXT_PUBLIC_SITE_URL=https://warung88-rouge.vercel.app`), lalu redeploy.
- Fase 3-8 sesuai `PROMPT_OPENCODE.md`.
- Branch `feat/api-reservasi` belum di-push dan belum di-merge ke branch produksi.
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
- Fase 2: route handler diuji langsung terhadap Supabase dev nyata tanpa mock database; integration test skip di CI karena butuh secret key. `server-only` dipakai untuk admin client agar `SUPABASE_SECRET_KEY` tidak pernah masuk bundle client.
- Fase 2: `items` non-kosong ditolak 422 `"pre-order belum tersedia"` sampai Fase 7; `setuju` wajib `true`; bentuk respons mengikuti kontrak SPEK bagian 10.
- Fase 2: IP diambil dari `x-forwarded-for` pertama lalu `x-real-ip`; di Vercel header ini diisi platform. Tanpa header IP, limit IP dilewati. Kalau ada proxy/CDN di depan Vercel, perilaku header perlu ditinjau ulang.
- Fase 2: `GET /api/ketersediaan` memvalidasi format tanggal/jam sebelum query `tanggal_tutup` agar tanggal kalender invalid tidak menjadi error 500; validasi kalender penuh ada di `validasiWaktu`.
- Fase 2: `GET /api/health` mengecek tabel `pengaturan`; `passWithNoTests` dicabut; integration test memakai tanggal offset +19..+29 dan membersihkan fixture di `afterEach`.

## Masalah terbuka

- Menunggu konfirmasi pemilik atas poin ambigu SPEK: batas hold per WA, limit IP, transisi status admin, status efektif EXPIRED, rumus slot, bentuk respons API, akses baca publik, seed area/meja, data asli (QRIS, WA, foto, DP, durasi/jeda).
- Kebijakan DP hangus perlu ditinjau pemilik (risiko UU 8/1999) sebelum tayang publik; tetap `mode_demo`.
- Secret key Supabase pernah ditempel ke chat; rotasi belum dilakukan.
- Pemisahan akun kasir ditunda sampai ada karyawan; dengan satu akun, jejak audit hanya atas nama pemilik.
- RLS untuk `authenticated` staf belum diuji dengan akun nyata karena akun admin belum dibuat; yang sudah diuji adalah akses `anon` dan hak tulis `authenticated` ditolak di level grant.
- Uji balapan dua reservasi serentak sudah lulus di dev (satu 201, satu 409); belum ada uji beban atau uji di deployment Vercel.
- Integration test Fase 2 butuh `.env.local`; CI hanya menjalankan unit test (integration skip). Endpoint API belum diuji di Vercel karena environment variables Vercel belum diisi.
- Advisor performance masih menampilkan INFO unused index; index dipertahankan untuk query Fase 2-6.
