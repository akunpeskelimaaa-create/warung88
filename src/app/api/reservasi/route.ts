import { z } from "zod";
import { GalatApi, responsDariGalat, responsJson } from "@/lib/http";
import { tanggalValid } from "@/lib/reservasi/aturan";
import { ambilIp, hashIp } from "@/lib/reservasi/ip";
import { buatReservasi } from "@/lib/reservasi/layanan";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const skemaBuat = z.object({
  nama: z.string().trim().min(1, "nama wajib diisi"),
  no_wa: z.string().trim().min(1, "nomor WA wajib diisi"),
  meja_id: z.number().int().positive("meja tidak valid"),
  tanggal: z.string().refine(tanggalValid, "tanggal tidak valid"),
  jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "jam tidak valid"),
  tamu: z.number().int().min(1, "jumlah tamu tidak valid"),
  catatan: z.string().nullable().optional(),
  items: z.array(z.unknown()).optional(),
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
    if (parsed.data.items && parsed.data.items.length > 0) {
      throw new GalatApi(422, "VALIDASI", "pre-order belum tersedia");
    }

    const ip = ambilIp(request.headers);
    let ipHash: string | null = null;
    if (ip) {
      const salt = process.env.IP_HASH_SALT;
      if (!salt) throw new Error("IP_HASH_SALT belum diisi");
      ipHash = hashIp(ip, salt);
    }

    const hasil = await buatReservasi(parsed.data, ipHash);
    return responsJson(hasil, 201);
  } catch (galat) {
    return responsDariGalat("buat_reservasi", galat);
  }
}
