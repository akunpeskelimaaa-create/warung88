import { z } from "zod";

export const PER_HALAMAN_LOG = 50;

export const SEMUA_ENTITAS = "SEMUA" as const;

export const ENTITAS_LOG = [
  { nilai: "reservasi", label: "Reservasi" },
  { nilai: "kategori_menu", label: "Kategori menu" },
  { nilai: "menu", label: "Menu" },
  { nilai: "area", label: "Area" },
  { nilai: "meja", label: "Meja" },
  { nilai: "tanggal_tutup", label: "Tanggal tutup" },
  { nilai: "pengaturan", label: "Pengaturan" },
] as const;

export type EntitasLog = (typeof ENTITAS_LOG)[number]["nilai"];
export type FilterEntitasLog = typeof SEMUA_ENTITAS | EntitasLog;

export type FilterLog = {
  entitas: FilterEntitasLog;
  halaman: number;
};

const NILAI_ENTITAS = [
  SEMUA_ENTITAS,
  ...ENTITAS_LOG.map((item) => item.nilai),
] as [FilterEntitasLog, ...FilterEntitasLog[]];

const skemaFilterLog = z.object({
  entitas: z.enum(NILAI_ENTITAS).catch(SEMUA_ENTITAS),
  halaman: z.coerce.number().int().positive().catch(1),
});

export function normalisasiFilterLog(input: {
  entitas?: string | null;
  halaman?: string | null;
}): FilterLog {
  return skemaFilterLog.parse({
    entitas: input.entitas ?? SEMUA_ENTITAS,
    halaman: input.halaman ?? "1",
  });
}

export function labelEntitas(nilai: string): string {
  return ENTITAS_LOG.find((item) => item.nilai === nilai)?.label ?? nilai;
}

const LABEL_AKSI: Record<string, string> = {
  "reservasi.konfirmasi": "Konfirmasi reservasi",
  "reservasi.tolak": "Tolak reservasi",
  "reservasi.selesaikan": "Selesaikan reservasi",
  "reservasi.batalkan": "Batalkan reservasi",
  "reservasi.pulihkan": "Pulihkan reservasi",
  "reservasi.tandai_dp_dikembalikan": "Tandai DP dikembalikan",
  "kategori.buat": "Buat kategori menu",
  "kategori.ubah": "Ubah kategori menu",
  "kategori.nonaktifkan": "Nonaktifkan kategori menu",
  "menu.buat": "Buat menu",
  "menu.ubah": "Ubah menu",
  "menu.nonaktifkan": "Nonaktifkan menu",
  "menu.tersedia": "Ubah ketersediaan menu",
  "area.buat": "Buat area",
  "area.ubah": "Ubah area",
  "area.nonaktifkan": "Nonaktifkan area",
  "meja.buat": "Buat meja",
  "meja.ubah": "Ubah meja",
  "meja.nonaktifkan": "Nonaktifkan meja",
  "tanggal_tutup.buat": "Tambah tanggal tutup",
  "tanggal_tutup.ubah": "Ubah tanggal tutup",
  "tanggal_tutup.hapus": "Hapus tanggal tutup",
  "pengaturan.ubah": "Ubah pengaturan umum",
  "pengaturan.wa": "Ubah nomor WA admin",
  "pengaturan.qris": "Ubah QRIS",
  "pengaturan.pembayaran": "Ubah pengaturan pembayaran",
  "pengaturan.hero": "Ubah hero",
};

export function labelAksiLog(aksi: string): string {
  return LABEL_AKSI[aksi] ?? aksi;
}

export function rentangHalaman(halaman: number): {
  dari: number;
  sampai: number;
} {
  const dari = (halaman - 1) * PER_HALAMAN_LOG;
  return { dari, sampai: dari + PER_HALAMAN_LOG - 1 };
}

export function hitungTotalHalaman(total: number): number {
  return total <= 0 ? 1 : Math.ceil(total / PER_HALAMAN_LOG);
}

export function hitungRentangTampilan(
  total: number,
  halaman: number,
): { awal: number; akhir: number } {
  if (total <= 0) return { awal: 0, akhir: 0 };
  const awal = (halaman - 1) * PER_HALAMAN_LOG + 1;
  return { awal, akhir: Math.min(total, halaman * PER_HALAMAN_LOG) };
}

export function tautanHalamanLog(
  entitas: FilterEntitasLog,
  halaman: number,
): string {
  const params = new URLSearchParams();
  if (entitas !== SEMUA_ENTITAS) params.set("entitas", entitas);
  if (halaman > 1) params.set("halaman", String(halaman));
  const query = params.toString();
  return query ? `/admin/log?${query}` : "/admin/log";
}

export function formatJsonLog(nilai: unknown): string | null {
  if (nilai === null || nilai === undefined) return null;
  try {
    const teks = JSON.stringify(nilai, null, 2);
    return teks === undefined ? null : teks;
  } catch {
    return String(nilai);
  }
}
