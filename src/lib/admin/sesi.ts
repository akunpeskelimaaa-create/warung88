import "server-only";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { AktorAdmin, PeranStaf } from "./izin";

export async function ambilAktorAdmin(): Promise<AktorAdmin | null> {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profil, error: galatProfil } = await supabase
    .from("profil")
    .select("id, nama, peran")
    .eq("id", data.user.id)
    .eq("aktif", true)
    .maybeSingle();
  if (galatProfil || !profil) return null;

  return {
    id: profil.id as string,
    nama: profil.nama as string,
    peran: profil.peran as PeranStaf,
  };
}

export async function wajibAktorAdmin(): Promise<AktorAdmin> {
  const aktor = await ambilAktorAdmin();
  if (!aktor) redirect("/admin/login");
  return aktor;
}

export async function wajibPemilik(): Promise<AktorAdmin> {
  const aktor = await wajibAktorAdmin();
  if (aktor.peran !== "pemilik") redirect("/admin");
  return aktor;
}
