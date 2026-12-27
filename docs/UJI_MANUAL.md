# Uji Manual Pemilik Warung 88

Gunakan daftar ini di deployment Vercel (atau preview) setelah environment variables terisi dan migrasi database terbaru diterapkan. Jangan memakai data pelanggan asli untuk uji; hapus data uji setelah selesai. Untuk uji beban/spam, pakai preview/local, bukan produksi.

## 1. Halaman publik

- [ ] Buka `/` dan `/menu` di HP (360px) dan desktop: foto termuat, tidak ada scroll horizontal, jam buka dan nomor WhatsApp benar.
- [ ] Cari menu dan pilih kategori di `/menu`; hasil dan tombol kosongkan bekerja.
- [ ] Buka `/reservasi` dan `/rombongan` dari navigasi/footer.

## 2. Reservasi meja

- [ ] Pilih tanggal, jam, jumlah tamu, dan meja; isi pre-order bila perlu; centang persetujuan; kirim. Pastikan halaman status menampilkan kode, DP, QRIS asli, hitung mundur, dan tombol `Saya sudah bayar`.
- [ ] Sebagai admin, buka `/admin`, cocokkan pembayaran, lalu konfirmasi. Pastikan status pelanggan berubah menjadi terkonfirmasi setelah polling/muat ulang.
- [ ] Coba nama lebih dari 80 karakter dan catatan lebih dari 300 karakter (form harus membatasi; jika memakai DevTools/curl, API harus menjawab `422` dengan pesan batas panjang dan tidak menyimpan baris).
- [ ] Coba reservasi kedua dengan nomor WA yang sama dalam masa hold; batas hold per WA dan batas per IP tetap berfungsi.

## 3. Permintaan rombongan

- [ ] Kirim permintaan valid dari `/rombongan`; pastikan muncul di `/admin/rombongan` dengan WA ternormalisasi dan data benar.
- [ ] Kirim 6 permintaan dari jaringan yang sama dalam satu jam: permintaan ke-6 harus ditolak dengan pesan terlalu banyak permintaan. (Lakukan di preview/local; tunggu satu jam atau pakai jaringan lain untuk menguji ulang.)
- [ ] Catatan: CAPTCHA belum dipasang; perlindungan saat ini berupa rate limit 5 permintaan/jam per IP.

## 4. Panel admin

- [ ] Login sebagai pemilik; pastikan menu yang tampil sesuai peran pemilik.
- [ ] `/admin/rombongan`: bila ada lebih dari 50 permintaan, tombol `Sebelumnya`/`Berikutnya` bekerja. Pemilik melihat tombol `Hapus permintaan` dengan dialog konfirmasi; setelah dikonfirmasi baris hilang. Jika ada akun kasir, tombol hapus tidak boleh tampil dan aksi hapus harus ditolak server.
- [ ] `/admin/meja`, `/admin/menu`, `/admin/pengaturan`: tambah/ubah data, upload QRIS/hero, dan pastikan perubahan tampil di halaman publik.
- [ ] `/admin/laporan`: filter periode, ringkasan angka, ekspor CSV; buka CSV di Excel/Spreadsheet dan pastikan karakter, baris, serta BOM terbaca benar (sel berawalan `=`, `+`, `-`, `@` tidak dieksekusi).
- [ ] `/admin/log`: aktivitas admin baru muncul dengan pelaku, waktu WIB, dan detail sebelum/sesudah.

## 5. Keamanan dan rilis

- [ ] `curl -I https://<domain>`: ada `X-Frame-Options`, `X-Content-Type-Options`, `Content-Security-Policy`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`; tidak ada `X-Powered-By`. Di Vercel, cek juga bahwa permintaan rombongan tetap terkena rate limit (header IP platform).
- [ ] Tanpa login, `/admin` diarahkan ke `/admin/login`; publishable key tidak bisa membaca tabel `reservasi` atau memanggil RPC.
- [ ] Di dashboard Supabase, aktifkan **Leaked Password Protection** (Auth → Providers/Password security) dan cek ulang advisor security hingga WARN `auth_leaked_password_protection` hilang.
- [ ] Ganti password sementara akun admin dengan password kuat milik pemilik; simpan baik-baik, lalu hapus file kredensial sementara.
- [ ] Pastikan folder `legacy/` sudah dihapus dari disk sebelum rilis publik.
- [ ] Rotasi `SUPABASE_SECRET_KEY` yang pernah tertempel di chat, lalu perbarui nilainya di `.env.local` dan environment variables Vercel.
- [ ] Uji backup: buat dump database + unduh bucket `gambar`, lalu coba restore ke proyek Supabase terpisah (jangan langsung ke produksi).
