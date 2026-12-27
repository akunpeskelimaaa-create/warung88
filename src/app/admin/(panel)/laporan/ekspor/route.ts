import { ambilAktorAdmin } from "@/lib/admin/sesi";
import {
  buatCsvLaporan,
  normalisasiPeriodeLaporan,
} from "@/lib/laporan/aturan";
import { ambilLaporan } from "@/lib/laporan/layanan";

export const dynamic = "force-dynamic";

const KEPALA_GALAT = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
};

export async function GET(request: Request) {
  const aktor = await ambilAktorAdmin();
  if (!aktor) {
    return new Response("Silakan masuk terlebih dahulu.", {
      status: 401,
      headers: KEPALA_GALAT,
    });
  }
  if (aktor.peran !== "pemilik") {
    return new Response("Akses ditolak.", {
      status: 403,
      headers: KEPALA_GALAT,
    });
  }

  const url = new URL(request.url);
  const periode = normalisasiPeriodeLaporan(
    {
      mulai: url.searchParams.get("mulai"),
      sampai: url.searchParams.get("sampai"),
    },
    new Date(),
  );
  const daftar = await ambilLaporan(periode);
  const csv = buatCsvLaporan(daftar);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-reservasi-${periode.mulai}_${periode.sampai}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
