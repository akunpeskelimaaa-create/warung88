"use client";

import { STATUS_DIPANTAU } from "@/lib/reservasi/pembayaran";
import type {
  ReservasiTampilan,
  RingkasanStatus,
} from "@/lib/reservasi/tampilan";
import { kelasLencana, KELAS_TOMBOL_SEKUNDER } from "./pembayaran-reservasi-ui";

type PropsKepala = {
  reservasi: ReservasiTampilan;
  ringkasan: RingkasanStatus;
};

export function KepalaStatusReservasi({ reservasi, ringkasan }: PropsKepala) {
  return (
    <>
      <p className="text-mikro font-medium text-teks-redup">Reservasi meja</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="min-w-0 break-words font-judul text-judul font-bold text-tinta">
          Reservasi {reservasi.kode}
        </h1>
        <span
          className={`inline-flex shrink-0 items-center rounded-[2px] border px-3 py-1 text-mikro font-medium ${kelasLencana(reservasi.status)}`}
        >
          {ringkasan.label}
        </span>
      </div>
    </>
  );
}

type PropsStatus = {
  reservasi: ReservasiTampilan;
  ringkasan: RingkasanStatus;
  memuatManual: boolean;
  onMuatStatus: () => void;
};

export function BagianStatusReservasi({
  reservasi,
  ringkasan,
  memuatManual,
  onMuatStatus,
}: PropsStatus) {
  return (
    <section
      aria-labelledby="judul-status"
      className="mt-6 border-y border-garis py-6"
    >
      <h2
        id="judul-status"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        {ringkasan.judul}
      </h2>
      <p className="mt-2 max-w-2xl text-isi text-teks-redup">
        {ringkasan.keterangan}
      </p>
      {reservasi.alasan && (
        <p className="mt-3 max-w-2xl text-isi text-tinta">
          <span className="font-medium">Alasan:</span> {reservasi.alasan}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={onMuatStatus}
          disabled={memuatManual}
          className={KELAS_TOMBOL_SEKUNDER}
        >
          {memuatManual ? "Memuat status..." : "Muat ulang status"}
        </button>
        {STATUS_DIPANTAU.has(reservasi.status) && (
          <p className="text-mikro text-teks-redup">
            Status diperbarui otomatis setiap 15 detik.
          </p>
        )}
      </div>
    </section>
  );
}

type PropsPeringatan = {
  pesan: string | null;
  memuatManual: boolean;
  onMuatStatus: () => void;
};

export function PeringatanPolling({
  pesan,
  memuatManual,
  onMuatStatus,
}: PropsPeringatan) {
  if (!pesan) return null;
  return (
    <div
      role="alert"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-kayu bg-kertas p-4"
    >
      <p className="min-w-0 text-isi text-tinta">{pesan}</p>
      <button
        type="button"
        onClick={onMuatStatus}
        disabled={memuatManual}
        className={KELAS_TOMBOL_SEKUNDER}
      >
        Coba muat ulang status
      </button>
    </div>
  );
}
