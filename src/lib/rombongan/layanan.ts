import "server-only";
import { ambilPengaturan } from "@/lib/katalog/layanan";
import { catatGalat } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  normalisasiHalamanRombongan,
  PESAN_TANGGAL_TUTUP,
  rentangHalamanRombongan,
  type StatusFormRombongan,
  totalHalamanRombongan,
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
  ipHash: string | null = null,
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

    const { error } = await admin.rpc("kirim_permintaan_rombongan", {
      p_nama: hasil.data.nama,
      p_no_wa: hasil.data.no_wa,
      p_tanggal: hasil.data.tanggal,
      p_jam: hasil.data.jam,
      p_jumlah_tamu: hasil.data.jumlah_tamu,
      p_catatan: hasil.data.catatan,
      p_ip_hash: ipHash,
    });
    if (error) {
      if (error.message === "TERLALU_BANYAK") {
        return {
          ok: false,
          pesan:
            "Terlalu banyak permintaan dari jaringan ini. Coba lagi beberapa saat lagi.",
        };
      }
      throw error;
    }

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

export type HasilDaftarRombongan = {
  daftar: PermintaanRombongan[];
  total: number;
  halaman: number;
  totalHalaman: number;
};

export async function ambilDaftarRombongan(
  halaman = 1,
): Promise<HasilDaftarRombongan> {
  const halamanAman = normalisasiHalamanRombongan(String(halaman));
  const { dari, sampai } = rentangHalamanRombongan(halamanAman);
  const supabase = await getSupabaseServer();
  const { data, error, count } = await supabase
    .from("permintaan_rombongan")
    .select("id, nama, no_wa, tanggal, jam, jumlah_tamu, catatan, status", {
      count: "exact",
    })
    .order("tanggal", { ascending: true })
    .order("jam", { ascending: true })
    .order("id", { ascending: true })
    .range(dari, sampai);
  if (error) throw error;

  const total = count ?? 0;
  return {
    daftar: ((data ?? []) as BarisRombongan[]).map((baris) => ({
      id: Number(baris.id),
      nama: baris.nama,
      noWa: baris.no_wa,
      tanggal: baris.tanggal,
      jam: baris.jam,
      jumlahTamu: Number(baris.jumlah_tamu),
      catatan: baris.catatan,
      status: baris.status,
    })),
    total,
    halaman: halamanAman,
    totalHalaman: totalHalamanRombongan(total),
  };
}

export async function hapusPermintaanRombongan(id: number): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("permintaan_rombongan")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}
