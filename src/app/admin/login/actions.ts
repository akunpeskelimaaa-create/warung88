"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";

export type StatusLogin = { pesan: string } | null;

const skemaLogin = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export async function masukAction(
  _sebelumnya: StatusLogin,
  formData: FormData,
): Promise<StatusLogin> {
  const parsed = skemaLogin.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { pesan: "Email atau kata sandi tidak valid." };
  }

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.status === 429) {
      return {
        pesan: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
      };
    }
    return { pesan: "Email atau kata sandi salah." };
  }

  const { data: profil, error: galatProfil } = await supabase
    .from("profil")
    .select("id")
    .eq("id", data.user.id)
    .eq("aktif", true)
    .maybeSingle();

  if (galatProfil || !profil) {
    await supabase.auth.signOut();
    return { pesan: "Email atau kata sandi salah." };
  }

  redirect("/admin");
}
