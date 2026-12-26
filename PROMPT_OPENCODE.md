# Prompt OpenCode: Warung 88

## Cara pakai
1. Salin `AGENTS.md` dan folder `docs/` ke root repo proyek lama.
2. Buka OpenCode di root repo. `AGENTS.md` berisi aturan yang berlaku di semua sesi.
3. Tempel **satu prompt per sesi**, berurutan. Baca rencananya, baru balas "lanjut".
4. Coba sendiri hasilnya di HP sebelum lanjut ke fase berikutnya.
5. Ganti `[SKILL DESAIN]` dengan satu skill pilihanmu. Satu skill desain utama lebih aman daripada beberapa yang saran-sarannya bisa bertabrakan.

## Yang kamu kerjakan sendiri
- Buat dua proyek Supabase (`dev` dan `prod`)
- Di Authentication, matikan pendaftaran pengguna baru, lalu buat akun pemilik dan kasir secara manual
- Isi `.env.local` dan environment variables di Vercel. Jangan tempel secret key ke chat
- Jangan pakai ulang password dari proyek lama; password itu sudah tertulis di riwayat repo

---

## Prompt 0: pahami dan siapkan
```
Baca AGENTS.md dan docs/SPEK.md, lalu pelajari proyek lama ini.
Jangan menulis kode dulu.

1. Rangkum pemahamanmu, maksimal 15 baris.
2. Sebutkan hal di SPEK yang ambigu, bertentangan, atau berisiko.
3. Tulis rencana Fase 0 saja:
   - di branch feat/setup, pindahkan semua file lama ke legacy/
     (kecuali .git, AGENTS.md, dan folder docs/)
   - hapus legacy/uploads/bukti
   - buat proyek Next.js + TypeScript strict + Tailwind di root (folder src/)
     dengan opsi --no-agents-md; jangan menimpa AGENTS.md atau docs/
   - pasang ESLint, Prettier, Vitest, Zod, klien Supabase
   - .gitignore, .env.example, README, docs/PROGRES.md
   - GitHub Actions: lint, typecheck, test, build

Skill: ponytail.
Tunggu aku balas "lanjut".
```

## Prompt 1: database
```
Kerjakan Fase 1: database (SPEK bagian 6-9).
Skill: domain-modeling, authz-security.

- Migrasi SQL di supabase/migrations: tabel, enum, index, constraint anti-bentrok
- Fungsi buat_reservasi dan tandai_sudah_bayar, dengan execute dicabut dari publik
- RLS untuk semua tabel sesuai matriks hak akses
- Bucket Storage dan policy-nya
- Seed: 136 menu dari docs/menu.csv; area dan meja contoh dari
  legacy/database/warung88.sql, deskripsi area ditulis ulang tanpa klaim karangan
- Skrip uji yang membuktikan publishable key tidak bisa membaca reservasi
  dan tidak bisa memanggil fungsi
- Tulis perintah SQL untuk memberi peran pada akun yang kubuat manual

Selesai jika migrasi jalan di proyek dev dari nol dan jumlah menu = 136.
Rencana dulu, tunggu "lanjut".
```

## Prompt 2: logika reservasi
```
Kerjakan Fase 2: logika dan API reservasi (SPEK bagian 5, 7, 10). Belum ada UI.
Skill: tdd, systematic-debugging jika ada test gagal.

Tulis test dulu untuk:
- tumpang tindih waktu, termasuk tepat di batas 20.15
- zona waktu Asia/Jakarta saat server memakai UTC
- jam operasional, jam mulai terakhir 20.00, tanggal tutup, waktu lampau
- hold kedaluwarsa membuat meja kosong
- batas hold per nomor WA dan per IP
- normalisasi nomor 08xx menjadi 628xx
- dua POST serentak: satu 201, satu 409 (ke database dev, bukan mock)

Lalu implementasikan semua endpoint di kontrak API.
Tampilkan output test yang sebenarnya.
```

## Prompt 3: beranda dan menu
```
Kerjakan Fase 3: beranda dan /menu (SPEK bagian 2, 4, 11).
Skill: [SKILL DESAIN], antislop-layoutmobile, anti-slop-writing-id.

Arah: clean dan minimalis, foto asli sebagai pusat perhatian, warna kayu dan hijau.
- Sebelum coding, tunjukkan rencana: 4-6 warna, font, sketsa tata letak HP dan desktop
- Salin foto dari legacy/assets/images ke public/images dan kompres
- Hero sementara: area-outdoor.jpeg. Jangan pakai SVG ilustrasi lama
- Menu 136 item tampil sebagai daftar teks per kategori dengan pencarian
  dan navigasi kategori, bukan 136 kartu
- Data dari database, bukan hardcode
- Ikuti daftar larangan desain di AGENTS.md
```

## Prompt 4: alur reservasi
```
Kerjakan Fase 4: /reservasi dan /reservasi/[token] (SPEK bagian 5 dan 6).
Skill: [SKILL DESAIN], antislop-human, hunt-race-condition (hanya ke localhost
dan proyek dev milikku).

- Denah meja sederhana dengan status kosong, terisi, terlalu kecil.
  Status tidak boleh dibedakan lewat warna saja
- Checkbox persetujuan kebijakan DP sebelum tombol Reservasi
- QRIS, nominal, hitung mundur dari waktu server, tombol "Saya sudah bayar"
- Teks setelahnya persis mengikuti SPEK: menunggu verifikasi, bukan berhasil
- Tombol "Kirim bukti ke WhatsApp" dengan pesan terisi otomatis
- Tangani: meja keburu dipesan, waktu habis, koneksi putus, klik ganda,
  halaman dimuat ulang
- mode_demo menampilkan peringatan dan QRIS contoh
```

## Prompt 5: login dan verifikasi admin
```
Kerjakan Fase 5: /admin/login, antrian verifikasi, daftar reservasi.
Skill: authz-security, hunt-auth-bypass, hunt-idor (hanya ke localhost milikku).

- Supabase Auth, peran pemilik dan kasir, dicek di server pada setiap aksi
- Antrian WAITING_CONFIRMATION paling atas, terlama dulu
- Konfirmasi, tolak (wajib alasan), selesaikan, batalkan, pulihkan yang EXPIRED,
  tandai DP sudah dikembalikan
- Ingatkan di layar: cocokkan dengan mutasi, jangan hanya screenshot
- Nyaman dipakai dari HP kasir
- Uji: akses tanpa login dan akses kasir ke aksi pemilik harus ditolak
```

## Prompt 6: admin pengelolaan
```
Kerjakan Fase 6: /admin/menu, /admin/meja, /admin/pengaturan (SPEK bagian 9).
Skill: [SKILL DESAIN], hunt-file-upload (hanya ke localhost milikku).

- CRUD menu dan kategori, tandai habis; hapus = nonaktifkan
- CRUD area, meja, nominal DP, tanggal tutup
- Pengaturan: QRIS, nama penerima, nomor WA, jam, durasi, jeda, kebijakan,
  tautan, foto hero, mode demo
- Konfirmasi sebelum mengganti QRIS atau nomor WA; catat ke log_aktivitas
- Kasir hanya bisa menandai menu habis/tersedia
```

## Prompt 7: fitur Should (lewati jika deadline mepet)
```
Kerjakan Fase 7, satu per satu, berhenti setelah tiap fitur:
1. Pre-order menu saat reservasi (harga disalin saat pesan, item per ons tidak bisa)
2. Form permintaan rombongan + daftar di admin
3. Laporan per periode + ekspor CSV (cegah CSV injection)
4. Halaman log aktivitas untuk pemilik
Skill: tdd.
```

## Prompt 8: audit dan rilis
```
Fase 8. Laporkan temuan dulu, urut dari yang paling berbahaya. Jangan langsung memperbaiki.
Skill: security-audit, hunt-nextjs, supply-chain-security, web-design-guidelines,
ponytail-review. Uji hanya ke localhost dan proyek dev milikku.

Periksa: RLS, execute pada fungsi, kebocoran secret di bundle dan riwayat git,
IDOR token, rate limit, upload, header keamanan, XSS pada nama/catatan,
dependensi, tampilan 360px, semua Definition of Done di SPEK.

Setelah aku setujui: perbaiki, deploy ke Vercel, perbarui README
(instalasi, env, arsitektur, backup), dan beri daftar uji manual untuk pemilik.
Sebelum rilis, ingatkan aku menghapus legacy/.
```

---

## Prompt bantu

**Ada bug**
```
Skill: systematic-debugging.
Bug: [apa yang terjadi]. Harapan: [seharusnya]. Cara memunculkan: [langkah].
Cari akar masalahnya, tulis test yang gagal, baru perbaiki. Jangan ubah hal lain.
```

**Tutup sesi**
```
Jalankan lint, typecheck, test, build. Perbarui docs/PROGRES.md (selesai, belum,
keputusan, masalah terbuka), lalu commit. Sebutkan apa yang belum kamu uji.
```
