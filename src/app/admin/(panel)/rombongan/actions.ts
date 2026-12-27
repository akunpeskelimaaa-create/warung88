"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ambilAktorAdmin } from "@/lib/admin/sesi";
import type { StatusForm } from "@/lib/admin/validasi";
import { catatGalat } from "@/lib/http";
import { hapusPermintaanRombongan } from "@/lib/rombongan/layanan";

export async function hapusRombonganAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const aktor = await ambilAktorAdmin();
  if (!aktor) redirect("/admin/login");
  if (aktor.peran !== "pemilik") {
    return {
      ok: false,
      pesan: "Hanya pemilik yang dapat menghapus permintaan rombongan.",
    };
  }

  const id = Number(formData.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { ok: false, pesan: "Permintaan rombongan tidak valid." };
  }

  try {
    const terhapus = await hapusPermintaanRombongan(id);
    if (!terhapus) {
      return { ok: false, pesan: "Permintaan rombongan tidak ditemukan." };
    }
  } catch (galat) {
    catatGalat("admin.hapus_rombongan", galat);
    return { ok: false, pesan: "Terjadi kesalahan pada server." };
  }

  revalidatePath("/admin/rombongan");
  return { ok: true, pesan: "Permintaan rombongan dihapus." };
}
