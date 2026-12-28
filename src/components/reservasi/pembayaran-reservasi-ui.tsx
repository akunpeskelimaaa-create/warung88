"use client";

import { tautanWhatsApp, type PengaturanPublik } from "@/lib/katalog/format";
import {
  pesanWhatsAppReservasi,
  type KeperluanPesan,
  type ReservasiTampilan,
} from "@/lib/reservasi/tampilan";

export type TautanWa = (keperluan: KeperluanPesan) => string;

export const KELAS_TOMBOL_SEKUNDER =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-wait disabled:text-teks-redup";

export const KELAS_TOMBOL_UTAMA =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-rumput px-5 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-not-allowed disabled:bg-rumput-gelap";

export function kelasLencana(status: string): string {
  if (
    status === "WAITING_CONFIRMATION" ||
    status === "CONFIRMED" ||
    status === "COMPLETED"
  ) {
    return "border-rumput bg-putih text-rumput";
  }
  if (status === "PENDING_PAYMENT") {
    return "border-kayu bg-kertas text-kayu";
  }
  return "border-garis-kontrol bg-kertas text-teks-redup";
}

export function buatTautanWa(
  pengaturan: PengaturanPublik,
  reservasi: ReservasiTampilan,
): TautanWa {
  const ringkasanPesan = {
    kode: reservasi.kode,
    nama: reservasi.nama,
    mulai: reservasi.mulai,
    meja: reservasi.meja,
    nominal_dp: reservasi.nominal_dp,
    items: reservasi.items,
  };
  return (keperluan) =>
    tautanWhatsApp(
      pengaturan.waAdmin,
      pesanWhatsAppReservasi(ringkasanPesan, keperluan),
    );
}
