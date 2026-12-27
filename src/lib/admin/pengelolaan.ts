import "server-only";
import { z } from "zod";
import { GalatApi } from "@/lib/http";
import { urlPenyimpananPublik } from "@/lib/katalog/format";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { bolehKelola, type AksiPengelolaan, type AktorAdmin } from "./izin";
import type {
  DataArea,
  DataKategori,
  DataMeja,
  DataMenu,
  DataNomorWa,
  DataPembayaran,
  DataPengaturanUmum,
  DataTanggalTutup,
} from "./validasi";

export const STATUS_FILTER_MENU = [
  "SEMUA",
  "AKTIF",
  "NONAKTIF",
  "TERSEDIA",
  "HABIS",
] as const;

export type StatusFilterMenu = (typeof STATUS_FILTER_MENU)[number];

export type FilterMenuAdmin = {
  q: string;
  kategori: string;
  status: StatusFilterMenu;
};

export type KategoriAdmin = {
  id: number;
  nama: string;
  urutan: number;
  aktif: boolean;
};

export type MenuAdmin = {
  id: number;
  kategori_id: number;
  kategori_nama: string;
  kategori_aktif: boolean;
  nama: string;
  harga: number;
  satuan: "porsi" | "ons";
  foto_path: string | null;
  foto_url: string | null;
  tersedia: boolean;
  aktif: boolean;
  urutan: number;
};

export type AreaAdmin = {
  id: number;
  nama: string;
  deskripsi: string;
  nominal_dp: number;
  aktif: boolean;
};

export type MejaAdmin = {
  id: number;
  area_id: number;
  area_nama: string;
  area_aktif: boolean;
  nomor: string;
  kapasitas: number;
  aktif: boolean;
};

export type TanggalTutupAdmin = {
  tanggal: string;
  alasan: string;
};

export type DataMejaAdmin = {
  area: AreaAdmin[];
  meja: MejaAdmin[];
  tanggalTutup: TanggalTutupAdmin[];
};

export type PengaturanAdmin = {
  nama_warung: string;
  alamat: string;
  jam_buka: string;
  jam_tutup: string;
  wa_admin: string;
  kebijakan_dp: string;
  qris_path: string | null;
  qris_url: string | null;
  nama_penerima: string | null;
  durasi_menit: number;
  jeda_menit: number;
  hold_menit: number;
  min_jam_sebelum: number;
  maks_hari: number;
  ig_url: string | null;
  gofood_url: string | null;
  maps_url: string | null;
  hero_path: string | null;
  hero_url: string | null;
  mode_demo: boolean;
};

export type InputMenu = DataMenu & { foto_path: string | null };
export type HasilRpc = Record<string, unknown>;

type GalatRpc = {
  message?: string;
  details?: string | null;
};

function urlGambar(path: string | null): string | null {
  return urlPenyimpananPublik(path, process.env.NEXT_PUBLIC_SUPABASE_URL);
}

const skemaFilterMenu = z.object({
  q: z.string().trim().max(80).catch(""),
  kategori: z
    .string()
    .trim()
    .regex(/^(SEMUA|[0-9]+)$/)
    .catch("SEMUA"),
  status: z.enum(STATUS_FILTER_MENU).catch("SEMUA"),
});

export function normalisasiFilterMenu(input: {
  q?: string | null;
  kategori?: string | null;
  status?: string | null;
}): FilterMenuAdmin {
  return skemaFilterMenu.parse({
    q: input.q ?? "",
    kategori: input.kategori ?? "SEMUA",
    status: input.status ?? "SEMUA",
  });
}

export function saringMenuAdmin(
  daftar: readonly MenuAdmin[],
  filter: FilterMenuAdmin,
): MenuAdmin[] {
  const cari = filter.q.toLocaleLowerCase("id-ID");
  return daftar.filter((menu) => {
    if (
      filter.kategori !== "SEMUA" &&
      String(menu.kategori_id) !== filter.kategori
    ) {
      return false;
    }
    if (filter.status === "AKTIF" && !menu.aktif) return false;
    if (filter.status === "NONAKTIF" && menu.aktif) return false;
    if (filter.status === "TERSEDIA" && !menu.tersedia) return false;
    if (filter.status === "HABIS" && menu.tersedia) return false;
    if (
      cari &&
      !`${menu.nama} ${menu.kategori_nama}`
        .toLocaleLowerCase("id-ID")
        .includes(cari)
    ) {
      return false;
    }
    return true;
  });
}

export function petakanGalatRpc(galat: GalatRpc): Error {
  const kode = galat.message ?? "";
  const detail = galat.details?.trim() || undefined;
  switch (kode) {
    case "TIDAK_TERAUTENTIKASI":
      return new GalatApi(
        401,
        "TIDAK_TERAUTENTIKASI",
        "Sesi admin tidak ditemukan. Silakan masuk lagi.",
      );
    case "AKSES_DITOLAK":
      return new GalatApi(
        403,
        "AKSES_DITOLAK",
        detail ?? "Peran Anda tidak berhak melakukan aksi ini.",
      );
    case "VALIDASI":
      return new GalatApi(
        422,
        "VALIDASI",
        detail ?? "Data yang dikirim tidak valid.",
      );
    case "DUPLIKAT":
      return new GalatApi(409, "DUPLIKAT", detail ?? "Data sudah dipakai.");
    case "TIDAK_DITEMUKAN":
      return new GalatApi(
        404,
        "TIDAK_DITEMUKAN",
        detail ?? "Data tidak ditemukan.",
      );
    case "KATEGORI_NONAKTIF":
      return new GalatApi(
        409,
        "KATEGORI_NONAKTIF",
        detail ?? "Kategori nonaktif. Aktifkan dulu atau pilih kategori lain.",
      );
    case "MENU_NONAKTIF":
      return new GalatApi(
        409,
        "MENU_NONAKTIF",
        detail ?? "Menu nonaktif tidak dapat ditandai.",
      );
    case "TANGGAL_LEWAT":
      return new GalatApi(
        422,
        "TANGGAL_LEWAT",
        detail ?? "Tanggal tutup tidak boleh tanggal yang sudah lewat.",
      );
    case "KONFIRMASI_DIPERLUKAN":
      return new GalatApi(
        409,
        "KONFIRMASI_DIPERLUKAN",
        detail ?? "Konfirmasi diperlukan sebelum mengubah data ini.",
      );
    case "QRIS_WAJIB":
      return new GalatApi(
        409,
        "QRIS_WAJIB",
        detail ?? "QRIS tidak dapat dihapus saat mode demo nonaktif.",
      );
    case "PEMBAYARAN_BELUM_LENGKAP":
      return new GalatApi(
        409,
        "PEMBAYARAN_BELUM_LENGKAP",
        detail ??
          "Unggah QRIS dan isi nama penerima sebelum menonaktifkan mode demo.",
      );
    default:
      return new Error(`RPC gagal: ${kode || "tidak diketahui"}`);
  }
}

async function panggilRpc(
  nama: string,
  params: Record<string, unknown>,
): Promise<HasilRpc> {
  const { data, error } = await getSupabaseAdmin().rpc(nama, params);
  if (error) throw petakanGalatRpc(error);
  return (data ?? {}) as HasilRpc;
}

export function pastikanBoleh(
  aktor: AktorAdmin | null,
  aksi: AksiPengelolaan,
): AktorAdmin {
  if (!aktor) {
    throw new GalatApi(
      401,
      "TIDAK_TERAUTENTIKASI",
      "Sesi admin tidak ditemukan. Silakan masuk lagi.",
    );
  }
  if (!bolehKelola(aktor, aksi)) {
    throw new GalatApi(
      403,
      "AKSES_DITOLAK",
      "Peran Anda tidak berhak melakukan aksi ini.",
    );
  }
  return aktor;
}

export async function ambilKategoriAdmin(): Promise<KategoriAdmin[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("kategori_menu")
    .select("id, nama, urutan, aktif")
    .order("urutan", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((baris) => ({
    id: Number(baris.id),
    nama: baris.nama,
    urutan: Number(baris.urutan),
    aktif: Boolean(baris.aktif),
  }));
}

export async function ambilKategoriDenganJumlah(): Promise<
  (KategoriAdmin & { jumlah_menu: number })[]
> {
  const [kategori, menuRes] = await Promise.all([
    ambilKategoriAdmin(),
    getSupabaseAdmin().from("menu").select("kategori_id"),
  ]);
  if (menuRes.error) throw menuRes.error;
  const jumlah = new Map<number, number>();
  for (const baris of menuRes.data ?? []) {
    const id = Number(baris.kategori_id);
    jumlah.set(id, (jumlah.get(id) ?? 0) + 1);
  }
  return kategori.map((item) => ({
    ...item,
    jumlah_menu: jumlah.get(item.id) ?? 0,
  }));
}

const KOLOM_MENU_ADMIN =
  "id, kategori_id, nama, harga, satuan, foto_path, tersedia, aktif, urutan, kategori:kategori_id(nama, aktif)";

type BarisMenuAdmin = {
  id: number;
  kategori_id: number;
  nama: string;
  harga: number;
  satuan: string;
  foto_path: string | null;
  tersedia: boolean;
  aktif: boolean;
  urutan: number;
  kategori: { nama: string; aktif: boolean } | null;
};

function petakanMenuAdmin(baris: BarisMenuAdmin): MenuAdmin {
  return {
    id: Number(baris.id),
    kategori_id: Number(baris.kategori_id),
    kategori_nama: baris.kategori?.nama ?? "Tanpa kategori",
    kategori_aktif: Boolean(baris.kategori?.aktif),
    nama: baris.nama,
    harga: Number(baris.harga),
    satuan: baris.satuan === "ons" ? "ons" : "porsi",
    foto_path: baris.foto_path,
    foto_url: urlGambar(baris.foto_path),
    tersedia: Boolean(baris.tersedia),
    aktif: Boolean(baris.aktif),
    urutan: Number(baris.urutan),
  };
}

export async function ambilMenuAdmin(): Promise<MenuAdmin[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("menu")
    .select(KOLOM_MENU_ADMIN)
    .order("nama", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as BarisMenuAdmin[]).map(petakanMenuAdmin);
}

export async function ambilMenuAdminById(
  id: number,
): Promise<MenuAdmin | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("menu")
    .select(KOLOM_MENU_ADMIN)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return petakanMenuAdmin(data as unknown as BarisMenuAdmin);
}

export async function ambilDataMejaAdmin(): Promise<DataMejaAdmin> {
  const supabase = getSupabaseAdmin();
  const [areaRes, mejaRes, tanggalRes] = await Promise.all([
    supabase
      .from("area")
      .select("id, nama, deskripsi, nominal_dp, aktif")
      .order("id", { ascending: true }),
    supabase
      .from("meja")
      .select("id, area_id, nomor, kapasitas, aktif, area:area_id(nama, aktif)")
      .order("id", { ascending: true }),
    supabase
      .from("tanggal_tutup")
      .select("tanggal, alasan")
      .order("tanggal", { ascending: true }),
  ]);
  if (areaRes.error) throw areaRes.error;
  if (mejaRes.error) throw mejaRes.error;
  if (tanggalRes.error) throw tanggalRes.error;

  const area: AreaAdmin[] = (areaRes.data ?? []).map((baris) => ({
    id: Number(baris.id),
    nama: baris.nama,
    deskripsi: baris.deskripsi ?? "",
    nominal_dp: Number(baris.nominal_dp),
    aktif: Boolean(baris.aktif),
  }));

  type BarisMeja = {
    id: number;
    area_id: number;
    nomor: string;
    kapasitas: number;
    aktif: boolean;
    area: { nama: string; aktif: boolean } | null;
  };
  const meja: MejaAdmin[] = (
    (mejaRes.data ?? []) as unknown as BarisMeja[]
  ).map((baris) => ({
    id: Number(baris.id),
    area_id: Number(baris.area_id),
    area_nama: baris.area?.nama ?? "Tanpa area",
    area_aktif: Boolean(baris.area?.aktif),
    nomor: baris.nomor,
    kapasitas: Number(baris.kapasitas),
    aktif: Boolean(baris.aktif),
  }));

  const tanggalTutup: TanggalTutupAdmin[] = (tanggalRes.data ?? []).map(
    (baris) => ({
      tanggal: String(baris.tanggal).slice(0, 10),
      alasan: baris.alasan,
    }),
  );

  return { area, meja, tanggalTutup };
}

export async function ambilPengaturanAdmin(): Promise<PengaturanAdmin> {
  const { data, error } = await getSupabaseAdmin()
    .from("pengaturan")
    .select(
      "nama_warung, alamat, jam_buka, jam_tutup, wa_admin, kebijakan_dp, qris_path, nama_penerima, durasi_menit, jeda_menit, hold_menit, min_jam_sebelum, maks_hari, ig_url, gofood_url, maps_url, hero_path, mode_demo",
    )
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new GalatApi(404, "TIDAK_DITEMUKAN", "Pengaturan belum tersedia.");
  }
  return {
    nama_warung: data.nama_warung,
    alamat: data.alamat,
    jam_buka: String(data.jam_buka).slice(0, 5),
    jam_tutup: String(data.jam_tutup).slice(0, 5),
    wa_admin: data.wa_admin,
    kebijakan_dp: data.kebijakan_dp,
    qris_path: data.qris_path,
    qris_url: urlGambar(data.qris_path),
    nama_penerima: data.nama_penerima,
    durasi_menit: Number(data.durasi_menit),
    jeda_menit: Number(data.jeda_menit),
    hold_menit: Number(data.hold_menit),
    min_jam_sebelum: Number(data.min_jam_sebelum),
    maks_hari: Number(data.maks_hari),
    ig_url: data.ig_url,
    gofood_url: data.gofood_url,
    maps_url: data.maps_url,
    hero_path: data.hero_path,
    hero_url: urlGambar(data.hero_path),
    mode_demo: Boolean(data.mode_demo),
  };
}

export async function simpanKategori(
  aktor: AktorAdmin | null,
  data: DataKategori,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_kategori");
  return panggilRpc("simpan_kategori", {
    p_pelaku: pelaku.id,
    p_id: data.id,
    p_nama: data.nama,
    p_urutan: data.urutan,
  });
}

export async function ubahAktifKategori(
  aktor: AktorAdmin | null,
  id: number,
  aktif: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_kategori");
  return panggilRpc("ubah_aktif_kategori", {
    p_pelaku: pelaku.id,
    p_id: id,
    p_aktif: aktif,
  });
}

export async function simpanMenu(
  aktor: AktorAdmin | null,
  data: InputMenu,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_menu");
  return panggilRpc("simpan_menu", {
    p_pelaku: pelaku.id,
    p_id: data.id,
    p_kategori_id: data.kategori_id,
    p_nama: data.nama,
    p_harga: data.harga,
    p_satuan: data.satuan,
    p_foto_path: data.foto_path,
    p_urutan: data.urutan,
    p_tersedia: data.tersedia,
  });
}

export async function ubahTersediaMenu(
  aktor: AktorAdmin | null,
  id: number,
  tersedia: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "menu_tersedia");
  return panggilRpc("ubah_tersedia_menu", {
    p_pelaku: pelaku.id,
    p_id: id,
    p_tersedia: tersedia,
  });
}

export async function ubahAktifMenu(
  aktor: AktorAdmin | null,
  id: number,
  aktif: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_menu");
  return panggilRpc("ubah_aktif_menu", {
    p_pelaku: pelaku.id,
    p_id: id,
    p_aktif: aktif,
  });
}

export async function simpanArea(
  aktor: AktorAdmin | null,
  data: DataArea,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_area");
  return panggilRpc("simpan_area", {
    p_pelaku: pelaku.id,
    p_id: data.id,
    p_nama: data.nama,
    p_deskripsi: data.deskripsi,
    p_nominal_dp: data.nominal_dp,
  });
}

export async function ubahAktifArea(
  aktor: AktorAdmin | null,
  id: number,
  aktif: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_area");
  return panggilRpc("ubah_aktif_area", {
    p_pelaku: pelaku.id,
    p_id: id,
    p_aktif: aktif,
  });
}

export async function simpanMeja(
  aktor: AktorAdmin | null,
  data: DataMeja,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_meja");
  return panggilRpc("simpan_meja", {
    p_pelaku: pelaku.id,
    p_id: data.id,
    p_area_id: data.area_id,
    p_nomor: data.nomor,
    p_kapasitas: data.kapasitas,
  });
}

export async function ubahAktifMeja(
  aktor: AktorAdmin | null,
  id: number,
  aktif: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_meja");
  return panggilRpc("ubah_aktif_meja", {
    p_pelaku: pelaku.id,
    p_id: id,
    p_aktif: aktif,
  });
}

export async function simpanTanggalTutup(
  aktor: AktorAdmin | null,
  data: DataTanggalTutup,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_tanggal_tutup");
  return panggilRpc("simpan_tanggal_tutup", {
    p_pelaku: pelaku.id,
    p_tanggal: data.tanggal,
    p_alasan: data.alasan,
  });
}

export async function hapusTanggalTutup(
  aktor: AktorAdmin | null,
  tanggal: string,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_tanggal_tutup");
  return panggilRpc("hapus_tanggal_tutup", {
    p_pelaku: pelaku.id,
    p_tanggal: tanggal,
  });
}

export async function simpanPengaturanUmum(
  aktor: AktorAdmin | null,
  data: DataPengaturanUmum,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_pengaturan");
  return panggilRpc("simpan_pengaturan_umum", {
    p_pelaku: pelaku.id,
    p_nama_warung: data.nama_warung,
    p_alamat: data.alamat,
    p_jam_buka: data.jam_buka,
    p_jam_tutup: data.jam_tutup,
    p_durasi_menit: data.durasi_menit,
    p_jeda_menit: data.jeda_menit,
    p_hold_menit: data.hold_menit,
    p_min_jam_sebelum: data.min_jam_sebelum,
    p_maks_hari: data.maks_hari,
    p_kebijakan_dp: data.kebijakan_dp,
    p_ig_url: data.ig_url,
    p_gofood_url: data.gofood_url,
    p_maps_url: data.maps_url,
  });
}

export async function simpanNomorWa(
  aktor: AktorAdmin | null,
  data: DataNomorWa,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_pengaturan");
  return panggilRpc("simpan_nomor_wa", {
    p_pelaku: pelaku.id,
    p_wa_admin: data.wa_admin,
    p_konfirmasi: data.konfirmasi,
  });
}

export async function simpanQris(
  aktor: AktorAdmin | null,
  qrisPath: string | null,
  konfirmasi: boolean,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_pengaturan");
  return panggilRpc("simpan_qris", {
    p_pelaku: pelaku.id,
    p_qris_path: qrisPath,
    p_konfirmasi: konfirmasi,
  });
}

export async function simpanPembayaran(
  aktor: AktorAdmin | null,
  data: DataPembayaran,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_pengaturan");
  return panggilRpc("simpan_pembayaran", {
    p_pelaku: pelaku.id,
    p_nama_penerima: data.nama_penerima,
    p_mode_demo: data.mode_demo,
  });
}

export async function simpanHero(
  aktor: AktorAdmin | null,
  heroPath: string | null,
): Promise<HasilRpc> {
  const pelaku = pastikanBoleh(aktor, "kelola_pengaturan");
  return panggilRpc("simpan_hero", {
    p_pelaku: pelaku.id,
    p_hero_path: heroPath,
  });
}
