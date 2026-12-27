"use server";

import type { StatusFormRombongan } from "@/lib/rombongan/aturan";
import { kirimPermintaanRombongan } from "@/lib/rombongan/layanan";

export async function kirimRombonganAction(
  _sebelumnya: StatusFormRombongan | null,
  formData: FormData,
): Promise<StatusFormRombongan> {
  return kirimPermintaanRombongan({
    nama: formData.get("nama"),
    no_wa: formData.get("no_wa"),
    tanggal: formData.get("tanggal"),
    jam: formData.get("jam"),
    jumlah_tamu: formData.get("jumlah_tamu"),
    catatan: formData.get("catatan") ?? "",
  });
}
