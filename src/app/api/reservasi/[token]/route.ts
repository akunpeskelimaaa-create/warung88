import { responsDariGalat, responsJson } from "@/lib/http";
import { ambilReservasi } from "@/lib/reservasi/layanan";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const reservasi = await ambilReservasi(token);
    const respons = responsJson(reservasi);
    respons.headers.set("X-Waktu-Server", new Date().toISOString());
    return respons;
  } catch (galat) {
    return responsDariGalat("ambil_reservasi", galat);
  }
}
