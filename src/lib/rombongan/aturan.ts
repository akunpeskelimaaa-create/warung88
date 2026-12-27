import { z } from "zod";
import {
  daftarSlot,
  normalisasiNoWa,
  rentangTanggal,
  tanggalValid,
} from "@/lib/reservasi/aturan";

export const MAKS_TAMU = 500;
export const MAKS_CATATAN = 500;
export const PER_HALAMAN_ROMBONGAN = 50;
export const DURASI_SLOT_ROMBONGAN_MENIT = 30;
export const PESAN_TANGGAL_TUTUP =
  "Warung 88 tutup pada tanggal tersebut. Pilih tanggal lain.";

export type BatasRombongan = {
  jamBuka: string;
  jamTutup: string;
  maksHari: number;
};

export type DataPermintaanRombongan = {
  nama: string;
  no_wa: string;
  tanggal: string;
  jam: string;
  jumlah_tamu: number;
  catatan: string | null;
};

export type StatusFormRombongan =
  { ok: true; pesan: string } | { ok: false; pesan: string };

export type HasilValidasiRombongan =
  { ok: true; data: DataPermintaanRombongan } | { ok: false; pesan: string };

export function normalisasiHalamanRombongan(nilai?: string | null): number {
  const halaman = Number(nilai);
  return Number.isSafeInteger(halaman) && halaman > 0 ? halaman : 1;
}

export function rentangHalamanRombongan(halaman: number): {
  dari: number;
  sampai: number;
} {
  const dari = (halaman - 1) * PER_HALAMAN_ROMBONGAN;
  return { dari, sampai: dari + PER_HALAMAN_ROMBONGAN - 1 };
}

export function totalHalamanRombongan(total: number): number {
  return total <= 0 ? 1 : Math.ceil(total / PER_HALAMAN_ROMBONGAN);
}

export function daftarSlotRombongan(
  pengaturan: Pick<BatasRombongan, "jamBuka" | "jamTutup">,
): string[] {
  return daftarSlot({
    jamBuka: pengaturan.jamBuka,
    jamTutup: pengaturan.jamTutup,
    durasiMenit: DURASI_SLOT_ROMBONGAN_MENIT,
  });
}

export function rentangTanggalRombongan(
  pengaturan: Pick<BatasRombongan, "maksHari">,
  sekarang: Date,
): { min: string; maks: string } {
  return rentangTanggal(pengaturan, sekarang);
}

const skemaPermintaan = z.object({
  nama: z
    .string({ error: "Nama wajib diisi." })
    .trim()
    .min(2, { error: "Nama minimal 2 karakter." })
    .max(80, { error: "Nama maksimal 80 karakter." }),
  no_wa: z
    .string({ error: "Nomor WhatsApp wajib diisi." })
    .trim()
    .min(1, { error: "Nomor WhatsApp wajib diisi." })
    .max(20, { error: "Nomor WhatsApp maksimal 20 karakter." })
    .refine((nilai) => normalisasiNoWa(nilai) !== null, {
      error: "Nomor WhatsApp tidak valid. Gunakan format 08xx atau 628xx.",
    })
    .transform((nilai) => normalisasiNoWa(nilai) ?? nilai),
  tanggal: z
    .string({ error: "Tanggal wajib diisi." })
    .refine(tanggalValid, { error: "Tanggal tidak valid." }),
  jam: z
    .string({ error: "Jam wajib dipilih." })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Jam tidak valid." }),
  jumlah_tamu: z.preprocess(
    (nilai) => {
      if (typeof nilai === "string") {
        const bersih = nilai.trim();
        if (/^[0-9]+$/.test(bersih)) return Number(bersih);
      }
      return nilai;
    },
    z
      .number({
        error: `Jumlah tamu harus bilangan bulat 1-${MAKS_TAMU}.`,
      })
      .int({ error: `Jumlah tamu harus bilangan bulat 1-${MAKS_TAMU}.` })
      .min(1, { error: `Jumlah tamu minimal 1 orang.` })
      .max(MAKS_TAMU, {
        error: `Jumlah tamu maksimal ${MAKS_TAMU.toLocaleString("id-ID")} orang.`,
      }),
  ),
  catatan: z
    .string({ error: "Catatan tidak valid." })
    .trim()
    .max(MAKS_CATATAN, {
      error: `Catatan maksimal ${MAKS_CATATAN.toLocaleString("id-ID")} karakter.`,
    })
    .optional()
    .default(""),
});

export function validasiPermintaanRombongan(
  input: unknown,
  pengaturan: BatasRombongan,
  opsi: { sekarang: Date; tanggalTutup: boolean },
): HasilValidasiRombongan {
  const parsed = skemaPermintaan.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      pesan: parsed.error.issues[0]?.message ?? "Data tidak valid.",
    };
  }

  const data = parsed.data;
  const { min, maks } = rentangTanggalRombongan(pengaturan, opsi.sekarang);
  if (data.tanggal < min || data.tanggal > maks) {
    return {
      ok: false,
      pesan: `Tanggal harus antara hari ini dan ${pengaturan.maksHari} hari ke depan.`,
    };
  }

  if (opsi.tanggalTutup) {
    return { ok: false, pesan: PESAN_TANGGAL_TUTUP };
  }

  if (!daftarSlotRombongan(pengaturan).includes(data.jam)) {
    return {
      ok: false,
      pesan: "Jam harus sesuai slot 30 menit selama jam buka.",
    };
  }

  return {
    ok: true,
    data: {
      ...data,
      catatan: data.catatan === "" ? null : data.catatan,
    },
  };
}
