"use client";

import { tampilkanBantuanAdmin } from "@/lib/reservasi/pembayaran";
import { KELAS_TOMBOL_UTAMA, type TautanWa } from "./pembayaran-reservasi-ui";

type Props = {
  status: string;
  kode: string;
  wa: TautanWa;
};

function BagianKirimBukti({ href }: { href: string }) {
  return (
    <section
      aria-labelledby="judul-langkah"
      className="border border-garis bg-putih p-5 sm:p-6"
    >
      <h2
        id="judul-langkah"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Langkah berikutnya
      </h2>
      <p className="mt-2 text-isi text-teks-redup">
        Tombol di bawah membuka WhatsApp dengan pesan berisi kode, nama,
        tanggal, jam, meja, dan nominal DP. Lampirkan screenshot halaman ini
        beserta bukti transfer.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${KELAS_TOMBOL_UTAMA} mt-5`}
      >
        Kirim bukti ke WhatsApp
      </a>
    </section>
  );
}

function BagianKirimKode({ href }: { href: string }) {
  return (
    <section
      aria-labelledby="judul-kedaluwarsa"
      className="border border-garis bg-putih p-5 sm:p-6"
    >
      <h2
        id="judul-kedaluwarsa"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Kirim kode reservasi
      </h2>
      <p className="mt-2 text-isi text-teks-redup">
        Jika Anda sudah transfer, kirim kode reservasi ke WhatsApp admin agar
        dicek. Tombol di bawah membuka WhatsApp dengan data reservasi.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${KELAS_TOMBOL_UTAMA} mt-5`}
      >
        Kirim kode reservasi ke WhatsApp
      </a>
    </section>
  );
}

function BagianKodeReservasi({ kode }: { kode: string }) {
  return (
    <section
      aria-labelledby="judul-kode-reservasi"
      className="border border-garis bg-putih p-5 sm:p-6"
    >
      <h2
        id="judul-kode-reservasi"
        className="font-judul text-lead font-bold text-tinta"
      >
        Kode reservasi
      </h2>
      <p className="mt-2 break-words font-judul text-judul font-bold tracking-wide text-tinta">
        {kode}
      </p>
      <p className="mt-2 text-isi text-teks-redup">
        Tunjukkan halaman ini atau sebutkan kode reservasi saat datang.
      </p>
    </section>
  );
}

function BagianHubungiAdmin({ href }: { href: string }) {
  return (
    <section
      aria-labelledby="judul-bantuan"
      className="border border-garis bg-putih p-5 sm:p-6"
    >
      <h2
        id="judul-bantuan"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Hubungi admin
      </h2>
      <p className="mt-2 text-isi text-teks-redup">
        Hubungi admin lewat WhatsApp bila ada pertanyaan tentang reservasi ini.
        Tombol di bawah membuka WhatsApp dengan data reservasi.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${KELAS_TOMBOL_UTAMA} mt-5`}
      >
        Hubungi admin lewat WhatsApp
      </a>
    </section>
  );
}

export function BagianLangkahReservasi({ status, kode, wa }: Props) {
  return (
    <>
      {status === "WAITING_CONFIRMATION" && (
        <BagianKirimBukti href={wa("bukti")} />
      )}
      {status === "EXPIRED" && <BagianKirimKode href={wa("kedaluwarsa")} />}
      {(status === "CONFIRMED" || status === "COMPLETED") && (
        <BagianKodeReservasi kode={kode} />
      )}
      {tampilkanBantuanAdmin(status) && (
        <BagianHubungiAdmin href={wa("umum")} />
      )}
    </>
  );
}
