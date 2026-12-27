import { z } from "zod";
import { GalatApi, responsDariGalat, responsJson } from "@/lib/http";
import { tanggalValid } from "@/lib/reservasi/aturan";
import { ambilIp, hashIp } from "@/lib/reservasi/ip";
import { buatReservasi } from "@/lib/reservasi/layanan";
import {
  MAKS_ITEM_PREORDER,
  MAKS_JUMLAH_ITEM_PREORDER,
} from "@/lib/reservasi/preorder";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const skemaItemPreOrder = z.object({
  menu_id: z.number().int().positive("item pre-order tidak valid"),
  jumlah: z
    .number()
    .int("jumlah item pre-order tidak valid")
    .min(1, "jumlah item pre-order tidak valid")
    .max(MAKS_JUMLAH_ITEM_PREORDER, "jumlah item pre-order tidak valid"),
});

const skemaBuat = z.object({
  nama: z.string().trim().min(1, "nama wajib diisi"),
  no_wa: z.string().trim().min(1, "nomor WA wajib diisi"),
  meja_id: z.number().int().positive("meja tidak valid"),
  tanggal: z.string().refine(tanggalValid, "tanggal tidak valid"),
  jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "jam tidak valid"),
  tamu: z.number().int().min(1, "jumlah tamu tidak valid"),
  catatan: z.string().nullable().optional(),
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

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new GalatApi(422, "VALIDASI", "Body JSON tidak valid");
    }

    const parsed = skemaBuat.safeParse(body);
    if (!parsed.success) {
      throw new GalatApi(
        422,
        "VALIDASI",
        parsed.error.issues[0]?.message ?? "Data reservasi tidak valid",
      );
    }
    const ip = ambilIp(request.headers);
    let ipHash: string | null = null;
    if (ip) {
      const salt = process.env.IP_HASH_SALT;
      if (!salt) throw new Error("IP_HASH_SALT belum diisi");
      ipHash = hashIp(ip, salt);
    }

    const headerKunci = request.headers.get("idempotency-key");
    let kunciIdempotensi: string | null = null;
    if (headerKunci !== null) {
      const kunci = headerKunci.trim();
      if (!/^[A-Za-z0-9._:-]{8,128}$/.test(kunci)) {
        throw new GalatApi(422, "VALIDASI", "kunci idempotensi tidak valid");
      }
      kunciIdempotensi = kunci;
    }

    const hasil = await buatReservasi(parsed.data, ipHash, kunciIdempotensi);
    return responsJson(hasil, 201);
  } catch (galat) {
    return responsDariGalat("buat_reservasi", galat);
  }
}
