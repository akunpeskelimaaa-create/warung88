# Spesifikasi Warung 88

## 1. Masalah
Pelanggan Warung 88 (keluarga, mahasiswa, pekerja, rombongan) harus chat admin untuk tahu menu, harga, dan meja yang kosong. Akibatnya admin repot, pelanggan menunggu, dan jadwal bisa bentrok.

Tujuan: menu dan harga terbuka, ketersediaan meja terlihat langsung, meja terkunci otomatis. WhatsApp hanya dipakai satu kali, untuk mengirim bukti bayar.

## 2. Data warung
- Alamat: Jl. Tengku Amir Hamzah No. Km. 24, Nangka, Kec. Binjai Utara, Kota Binjai, Sumatera Utara 20351
- Buka setiap hari 11.00–22.00 WIB
- Tagline: "Cita Rasa Nusantara dalam Nuansa Hangat Binjai."
- WA admin (sementara, bisa diubah di admin): `6281263909900`
- Instagram: https://www.instagram.com/warung88_binjai/
- GoFood: https://gofood.co.id/medan/restaurant/warung-88-t-amir-hamzah-a3102b5e-9161-4e82-b9fd-5c1c42894ecb
- Menu: `docs/menu.csv` (136 item, 21 kategori; 5 item ikan dijual per ons)

## 3. Prioritas (MoSCoW)
| Tingkat | Isi |
|---|---|
| Must | Beranda, menu lengkap dengan cari dan filter, reservasi + DP via QRIS, tombol WA otomatis, admin (verifikasi, menu, area, meja, pengaturan), login dua peran, responsif |
| Should | Pre-order menu saat reservasi, permintaan rombongan, laporan + ekspor CSV, log aktivitas di admin |
| Could | Unggah bukti bayar di web, galeri, SEO (metadata, data terstruktur restoran), pemantau error |
| Won't | Payment gateway, delivery, aplikasi HP, akun pelanggan, refund otomatis |

## 4. Halaman
- `/` beranda: foto asli, tagline, jam buka, tombol "Reservasi meja", menu pilihan, lokasi
- `/menu`: daftar teks per kategori, pencarian, tanda "Habis". Foto hanya jika ada
- `/reservasi`: tanggal, jam, jumlah tamu, pilih meja, data diri, persetujuan kebijakan
- `/reservasi/[token]`: QRIS, nominal, hitung mundur, lalu status dan tombol WA
- `/rombongan` (Should)
- `/admin/login`, `/admin` (antrian verifikasi), `/admin/reservasi`, `/admin/menu`, `/admin/meja`, `/admin/pengaturan`, `/admin/laporan`, `/admin/log`

## 5. Alur pelanggan
1. Pilih tanggal, jam, jumlah tamu. Sistem menampilkan meja: kosong, terisi, atau terlalu kecil.
2. Pilih meja, isi nama dan nomor WA, baca kebijakan DP, klik **Reservasi**.
3. Meja dikunci 30 menit (`PENDING_PAYMENT`).
4. Halaman pembayaran menampilkan QRIS, nama penerima, nominal DP, dan hitung mundur.
5. Pelanggan membayar, lalu klik **Saya sudah bayar**.
6. Muncul: "Pesanan Anda tercatat dan sedang menunggu verifikasi admin. Screenshot halaman ini beserta bukti transfer, lalu kirim ke WhatsApp admin." Tombol **Kirim bukti ke WhatsApp** membuka `wa.me` dengan pesan berisi kode, nama, tanggal, jam, meja, dan nominal.
7. Admin mencocokkan dengan **mutasi rekening/QRIS** (bukan screenshot saja), lalu menekan Konfirmasi atau Tolak.

Halaman ini tidak boleh menulis "pembayaran berhasil" sebelum admin mengonfirmasi. Web tidak bisa mengetahui apakah uang sudah masuk.

### Status
| Status | Arti | Mengunci meja | Berikutnya |
|---|---|---|---|
| PENDING_PAYMENT | menunggu bayar | ya, sampai kedaluwarsa | WAITING_CONFIRMATION, EXPIRED, CANCELLED |
| WAITING_CONFIRMATION | pelanggan menekan "sudah bayar" | ya, tanpa batas otomatis | CONFIRMED, REJECTED |
| CONFIRMED | DP diterima | ya | COMPLETED, CANCELLED |
| COMPLETED | tamu selesai | tidak | |
| REJECTED, CANCELLED, EXPIRED | batal | tidak | EXPIRED bisa dipulihkan admin jika meja masih kosong |

`WAITING_CONFIRMATION` tidak boleh kedaluwarsa otomatis, supaya meja orang yang sudah membayar tidak lepas. Admin melihat antrian ini paling atas, diurutkan dari yang terlama.

Kalau waktu 30 menit habis padahal pelanggan sudah transfer: tampilkan tombol WA berisi kode reservasi. Admin bisa memulihkan atau mengembalikan DP.

## 6. Aturan bisnis
| Aturan | Default | Disimpan di |
|---|---|---|
| Lama kunci sebelum bayar | 30 menit | pengaturan |
| Durasi makan | 120 menit | pengaturan |
| Jeda bersih meja | 15 menit | pengaturan |
| DP | Rp100.000 per reservasi, bisa beda per area | area.nominal_dp |
| Jam mulai yang bisa dipilih | 11.00–20.00, tiap 30 menit | dihitung dari jam buka, tutup, durasi |
| Paling cepat memesan | 1 jam sebelum jam mulai | pengaturan |
| Paling jauh memesan | 30 hari | pengaturan |
| Hold aktif per nomor WA | maksimal 2 | server |
| Reservasi baru per IP | maksimal 5 per jam (IP disimpan sebagai hash) | server |

Teks kebijakan default (bisa diubah pemilik):
> DP memotong tagihan makan Anda. Jika Anda membatalkan atau tidak datang, DP tidak dikembalikan. Jika Warung 88 menolak atau membatalkan reservasi, DP dikembalikan penuh.

Sisa bayar di kasir = `max(0, total pesanan - DP)`. Item per ons tidak bisa di-pre-order; harganya dihitung di kasir.

## 7. Anti-bentrok
`selesai = mulai + durasi`, `terkunci_sampai = selesai + jeda`. Keduanya disimpan saat reservasi dibuat, sehingga perubahan pengaturan tidak menggeser jadwal lama.

Bentrok jika `baru.mulai < ada.terkunci_sampai` DAN `baru.terkunci_sampai > ada.mulai`. Contoh: mulai 18.00 mengunci sampai 20.15.

Jaminan utama ada di database:
```sql
create extension if not exists btree_gist;
alter table reservasi add constraint reservasi_anti_bentrok
  exclude using gist (meja_id with =, tstzrange(mulai, terkunci_sampai, '[)') with &&)
  where (status in ('PENDING_PAYMENT','WAITING_CONFIRMATION','CONFIRMED'));
```

Fungsi `buat_reservasi` (satu transaksi):
1. `select ... from meja where id = p_meja for update`
2. Ubah hold meja itu yang sudah lewat waktu menjadi `EXPIRED`
3. Cek meja aktif, kapasitas, jam, tanggal tutup, dan batas hold
4. Insert. Tangkap `exclusion_violation` dan kembalikan `MEJA_TERISI`

Fungsi `tandai_sudah_bayar(token)` hanya mengubah `PENDING_PAYMENT` yang belum lewat waktu. Pemulihan oleh admin mengubah `EXPIRED` menjadi `CONFIRMED` dan tetap tunduk pada constraint di atas.

Kueri ketersediaan menganggap `PENDING_PAYMENT` yang sudah lewat waktu sebagai kosong. Dengan begitu tidak perlu cron.

## 8. Database
```mermaid
erDiagram
  area ||--o{ meja : memiliki
  meja ||--o{ reservasi : dipesan
  kategori_menu ||--o{ menu : berisi
  reservasi ||--o{ reservasi_item : memuat
  menu ||--o{ reservasi_item : dipilih
  profil ||--o{ log_aktivitas : melakukan
```

| Tabel | Kolom |
|---|---|
| profil | id (= auth.users.id), nama, peran (`pemilik`, `kasir`), aktif |
| pengaturan (1 baris) | nama_warung, alamat, jam_buka, jam_tutup, wa_admin, qris_path, nama_penerima, durasi_menit, jeda_menit, hold_menit, min_jam_sebelum, maks_hari, kebijakan_dp, ig_url, gofood_url, maps_url, hero_path, mode_demo |
| area | id, nama, deskripsi, foto_path, nominal_dp, aktif |
| meja | id, area_id, nomor (unik), kapasitas, aktif |
| kategori_menu | id, nama, urutan |
| menu | id, kategori_id, nama, harga, satuan (`porsi`, `ons`), foto_path, tersedia, aktif, urutan |
| reservasi | id, kode (unik, `W88-YYYYMMDD-XXXX`), token (acak ≥32 karakter, unik), nama, no_wa, meja_id, jumlah_tamu, catatan, mulai, selesai, terkunci_sampai, nominal_dp, status, kedaluwarsa_pada, ip_hash, diverifikasi_oleh, diverifikasi_pada, alasan, dp_dikembalikan_pada, dibuat_pada |
| reservasi_item | reservasi_id, menu_id, nama_saat_pesan, harga_saat_pesan, jumlah |
| permintaan_rombongan | id, nama, no_wa, tanggal, jam, jumlah_tamu, catatan, status |
| tanggal_tutup | tanggal, alasan |
| log_aktivitas | id, pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah, waktu |

Seed: menu dari `menu.csv`; 4 area (Aula, Lesehan, VIP, Outdoor) dan 24 meja dari `legacy/database/warung88.sql` sebagai data contoh yang harus dicek pemilik. Deskripsi area ditulis ulang tanpa klaim yang tidak ada.

## 9. Hak akses
| Aksi | Publik | Kasir | Pemilik |
|---|---|---|---|
| Lihat menu, area, meja aktif | ya | ya | ya |
| Buat reservasi, lihat miliknya lewat token | ya | ya | ya |
| Lihat semua reservasi, konfirmasi, tolak, selesaikan | | ya | ya |
| Tandai menu habis/tersedia | | ya | ya |
| Ubah menu, harga, area, meja, tanggal tutup | | | ya |
| Ubah QRIS, nomor WA, DP, pengaturan, pengguna | | | ya |
| Lihat laporan dan log | | | ya |

Setiap perubahan QRIS, nomor WA, harga, dan DP masuk log. Itu jalur uang.

Unggah gambar ke Supabase Storage (bukan folder `/uploads`; filesystem Vercel tidak permanen): JPG/PNG/WEBP, maksimal 2 MB, jenis file dicek dari isinya di server, nama file diacak, hanya pemilik. Atur `serverActions.bodySizeLimit` ke `3mb` jika unggah lewat Server Action.

## 10. Kontrak API
| Method dan URL | Request | Respons sukses | Error |
|---|---|---|---|
| GET `/api/ketersediaan` | `tanggal, jam, tamu` | 200 `{meja:[{id,nomor,area,kapasitas,nominal_dp,status}]}` | 422 |
| POST `/api/reservasi` | `{nama, no_wa, meja_id, tanggal, jam, tamu, catatan?, items?, setuju:true}` | 201 `{token, kode, nominal_dp, kedaluwarsa_pada}` | 409 `MEJA_TERISI`, 422 `VALIDASI`, 429 `TERLALU_BANYAK` |
| GET `/api/reservasi/[token]` | | 200 data reservasi itu saja | 404 |
| POST `/api/reservasi/[token]/sudah-bayar` | | 200 `{status}` | 404, 409, 410 `KEDALUWARSA` |
| GET `/api/health` | | 200 `{ok:true}` (mengecek database) | 503 |

Format error: `{error:{kode, pesan}}`. Aksi admin memakai Server Actions yang mengecek sesi dan peran.

`.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `IP_HASH_SALT`, `NEXT_PUBLIC_SITE_URL`.

## 11. Non-fungsional
- Konten utama tampil di bawah 2,5 detik di jaringan seluler biasa; gambar dioptimalkan
- Responsif dari 360px; kontras WCAG AA; fokus keyboard terlihat
- Data pelanggan yang dikumpulkan hanya nama, nomor WA, dan catatan, disertai penjelasan singkat penggunaannya di form
- `mode_demo = true`: tampil peringatan "Versi percobaan, jangan mentransfer uang" dan gambar QRIS contoh

## 12. Definition of Done
Berlaku untuk semua fitur: lint, typecheck, test, build lulus; dicek di 360px dan desktop; input salah menampilkan pesan yang jelas; aksi terlarang ditolak server; `PROGRES.md` diperbarui.

Khusus:
- Reservasi: dua permintaan serentak untuk meja dan jam sama menghasilkan tepat satu 201 dan satu 409
- Hold yang lewat waktu membuat meja kosong lagi
- Publishable key tidak bisa membaca reservasi atau memanggil `buat_reservasi`
- Kasir tidak bisa mengubah QRIS atau harga, juga lewat request langsung
- Total menu cocok dengan `menu.csv` (136)

## 13. Estimasi PERT (jam kerja)
`E = (O + 4M + P) / 6`. Angka ini perkiraan awal untuk satu orang dibantu OpenCode, bukan hasil ukur. Ganti setelah Fase 1–2 selesai.

| Fase | Isi | O | M | P | E |
|---|---|---|---|---|---|
| 0 | Setup | 2 | 3 | 6 | 3,3 |
| 1 | Database, RLS, seed | 4 | 6 | 10 | 6,3 |
| 2 | Logika reservasi + test | 3 | 5 | 10 | 5,5 |
| 3 | Beranda dan menu | 4 | 7 | 12 | 7,3 |
| 4 | Alur reservasi + QRIS + WA | 5 | 8 | 14 | 8,5 |
| 5 | Login dan verifikasi admin | 4 | 6 | 12 | 6,7 |
| 6 | Admin menu, meja, pengaturan | 5 | 8 | 14 | 8,5 |
| 7 | Fitur Should | 4 | 7 | 12 | 7,3 |
| 8 | Uji keamanan, deploy, dokumentasi | 3 | 5 | 10 | 5,5 |

Must (tanpa Fase 7): sekitar 52 jam. Dengan Should: sekitar 59 jam. Kalau deadline mepet, lewati Fase 7. Jangan memangkas Fase 2 atau 8.

## 14. Rilis dan perawatan
- Dua proyek Supabase gratis: `dev` untuk pengujian, `prod` untuk rilis
- CI GitHub Actions: lint, typecheck, test, build pada setiap pull request
- Vercel Hobby selama masih tugas. Kalau dipakai warung sungguhan, pindah ke Netlify Free atau Vercel Pro, karena Hobby hanya untuk non-komersial
- Proyek Supabase gratis dijeda setelah seminggu tidak aktif. Pemeriksa uptime ke `/api/health` membantu mencegahnya
- Tidak ada backup harian otomatis di paket gratis: ekspor database tiap minggu (`supabase db dump`)
- 24–48 jam setelah rilis: periksa log error dan kecepatan; catat keluhan pengguna

## 15. Perlu dikonfirmasi pemilik
- [ ] Gambar QRIS asli dan nama penerima
- [ ] Nomor WA admin asli
- [ ] Jumlah area, meja, dan kapasitasnya
- [ ] Durasi 2 jam dan jeda 15 menit
- [ ] DP sama untuk semua area atau berbeda
- [ ] Kebijakan DP hangus. Pasal 18 ayat (1) huruf c UU 8/1999 melarang klausula baku yang memberi pelaku usaha hak menolak mengembalikan uang yang sudah dibayar, jadi minta ditinjau sebelum dipakai publik
- [ ] Foto tampak depan milik sendiri (sementara pakai `area-outdoor.jpeg`, yang ber-watermark akun TikTok lain)
