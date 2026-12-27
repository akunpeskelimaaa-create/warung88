import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { GalatApi } from "@/lib/http";
import { tanggalJakarta } from "@/lib/reservasi/aturan";
import { BATAS_UKURAN_GAMBAR, samarkanWa, type DataNomorWa } from "./validasi";
import type { AktorAdmin, PeranStaf } from "./izin";
import {
  ambilDataMejaAdmin,
  ambilMenuAdminById,
  ambilPengaturanAdmin,
  hapusTanggalTutup,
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
} from "./pengelolaan";
import { hapusGambar, pathGambarDiizinkan, unggahGambar } from "./gambar";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const adaEnv = Boolean(supabaseUrl && publishableKey && secretKey);
const admin = adaEnv
  ? createClient(supabaseUrl!, secretKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;
const publik = adaEnv
  ? createClient(supabaseUrl!, publishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

function db() {
  if (!admin) throw new Error("Environment database dev belum lengkap");
  return admin;
}

function dbPublik() {
  if (!publik) throw new Error("Environment database dev belum lengkap");
  return publik;
}

const authDibuat: string[] = [];
const kategoriDibuat: number[] = [];
const menuDibuat: number[] = [];
const areaDibuat: number[] = [];
const mejaDibuat: number[] = [];
const tanggalDibuat: string[] = [];
const storageDibuat: string[] = [];
let pengaturanAwal: Record<string, unknown> | null = null;

function namaUnik(prefix: string) {
  return `${prefix} ${randomUUID().slice(0, 8)}`;
}

async function buatAktor(
  peran: PeranStaf,
  aktif = true,
): Promise<AktorAdmin & { email: string; password: string }> {
  const id = randomUUID();
  const email = `fase6-${id.slice(0, 8)}@warung88.test`;
  const password = `Uji-${id}`;
  const { data, error } = await db().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw error ?? new Error("Gagal membuat user Auth sementara");
  }
  authDibuat.push(data.user.id);
  const nama = `Uji Fase 6 ${peran}`;
  const { error: galatProfil } = await db().from("profil").insert({
    id: data.user.id,
    nama,
    peran,
    aktif,
  });
  if (galatProfil) throw galatProfil;
  return { id: data.user.id, nama, peran, email, password };
}

async function hapusAuth(id: string) {
  let terakhir: unknown = null;
  for (let percobaan = 0; percobaan < 3; percobaan += 1) {
    try {
      const { error } = await db().auth.admin.deleteUser(id);
      if (!error) return;
      terakhir = error;
    } catch (galat) {
      terakhir = galat;
    }
    await new Promise((selesai) => setTimeout(selesai, 400));
  }
  throw terakhir;
}

async function galatApiDari(janji: Promise<unknown>): Promise<GalatApi> {
  try {
    await janji;
  } catch (galat) {
    expect(galat).toBeInstanceOf(GalatApi);
    return galat as GalatApi;
  }
  throw new Error("Aksi seharusnya ditolak");
}

async function pengaturanSaatIni() {
  const { data, error } = await db()
    .from("pengaturan")
    .select("*")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data as Record<string, unknown>;
}

async function pulihkanPengaturan() {
  if (!pengaturanAwal) return;
  const nilai = { ...pengaturanAwal };
  delete nilai.id;
  const { error } = await db().from("pengaturan").update(nilai).eq("id", 1);
  if (error) throw error;
}

async function tanggalKosong() {
  for (let percobaan = 0; percobaan < 30; percobaan += 1) {
    const hari = 200 + Math.floor(Math.random() * 3000);
    const tanggal = tanggalJakarta(new Date(Date.now() + hari * 86_400_000));
    const { data, error } = await db()
      .from("tanggal_tutup")
      .select("tanggal")
      .eq("tanggal", tanggal)
      .maybeSingle();
    if (error) throw error;
    if (!data) return tanggal;
  }
  throw new Error("Tidak menemukan tanggal kosong untuk uji");
}

async function logUntuk(pelakuId: string, entitas: string, entitasId: string) {
  const { data, error } = await db()
    .from("log_aktivitas")
    .select("aksi, sebelum, sesudah")
    .eq("pelaku_id", pelakuId)
    .eq("entitas", entitas)
    .eq("entitas_id", entitasId)
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Array<{
    aksi: string;
    sebelum: Record<string, unknown> | null;
    sesudah: Record<string, unknown> | null;
  }>;
}

beforeAll(async () => {
  if (!admin) return;
  pengaturanAwal = await pengaturanSaatIni();
});

afterEach(async () => {
  if (!admin) return;
  const galat: unknown[] = [];
  try {
    if (authDibuat.length > 0) {
      const { error } = await admin
        .from("log_aktivitas")
        .delete()
        .in("pelaku_id", authDibuat);
      if (error) galat.push(error);
    }
    if (menuDibuat.length > 0) {
      const { error } = await admin.from("menu").delete().in("id", menuDibuat);
      if (error) galat.push(error);
    }
    if (kategoriDibuat.length > 0) {
      const { error } = await admin
        .from("kategori_menu")
        .delete()
        .in("id", kategoriDibuat);
      if (error) galat.push(error);
    }
    if (mejaDibuat.length > 0) {
      const { error } = await admin.from("meja").delete().in("id", mejaDibuat);
      if (error) galat.push(error);
    }
    if (areaDibuat.length > 0) {
      const { error } = await admin.from("area").delete().in("id", areaDibuat);
      if (error) galat.push(error);
    }
    if (tanggalDibuat.length > 0) {
      const { error } = await admin
        .from("tanggal_tutup")
        .delete()
        .in("tanggal", tanggalDibuat);
      if (error) galat.push(error);
    }
    if (storageDibuat.length > 0) {
      const { error } = await admin.storage
        .from("gambar")
        .remove(storageDibuat);
      if (error) galat.push(error);
    }
    try {
      await pulihkanPengaturan();
    } catch (error) {
      galat.push(error);
    }
    if (authDibuat.length > 0) {
      const { error: galatProfil } = await admin
        .from("profil")
        .delete()
        .in("id", authDibuat);
      if (galatProfil) galat.push(galatProfil);
      for (const id of authDibuat) {
        try {
          await hapusAuth(id);
        } catch (error) {
          galat.push(error);
        }
      }
    }
  } finally {
    kategoriDibuat.length = 0;
    menuDibuat.length = 0;
    areaDibuat.length = 0;
    mejaDibuat.length = 0;
    tanggalDibuat.length = 0;
    storageDibuat.length = 0;
    authDibuat.length = 0;
  }
  if (galat.length > 0) throw galat[0];
});

afterAll(async () => {
  if (!admin) return;
  await pulihkanPengaturan();
});

describe.skipIf(!adaEnv)("pengelolaan admin (database dev)", () => {
  it("mengelola kategori dan menu, menegakkan peran serta RLS publik", async () => {
    const pemilik = await buatAktor("pemilik");
    const kasir = await buatAktor("kasir");
    const kasirNonaktif = await buatAktor("kasir", false);
    const namaKategori = namaUnik("Kategori Uji");
    const namaMenu = namaUnik("Menu Uji");

    const kategori = await simpanKategori(pemilik, {
      id: null,
      nama: namaKategori,
      urutan: 999,
    });
    const kategoriId = Number(kategori.id);
    kategoriDibuat.push(kategoriId);

    const menu = await simpanMenu(pemilik, {
      id: null,
      kategori_id: kategoriId,
      nama: namaMenu,
      harga: 12_000,
      satuan: "porsi",
      foto_path: null,
      urutan: 1,
      tersedia: true,
    });
    const menuId = Number(menu.id);
    menuDibuat.push(menuId);

    const tersimpan = await ambilMenuAdminById(menuId);
    expect(tersimpan).toMatchObject({
      kategori_id: kategoriId,
      kategori_nama: namaKategori,
      kategori_aktif: true,
      nama: namaMenu,
      harga: 12_000,
      tersedia: true,
      aktif: true,
    });

    const publikMenuAwal = await dbPublik()
      .from("menu")
      .select("id")
      .eq("id", menuId);
    expect(publikMenuAwal.error).toBeNull();
    expect(publikMenuAwal.data).toHaveLength(1);

    const duplikatKategori = await galatApiDari(
      simpanKategori(pemilik, {
        id: null,
        nama: namaKategori,
        urutan: 999,
      }),
    );
    expect(duplikatKategori).toMatchObject({ status: 409, kode: "DUPLIKAT" });

    const duplikatMenu = await galatApiDari(
      simpanMenu(pemilik, {
        id: null,
        kategori_id: kategoriId,
        nama: namaMenu,
        harga: 12_000,
        satuan: "porsi",
        foto_path: null,
        urutan: 2,
        tersedia: true,
      }),
    );
    expect(duplikatMenu).toMatchObject({ status: 409, kode: "DUPLIKAT" });

    expect(
      await galatApiDari(
        simpanKategori(null, {
          id: null,
          nama: namaUnik("Tanpa Aktor"),
          urutan: 1,
        }),
      ),
    ).toMatchObject({ status: 401, kode: "TIDAK_TERAUTENTIKASI" });
    expect(
      await galatApiDari(
        simpanKategori(kasir, {
          id: null,
          nama: namaUnik("Kasir"),
          urutan: 1,
        }),
      ),
    ).toMatchObject({ status: 403, kode: "AKSES_DITOLAK" });
    expect(
      await galatApiDari(ubahTersediaMenu(kasirNonaktif, menuId, false)),
    ).toMatchObject({ status: 403, kode: "AKSES_DITOLAK" });

    const rpcTanpaPelaku = await db().rpc("simpan_kategori", {
      p_pelaku: null,
      p_id: null,
      p_nama: "RPC Tanpa Pelaku",
      p_urutan: 1,
    });
    expect(rpcTanpaPelaku.error?.message).toBe("TIDAK_TERAUTENTIKASI");

    await ubahTersediaMenu(kasir, menuId, false);
    expect((await ambilMenuAdminById(menuId))?.tersedia).toBe(false);
    const logTersedia = await logUntuk(kasir.id, "menu", String(menuId));
    const catatanTersedia = logTersedia.find(
      (log) => log.aksi === "menu.tersedia",
    );
    expect(catatanTersedia?.sebelum).toEqual({ tersedia: true });
    expect(catatanTersedia?.sesudah).toEqual({ tersedia: false });

    await ubahAktifMenu(pemilik, menuId, false);
    await ubahAktifKategori(pemilik, kategoriId, false);
    expect(
      await galatApiDari(
        simpanMenu(pemilik, {
          id: null,
          kategori_id: kategoriId,
          nama: namaUnik("Menu Kategori Mati"),
          harga: 5_000,
          satuan: "porsi",
          foto_path: null,
          urutan: 1,
          tersedia: true,
        }),
      ),
    ).toMatchObject({ status: 409, kode: "KATEGORI_NONAKTIF" });
    expect(
      await galatApiDari(ubahAktifMenu(pemilik, menuId, true)),
    ).toMatchObject({ status: 409, kode: "KATEGORI_NONAKTIF" });
    const publikMenuNonaktif = await dbPublik()
      .from("menu")
      .select("id")
      .eq("id", menuId);
    expect(publikMenuNonaktif.error).toBeNull();
    expect(publikMenuNonaktif.data).toHaveLength(0);
    const publikKategoriNonaktif = await dbPublik()
      .from("kategori_menu")
      .select("id")
      .eq("id", kategoriId);
    expect(publikKategoriNonaktif.error).toBeNull();
    expect(publikKategoriNonaktif.data).toHaveLength(0);

    await ubahAktifKategori(pemilik, kategoriId, true);
    await ubahAktifMenu(pemilik, menuId, true);
    const publikKembali = await dbPublik()
      .from("menu")
      .select("id")
      .eq("id", menuId);
    expect(publikKembali.error).toBeNull();
    expect(publikKembali.data).toHaveLength(1);

    await ubahAktifMenu(pemilik, menuId, false);
    expect(
      await galatApiDari(ubahTersediaMenu(kasir, menuId, true)),
    ).toMatchObject({
      status: 409,
      kode: "MENU_NONAKTIF",
    });
    const logMenu = await logUntuk(pemilik.id, "menu", String(menuId));
    expect(logMenu.some((log) => log.aksi === "menu.buat")).toBe(true);
    expect(logMenu.some((log) => log.aksi === "menu.nonaktifkan")).toBe(true);
  });

  it("mengelola area, meja, dan tanggal tutup", async () => {
    const pemilik = await buatAktor("pemilik");
    const namaArea = namaUnik("Area Uji");
    const nomorMeja = namaUnik("M-").slice(0, 30);

    const area = await simpanArea(pemilik, {
      id: null,
      nama: namaArea,
      deskripsi: "Area untuk pengujian",
      nominal_dp: 25_000,
    });
    const areaId = Number(area.id);
    areaDibuat.push(areaId);

    await simpanMeja(pemilik, {
      id: null,
      area_id: areaId,
      nomor: nomorMeja,
      kapasitas: 4,
    });
    const dataAwal = await ambilDataMejaAdmin();
    const meja = dataAwal.meja.find((item) => item.nomor === nomorMeja);
    expect(meja).toBeDefined();
    if (!meja) throw new Error("Meja uji tidak ditemukan");
    mejaDibuat.push(meja.id);
    expect(dataAwal.area.find((item) => item.id === areaId)).toMatchObject({
      nama: namaArea,
      nominal_dp: 25_000,
      aktif: true,
    });

    expect(
      await galatApiDari(
        simpanMeja(pemilik, {
          id: null,
          area_id: areaId,
          nomor: nomorMeja,
          kapasitas: 2,
        }),
      ),
    ).toMatchObject({ status: 409, kode: "DUPLIKAT" });
    expect(
      await galatApiDari(
        simpanArea(pemilik, {
          id: null,
          nama: namaArea,
          deskripsi: "",
          nominal_dp: 0,
        }),
      ),
    ).toMatchObject({ status: 409, kode: "DUPLIKAT" });

    await simpanArea(pemilik, {
      id: areaId,
      nama: namaArea,
      deskripsi: "Deskripsi berubah",
      nominal_dp: 30_000,
    });
    await ubahAktifArea(pemilik, areaId, false);
    await ubahAktifMeja(pemilik, meja.id, false);
    expect(
      (await ambilDataMejaAdmin()).area.find((item) => item.id === areaId),
    ).toMatchObject({
      deskripsi: "Deskripsi berubah",
      nominal_dp: 30_000,
      aktif: false,
    });
    expect(
      (await ambilDataMejaAdmin()).meja.find((item) => item.id === meja.id)
        ?.aktif,
    ).toBe(false);

    const tanggal = await tanggalKosong();
    tanggalDibuat.push(tanggal);
    const simpan = await simpanTanggalTutup(pemilik, {
      tanggal,
      alasan: "Uji tutup awal",
    });
    expect(simpan).toMatchObject({ tanggal, alasan: "Uji tutup awal" });
    await simpanTanggalTutup(pemilik, {
      tanggal,
      alasan: "Uji tutup ubah",
    });
    expect(
      (await ambilDataMejaAdmin()).tanggalTutup.find(
        (item) => item.tanggal === tanggal,
      )?.alasan,
    ).toBe("Uji tutup ubah");
    await hapusTanggalTutup(pemilik, tanggal);
    expect(
      (await ambilDataMejaAdmin()).tanggalTutup.some(
        (item) => item.tanggal === tanggal,
      ),
    ).toBe(false);
    const logTanggal = await logUntuk(pemilik.id, "tanggal_tutup", tanggal);
    expect(logTanggal.map((log) => log.aksi)).toEqual([
      "tanggal_tutup.tambah",
      "tanggal_tutup.ubah",
      "tanggal_tutup.hapus",
    ]);

    const lampau = "2020-01-01";
    const { data: sudahAda } = await db()
      .from("tanggal_tutup")
      .select("tanggal")
      .eq("tanggal", lampau)
      .maybeSingle();
    if (!sudahAda) {
      expect(
        await galatApiDari(
          simpanTanggalTutup(pemilik, {
            tanggal: lampau,
            alasan: "Tanggal lampau",
          }),
        ),
      ).toMatchObject({ status: 422, kode: "TANGGAL_LEWAT" });
    }
  });

  it("menyimpan pengaturan umum, nomor WA dengan konfirmasi, QRIS, pembayaran, dan hero", async () => {
    const pemilik = await buatAktor("pemilik");
    const awal = await ambilPengaturanAdmin();

    const umumBaru = {
      nama_warung: "Warung 88 Uji",
      alamat: "Alamat uji Fase 6",
      jam_buka: "10:00",
      jam_tutup: "22:00",
      durasi_menit: 90,
      jeda_menit: 10,
      hold_menit: 20,
      min_jam_sebelum: 1,
      maks_hari: 30,
      kebijakan_dp: "Kebijakan DP uji Fase 6",
      ig_url: "https://instagram.com/warung88uji",
      gofood_url: "",
      maps_url: "https://maps.google.com/?q=warung88",
    };
    expect(await simpanPengaturanUmum(pemilik, umumBaru)).toMatchObject({
      diperbarui: true,
    });
    expect(await ambilPengaturanAdmin()).toMatchObject({
      ...umumBaru,
      gofood_url: null,
    });
    const logSebelum = await logUntuk(pemilik.id, "pengaturan", "1");
    const logUmum = logSebelum.find((log) => log.aksi === "pengaturan.ubah");
    expect(logUmum?.sebelum?.nama_warung).toBe(awal.nama_warung);
    expect(logUmum?.sesudah?.nama_warung).toBe(umumBaru.nama_warung);

    expect(await simpanPengaturanUmum(pemilik, umumBaru)).toMatchObject({
      diperbarui: false,
    });
    expect(
      await galatApiDari(
        simpanPengaturanUmum(pemilik, { ...umumBaru, durasi_menit: 1000 }),
      ),
    ).toMatchObject({ status: 422, kode: "VALIDASI" });

    const waBaru = `62812${String(Date.now()).slice(-8)}`;
    const dataWa: DataNomorWa = { wa_admin: waBaru, konfirmasi: false };
    const sebelumWa = await ambilPengaturanAdmin();
    expect(await galatApiDari(simpanNomorWa(pemilik, dataWa))).toMatchObject({
      status: 409,
      kode: "KONFIRMASI_DIPERLUKAN",
    });
    expect((await ambilPengaturanAdmin()).wa_admin).toBe(sebelumWa.wa_admin);
    expect(
      await simpanNomorWa(pemilik, { wa_admin: waBaru, konfirmasi: true }),
    ).toMatchObject({ diperbarui: true });
    expect((await ambilPengaturanAdmin()).wa_admin).toBe(waBaru);
    const logWa = (await logUntuk(pemilik.id, "pengaturan", "1")).find(
      (log) => log.aksi === "pengaturan.wa",
    );
    expect(logWa?.sebelum).toEqual({
      wa_admin: samarkanWa(sebelumWa.wa_admin),
    });
    expect(logWa?.sesudah).toEqual({ wa_admin: samarkanWa(waBaru) });
    expect(JSON.stringify(logWa)).not.toContain(waBaru);
    expect(
      await simpanNomorWa(pemilik, { wa_admin: waBaru, konfirmasi: true }),
    ).toMatchObject({ diperbarui: false });

    const qrisPath = `qris/${randomUUID()}.png`;
    const heroPath = `hero/${randomUUID()}.webp`;
    await simpanPembayaran(pemilik, {
      nama_penerima: "Penerima Uji",
      mode_demo: true,
    });
    await simpanQris(pemilik, null, true);
    expect(
      await galatApiDari(
        simpanPembayaran(pemilik, { nama_penerima: null, mode_demo: false }),
      ),
    ).toMatchObject({ status: 409, kode: "PEMBAYARAN_BELUM_LENGKAP" });
    expect(
      await galatApiDari(
        simpanQris(pemilik, "qris/bukan-path-valid.png", true),
      ),
    ).toMatchObject({ status: 422, kode: "VALIDASI" });
    expect(
      await galatApiDari(simpanQris(pemilik, qrisPath, false)),
    ).toMatchObject({ status: 409, kode: "KONFIRMASI_DIPERLUKAN" });
    expect(await simpanQris(pemilik, qrisPath, true)).toMatchObject({
      diperbarui: true,
    });
    expect(
      await simpanPembayaran(pemilik, {
        nama_penerima: "Penerima Uji",
        mode_demo: false,
      }),
    ).toMatchObject({ diperbarui: true });
    expect(await ambilPengaturanAdmin()).toMatchObject({
      qris_path: qrisPath,
      nama_penerima: "Penerima Uji",
      mode_demo: false,
    });
    expect(await galatApiDari(simpanQris(pemilik, null, true))).toMatchObject({
      status: 409,
      kode: "QRIS_WAJIB",
    });

    expect(
      await galatApiDari(simpanHero(pemilik, "hero/bukan-path-valid.webp")),
    ).toMatchObject({ status: 422, kode: "VALIDASI" });
    expect(await simpanHero(pemilik, heroPath)).toMatchObject({
      diperbarui: true,
    });
    await simpanHero(pemilik, null);
    expect((await ambilPengaturanAdmin()).hero_path).toBeNull();
    const logPengaturan = await logUntuk(pemilik.id, "pengaturan", "1");
    const logQris = logPengaturan.filter(
      (log) => log.aksi === "pengaturan.qris",
    );
    expect(logQris.at(-1)?.sesudah).toEqual({ qris_path: qrisPath });
    expect(
      logPengaturan.filter((log) => log.aksi === "pengaturan.hero"),
    ).toHaveLength(2);
    expect(
      logPengaturan.some((log) => log.aksi === "pengaturan.pembayaran"),
    ).toBe(true);
  });

  it("mengunggah dan menghapus gambar dengan validasi server", async () => {
    const bukanGambar = new File([new Uint8Array([1, 2, 3, 4])], "x.png", {
      type: "image/png",
    });
    expect(await galatApiDari(unggahGambar("hero", bukanGambar))).toMatchObject(
      {
        status: 422,
        kode: "VALIDASI",
      },
    );
    const terlaluBesar = new File(
      [new Uint8Array(BATAS_UKURAN_GAMBAR + 1)],
      "besar.png",
      { type: "image/png" },
    );
    expect(
      await galatApiDari(unggahGambar("hero", terlaluBesar)),
    ).toMatchObject({
      status: 422,
      kode: "VALIDASI",
    });

    const isiPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
    ]);
    const fileUnggah = new File([isiPng], "hero-uji.png", {
      type: "image/png",
    });
    const jalurAnon = `hero/${randomUUID()}.png`;
    const unggahAnon = await dbPublik()
      .storage.from("gambar")
      .upload(jalurAnon, fileUnggah, {
        contentType: "image/png",
        upsert: false,
      });
    if (!unggahAnon.error) storageDibuat.push(jalurAnon);
    expect(unggahAnon.error).not.toBeNull();

    const staf = await buatAktor("kasir");
    const klienStaf = createClient(supabaseUrl!, publishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: galatMasuk } = await klienStaf.auth.signInWithPassword({
      email: staf.email,
      password: staf.password,
    });
    expect(galatMasuk).toBeNull();
    const jalurStaf = `hero/${randomUUID()}.png`;
    const unggahStaf = await klienStaf.storage
      .from("gambar")
      .upload(jalurStaf, fileUnggah, {
        contentType: "image/png",
        upsert: false,
      });
    if (!unggahStaf.error) storageDibuat.push(jalurStaf);
    expect(unggahStaf.error).not.toBeNull();
    await klienStaf.auth.signOut();

    const file = new File([isiPng], "hero-uji.png", { type: "image/png" });
    const path = await unggahGambar("hero", file);
    storageDibuat.push(path);
    expect(pathGambarDiizinkan(path)).toBe(true);
    expect(path).toMatch(/^hero\/[0-9a-f-]{36}\.png$/);
    const namaFile = path.split("/")[1];
    const daftarSetelahUnggah = await db()
      .storage.from("gambar")
      .list("hero", { search: namaFile });
    expect(daftarSetelahUnggah.error).toBeNull();
    expect(
      (daftarSetelahUnggah.data ?? []).some((item) => item.name === namaFile),
    ).toBe(true);

    await hapusGambar(path);
    const daftarSetelahHapus = await db()
      .storage.from("gambar")
      .list("hero", { search: namaFile });
    expect(daftarSetelahHapus.error).toBeNull();
    expect(
      (daftarSetelahHapus.data ?? []).some((item) => item.name === namaFile),
    ).toBe(false);
    await hapusGambar("../qris/tidak-boleh.png");
  });
});
