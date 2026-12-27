import { z } from "zod";
import { normalisasiNoWa, tanggalValid } from "@/lib/reservasi/aturan";

export const BATAS_UKURAN_GAMBAR = 2 * 1024 * 1024;

export type StatusAksi =
  { ok: true; pesan: string } | { ok: false; pesan: string };

export type StatusForm =
  | { ok: true; pesan: string }
  | {
      ok: false;
      pesan: string;
      butuhKonfirmasi?: boolean;
      waBaru?: string;
    };

function keAngkaId(nilai: unknown): unknown {
  if (typeof nilai === "number") return nilai;
  if (typeof nilai === "string") {
    const bersih = nilai.trim();
    if (bersih === "") return null;
    if (/^[0-9]+$/.test(bersih)) return Number(bersih);
  }
  return nilai;
}

function skemaId(label: string) {
  const pesan = `${label} tidak valid.`;
  return z
    .number({ error: pesan })
    .int({ error: pesan })
    .positive({ error: pesan });
}

function idOpsional(label: string) {
  return z.preprocess(keAngkaId, skemaId(label).nullable());
}

function idWajib(label: string) {
  return z.preprocess(keAngkaId, skemaId(label));
}

function angka(label: string, min: number, max: number) {
  return z.preprocess(
    (nilai) => {
      if (typeof nilai === "string") {
        const bersih = nilai.trim();
        if (/^[0-9]+$/.test(bersih)) return Number(bersih);
      }
      return nilai;
    },
    z
      .number({ error: `${label} harus bilangan bulat.` })
      .int({ error: `${label} harus bilangan bulat.` })
      .min(min, { error: `${label} minimal ${min.toLocaleString("id-ID")}.` })
      .max(max, {
        error: `${label} maksimal ${max.toLocaleString("id-ID")}.`,
      }),
  );
}

function teks(label: string, maks: number, min = 1) {
  const wajib = `${label} wajib diisi.`;
  return z
    .string({ error: wajib })
    .trim()
    .min(min, {
      error: min === 1 ? wajib : `${label} minimal ${min} karakter.`,
    })
    .max(maks, {
      error: `${label} maksimal ${maks.toLocaleString("id-ID")} karakter.`,
    });
}

function tautanHttp(nilai: string): boolean {
  if (!/^https?:\/\/\S+$/i.test(nilai)) return false;
  try {
    const url = new URL(nilai);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const PESAN_TAUTAN =
  "Tautan harus diawali http:// atau https:// dan berupa alamat yang valid.";

function tautanOpsional(label: string) {
  return z
    .string({ error: `${label} tidak valid.` })
    .trim()
    .max(500, { error: `${label} maksimal 500 karakter.` })
    .refine((nilai) => nilai === "" || tautanHttp(nilai), {
      error: PESAN_TAUTAN,
    });
}

export function samarkanWa(noWa: string): string {
  return `${noWa.slice(0, 5)}****${noWa.slice(-3)}`;
}

const skemaTanggal = z
  .string({ error: "Tanggal wajib diisi." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Format tanggal tidak valid." })
  .refine(tanggalValid, { error: "Tanggal tidak valid." });

const skemaJam = z
  .string({ error: "Jam wajib diisi." })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Format jam tidak valid." });

function menitDariJam(jam: string): number {
  const [jamKe, menitKe] = jam.split(":").map(Number);
  return jamKe * 60 + menitKe;
}

export const skemaKategori = z.object({
  id: idOpsional("ID"),
  nama: teks("Nama kategori", 60),
  urutan: angka("Urutan", 1, 9999),
});

export const skemaMenu = z.object({
  id: idOpsional("ID"),
  kategori_id: idWajib("Kategori menu"),
  nama: teks("Nama menu", 120),
  harga: angka("Harga", 0, 2_000_000_000),
  satuan: z.enum(["porsi", "ons"], { error: "Satuan tidak valid." }),
  urutan: angka("Urutan", 0, 9999),
  tersedia: z.boolean({ error: "Status ketersediaan tidak valid." }),
});

export const skemaArea = z.object({
  id: idOpsional("ID"),
  nama: teks("Nama area", 80),
  deskripsi: z
    .string({ error: "Deskripsi tidak valid." })
    .trim()
    .max(1000, { error: "Deskripsi maksimal 1.000 karakter." }),
  nominal_dp: angka("Nominal DP", 0, 2_000_000_000),
});

export const skemaMeja = z.object({
  id: idOpsional("ID"),
  area_id: idWajib("Area"),
  nomor: teks("Nomor meja", 30),
  kapasitas: angka("Kapasitas", 1, 1000),
});

export const skemaTanggalTutup = z.object({
  tanggal: skemaTanggal,
  alasan: teks("Alasan tutup", 200, 3),
});

export const skemaHapusTanggal = z.object({
  tanggal: skemaTanggal,
});

export const skemaPengaturanUmum = z
  .object({
    nama_warung: teks("Nama warung", 80),
    alamat: teks("Alamat", 300),
    jam_buka: skemaJam,
    jam_tutup: skemaJam,
    durasi_menit: angka("Durasi makan", 1, 1440),
    jeda_menit: angka("Jeda bersih meja", 0, 1440),
    hold_menit: angka("Lama kunci sebelum bayar", 1, 1440),
    min_jam_sebelum: angka("Paling cepat memesan", 0, 43200),
    maks_hari: angka("Paling jauh memesan", 0, 365),
    kebijakan_dp: teks("Kebijakan DP", 2000),
    ig_url: tautanOpsional("Tautan Instagram"),
    gofood_url: tautanOpsional("Tautan GoFood"),
    maps_url: tautanOpsional("Tautan Google Maps"),
  })
  .superRefine((data, ctx) => {
    if (data.jam_tutup <= data.jam_buka) {
      ctx.addIssue({
        code: "custom",
        path: ["jam_tutup"],
        message: "Jam tutup harus setelah jam buka.",
      });
      return;
    }
    const menitBuka =
      menitDariJam(data.jam_tutup) - menitDariJam(data.jam_buka);
    if (data.durasi_menit > menitBuka) {
      ctx.addIssue({
        code: "custom",
        path: ["durasi_menit"],
        message:
          "Durasi tidak muat dalam jam buka. Perpanjang jam atau kurangi durasi.",
      });
    }
  });

const nomorWa = z
  .string({ error: "Nomor WhatsApp admin wajib diisi." })
  .trim()
  .min(1, { error: "Nomor WhatsApp admin wajib diisi." })
  .max(30, { error: "Nomor WhatsApp maksimal 30 karakter." })
  .refine((nilai) => normalisasiNoWa(nilai) !== null, {
    error:
      "Nomor WhatsApp tidak valid. Gunakan nomor Indonesia, misalnya 081234567890.",
  })
  .transform((nilai) => normalisasiNoWa(nilai)!);

export const skemaNomorWa = z.object({
  wa_admin: nomorWa,
  konfirmasi: z.boolean({ error: "Konfirmasi tidak valid." }),
});

export const skemaPembayaran = z.object({
  nama_penerima: z
    .string({ error: "Nama penerima tidak valid." })
    .trim()
    .max(100, { error: "Nama penerima maksimal 100 karakter." })
    .transform((nilai) => (nilai === "" ? null : nilai)),
  mode_demo: z.boolean({ error: "Mode demo tidak valid." }),
});

export const skemaAktif = z.object({
  id: idWajib("ID"),
  aktif: z.boolean({ error: "Status tidak valid." }),
});

export const skemaTersedia = z.object({
  id: idWajib("ID"),
  tersedia: z.boolean({ error: "Status ketersediaan tidak valid." }),
});

export type DataKategori = z.infer<typeof skemaKategori>;
export type DataMenu = z.infer<typeof skemaMenu>;
export type DataArea = z.infer<typeof skemaArea>;
export type DataMeja = z.infer<typeof skemaMeja>;
export type DataTanggalTutup = z.infer<typeof skemaTanggalTutup>;
export type DataPengaturanUmum = z.infer<typeof skemaPengaturanUmum>;
export type DataNomorWa = z.infer<typeof skemaNomorWa>;
export type DataPembayaran = z.infer<typeof skemaPembayaran>;

export function pesanValidasi(galat: z.ZodError): string {
  return galat.issues[0]?.message ?? "Data yang dikirim tidak valid.";
}
