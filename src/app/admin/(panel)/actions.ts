"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { jalankanAksiReservasi } from "@/lib/admin/layanan";
import { ambilAktorAdmin } from "@/lib/admin/sesi";
import { catatGalat, GalatApi } from "@/lib/http";
import { getSupabaseServer } from "@/lib/supabase/server";

export type StatusAksiReservasi =
  { ok: true; pesan: string } | { ok: false; kode: string; pesan: string };

export async function kelolaReservasiAction(
  _sebelumnya: StatusAksiReservasi | null,
  formData: FormData,
): Promise<StatusAksiReservasi> {
  try {
    const aktor = await ambilAktorAdmin();
    const hasil = await jalankanAksiReservasi(aktor, {
      id: formData.get("id"),
      aksi: formData.get("aksi"),
      alasan: formData.get("alasan"),
    });
    revalidatePath("/admin");
    revalidatePath("/admin/reservasi");
    return { ok: true, pesan: `Reservasi ${hasil.kode} diperbarui.` };
  } catch (galat) {
    if (galat instanceof GalatApi) {
      if (galat.kode === "TIDAK_TERAUTENTIKASI") redirect("/admin/login");
      return { ok: false, kode: galat.kode, pesan: galat.message };
    }
    catatGalat("admin.kelola_reservasi", galat);
    return {
      ok: false,
      kode: "KESALAHAN_SERVER",
      pesan: "Terjadi kesalahan pada server.",
    };
  }
}

export async function keluarAction(): Promise<void> {
  const supabase = await getSupabaseServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
