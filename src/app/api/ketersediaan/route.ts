import { z } from "zod";
import { GalatApi, responsDariGalat, responsJson } from "@/lib/http";
import { ambilKetersediaan } from "@/lib/reservasi/layanan";

export const dynamic = "force-dynamic";

const skemaQuery = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "tanggal tidak valid"),
  jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "jam tidak valid"),
  tamu: z
    .string()
    .regex(/^\d+$/, "jumlah tamu tidak valid")
    .transform((nilai) => Number(nilai))
    .refine(
      (nilai) => Number.isSafeInteger(nilai) && nilai >= 1,
      "jumlah tamu tidak valid",
    ),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = skemaQuery.safeParse({
      tanggal: url.searchParams.get("tanggal") ?? "",
      jam: url.searchParams.get("jam") ?? "",
      tamu: url.searchParams.get("tamu") ?? "",
    });
    if (!parsed.success) {
      throw new GalatApi(
        422,
        "VALIDASI",
        parsed.error.issues[0]?.message ?? "Parameter tidak valid",
      );
    }

    const meja = await ambilKetersediaan(parsed.data);
    return responsJson({ meja });
  } catch (galat) {
    return responsDariGalat("ketersediaan", galat);
  }
}
