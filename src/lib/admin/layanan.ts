import "server-only";
import { z } from "zod";
import { GalatApi } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  petakanItemPreOrder,
  type BarisItemPreOrder,
  type ItemPreOrderTersimpan,
} from "@/lib/reservasi/preorder";
import {
  bolehAksi,
  butuhAlasan,
  SEMUA_AKSI_ADMIN,
  type AksiAdmin,
  type AktorAdmin,
} from "./izin";

export const STATUS_RESERVASI = [
  "PENDING_PAYMENT",
  "WAITING_CONFIRMATION",
  "CONFIRMED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
] as const;

export type StatusReservasi = (typeof STATUS_RESERVASI)[number];

export type ReservasiAdmin = {
  id: number;
  kode: string;
  nama: string;
  no_wa: string;
  jumlah_tamu: number;
  catatan: string | null;
  mulai: string;
  selesai: string;
  nominal_dp: number;
  status: StatusReservasi;
  kedaluwarsa_pada: string;
  alasan: string | null;
  diverifikasi_pada: string | null;
  dp_dikembalikan_pada: string | null;
  dibuat_pada: string;
  meja: { nomor: string; area: { nama: string } | null } | null;
  items: ItemPreOrderTersimpan[];
};

type BarisReservasiAdmin = Omit<ReservasiAdmin, "items"> & {
  reservasi_item: BarisItemPreOrder[] | null;
};

export type HasilAksiReservasi = {
  kode: string;
  status: StatusReservasi;
  alasan: string | null;
  dp_dikembalikan_pada: string | null;
};

const KOLOM_RESERVASI_ADMIN =
  "id, kode, nama, no_wa, jumlah_tamu, catatan, mulai, selesai, nominal_dp, status, kedaluwarsa_pada, alasan, diverifikasi_pada, dp_dikembalikan_pada, dibuat_pada, meja:meja_id(nomor, area:area_id(nama)), reservasi_item(nama_saat_pesan, harga_saat_pesan, jumlah)";

const skemaFilter = z.object({
  status: z.enum(["SEMUA", ...STATUS_RESERVASI]).catch("SEMUA"),
  q: z
    .string()
    .trim()
    .max(60)
    .regex(/^[A-Za-z0-9 .-]*$/)
    .catch(""),
});

const skemaAksi = z.object({
  id: z.coerce.number().int().positive(),
  aksi: z.enum(SEMUA_AKSI_ADMIN as [AksiAdmin, ...AksiAdmin[]]),
  alasan: z.string().trim().max(500).nullable().optional(),
});

export type FilterReservasi = {
  status: "SEMUA" | StatusReservasi;
  q: string;
};

export function normalisasiFilterReservasi(input: {
  status?: string | null;
  q?: string | null;
}): FilterReservasi {
  return skemaFilter.parse({
    status: input.status ?? "SEMUA",
    q: input.q ?? "",
  });
}

type GalatRpc = {
  message?: string;
  details?: string | null;
};

function petakanGalatAksi(galat: GalatRpc): Error {
  const kode = galat.message ?? "";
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
        "Peran Anda tidak berhak melakukan aksi ini.",
      );
    case "ALASAN_WAJIB":
      return new GalatApi(
        400,
        "ALASAN_WAJIB",
        "Alasan wajib diisi, minimal 3 karakter.",
      );
    case "AKSI_TIDAK_VALID":
      return new GalatApi(400, "AKSI_TIDAK_VALID", "Aksi tidak dikenal.");
    case "VALIDASI":
      return new GalatApi(
        422,
        "VALIDASI",
        galat.details ?? "Data aksi tidak valid.",
      );
    case "TIDAK_DITEMUKAN":
      return new GalatApi(404, "TIDAK_DITEMUKAN", "Reservasi tidak ditemukan.");
    case "STATUS_TIDAK_VALID":
      return new GalatApi(
        409,
        "STATUS_TIDAK_VALID",
        "Status reservasi sudah berubah. Muat ulang halaman.",
      );
    case "MEJA_TERISI":
      return new GalatApi(
        409,
        "MEJA_TERISI",
        "Meja sudah terisi pada jadwal tersebut. Reservasi tetap kedaluwarsa.",
      );
    default:
      return new Error(`RPC gagal: ${kode || "tidak diketahui"}`);
  }
}

export async function ambilDaftarReservasi(
  input: { status?: string | null; q?: string | null } = {},
): Promise<ReservasiAdmin[]> {
  const filter = normalisasiFilterReservasi(input);
  const supabase = await getSupabaseServer();

  async function ambil(
    hanyaMenunggu: boolean,
    urutNaik: boolean,
  ): Promise<ReservasiAdmin[]> {
    let query = supabase.from("reservasi").select(KOLOM_RESERVASI_ADMIN);

    if (filter.status !== "SEMUA") {
      query = query.eq("status", filter.status);
    } else if (hanyaMenunggu) {
      query = query.eq("status", "WAITING_CONFIRMATION");
    } else {
      query = query.neq("status", "WAITING_CONFIRMATION");
    }

    if (filter.q) {
      const pola = `%${filter.q}%`;
      query = query.or(
        `kode.ilike.${pola},nama.ilike.${pola},no_wa.ilike.${pola}`,
      );
    }

    const { data, error } = await query
      .order("dibuat_pada", { ascending: urutNaik })
      .order("id", { ascending: urutNaik })
      .limit(100);
    if (error) {
      throw new GalatApi(500, "KESALAHAN_SERVER", "Gagal memuat reservasi.");
    }
    return ((data ?? []) as unknown as BarisReservasiAdmin[]).map(
      ({ reservasi_item, ...sisa }) => ({
        ...sisa,
        items: petakanItemPreOrder(reservasi_item),
      }),
    );
  }

  const mintaAntrian =
    filter.status === "SEMUA" || filter.status === "WAITING_CONFIRMATION";
  const mintaLainnya = filter.status !== "WAITING_CONFIRMATION";
  const [antrian, lainnya] = await Promise.all([
    mintaAntrian ? ambil(true, true) : Promise.resolve([]),
    mintaLainnya ? ambil(false, false) : Promise.resolve([]),
  ]);

  return [...antrian, ...lainnya];
}

export async function ambilAntrianVerifikasi(): Promise<ReservasiAdmin[]> {
  return ambilDaftarReservasi({ status: "WAITING_CONFIRMATION" });
}

export async function jalankanAksiReservasi(
  aktor: AktorAdmin | null,
  masukan: unknown,
): Promise<HasilAksiReservasi> {
  if (!aktor) {
    throw new GalatApi(
      401,
      "TIDAK_TERAUTENTIKASI",
      "Sesi admin tidak ditemukan. Silakan masuk lagi.",
    );
  }

  const parsed = skemaAksi.safeParse(masukan);
  if (!parsed.success) {
    throw new GalatApi(400, "VALIDASI", "Data aksi tidak valid.");
  }

  const { id, aksi } = parsed.data;
  const alasan = parsed.data.alasan?.trim() || null;

  if (!bolehAksi(aktor, aksi)) {
    throw new GalatApi(
      403,
      "AKSES_DITOLAK",
      "Peran Anda tidak berhak melakukan aksi ini.",
    );
  }

  if (butuhAlasan(aksi) && (!alasan || alasan.length < 3)) {
    throw new GalatApi(
      400,
      "ALASAN_WAJIB",
      "Alasan wajib diisi, minimal 3 karakter.",
    );
  }

  const { data, error } = await getSupabaseAdmin().rpc("kelola_reservasi", {
    p_reservasi_id: id,
    p_aksi: aksi,
    p_pelaku: aktor.id,
    p_alasan: alasan,
  });
  if (error) throw petakanGalatAksi(error);

  return data as HasilAksiReservasi;
}
