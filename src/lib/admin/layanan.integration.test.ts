import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it } from "vitest";
import { GalatApi } from "@/lib/http";
import { tanggalJakarta } from "@/lib/reservasi/aturan";
import type { AksiAdmin, AktorAdmin, PeranStaf } from "./izin";
import { jalankanAksiReservasi } from "./layanan";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const adaEnv = Boolean(supabaseUrl && publishableKey && secretKey);
const admin = adaEnv
  ? createClient(supabaseUrl!, secretKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

function db() {
  if (!admin) throw new Error("Environment database dev belum lengkap");
  return admin;
}

type MejaAktif = {
  id: number;
  nomor: string;
  kapasitas: number;
  area: { nama: string; nominal_dp: number; aktif: boolean };
};

const kodeDibuat: string[] = [];
const authDibuat: string[] = [];
let mejaUji: MejaAktif | null = null;
let nomorUrut = 0;
let nomorFixture = 0;

function waUnik() {
  nomorUrut += 1;
  return `0813${String(Date.now()).slice(-4)}${String(nomorUrut).padStart(4, "0")}`;
}

function tanggal(offsetHari: number) {
  return tanggalJakarta(new Date(Date.now() + offsetHari * 86_400_000));
}

async function ambilMejaUji(): Promise<MejaAktif> {
  if (mejaUji) return mejaUji;
  const { data, error } = await db()
    .from("meja")
    .select("id, nomor, kapasitas, area:area_id(nama, nominal_dp, aktif)")
    .eq("aktif", true)
    .gte("kapasitas", 2)
    .order("id");
  if (error) throw error;
  const daftar = ((data ?? []) as unknown as MejaAktif[]).filter(
    (item) => item.area?.aktif,
  );
  if (daftar.length === 0) throw new Error("Tidak ada meja aktif untuk uji");
  mejaUji = daftar[daftar.length - 1];
  return mejaUji;
}

async function buatAktor(
  peran: PeranStaf,
  aktif = true,
): Promise<{ aktor: AktorAdmin; email: string; password: string }> {
  const id = randomUUID();
  const email = `fase5-${id.slice(0, 8)}@warung88.test`;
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
  const { error: galatProfil } = await db()
    .from("profil")
    .insert({
      id: data.user.id,
      nama: `Uji Fase 5 ${peran}`,
      peran,
      aktif,
    });
  if (galatProfil) throw galatProfil;
  return {
    aktor: { id: data.user.id, nama: `Uji Fase 5 ${peran}`, peran },
    email,
    password,
  };
}

async function buatAuthSaja(): Promise<{ email: string; password: string }> {
  const id = randomUUID();
  const email = `fase5-tanpa-profil-${id.slice(0, 8)}@warung88.test`;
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
  return { email, password };
}

async function buatReservasiUji(opsi?: {
  offsetHari?: number;
  jam?: string;
  mejaId?: number;
}): Promise<{ id: number; kode: string; token: string }> {
  const meja = await ambilMejaUji();
  const offsetHari = opsi?.offsetHari ?? 22 + (nomorFixture % 8);
  nomorFixture += 1;
  const { data, error } = await db().rpc("buat_reservasi", {
    p_meja_id: opsi?.mejaId ?? meja.id,
    p_nama: "Uji Fase 5",
    p_no_wa: waUnik(),
    p_jumlah_tamu: 2,
    p_tanggal: tanggal(offsetHari),
    p_jam: opsi?.jam ?? "17:30",
    p_catatan: "fixture admin",
    p_ip_hash: null,
  });
  if (error) throw error;
  const hasil = data as { token: string; kode: string };
  kodeDibuat.push(hasil.kode);

  const { data: baris, error: galatBaris } = await db()
    .from("reservasi")
    .select("id")
    .eq("kode", hasil.kode)
    .single();
  if (galatBaris) throw galatBaris;
  return {
    id: (baris as { id: number }).id,
    kode: hasil.kode,
    token: hasil.token,
  };
}

async function tandaiSudahBayar(token: string) {
  const { error } = await db().rpc("tandai_sudah_bayar", { p_token: token });
  if (error) throw error;
}

async function ambilBarisReservasi(id: number) {
  const { data, error } = await db()
    .from("reservasi")
    .select(
      "status, alasan, diverifikasi_oleh, diverifikasi_pada, dp_dikembalikan_pada",
    )
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as {
    status: string;
    alasan: string | null;
    diverifikasi_oleh: string | null;
    diverifikasi_pada: string | null;
    dp_dikembalikan_pada: string | null;
  };
}

async function hitungLog(kode: string, aksi?: string) {
  let query = db()
    .from("log_aktivitas")
    .select("id", { count: "exact", head: true })
    .eq("entitas", "reservasi")
    .eq("entitas_id", kode);
  if (aksi) query = query.eq("aksi", aksi);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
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

afterEach(async () => {
  if (!admin) return;
  try {
    if (kodeDibuat.length > 0) {
      const { error: galatLog } = await admin
        .from("log_aktivitas")
        .delete()
        .eq("entitas", "reservasi")
        .in("entitas_id", kodeDibuat);
      if (galatLog) throw galatLog;
      const { error: galatReservasi } = await admin
        .from("reservasi")
        .delete()
        .in("kode", kodeDibuat);
      if (galatReservasi) throw galatReservasi;
      kodeDibuat.length = 0;
    }
    if (authDibuat.length > 0) {
      for (const id of authDibuat) {
        const { error: galatProfil } = await admin
          .from("profil")
          .delete()
          .eq("id", id);
        if (galatProfil) throw galatProfil;
        const { error: galatAuth } = await admin.auth.admin.deleteUser(id);
        if (galatAuth) throw galatAuth;
      }
      authDibuat.length = 0;
    }
  } finally {
    kodeDibuat.length = 0;
    authDibuat.length = 0;
  }
});

describe.skipIf(!adaEnv)("Aksi admin reservasi (database dev)", () => {
  it("menolak aktor kosong dan profil nonaktif", async () => {
    const kasirNonaktif = await buatAktor("kasir", false);
    const reserve = await buatReservasiUji();
    await tandaiSudahBayar(reserve.token);

    const tanpaAktor = await galatApiDari(
      jalankanAksiReservasi(null, {
        id: reserve.id,
        aksi: "konfirmasi",
      }),
    );
    expect(tanpaAktor.status).toBe(401);
    expect(tanpaAktor.kode).toBe("TIDAK_TERAUTENTIKASI");

    const nonaktif = await galatApiDari(
      jalankanAksiReservasi(kasirNonaktif.aktor, {
        id: reserve.id,
        aksi: "konfirmasi",
      }),
    );
    expect(nonaktif.status).toBe(403);
    expect(nonaktif.kode).toBe("AKSES_DITOLAK");

    const { error: galatRpcKosong } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: reserve.id,
      p_aksi: "konfirmasi",
      p_pelaku: null,
      p_alasan: null,
    });
    expect(galatRpcKosong?.message).toBe("TIDAK_TERAUTENTIKASI");

    const { error: galatRpcNonaktif } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: reserve.id,
      p_aksi: "konfirmasi",
      p_pelaku: kasirNonaktif.aktor.id,
      p_alasan: null,
    });
    expect(galatRpcNonaktif?.message).toBe("AKSES_DITOLAK");

    const baris = await ambilBarisReservasi(reserve.id);
    expect(baris.status).toBe("WAITING_CONFIRMATION");
    expect(await hitungLog(reserve.kode)).toBe(0);
  });

  it("kasir bisa konfirmasi lalu selesaikan, tetapi aksi pemilik ditolak di service dan RPC", async () => {
    const kasir = await buatAktor("kasir");
    const reserve = await buatReservasiUji();
    await tandaiSudahBayar(reserve.token);

    const aksiPemilik: AksiAdmin[] = [
      "batalkan",
      "pulihkan",
      "tandai_dp_dikembalikan",
    ];
    for (const aksi of aksiPemilik) {
      const galat = await galatApiDari(
        jalankanAksiReservasi(kasir.aktor, {
          id: reserve.id,
          aksi,
          alasan: "alasan uji",
        }),
      );
      expect(galat.status).toBe(403);
      expect(galat.kode).toBe("AKSES_DITOLAK");

      const { error: galatRpc } = await db().rpc("kelola_reservasi", {
        p_reservasi_id: reserve.id,
        p_aksi: aksi,
        p_pelaku: kasir.aktor.id,
        p_alasan: "alasan uji",
      });
      expect(galatRpc?.message).toBe("AKSES_DITOLAK");
    }
    expect((await ambilBarisReservasi(reserve.id)).status).toBe(
      "WAITING_CONFIRMATION",
    );

    const konfirmasi = await jalankanAksiReservasi(kasir.aktor, {
      id: reserve.id,
      aksi: "konfirmasi",
    });
    expect(konfirmasi).toEqual({
      kode: reserve.kode,
      status: "CONFIRMED",
      alasan: null,
      dp_dikembalikan_pada: null,
    });
    const setelahKonfirmasi = await ambilBarisReservasi(reserve.id);
    expect(setelahKonfirmasi.diverifikasi_oleh).toBe(kasir.aktor.id);
    expect(setelahKonfirmasi.diverifikasi_pada).not.toBeNull();
    expect(await hitungLog(reserve.kode, "reservasi.konfirmasi")).toBe(1);

    const selesai = await jalankanAksiReservasi(kasir.aktor, {
      id: reserve.id,
      aksi: "selesaikan",
    });
    expect(selesai.status).toBe("COMPLETED");
    expect((await ambilBarisReservasi(reserve.id)).status).toBe("COMPLETED");
    expect(await hitungLog(reserve.kode, "reservasi.selesaikan")).toBe(1);
  });

  it("pemilik bisa membatalkan dari PENDING_PAYMENT, WAITING_CONFIRMATION, dan CONFIRMED lalu menandai DP dikembalikan secara idempoten", async () => {
    const pemilik = await buatAktor("pemilik");
    const siap = await Promise.all([
      buatReservasiUji(),
      buatReservasiUji(),
      buatReservasiUji(),
    ]);
    await tandaiSudahBayar(siap[1].token);
    await tandaiSudahBayar(siap[2].token);
    await jalankanAksiReservasi(pemilik.aktor, {
      id: siap[2].id,
      aksi: "konfirmasi",
    });

    for (const [indeks, reserve] of siap.entries()) {
      const hasil = await jalankanAksiReservasi(pemilik.aktor, {
        id: reserve.id,
        aksi: "batalkan",
        alasan: `Pelanggan membatalkan (${indeks + 1})`,
      });
      expect(hasil.status).toBe("CANCELLED");
      expect(hasil.alasan).toBe(`Pelanggan membatalkan (${indeks + 1})`);
      const baris = await ambilBarisReservasi(reserve.id);
      expect(baris.status).toBe("CANCELLED");
      expect(baris.alasan).toBe(`Pelanggan membatalkan (${indeks + 1})`);
      expect(await hitungLog(reserve.kode, "reservasi.batalkan")).toBe(1);
    }

    const target = siap[0];
    const pertama = await jalankanAksiReservasi(pemilik.aktor, {
      id: target.id,
      aksi: "tandai_dp_dikembalikan",
    });
    expect(pertama.status).toBe("CANCELLED");
    expect(pertama.dp_dikembalikan_pada).toEqual(expect.any(String));

    const kedua = await jalankanAksiReservasi(pemilik.aktor, {
      id: target.id,
      aksi: "tandai_dp_dikembalikan",
    });
    expect(kedua.dp_dikembalikan_pada).toBe(pertama.dp_dikembalikan_pada);
    expect(
      await hitungLog(target.kode, "reservasi.tandai_dp_dikembalikan"),
    ).toBe(1);
    expect((await ambilBarisReservasi(target.id)).dp_dikembalikan_pada).toBe(
      pertama.dp_dikembalikan_pada,
    );
  });

  it("mewajibkan alasan minimal 3 karakter untuk tolak dan batalkan", async () => {
    const kasir = await buatAktor("kasir");
    const pemilik = await buatAktor("pemilik");
    const waiting = await buatReservasiUji();
    await tandaiSudahBayar(waiting.token);
    const pending = await buatReservasiUji();

    for (const alasan of [null, "", "  a "]) {
      const galatTolak = await galatApiDari(
        jalankanAksiReservasi(kasir.aktor, {
          id: waiting.id,
          aksi: "tolak",
          alasan,
        }),
      );
      expect(galatTolak.status).toBe(400);
      expect(galatTolak.kode).toBe("ALASAN_WAJIB");

      const galatBatal = await galatApiDari(
        jalankanAksiReservasi(pemilik.aktor, {
          id: pending.id,
          aksi: "batalkan",
          alasan,
        }),
      );
      expect(galatBatal.status).toBe(400);
      expect(galatBatal.kode).toBe("ALASAN_WAJIB");
    }

    const { error: galatRpcTanpaAlasan } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: waiting.id,
      p_aksi: "tolak",
      p_pelaku: kasir.aktor.id,
      p_alasan: null,
    });
    expect(galatRpcTanpaAlasan?.message).toBe("ALASAN_WAJIB");

    const { error: galatRpcAlasanPendek } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: pending.id,
      p_aksi: "batalkan",
      p_pelaku: pemilik.aktor.id,
      p_alasan: " ab ",
    });
    expect(galatRpcAlasanPendek?.message).toBe("ALASAN_WAJIB");

    expect((await ambilBarisReservasi(waiting.id)).status).toBe(
      "WAITING_CONFIRMATION",
    );
    expect((await ambilBarisReservasi(pending.id)).status).toBe(
      "PENDING_PAYMENT",
    );

    const ditolak = await jalankanAksiReservasi(kasir.aktor, {
      id: waiting.id,
      aksi: "tolak",
      alasan: "  Bukti transfer tidak cocok  ",
    });
    expect(ditolak.status).toBe("REJECTED");
    expect(ditolak.alasan).toBe("Bukti transfer tidak cocok");
    const baris = await ambilBarisReservasi(waiting.id);
    expect(baris.alasan).toBe("Bukti transfer tidak cocok");
    expect(baris.diverifikasi_oleh).toBe(kasir.aktor.id);
    expect(await hitungLog(waiting.kode, "reservasi.tolak")).toBe(1);

    const alasanTerlaluPanjang = "x".repeat(501);
    const galatService = await galatApiDari(
      jalankanAksiReservasi(kasir.aktor, {
        id: waiting.id,
        aksi: "tolak",
        alasan: alasanTerlaluPanjang,
      }),
    );
    expect(galatService.status).toBe(400);
    expect(galatService.kode).toBe("VALIDASI");
    const { error: galatRpcPanjang } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: pending.id,
      p_aksi: "batalkan",
      p_pelaku: pemilik.aktor.id,
      p_alasan: alasanTerlaluPanjang,
    });
    expect(galatRpcPanjang?.message).toBe("VALIDASI");
  });

  it("pemilik memulihkan EXPIRED menjadi CONFIRMED, dan gagal MEJA_TERISI bila slot bentrok", async () => {
    const kasir = await buatAktor("kasir");
    const pemilik = await buatAktor("pemilik");
    const offsetTersedia = 28;
    const offsetBentrok = 29;
    const tersedia = await buatReservasiUji({ offsetHari: offsetTersedia });
    const { error: galatExpired } = await db()
      .from("reservasi")
      .update({ status: "EXPIRED" })
      .eq("id", tersedia.id);
    if (galatExpired) throw galatExpired;

    const galatKasir = await galatApiDari(
      jalankanAksiReservasi(kasir.aktor, {
        id: tersedia.id,
        aksi: "pulihkan",
      }),
    );
    expect(galatKasir.status).toBe(403);
    expect(galatKasir.kode).toBe("AKSES_DITOLAK");

    const dipulihkan = await jalankanAksiReservasi(pemilik.aktor, {
      id: tersedia.id,
      aksi: "pulihkan",
    });
    expect(dipulihkan.status).toBe("CONFIRMED");
    const baris = await ambilBarisReservasi(tersedia.id);
    expect(baris.status).toBe("CONFIRMED");
    expect(baris.diverifikasi_oleh).toBe(pemilik.aktor.id);
    expect(baris.diverifikasi_pada).not.toBeNull();
    expect(await hitungLog(tersedia.kode, "reservasi.pulihkan")).toBe(1);

    const bentrokA = await buatReservasiUji({ offsetHari: offsetBentrok });
    const { error: galatExpiredA } = await db()
      .from("reservasi")
      .update({ status: "EXPIRED" })
      .eq("id", bentrokA.id);
    if (galatExpiredA) throw galatExpiredA;
    const bentrokB = await buatReservasiUji({ offsetHari: offsetBentrok });
    expect((await ambilBarisReservasi(bentrokB.id)).status).toBe(
      "PENDING_PAYMENT",
    );

    const galatBentrok = await galatApiDari(
      jalankanAksiReservasi(pemilik.aktor, {
        id: bentrokA.id,
        aksi: "pulihkan",
      }),
    );
    expect(galatBentrok.status).toBe(409);
    expect(galatBentrok.kode).toBe("MEJA_TERISI");
    expect((await ambilBarisReservasi(bentrokA.id)).status).toBe("EXPIRED");
    expect(await hitungLog(bentrokA.kode, "reservasi.pulihkan")).toBe(0);
    expect((await ambilBarisReservasi(bentrokB.id)).status).toBe(
      "PENDING_PAYMENT",
    );
  });

  it("menolak transisi status yang tidak valid, aksi tidak dikenal, dan id tidak ditemukan", async () => {
    const pemilik = await buatAktor("pemilik");
    const pending = await buatReservasiUji();
    const waiting = await buatReservasiUji();
    await tandaiSudahBayar(waiting.token);

    for (const aksi of ["konfirmasi", "selesaikan", "pulihkan"] as const) {
      const galat = await galatApiDari(
        jalankanAksiReservasi(pemilik.aktor, { id: pending.id, aksi }),
      );
      expect(galat.status).toBe(409);
      expect(galat.kode).toBe("STATUS_TIDAK_VALID");
    }
    const galatDp = await galatApiDari(
      jalankanAksiReservasi(pemilik.aktor, {
        id: pending.id,
        aksi: "tandai_dp_dikembalikan",
      }),
    );
    expect(galatDp.status).toBe(409);
    expect(galatDp.kode).toBe("STATUS_TIDAK_VALID");

    const galatKonfirmasi = await galatApiDari(
      jalankanAksiReservasi(pemilik.aktor, {
        id: waiting.id,
        aksi: "selesaikan",
      }),
    );
    expect(galatKonfirmasi.status).toBe(409);
    expect(galatKonfirmasi.kode).toBe("STATUS_TIDAK_VALID");

    const { error: galatRpcStatus } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: pending.id,
      p_aksi: "konfirmasi",
      p_pelaku: pemilik.aktor.id,
      p_alasan: null,
    });
    expect(galatRpcStatus?.message).toBe("STATUS_TIDAK_VALID");

    const galatAksi = await galatApiDari(
      jalankanAksiReservasi(pemilik.aktor, {
        id: pending.id,
        aksi: "hapus",
      }),
    );
    expect(galatAksi.status).toBe(400);
    expect(galatAksi.kode).toBe("VALIDASI");

    const { error: galatRpcAksi } = await db().rpc("kelola_reservasi", {
      p_reservasi_id: pending.id,
      p_aksi: "hapus",
      p_pelaku: pemilik.aktor.id,
      p_alasan: null,
    });
    expect(galatRpcAksi?.message).toBe("AKSI_TIDAK_VALID");

    const galatTidakAda = await galatApiDari(
      jalankanAksiReservasi(pemilik.aktor, {
        id: 2147483000,
        aksi: "batalkan",
        alasan: "uji tidak ditemukan",
      }),
    );
    expect(galatTidakAda.status).toBe(404);
    expect(galatTidakAda.kode).toBe("TIDAK_DITEMUKAN");

    expect(await hitungLog(pending.kode)).toBe(0);
    expect(await hitungLog(waiting.kode)).toBe(0);
  });

  it("publishable key dan user tanpa profil tidak bisa membaca reservasi atau memanggil RPC admin", async () => {
    const publik = createClient(supabaseUrl!, publishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error: galatBacaAnon } = await publik
      .from("reservasi")
      .select("id")
      .limit(1);
    expect(galatBacaAnon).not.toBeNull();

    const { error: galatBacaItemAnon } = await publik
      .from("reservasi_item")
      .select("menu_id")
      .limit(1);
    expect(galatBacaItemAnon).not.toBeNull();

    const { error: galatRpcAnon } = await publik.rpc("kelola_reservasi", {
      p_reservasi_id: 1,
      p_aksi: "konfirmasi",
      p_pelaku: randomUUID(),
      p_alasan: null,
    });
    expect(galatRpcAnon).not.toBeNull();

    const tanpaProfil = await buatAuthSaja();
    const { error: galatMasuk } = await publik.auth.signInWithPassword({
      email: tanpaProfil.email,
      password: tanpaProfil.password,
    });
    expect(galatMasuk).toBeNull();

    const { data: baris, error: galatBacaUser } = await publik
      .from("reservasi")
      .select("id")
      .limit(5);
    expect(galatBacaUser).toBeNull();
    expect(baris).toEqual([]);

    const { error: galatRpcUser } = await publik.rpc("kelola_reservasi", {
      p_reservasi_id: 1,
      p_aksi: "konfirmasi",
      p_pelaku: randomUUID(),
      p_alasan: null,
    });
    expect(galatRpcUser).not.toBeNull();

    await publik.auth.signOut();
  });
});
