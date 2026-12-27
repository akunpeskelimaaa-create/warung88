import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { hitungTotalHalaman, rentangHalaman, type FilterLog } from "./aturan";

export type BarisLog = {
  id: number;
  pelaku_id: string | null;
  pelaku_nama: string | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  sebelum: unknown;
  sesudah: unknown;
  waktu: string;
};

export type HasilLog = {
  baris: BarisLog[];
  total: number;
  halaman: number;
  totalHalaman: number;
};

type BarisLogMentah = {
  id: number | string;
  pelaku_id: string | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  sebelum: unknown;
  sesudah: unknown;
  waktu: string;
};

export async function ambilLog(filter: FilterLog): Promise<HasilLog> {
  const supabase = await getSupabaseServer();
  const { dari, sampai } = rentangHalaman(filter.halaman);
  let query = supabase
    .from("log_aktivitas")
    .select(
      "id, pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah, waktu",
      { count: "exact" },
    )
    .order("waktu", { ascending: false })
    .order("id", { ascending: false })
    .range(dari, sampai);
  if (filter.entitas !== "SEMUA") query = query.eq("entitas", filter.entitas);

  const { data, error, count } = await query;
  if (error) throw error;

  const barisMentah = (data ?? []) as unknown as BarisLogMentah[];
  const ids = [
    ...new Set(
      barisMentah
        .map((baris) => baris.pelaku_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const namaPelaku = new Map<string, string>();
  if (ids.length > 0) {
    const admin = getSupabaseAdmin();
    const { data: profil, error: galatProfil } = await admin
      .from("profil")
      .select("id, nama")
      .in("id", ids);
    if (galatProfil) throw galatProfil;
    for (const item of (profil ?? []) as { id: string; nama: string }[]) {
      namaPelaku.set(item.id, item.nama);
    }
  }

  const total = count ?? 0;
  return {
    baris: barisMentah.map((baris) => ({
      ...baris,
      id: Number(baris.id),
      pelaku_nama: baris.pelaku_id
        ? (namaPelaku.get(baris.pelaku_id) ?? null)
        : null,
    })),
    total,
    halaman: filter.halaman,
    totalHalaman: hitungTotalHalaman(total),
  };
}
