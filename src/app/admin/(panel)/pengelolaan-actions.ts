"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ambilAktorAdmin } from "@/lib/admin/sesi";
import {
  ambilMenuAdminById,
  ambilPengaturanAdmin,
  hapusTanggalTutup,
  pastikanBoleh,
  simpanArea,
  simpanHero,
  simpanKategori,
  simpanMeja,
  simpanMenu,
  simpanNomorWa,
  simpanPembayaran,
  simpanPengaturanUmum,
  simpanQris,
  simpanTanggalTutup,
  ubahAktifArea,
  ubahAktifKategori,
  ubahAktifMeja,
  ubahAktifMenu,
  ubahTersediaMenu,
} from "@/lib/admin/pengelolaan";
import { catatGalat, GalatApi } from "@/lib/http";
import { hapusGambar, unggahGambar } from "@/lib/admin/gambar";
import {
  pesanValidasi,
  skemaAktif,
  skemaArea,
  skemaHapusTanggal,
  skemaKategori,
  skemaMeja,
  skemaMenu,
  skemaNomorWa,
  skemaPembayaran,
  skemaPengaturanUmum,
  skemaTanggalTutup,
  skemaTersedia,
  type StatusForm,
} from "@/lib/admin/validasi";

function ambilTeks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

function ambilFile(formData: FormData, nama: string): File | null {
  const nilai = formData.get(nama);
  return nilai instanceof File && nilai.size > 0 ? nilai : null;
}

function gagalDariGalat(galat: unknown, aksi: string): StatusForm {
  if (galat instanceof GalatApi) {
    if (galat.kode === "TIDAK_TERAUTENTIKASI") redirect("/admin/login");
    return { ok: false, pesan: galat.message };
  }
  catatGalat(aksi, galat);
  return { ok: false, pesan: "Terjadi kesalahan pada server." };
}

function segarkanPublik(): void {
  revalidatePath("/", "layout");
}

function alihkan(path: string, pesan: string): never {
  redirect(`${path}?pesan=${encodeURIComponent(pesan)}`);
}

async function pastikanAkses(
  aksi:
    | "kelola_menu"
    | "kelola_kategori"
    | "kelola_area"
    | "kelola_meja"
    | "kelola_tanggal_tutup"
    | "kelola_pengaturan"
    | "menu_tersedia",
): Promise<
  | {
      ok: true;
      aktor: NonNullable<Awaited<ReturnType<typeof ambilAktorAdmin>>>;
    }
  | { ok: false; status: StatusForm }
> {
  const aktor = await ambilAktorAdmin();
  try {
    const pelaku = pastikanBoleh(aktor, aksi);
    return { ok: true, aktor: pelaku };
  } catch (galat) {
    return { ok: false, status: gagalDariGalat(galat, "admin.akses") };
  }
}

export async function simpanMenuAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_menu");
  if (!akses.ok) return akses.status;

  const parsed = skemaMenu.safeParse({
    id: ambilTeks(formData, "id"),
    kategori_id: ambilTeks(formData, "kategori_id"),
    nama: ambilTeks(formData, "nama"),
    harga: ambilTeks(formData, "harga"),
    satuan: ambilTeks(formData, "satuan"),
    urutan: ambilTeks(formData, "urutan"),
    tersedia: ambilTeks(formData, "tersedia") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }
  const data = parsed.data;
  const file = ambilFile(formData, "foto");
  const hapusFoto = ambilTeks(formData, "hapus_foto") === "1" && !file;

  let fotoLama: string | null = null;
  let fotoBaru: string | null = null;

  try {
    if (data.id !== null) {
      const lama = await ambilMenuAdminById(data.id);
      if (!lama) return { ok: false, pesan: "Menu tidak ditemukan." };
      fotoLama = lama.foto_path;
    }
    if (file) fotoBaru = await unggahGambar("menu", file);
    const fotoAkhir = fotoBaru ?? (hapusFoto ? null : fotoLama);
    await simpanMenu(akses.aktor, { ...data, foto_path: fotoAkhir });
    if (fotoLama && fotoLama !== fotoAkhir) await hapusGambar(fotoLama);
  } catch (galat) {
    if (fotoBaru) await hapusGambar(fotoBaru);
    return gagalDariGalat(galat, "admin.simpan_menu");
  }

  revalidatePath("/admin/menu");
  segarkanPublik();
  alihkan(
    "/admin/menu",
    data.id === null ? "Menu ditambahkan." : "Menu diperbarui.",
  );
}

export async function simpanKategoriAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_kategori");
  if (!akses.ok) return akses.status;

  const parsed = skemaKategori.safeParse({
    id: ambilTeks(formData, "id"),
    nama: ambilTeks(formData, "nama"),
    urutan: ambilTeks(formData, "urutan"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }
  const data = parsed.data;

  try {
    await simpanKategori(akses.aktor, data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_kategori");
  }

  revalidatePath("/admin/menu");
  revalidatePath("/admin/menu/kategori");
  segarkanPublik();
  alihkan(
    "/admin/menu/kategori",
    data.id === null ? "Kategori ditambahkan." : "Kategori diperbarui.",
  );
}

export async function ubahAktifKategoriAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_kategori");
  if (!akses.ok) return akses.status;

  const parsed = skemaAktif.safeParse({
    id: ambilTeks(formData, "id"),
    aktif: ambilTeks(formData, "aktif") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await ubahAktifKategori(akses.aktor, parsed.data.id, parsed.data.aktif);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.aktif_kategori");
  }

  revalidatePath("/admin/menu");
  revalidatePath("/admin/menu/kategori");
  segarkanPublik();
  return {
    ok: true,
    pesan: parsed.data.aktif
      ? "Kategori diaktifkan."
      : "Kategori dinonaktifkan.",
  };
}

export async function ubahTersediaMenuAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("menu_tersedia");
  if (!akses.ok) return akses.status;

  const parsed = skemaTersedia.safeParse({
    id: ambilTeks(formData, "id"),
    tersedia: ambilTeks(formData, "tersedia") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await ubahTersediaMenu(akses.aktor, parsed.data.id, parsed.data.tersedia);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.tersedia_menu");
  }

  revalidatePath("/admin/menu");
  segarkanPublik();
  return {
    ok: true,
    pesan: parsed.data.tersedia
      ? "Menu ditandai tersedia."
      : "Menu ditandai habis.",
  };
}

export async function ubahAktifMenuAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_menu");
  if (!akses.ok) return akses.status;

  const parsed = skemaAktif.safeParse({
    id: ambilTeks(formData, "id"),
    aktif: ambilTeks(formData, "aktif") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await ubahAktifMenu(akses.aktor, parsed.data.id, parsed.data.aktif);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.aktif_menu");
  }

  revalidatePath("/admin/menu");
  segarkanPublik();
  return {
    ok: true,
    pesan: parsed.data.aktif ? "Menu diaktifkan." : "Menu dinonaktifkan.",
  };
}

export async function simpanAreaAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_area");
  if (!akses.ok) return akses.status;

  const parsed = skemaArea.safeParse({
    id: ambilTeks(formData, "id"),
    nama: ambilTeks(formData, "nama"),
    deskripsi: ambilTeks(formData, "deskripsi"),
    nominal_dp: ambilTeks(formData, "nominal_dp"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await simpanArea(akses.aktor, parsed.data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_area");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  alihkan(
    "/admin/meja",
    parsed.data.id === null ? "Area ditambahkan." : "Area diperbarui.",
  );
}

export async function ubahAktifAreaAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_area");
  if (!akses.ok) return akses.status;

  const parsed = skemaAktif.safeParse({
    id: ambilTeks(formData, "id"),
    aktif: ambilTeks(formData, "aktif") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await ubahAktifArea(akses.aktor, parsed.data.id, parsed.data.aktif);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.aktif_area");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  return {
    ok: true,
    pesan: parsed.data.aktif ? "Area diaktifkan." : "Area dinonaktifkan.",
  };
}

export async function simpanMejaAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_meja");
  if (!akses.ok) return akses.status;

  const parsed = skemaMeja.safeParse({
    id: ambilTeks(formData, "id"),
    area_id: ambilTeks(formData, "area_id"),
    nomor: ambilTeks(formData, "nomor"),
    kapasitas: ambilTeks(formData, "kapasitas"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await simpanMeja(akses.aktor, parsed.data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_meja");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  alihkan(
    "/admin/meja",
    parsed.data.id === null ? "Meja ditambahkan." : "Meja diperbarui.",
  );
}

export async function ubahAktifMejaAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_meja");
  if (!akses.ok) return akses.status;

  const parsed = skemaAktif.safeParse({
    id: ambilTeks(formData, "id"),
    aktif: ambilTeks(formData, "aktif") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await ubahAktifMeja(akses.aktor, parsed.data.id, parsed.data.aktif);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.aktif_meja");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  return {
    ok: true,
    pesan: parsed.data.aktif ? "Meja diaktifkan." : "Meja dinonaktifkan.",
  };
}

export async function simpanTanggalTutupAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_tanggal_tutup");
  if (!akses.ok) return akses.status;

  const parsed = skemaTanggalTutup.safeParse({
    tanggal: ambilTeks(formData, "tanggal"),
    alasan: ambilTeks(formData, "alasan"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await simpanTanggalTutup(akses.aktor, parsed.data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_tanggal_tutup");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  alihkan("/admin/meja", "Tanggal tutup disimpan.");
}

export async function hapusTanggalTutupAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_tanggal_tutup");
  if (!akses.ok) return akses.status;

  const parsed = skemaHapusTanggal.safeParse({
    tanggal: ambilTeks(formData, "tanggal"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  try {
    await hapusTanggalTutup(akses.aktor, parsed.data.tanggal);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.hapus_tanggal_tutup");
  }

  revalidatePath("/admin/meja");
  segarkanPublik();
  return { ok: true, pesan: "Tanggal tutup dihapus." };
}

export async function simpanPengaturanUmumAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_pengaturan");
  if (!akses.ok) return akses.status;

  const parsed = skemaPengaturanUmum.safeParse({
    nama_warung: ambilTeks(formData, "nama_warung"),
    alamat: ambilTeks(formData, "alamat"),
    jam_buka: ambilTeks(formData, "jam_buka"),
    jam_tutup: ambilTeks(formData, "jam_tutup"),
    durasi_menit: ambilTeks(formData, "durasi_menit"),
    jeda_menit: ambilTeks(formData, "jeda_menit"),
    hold_menit: ambilTeks(formData, "hold_menit"),
    min_jam_sebelum: ambilTeks(formData, "min_jam_sebelum"),
    maks_hari: ambilTeks(formData, "maks_hari"),
    kebijakan_dp: ambilTeks(formData, "kebijakan_dp"),
    ig_url: ambilTeks(formData, "ig_url"),
    gofood_url: ambilTeks(formData, "gofood_url"),
    maps_url: ambilTeks(formData, "maps_url"),
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  let hasil;
  try {
    hasil = await simpanPengaturanUmum(akses.aktor, parsed.data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_pengaturan");
  }

  revalidatePath("/admin/pengaturan");
  segarkanPublik();
  alihkan(
    "/admin/pengaturan",
    hasil.diperbarui === false
      ? "Tidak ada perubahan pengaturan."
      : "Pengaturan umum disimpan.",
  );
}

export async function simpanNomorWaAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_pengaturan");
  if (!akses.ok) return akses.status;

  const parsed = skemaNomorWa.safeParse({
    wa_admin: ambilTeks(formData, "wa_admin"),
    konfirmasi: ambilTeks(formData, "konfirmasi") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  let hasil;
  try {
    hasil = await simpanNomorWa(akses.aktor, parsed.data);
  } catch (galat) {
    if (galat instanceof GalatApi && galat.kode === "KONFIRMASI_DIPERLUKAN") {
      return {
        ok: false,
        pesan: galat.message,
        butuhKonfirmasi: true,
        waBaru: parsed.data.wa_admin,
      };
    }
    return gagalDariGalat(galat, "admin.simpan_nomor_wa");
  }

  revalidatePath("/admin/pengaturan");
  segarkanPublik();
  alihkan(
    "/admin/pengaturan",
    hasil.diperbarui === false
      ? "Nomor WhatsApp tidak berubah."
      : "Nomor WhatsApp admin diperbarui.",
  );
}

export async function simpanQrisAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_pengaturan");
  if (!akses.ok) return akses.status;

  const mode = ambilTeks(formData, "mode");
  const konfirmasi = ambilTeks(formData, "konfirmasi") === "1";
  const file = ambilFile(formData, "foto");
  let pathBaru: string | null = null;
  let pesan: string;

  try {
    const pengaturan = await ambilPengaturanAdmin();
    const qrisLama = pengaturan.qris_path;

    if (mode === "hapus") {
      if (!qrisLama) return { ok: false, pesan: "QRIS belum diunggah." };
      if (!konfirmasi) {
        return {
          ok: false,
          pesan: "Konfirmasi diperlukan sebelum menghapus QRIS.",
        };
      }
      await simpanQris(akses.aktor, null, true);
      await hapusGambar(qrisLama);
      pesan = "QRIS dihapus.";
    } else {
      if (!file) {
        return { ok: false, pesan: "Pilih file gambar QRIS terlebih dahulu." };
      }
      if (qrisLama && !konfirmasi) {
        return {
          ok: false,
          pesan: "Konfirmasi diperlukan sebelum mengganti QRIS.",
        };
      }
      pathBaru = await unggahGambar("qris", file);
      await simpanQris(akses.aktor, pathBaru, true);
      if (qrisLama) await hapusGambar(qrisLama);
      pathBaru = null;
      pesan = "QRIS diperbarui.";
    }
  } catch (galat) {
    if (pathBaru) await hapusGambar(pathBaru);
    return gagalDariGalat(galat, "admin.simpan_qris");
  }

  revalidatePath("/admin/pengaturan");
  segarkanPublik();
  alihkan("/admin/pengaturan", pesan);
}

export async function simpanPembayaranAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_pengaturan");
  if (!akses.ok) return akses.status;

  const parsed = skemaPembayaran.safeParse({
    nama_penerima: ambilTeks(formData, "nama_penerima"),
    mode_demo: ambilTeks(formData, "mode_demo") === "1",
  });
  if (!parsed.success) {
    return { ok: false, pesan: pesanValidasi(parsed.error) };
  }

  let hasil;
  try {
    hasil = await simpanPembayaran(akses.aktor, parsed.data);
  } catch (galat) {
    return gagalDariGalat(galat, "admin.simpan_pembayaran");
  }

  revalidatePath("/admin/pengaturan");
  segarkanPublik();
  alihkan(
    "/admin/pengaturan",
    hasil.diperbarui === false
      ? "Tidak ada perubahan pembayaran."
      : "Pengaturan pembayaran disimpan.",
  );
}

export async function simpanHeroAction(
  _sebelumnya: StatusForm | null,
  formData: FormData,
): Promise<StatusForm> {
  const akses = await pastikanAkses("kelola_pengaturan");
  if (!akses.ok) return akses.status;

  const mode = ambilTeks(formData, "mode");
  const file = ambilFile(formData, "foto");
  let pathBaru: string | null = null;
  let pesan: string;

  try {
    const pengaturan = await ambilPengaturanAdmin();
    const heroLama = pengaturan.hero_path;

    if (mode === "hapus") {
      if (!heroLama) return { ok: false, pesan: "Foto hero belum diunggah." };
      await simpanHero(akses.aktor, null);
      await hapusGambar(heroLama);
      pesan = "Foto hero dihapus.";
    } else {
      if (!file) {
        return { ok: false, pesan: "Pilih file gambar hero terlebih dahulu." };
      }
      pathBaru = await unggahGambar("hero", file);
      await simpanHero(akses.aktor, pathBaru);
      if (heroLama) await hapusGambar(heroLama);
      pathBaru = null;
      pesan = "Foto hero diperbarui.";
    }
  } catch (galat) {
    if (pathBaru) await hapusGambar(pathBaru);
    return gagalDariGalat(galat, "admin.simpan_hero");
  }

  revalidatePath("/admin/pengaturan");
  segarkanPublik();
  alihkan("/admin/pengaturan", pesan);
}
