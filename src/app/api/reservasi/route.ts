import { GalatApi, responsDariGalat, responsJson } from "@/lib/http";
import { ambilIp, hashIp } from "@/lib/reservasi/ip";
import { buatReservasi } from "@/lib/reservasi/layanan";
import { skemaBuat } from "@/lib/reservasi/validasi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
