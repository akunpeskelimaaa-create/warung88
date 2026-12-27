import "server-only";
import {
  petakanItemPreOrder,
  type BarisItemPreOrder,
} from "@/lib/reservasi/preorder";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  rentangWaktuLaporan,
  type BarisLaporan,
  type PeriodeLaporan,
} from "./aturan";

type BarisReservasi = {
  id: number;
  kode: string;
  nama: string;
  no_wa: string;
  jumlah_tamu: number;
  catatan: string | null;
  mulai: string;
  status: string;
  nominal_dp: number;
  reservasi_item: BarisItemPreOrder[] | null;
};

export async function ambilLaporan(
  periode: PeriodeLaporan,
): Promise<BarisLaporan[]> {
  const supabase = await getSupabaseServer();
  const { awal, akhir } = rentangWaktuLaporan(periode);
  const { data, error } = await supabase
    .from("reservasi")
    .select(
      "id, kode, nama, no_wa, jumlah_tamu, catatan, mulai, status, nominal_dp, reservasi_item(nama_saat_pesan, harga_saat_pesan, jumlah)",
    )
    .gte("mulai", awal)
    .lt("mulai", akhir)
    .order("mulai", { ascending: true })
    .order("id", { ascending: true })
    .limit(1000);
  if (error) throw error;

  return ((data ?? []) as unknown as BarisReservasi[]).map(
    ({ reservasi_item, ...sisa }) => ({
      ...sisa,
      id: Number(sisa.id),
      jumlah_tamu: Number(sisa.jumlah_tamu),
      nominal_dp: Number(sisa.nominal_dp),
      items: petakanItemPreOrder(reservasi_item),
    }),
  );
}
