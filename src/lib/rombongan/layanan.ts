import "server-only";
import { ambilPengaturan } from "@/lib/katalog/layanan";
import { catatGalat } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  PESAN_TANGGAL_TUTUP,
  type StatusFormRombongan,
  validasiPermintaanRombongan,
} from "./aturan";

type BarisRombongan = {
  id: number;
  nama: string;
  no_wa: string;
  tanggal: string;
  jam: string;
  jumlah_tamu: number;
  catatan: string | null;
  status: string;
};

export type PermintaanRombongan = {
  id: number;
  nama: string;
  noWa: string;
  tanggal: string;
  jam: string;
  jumlahTamu: number;
  catatan: string | null;
  status: string;
};

export async function kirimPermintaanRombongan(
  input: unknown,
): Promise<StatusFormRombongan> {
  try {
    const pengaturan = await ambilPengaturan();
    const hasil = validasiPermintaanRombongan(input, pengaturan, {
      sekarang: new Date(),
      tanggalTutup: false,
    });
    if (!hasil.ok) return hasil;

    const admin = getSupabaseAdmin();
    const { data: tutup, error: galatTutup } = await admin
      .from("tanggal_tutup")
      .select("tanggal")
      .eq("tanggal", hasil.data.tanggal)
      .maybeSingle();
    if (galatTutup) throw galatTutup;
    if (tutup) return { ok: false, pesan: PESAN_TANGGAL_TUTUP };

    const { error } = await admin
      .from("permintaan_rombongan")
      .insert(hasil.data);
    if (error) throw error;

    return {
      ok: true,
      pesan:
        "Permintaan rombongan terkirim. Admin akan menghubungi Anda lewat WhatsApp.",
    };
  } catch (galat) {
    catatGalat("kirim_permintaan_rombongan", galat);
    return {
      ok: false,
      pesan: "Permintaan belum terkirim. Coba lagi beberapa saat lagi.",
    };
  }
}

export async function ambilDaftarRombongan(): Promise<PermintaanRombongan[]> {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("permintaan_rombongan")
    .select("id, nama, no_wa, tanggal, jam, jumlah_tamu, catatan, status")
    .order("tanggal", { ascending: true })
    .order("jam", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;

  return ((data ?? []) as BarisRombongan[]).map((baris) => ({
    id: Number(baris.id),
    nama: baris.nama,
    noWa: baris.no_wa,
    tanggal: baris.tanggal,
    jam: baris.jam,
    jumlahTamu: Number(baris.jumlah_tamu),
    catatan: baris.catatan,
    status: baris.status,
  }));
}
