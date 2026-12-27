"use server";

import { headers } from "next/headers";
import { ambilIp, hashIp } from "@/lib/reservasi/ip";
import type { StatusFormRombongan } from "@/lib/rombongan/aturan";
import { kirimPermintaanRombongan } from "@/lib/rombongan/layanan";

export async function kirimRombonganAction(
  _sebelumnya: StatusFormRombongan | null,
  formData: FormData,
): Promise<StatusFormRombongan> {
  const ip = ambilIp(new Headers(await headers()));
  let ipHash: string | null = null;
  if (ip) {
    const salt = process.env.IP_HASH_SALT;
    if (!salt) {
      return {
        ok: false,
        pesan: "Permintaan belum terkirim. Coba lagi beberapa saat lagi.",
      };
    }
    ipHash = hashIp(ip, salt);
  }

  return kirimPermintaanRombongan(
    {
      nama: formData.get("nama"),
      no_wa: formData.get("no_wa"),
      tanggal: formData.get("tanggal"),
      jam: formData.get("jam"),
      jumlah_tamu: formData.get("jumlah_tamu"),
      catatan: formData.get("catatan") ?? "",
    },
    ipHash,
  );
}
