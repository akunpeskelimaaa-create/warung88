"use client";

import Image from "next/image";
import { formatRupiah, type PengaturanPublik } from "@/lib/katalog/format";
import {
  formatHitungMundur,
  formatTanggalWaktuJakarta,
} from "@/lib/reservasi/tampilan";
import {
  KELAS_TOMBOL_SEKUNDER,
  KELAS_TOMBOL_UTAMA,
  type TautanWa,
} from "./pembayaran-reservasi-ui";

type Props = {
  nominalDp: number;
  kedaluwarsaPada: string;
  sisaMs: number;
  habis: boolean;
  pengaturan: PengaturanPublik;
  qrisUrl: string | null;
  galatAksi: string | null;
  mengirimSudahBayar: boolean;
  wa: TautanWa;
  onKirimSudahBayar: () => Promise<void>;
};

function KartuQris({
  qrisUrl,
  pengaturan,
  wa,
}: Pick<Props, "qrisUrl" | "pengaturan" | "wa">) {
  if (qrisUrl) {
    return (
      <div>
        <div className="w-full max-w-[13rem] border border-garis bg-putih p-3">
          <Image
            src={qrisUrl}
            alt="Kode QRIS untuk pembayaran DP reservasi"
            width={512}
            height={512}
            unoptimized
            className="h-auto w-full"
          />
        </div>
        {pengaturan.namaPenerima && (
          <p className="mt-2 text-mikro text-teks-redup">
            Atas nama: {pengaturan.namaPenerima}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="border border-garis bg-kertas p-4">
      <p className="text-isi font-medium text-tinta">
        Gambar QRIS belum tersedia
      </p>
      <p className="mt-1 text-mikro text-teks-redup">
        Minta QRIS pembayaran ke admin lewat WhatsApp.
      </p>
      <a
        href={wa("umum")}
        target="_blank"
        rel="noopener noreferrer"
        className={`${KELAS_TOMBOL_SEKUNDER} mt-3`}
      >
        Minta QRIS lewat WhatsApp
      </a>
    </div>
  );
}

function CaraMembayar() {
  return (
    <div className="min-w-0">
      <h3 className="font-judul text-lead font-bold text-tinta">
        Cara membayar
      </h3>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-isi text-teks-redup">
        <li>Scan QRIS atau minta gambar QRIS ke admin.</li>
        <li>Transfer tepat sebesar nominal DP.</li>
        <li>
          Klik Saya sudah bayar, lalu kirim screenshot halaman ini beserta bukti
          transfer ke WhatsApp admin.
        </li>
      </ol>
      <p className="mt-2 text-mikro text-teks-redup">
        Meja ditahan sampai admin memverifikasi pembayaran.
      </p>
    </div>
  );
}

function HitungMundurPembayaran({
  sisaMs,
  habis,
  kedaluwarsaPada,
}: Pick<Props, "sisaMs" | "habis" | "kedaluwarsaPada">) {
  return (
    <div className="mt-5 border-y border-garis py-4">
      <p className="text-mikro text-teks-redup">Sisa waktu pembayaran</p>
      <p
        role="timer"
        className="mt-1 font-judul text-judul font-bold text-tinta tabular-nums"
      >
        {formatHitungMundur(sisaMs)}
      </p>
      <p className="mt-1 text-mikro text-teks-redup">
        Bayar sebelum {formatTanggalWaktuJakarta(kedaluwarsaPada)}
      </p>
      {habis && (
        <p role="status" className="mt-2 text-isi font-medium text-kayu">
          Waktu pembayaran habis. Memeriksa status reservasi...
        </p>
      )}
    </div>
  );
}

function TombolSudahBayar({
  habis,
  mengirimSudahBayar,
  onKirimSudahBayar,
}: Pick<Props, "habis" | "mengirimSudahBayar" | "onKirimSudahBayar">) {
  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => void onKirimSudahBayar()}
        disabled={habis || mengirimSudahBayar}
        className={KELAS_TOMBOL_UTAMA}
      >
        {habis
          ? "Waktu pembayaran habis"
          : mengirimSudahBayar
            ? "Mengirim konfirmasi..."
            : "Saya sudah bayar"}
      </button>
    </div>
  );
}

export function BagianPembayaranDp({
  nominalDp,
  kedaluwarsaPada,
  sisaMs,
  habis,
  pengaturan,
  qrisUrl,
  galatAksi,
  mengirimSudahBayar,
  wa,
  onKirimSudahBayar,
}: Props) {
  return (
    <section
      aria-labelledby="judul-pembayaran"
      className="border border-garis bg-putih p-5 sm:p-6"
    >
      <h2
        id="judul-pembayaran"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Pembayaran DP
      </h2>

      <p className="mt-4 font-judul text-judul font-bold text-tinta tabular-nums">
        {formatRupiah(nominalDp)}
      </p>

      {pengaturan.modeDemo && (
        <p
          role="note"
          className="mt-4 border border-kayu bg-kertas px-4 py-3 text-isi font-medium text-tinta"
        >
          Versi percobaan, jangan mentransfer uang
        </p>
      )}

      <HitungMundurPembayaran
        sisaMs={sisaMs}
        habis={habis}
        kedaluwarsaPada={kedaluwarsaPada}
      />

      <div className="mt-5 grid gap-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:items-start">
        <KartuQris qrisUrl={qrisUrl} pengaturan={pengaturan} wa={wa} />
        <CaraMembayar />
      </div>

      {galatAksi && (
        <div role="alert" className="mt-5 border border-kayu bg-kertas p-4">
          <p className="text-isi text-tinta">{galatAksi}</p>
        </div>
      )}

      <TombolSudahBayar
        habis={habis}
        mengirimSudahBayar={mengirimSudahBayar}
        onKirimSudahBayar={onKirimSudahBayar}
      />
    </section>
  );
}
