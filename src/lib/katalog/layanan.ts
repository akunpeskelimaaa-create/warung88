import "server-only";
import { cache } from "react";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabasePublik } from "@/lib/supabase/publik";
import {
  kelompokkanMenu,
  type KelompokMenu,
  type KategoriMenu,
  type MenuPublik,
  type PengaturanPublik,
  type SatuanMenu,
} from "./format";

type BarisPengaturan = {
  nama_warung: string;
  alamat: string;
  jam_buka: string;
  jam_tutup: string;
  wa_admin: string;
  ig_url: string | null;
  gofood_url: string | null;
  maps_url: string | null;
  hero_path: string | null;
  mode_demo: boolean;
};

type BarisKategori = {
  id: number;
  nama: string;
  urutan: number;
};

type BarisMenu = {
  id: number;
  kategori_id: number;
  nama: string;
  harga: number;
  satuan: SatuanMenu;
  foto_path: string | null;
  tersedia: boolean;
  urutan: number;
};

export const ambilPengaturan = cache(async (): Promise<PengaturanPublik> => {
  const { data, error } = await getSupabaseAdmin()
    .from("pengaturan")
    .select(
      "nama_warung, alamat, jam_buka, jam_tutup, wa_admin, ig_url, gofood_url, maps_url, hero_path, mode_demo",
    )
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Pengaturan warung belum tersedia");

  const baris = data as BarisPengaturan;
  return {
    namaWarung: baris.nama_warung,
    alamat: baris.alamat,
    jamBuka: baris.jam_buka,
    jamTutup: baris.jam_tutup,
    waAdmin: baris.wa_admin,
    igUrl: baris.ig_url,
    gofoodUrl: baris.gofood_url,
    mapsUrl: baris.maps_url,
    heroPath: baris.hero_path,
    modeDemo: baris.mode_demo,
  };
});

export async function ambilKatalog(): Promise<KelompokMenu[]> {
  const supabase = getSupabasePublik();
  const [kategoriRes, menuRes] = await Promise.all([
    supabase
      .from("kategori_menu")
      .select("id, nama, urutan")
      .order("urutan", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("menu")
      .select(
        "id, kategori_id, nama, harga, satuan, foto_path, tersedia, urutan",
      )
      .eq("aktif", true)
      .order("urutan", { ascending: true })
      .order("id", { ascending: true }),
  ]);
  if (kategoriRes.error) throw kategoriRes.error;
  if (menuRes.error) throw menuRes.error;

  const kategori: KategoriMenu[] = (
    (kategoriRes.data ?? []) as BarisKategori[]
  ).map((baris) => ({
    id: Number(baris.id),
    nama: baris.nama,
    urutan: Number(baris.urutan),
  }));
  const menu: MenuPublik[] = ((menuRes.data ?? []) as BarisMenu[]).map(
    (baris) => ({
      id: Number(baris.id),
      kategoriId: Number(baris.kategori_id),
      nama: baris.nama,
      harga: Number(baris.harga),
      satuan: baris.satuan,
      fotoPath: baris.foto_path,
      tersedia: baris.tersedia,
      urutan: Number(baris.urutan),
    }),
  );

  return kelompokkanMenu(kategori, menu);
}
