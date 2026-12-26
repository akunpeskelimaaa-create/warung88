import { responsDariGalat, responsJson } from "@/lib/http";
import { tandaiSudahBayar } from "@/lib/reservasi/layanan";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const hasil = await tandaiSudahBayar(token);
    return responsJson(hasil);
  } catch (galat) {
    return responsDariGalat("tandai_sudah_bayar", galat);
  }
}
