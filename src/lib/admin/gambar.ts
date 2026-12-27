import "server-only";
import { randomUUID } from "node:crypto";
import { catatGalat, GalatApi } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { BATAS_UKURAN_GAMBAR } from "./validasi";

export type FolderGambar = "menu" | "qris" | "hero";
export type JenisGambar = "jpg" | "png" | "webp";

const MIME_GAMBAR: Record<JenisGambar, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function deteksiJenisGambar(data: Uint8Array): JenisGambar | null {
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    return "jpg";
  }
  if (
    data.length >= 8 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47 &&
    data[4] === 0x0d &&
    data[5] === 0x0a &&
    data[6] === 0x1a &&
    data[7] === 0x0a
  ) {
    return "png";
  }
  if (
    data.length >= 12 &&
    data[0] === 0x52 &&
    data[1] === 0x49 &&
    data[2] === 0x46 &&
    data[3] === 0x46 &&
    data[8] === 0x57 &&
    data[9] === 0x45 &&
    data[10] === 0x42 &&
    data[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function pathGambarDiizinkan(path: string): boolean {
  return (
    /^(menu|qris|hero)\/[A-Za-z0-9._-]+$/.test(path) && !path.includes("..")
  );
}

export async function unggahGambar(
  folder: FolderGambar,
  file: File,
): Promise<string> {
  if (file.size === 0) {
    throw new GalatApi(422, "VALIDASI", "File gambar kosong.");
  }
  if (file.size > BATAS_UKURAN_GAMBAR) {
    throw new GalatApi(422, "VALIDASI", "Ukuran gambar maksimal 2 MB.");
  }

  const data = new Uint8Array(await file.arrayBuffer());
  if (data.byteLength > BATAS_UKURAN_GAMBAR) {
    throw new GalatApi(422, "VALIDASI", "Ukuran gambar maksimal 2 MB.");
  }

  const jenis = deteksiJenisGambar(data);
  if (!jenis) {
    throw new GalatApi(
      422,
      "VALIDASI",
      "File harus berupa gambar JPEG, PNG, atau WEBP.",
    );
  }

  const path = `${folder}/${randomUUID()}.${jenis}`;
  const { error } = await getSupabaseAdmin()
    .storage.from("gambar")
    .upload(path, file, { contentType: MIME_GAMBAR[jenis], upsert: false });

  if (error) {
    catatGalat("gambar.unggah", error);
    throw new GalatApi(
      500,
      "KESALAHAN_SERVER",
      "Gagal mengunggah gambar. Coba lagi.",
    );
  }
  return path;
}

export async function hapusGambar(path: string): Promise<void> {
  if (!pathGambarDiizinkan(path)) return;
  const { error } = await getSupabaseAdmin()
    .storage.from("gambar")
    .remove([path]);
  if (error) catatGalat("gambar.hapus", error);
}
