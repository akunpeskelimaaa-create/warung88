# Warung 88: aturan proyek

Web reservasi meja dan katalog menu Warung 88 (Binjai). Detail ada di `docs/SPEK.md`. Kalau file ini dan SPEK bertentangan, berhenti dan tanyakan.

## Batasan
- Semua layanan gratis. Tanpa payment gateway, delivery, atau aplikasi HP.
- Hosting saat ini Vercel Hobby (tugas, non-komersial). Kode harus portabel: jangan pakai Vercel Cron, KV, Blob, atau fitur khusus Vercel lain.
- Stack: Next.js (versi stabil terbaru, App Router), TypeScript strict, Tailwind CSS, Supabase (Postgres, Auth, Storage), Zod, Vitest.
- Cek dokumentasi resmi kalau ragu soal API. Di Next.js 16 `middleware` sudah diganti `proxy`. Supabase memakai publishable key dan secret key, bukan anon/service_role key.
- Jangan menambah library kalau fitur bawaan cukup. Kalau perlu, jelaskan alasannya dan tunggu persetujuan.

## Cara kerja
1. Satu fase per sesi. Jangan mengerjakan fase berikutnya tanpa diminta.
2. Sebelum menulis kode: tulis rencana singkat (file yang disentuh, risiko, cara menguji), lalu tunggu balasan "lanjut".
3. Branch `feat/...` atau `fix/...`. Jangan commit ke `main`. Commit kecil dengan pesan jelas.
4. Urutan: database, logika/API, UI, penanganan error.
5. Buat happy path jalan ujung ke ujung dulu, baru edge case.
6. Sebelum bilang selesai: jalankan lint, typecheck, test, build. Tempelkan hasil sebenarnya. Kalau ada yang gagal atau belum diuji, katakan terus terang.
7. Perbarui `docs/PROGRES.md`: selesai, belum, keputusan, masalah terbuka.

## Kode
- 1 fungsi = 1 tanggung jawab. Nama jelas. Komentar hanya menjelaskan alasan.
- Logika bisnis di `src/lib/`, bukan di komponen.
- Validasi semua input di server dengan Zod.
- Harga, nominal DP, durasi, dan status dihitung di server. Jangan percaya nilai dari browser.
- Uang disimpan sebagai integer rupiah. Waktu disimpan `timestamptz`, ditampilkan `Asia/Jakarta`.

## Keamanan
- Jangan menulis password, secret key, atau nomor rekening di kode, seed, atau commit. `.env.local` masuk `.gitignore`; sediakan `.env.example`.
- `SUPABASE_SECRET_KEY` hanya dipakai di server (`import 'server-only'`).
- RLS aktif di semua tabel. Role `anon` tidak bisa mengakses tabel reservasi.
- Fungsi Postgres `security definer`: set `search_path`, cabut `execute` dari `public`, `anon`, `authenticated`.
- Login admin memakai Supabase Auth. Jangan membuat hashing password atau JWT sendiri. Pendaftaran publik dimatikan.
- Cek peran di server pada setiap aksi admin. Menyembunyikan tombol atau `proxy` saja tidak cukup.
- Tidak membuka CORS; frontend dan API satu origin.
- Log berbentuk JSON: waktu, level, request_id, aksi. Jangan mencatat password, token reservasi, atau nomor WA utuh.

## Desain dan teks
- Clean, minimalis, mulai dari layar 360px. Skill desain disebutkan pemilik proyek di prompt.
- Warna diambil dari foto asli warung: cokelat kayu, hijau rumput, putih.
- Dilarang: ornamen batik/Jawa, klaim pendopo/joglo/gamelan, ilustrasi sebagai pengganti foto, emoji sebagai ikon, gradien hiasan, testimoni/rating/angka karangan, badge Halal tanpa sertifikat dari pemilik.
- Teks Bahasa Indonesia yang lugas. Tombol menyebut aksinya.

## Proyek lama
- Folder `legacy/` hanya referensi. Jangan import apa pun darinya.
- Jangan salin password, nomor rekening/e-wallet, alamat Yogyakarta, email, atau nomor telepon lama.
