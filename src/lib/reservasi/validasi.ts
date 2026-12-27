import { z } from "zod";
import { tanggalValid } from "./aturan";
import { MAKS_ITEM_PREORDER, MAKS_JUMLAH_ITEM_PREORDER } from "./preorder";

export const MAKS_NAMA_RESERVASI = 80;
export const MAKS_NO_WA_RESERVASI = 20;
export const MAKS_CATATAN_RESERVASI = 300;

const skemaItemPreOrder = z.object({
  menu_id: z.number().int().positive("item pre-order tidak valid"),
  jumlah: z
    .number()
    .int("jumlah item pre-order tidak valid")
    .min(1, "jumlah item pre-order tidak valid")
    .max(MAKS_JUMLAH_ITEM_PREORDER, "jumlah item pre-order tidak valid"),
});

export const skemaBuat = z.object({
  nama: z
    .string()
    .trim()
    .min(1, "nama wajib diisi")
    .max(MAKS_NAMA_RESERVASI, "nama maksimal 80 karakter"),
  no_wa: z
    .string()
    .trim()
    .min(1, "nomor WA wajib diisi")
    .max(MAKS_NO_WA_RESERVASI, "nomor WA maksimal 20 karakter"),
  meja_id: z.number().int().positive("meja tidak valid"),
  tanggal: z.string().refine(tanggalValid, "tanggal tidak valid"),
  jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "jam tidak valid"),
  tamu: z.number().int().min(1, "jumlah tamu tidak valid"),
  catatan: z
    .string()
    .max(MAKS_CATATAN_RESERVASI, "catatan maksimal 300 karakter")
    .nullable()
    .optional(),
  items: z
    .array(skemaItemPreOrder)
    .max(MAKS_ITEM_PREORDER, "maksimal 50 item pre-order")
    .refine(
      (daftar) =>
        new Set(daftar.map((item) => item.menu_id)).size === daftar.length,
      "item pre-order duplikat",
    )
    .optional(),
  setuju: z.literal(true),
});
