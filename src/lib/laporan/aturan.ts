import { z } from "zod";
import { STATUS_RESERVASI, type StatusReservasi } from "@/lib/admin/layanan";
import { tanggalValid } from "@/lib/reservasi/aturan";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
  type ItemPreOrderTersimpan,
} from "@/lib/reservasi/preorder";

export type PeriodeLaporan = {
  mulai: string;
  sampai: string;
};

export type BarisLaporan = {
  id: number;
  kode: string;
  nama: string;
  no_wa: string;
  jumlah_tamu: number;
  catatan: string | null;
  mulai: string;
  status: string;
  nominal_dp: number;
  items: readonly ItemPreOrderTersimpan[];
};

export type RingkasanLaporan = {
  jumlahReservasi: number;
  jumlahTamu: number;
  perStatus: Record<StatusReservasi, number>;
  dpTerkonfirmasi: number;
  totalPreOrder: number;
  perkiraanSisaBayar: number;
};

const STATUS_BAYAR = new Set<string>(["CONFIRMED", "COMPLETED"]);
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;

function tambahHari(tanggal: string, jumlah: number): string {
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  waktu.setUTCDate(waktu.getUTCDate() + jumlah);
  return waktu.toISOString().slice(0, 10);
}

export function periodeBulanBerjalan(sekarang: Date): PeriodeLaporan {
  const hariIni = tanggalWib(sekarang.toISOString());
  const tahun = Number(hariIni.slice(0, 4));
  const bulan = Number(hariIni.slice(5, 7));
  const mulai = `${String(tahun).padStart(4, "0")}-${String(bulan).padStart(2, "0")}-01`;
  const akhirBulan = new Date(Date.UTC(tahun, bulan, 0));
  return { mulai, sampai: akhirBulan.toISOString().slice(0, 10) };
}

const skemaPeriode = z.object({
  mulai: z.string().trim().refine(tanggalValid).optional(),
  sampai: z.string().trim().refine(tanggalValid).optional(),
});

export function normalisasiPeriodeLaporan(
  input: { mulai?: string | null; sampai?: string | null },
  sekarang: Date,
): PeriodeLaporan {
  const bawaan = periodeBulanBerjalan(sekarang);
  const parsed = skemaPeriode.safeParse({
    mulai: input.mulai ?? undefined,
    sampai: input.sampai ?? undefined,
  });
  if (!parsed.success) return bawaan;

  const mulai = parsed.data.mulai ?? bawaan.mulai;
  const sampai = parsed.data.sampai ?? bawaan.sampai;
  if (mulai > sampai) return bawaan;
  return { mulai, sampai };
}

export function rentangWaktuLaporan(periode: PeriodeLaporan): {
  awal: string;
  akhir: string;
} {
  return {
    awal: `${periode.mulai}T00:00:00+07:00`,
    akhir: `${tambahHari(periode.sampai, 1)}T00:00:00+07:00`,
  };
}

export function tanggalWib(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "";
  return new Date(waktu.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 10);
}

export function jamWib(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "";
  return new Date(waktu.getTime() + OFFSET_WIB_MS).toISOString().slice(11, 16);
}

export function ringkasLaporan(
  daftar: readonly BarisLaporan[],
): RingkasanLaporan {
  const perStatus = Object.fromEntries(
    STATUS_RESERVASI.map((status) => [status, 0]),
  ) as Record<StatusReservasi, number>;

  let jumlahTamu = 0;
  let dpTerkonfirmasi = 0;
  let totalPreOrder = 0;
  let perkiraanSisaBayar = 0;

  for (const baris of daftar) {
    jumlahTamu += baris.jumlah_tamu;
    if (baris.status in perStatus) {
      perStatus[baris.status as StatusReservasi] += 1;
    }
    totalPreOrder += hitungTotalPreOrder(baris.items);
    if (STATUS_BAYAR.has(baris.status)) {
      dpTerkonfirmasi += baris.nominal_dp;
      perkiraanSisaBayar += hitungPerkiraanSisaBayar(
        hitungTotalPreOrder(baris.items),
        baris.nominal_dp,
      );
    }
  }

  return {
    jumlahReservasi: daftar.length,
    jumlahTamu,
    perStatus,
    dpTerkonfirmasi,
    totalPreOrder,
    perkiraanSisaBayar,
  };
}

export function amanSelCsv(nilai: string | number | null | undefined): string {
  const teks = nilai === null || nilai === undefined ? "" : String(nilai);
  return /^[=+\-@\t\r]/.test(teks) ? `'${teks}` : teks;
}

function selCsv(nilai: string | number | null | undefined): string {
  const aman = amanSelCsv(nilai);
  return /[",\r\n]/.test(aman) ? `"${aman.replace(/"/g, '""')}"` : aman;
}

const KEPALA_CSV = [
  "Kode",
  "Nama",
  "No WhatsApp",
  "Jumlah Tamu",
  "Tanggal Mulai",
  "Jam Mulai",
  "Status",
  "DP",
  "Total Pre-Order",
  "Perkiraan Sisa Bayar",
  "Item Pre-Order",
  "Catatan",
];

export function buatCsvLaporan(daftar: readonly BarisLaporan[]): string {
  const baris = daftar.map((item) => {
    const totalPreOrder = hitungTotalPreOrder(item.items);
    const ringkasanItem = item.items
      .map((preOrder) => `${preOrder.nama_saat_pesan} x${preOrder.jumlah}`)
      .join("; ");

    return [
      item.kode,
      item.nama,
      item.no_wa,
      item.jumlah_tamu,
      tanggalWib(item.mulai),
      jamWib(item.mulai),
      item.status,
      item.nominal_dp,
      totalPreOrder,
      hitungPerkiraanSisaBayar(totalPreOrder, item.nominal_dp),
      ringkasanItem,
      item.catatan ?? "",
    ]
      .map(selCsv)
      .join(",");
  });

  return `\uFEFF${[KEPALA_CSV.join(","), ...baris].join("\r\n")}\r\n`;
}
