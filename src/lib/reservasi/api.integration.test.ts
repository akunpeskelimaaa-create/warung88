import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it } from "vitest";
import { GET as healthGET } from "@/app/api/health/route";
import { GET as ketersediaanGET } from "@/app/api/ketersediaan/route";
import { POST as reservasiPOST } from "@/app/api/reservasi/route";
import { GET as reservasiGET } from "@/app/api/reservasi/[token]/route";
import { POST as sudahBayarPOST } from "@/app/api/reservasi/[token]/sudah-bayar/route";
import { tanggalJakarta } from "./aturan";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const ipSalt = process.env.IP_HASH_SALT;
const adaEnv = Boolean(supabaseUrl && secretKey && ipSalt);
const admin = adaEnv
  ? createClient(supabaseUrl!, secretKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

function db() {
  if (!admin) throw new Error("Environment database dev belum lengkap");
  return admin;
}

const tokenDibuat: string[] = [];
const tanggalTutupDibuat: string[] = [];
const menuDibuat: number[] = [];
const kategoriDibuat: number[] = [];
let nomorUrut = 0;

type OpsiMenuUji = {
  kategoriId?: number;
  kategoriAktif?: boolean;
  satuan?: "porsi" | "ons";
  tersedia?: boolean;
  aktif?: boolean;
  harga?: number;
  nama?: string;
};

async function buatKategoriUji(aktif = true): Promise<number> {
  const { data, error } = await db()
    .from("kategori_menu")
    .insert({
      nama: `Uji Preorder ${randomUUID().slice(0, 8)}`,
      urutan: 900,
      aktif,
    })
    .select("id")
    .single();
  if (error) throw error;
  const id = Number(data.id);
  kategoriDibuat.push(id);
  return id;
}

async function buatMenuUji(
  opsi: OpsiMenuUji = {},
): Promise<{ id: number; nama: string; harga: number }> {
  const kategoriId =
    opsi.kategoriId ?? (await buatKategoriUji(opsi.kategoriAktif ?? true));
  const nama = opsi.nama ?? `Menu Uji ${randomUUID().slice(0, 8)}`;
  const harga = opsi.harga ?? 12500;
  const { data, error } = await db()
    .from("menu")
    .insert({
      kategori_id: kategoriId,
      nama,
      harga,
      satuan: opsi.satuan ?? "porsi",
      tersedia: opsi.tersedia ?? true,
      aktif: opsi.aktif ?? true,
      urutan: 900,
    })
    .select("id")
    .single();
  if (error) throw error;
  const id = Number(data.id);
  menuDibuat.push(id);
  return { id, nama, harga };
}

function waUnik() {
  nomorUrut += 1;
  return `0812${String(Date.now()).slice(-4)}${String(nomorUrut).padStart(4, "0")}`;
}

function tanggal(offsetHari: number) {
  return tanggalJakarta(new Date(Date.now() + offsetHari * 86_400_000));
}

type MejaAktif = {
  id: number;
  nomor: string;
  kapasitas: number;
  area: { nama: string; nominal_dp: number; aktif: boolean };
};

async function mejaAktif(minKapasitas = 1): Promise<MejaAktif[]> {
  const { data, error } = await db()
    .from("meja")
    .select("id, nomor, kapasitas, area:area_id(nama, nominal_dp, aktif)")
    .eq("aktif", true)
    .gte("kapasitas", minKapasitas)
    .order("id");
  if (error) throw error;
  return ((data ?? []) as unknown as MejaAktif[]).filter(
    (item) => item.area?.aktif,
  );
}

async function postReservasi(
  body: Record<string, unknown>,
  headers?: HeadersInit,
) {
  return reservasiPOST(
    new Request("http://localhost/api/reservasi", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

async function buatFixtureReservasi(
  mejaId: number,
  tanggalReservasi: string,
  jam: string,
  noWa: string,
) {
  const { data, error } = await db().rpc("buat_reservasi", {
    p_meja_id: mejaId,
    p_nama: "Uji Fase 2",
    p_no_wa: noWa,
    p_jumlah_tamu: 1,
    p_tanggal: tanggalReservasi,
    p_jam: jam,
    p_catatan: "fixture integrasi",
    p_ip_hash: null,
  });
  if (error) throw error;
  const hasil = data as {
    token: string;
    kode: string;
    nominal_dp: number;
    kedaluwarsa_pada: string;
  };
  tokenDibuat.push(hasil.token);
  return hasil;
}

afterEach(async () => {
  if (!admin) return;
  if (tokenDibuat.length > 0) {
    const { error } = await admin
      .from("reservasi")
      .delete()
      .in("token", tokenDibuat);
    if (error) throw error;
    tokenDibuat.length = 0;
  }
  if (tanggalTutupDibuat.length > 0) {
    const { error } = await admin
      .from("tanggal_tutup")
      .delete()
      .in("tanggal", tanggalTutupDibuat);
    if (error) throw error;
    tanggalTutupDibuat.length = 0;
  }
  if (menuDibuat.length > 0) {
    const { error } = await admin.from("menu").delete().in("id", menuDibuat);
    if (error) throw error;
    menuDibuat.length = 0;
  }
  if (kategoriDibuat.length > 0) {
    const { error } = await admin
      .from("kategori_menu")
      .delete()
      .in("id", kategoriDibuat);
    if (error) throw error;
    kategoriDibuat.length = 0;
  }
});

describe.skipIf(!adaEnv)("API reservasi (database dev)", () => {
  it("GET /api/health mengembalikan ok true", async () => {
    const respons = await healthGET();

    expect(respons.status).toBe(200);
    expect(await respons.json()).toEqual({ ok: true });
    expect(respons.headers.get("cache-control")).toContain("no-store");
  });

  it("GET /api/ketersediaan mengembalikan status meja dan menolak slot tidak valid", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(20);
    await buatFixtureReservasi(mejaUji.id, tanggalUji, "11:00", waUnik());

    const respons = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalUji}&jam=11:00&tamu=1`,
      ),
    );
    expect(respons.status).toBe(200);
    expect(respons.headers.get("cache-control")).toContain("no-store");
    const body = (await respons.json()) as {
      meja: Array<{
        id: number;
        nomor: string;
        area: string;
        kapasitas: number;
        nominal_dp: number;
        status: string;
      }>;
    };
    const baris = body.meja.find((item) => item.id === mejaUji.id);
    expect(baris).toEqual({
      id: mejaUji.id,
      nomor: mejaUji.nomor,
      area: mejaUji.area.nama,
      kapasitas: mejaUji.kapasitas,
      nominal_dp: mejaUji.area.nominal_dp,
      status: "terisi",
    });

    const responsKecil = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalUji}&jam=11:00&tamu=${mejaUji.kapasitas + 1}`,
      ),
    );
    expect(responsKecil.status).toBe(200);
    const bodyKecil = (await responsKecil.json()) as {
      meja: Array<{ id: number; status: string }>;
    };
    expect(bodyKecil.meja.find((item) => item.id === mejaUji.id)?.status).toBe(
      "terlalu_kecil",
    );

    const responsSlot = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalUji}&jam=20:15&tamu=1`,
      ),
    );
    expect(responsSlot.status).toBe(422);
    expect(await responsSlot.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });
  });

  it("POST /api/reservasi membuat hold, menormalisasi WA, dan menyimpan waktu Jakarta sebagai instant UTC", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(21);
    const waMentah = waUnik();
    const waFormat = `${waMentah.slice(0, 4)}-${waMentah.slice(4, 8)}-${waMentah.slice(8)}`;
    const waNormal = `62${waMentah.slice(1)}`;

    const respons = await reservasiPOST(
      new Request("http://localhost/api/reservasi", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nama: "Uji Fase 2",
          no_wa: waFormat,
          meja_id: mejaUji.id,
          tanggal: tanggalUji,
          jam: "11:00",
          tamu: 1,
          catatan: "uji integrasi",
          setuju: true,
        }),
      }),
    );

    expect(respons.status).toBe(201);
    expect(respons.headers.get("cache-control")).toContain("no-store");
    const body = (await respons.json()) as {
      token: string;
      kode: string;
      nominal_dp: number;
      kedaluwarsa_pada: string;
    };
    expect(Object.keys(body).sort()).toEqual([
      "kedaluwarsa_pada",
      "kode",
      "nominal_dp",
      "token",
    ]);
    expect(body.token).toMatch(/^[0-9a-f]{64}$/);
    expect(body.kode).toMatch(/^W88-\d{8}-[0-9A-F]{4}$/);
    expect(body.nominal_dp).toBe(100000);
    const sisaHoldMenit =
      (new Date(body.kedaluwarsa_pada).getTime() - Date.now()) / 60_000;
    expect(sisaHoldMenit).toBeGreaterThan(29);
    expect(sisaHoldMenit).toBeLessThan(31);
    tokenDibuat.push(body.token);

    const { data, error } = await db()
      .from("reservasi")
      .select(
        "no_wa, mulai, selesai, terkunci_sampai, status, nominal_dp, catatan",
      )
      .eq("token", body.token)
      .single();
    expect(error).toBeNull();
    expect(data?.no_wa).toBe(waNormal);
    expect(new Date(data!.mulai).toISOString()).toBe(
      `${tanggalUji}T04:00:00.000Z`,
    );
    expect(new Date(data!.selesai).toISOString()).toBe(
      `${tanggalUji}T06:00:00.000Z`,
    );
    expect(new Date(data!.terkunci_sampai).toISOString()).toBe(
      `${tanggalUji}T06:15:00.000Z`,
    );
    expect(data?.status).toBe("PENDING_PAYMENT");
    expect(data?.nominal_dp).toBe(100000);
    expect(data?.catatan).toBe("uji integrasi");
  });

  it("GET /api/reservasi/[token] mengembalikan reservasi itu saja dan 404 untuk token tidak dikenal", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(22);
    const waMentah = waUnik();
    const waNormal = `62${waMentah.slice(1)}`;

    const buat = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waMentah,
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      catatan: "uji detail",
      setuju: true,
    });
    expect(buat.status).toBe(201);
    const dibuat = (await buat.json()) as { token: string; kode: string };
    tokenDibuat.push(dibuat.token);

    const respons = await reservasiGET(
      new Request(`http://localhost/api/reservasi/${dibuat.token}`),
      { params: Promise.resolve({ token: dibuat.token }) },
    );
    expect(respons.status).toBe(200);
    expect(respons.headers.get("cache-control")).toContain("no-store");
    const waktuServer = respons.headers.get("x-waktu-server");
    expect(waktuServer).not.toBeNull();
    expect(Number.isFinite(Date.parse(waktuServer!))).toBe(true);
    expect(Math.abs(Date.now() - Date.parse(waktuServer!))).toBeLessThan(
      10_000,
    );
    const body = (await respons.json()) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual([
      "alasan",
      "catatan",
      "dibuat_pada",
      "diverifikasi_pada",
      "dp_dikembalikan_pada",
      "items",
      "jumlah_tamu",
      "kedaluwarsa_pada",
      "kode",
      "meja",
      "mulai",
      "nama",
      "no_wa",
      "nominal_dp",
      "selesai",
      "status",
      "terkunci_sampai",
    ]);
    expect(body.kode).toBe(dibuat.kode);
    expect(body.nama).toBe("Uji Fase 2");
    expect(body.no_wa).toBe(waNormal);
    expect(body.jumlah_tamu).toBe(1);
    expect(body.catatan).toBe("uji detail");
    expect(body.status).toBe("PENDING_PAYMENT");
    expect(body.nominal_dp).toBe(100000);
    expect(body.meja).toEqual({
      nomor: mejaUji.nomor,
      area: mejaUji.area.nama,
    });
    expect(new Date(body.mulai as string).toISOString()).toBe(
      `${tanggalUji}T04:00:00.000Z`,
    );
    expect(body).not.toHaveProperty("token");
    expect(body).not.toHaveProperty("ip_hash");
    expect(body).not.toHaveProperty("diverifikasi_oleh");

    const tidakAda = await reservasiGET(
      new Request("http://localhost/api/reservasi/tidak-ada"),
      { params: Promise.resolve({ token: "tidak-ada" }) },
    );
    expect(tidakAda.status).toBe(404);
    expect(await tidakAda.json()).toMatchObject({
      error: { kode: "TIDAK_DITEMUKAN" },
    });
  });

  it("POST /api/reservasi/[token]/sudah-bayar mengubah status dan menolak pengulangan", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(23);

    const buat = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(buat.status).toBe(201);
    const dibuat = (await buat.json()) as { token: string };
    tokenDibuat.push(dibuat.token);

    const bayar = await sudahBayarPOST(
      new Request(
        `http://localhost/api/reservasi/${dibuat.token}/sudah-bayar`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ token: dibuat.token }) },
    );
    expect(bayar.status).toBe(200);
    expect(bayar.headers.get("cache-control")).toContain("no-store");
    expect(await bayar.json()).toEqual({ status: "WAITING_CONFIRMATION" });

    const { data, error } = await db()
      .from("reservasi")
      .select("status")
      .eq("token", dibuat.token)
      .single();
    expect(error).toBeNull();
    expect(data?.status).toBe("WAITING_CONFIRMATION");

    const ulang = await sudahBayarPOST(
      new Request(
        `http://localhost/api/reservasi/${dibuat.token}/sudah-bayar`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ token: dibuat.token }) },
    );
    expect(ulang.status).toBe(409);
    expect(await ulang.json()).toMatchObject({
      error: { kode: "STATUS_TIDAK_VALID" },
    });

    const tidakAda = await sudahBayarPOST(
      new Request("http://localhost/api/reservasi/tidak-ada/sudah-bayar", {
        method: "POST",
      }),
      { params: Promise.resolve({ token: "tidak-ada" }) },
    );
    expect(tidakAda.status).toBe(404);
    expect(await tidakAda.json()).toMatchObject({
      error: { kode: "TIDAK_DITEMUKAN" },
    });
  });

  it("hold kedaluwarsa membuat meja kosong lagi dan reservasi baru berhasil", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(24);

    const buat = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(buat.status).toBe(201);
    const lama = (await buat.json()) as { token: string };
    tokenDibuat.push(lama.token);

    const { error: updateError } = await db()
      .from("reservasi")
      .update({ kedaluwarsa_pada: new Date(Date.now() - 60_000).toISOString() })
      .eq("token", lama.token);
    expect(updateError).toBeNull();

    const ketersediaan = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalUji}&jam=11:00&tamu=1`,
      ),
    );
    expect(ketersediaan.status).toBe(200);
    const bodyKetersediaan = (await ketersediaan.json()) as {
      meja: Array<{ id: number; status: string }>;
    };
    expect(
      bodyKetersediaan.meja.find((item) => item.id === mejaUji.id)?.status,
    ).toBe("kosong");

    const detail = await reservasiGET(
      new Request(`http://localhost/api/reservasi/${lama.token}`),
      { params: Promise.resolve({ token: lama.token }) },
    );
    expect(detail.status).toBe(200);
    expect((await detail.json()) as { status: string }).toMatchObject({
      status: "EXPIRED",
    });

    const bayar = await sudahBayarPOST(
      new Request(`http://localhost/api/reservasi/${lama.token}/sudah-bayar`, {
        method: "POST",
      }),
      { params: Promise.resolve({ token: lama.token }) },
    );
    expect(bayar.status).toBe(410);
    expect(await bayar.json()).toMatchObject({
      error: { kode: "KEDALUWARSA" },
    });

    const baru = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(baru.status).toBe(201);
    const dibuatBaru = (await baru.json()) as { token: string };
    tokenDibuat.push(dibuatBaru.token);

    const { data: statusLama, error: statusError } = await db()
      .from("reservasi")
      .select("status")
      .eq("token", lama.token)
      .single();
    expect(statusError).toBeNull();
    expect(statusLama?.status).toBe("EXPIRED");
  });

  it("membatasi hold aktif per nomor WA menjadi dua", async () => {
    const meja = await mejaAktif(1);
    expect(meja.length).toBeGreaterThanOrEqual(3);
    const tanggalUji = tanggal(25);
    const wa = waUnik();

    for (const mejaUji of meja.slice(0, 2)) {
      const respons = await postReservasi({
        nama: "Uji Fase 2",
        no_wa: wa,
        meja_id: mejaUji.id,
        tanggal: tanggalUji,
        jam: "11:00",
        tamu: 1,
        setuju: true,
      });
      expect(respons.status).toBe(201);
      const body = (await respons.json()) as { token: string };
      tokenDibuat.push(body.token);
    }

    const ketiga = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: wa,
      meja_id: meja[2].id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(ketiga.status).toBe(429);
    expect(await ketiga.json()).toMatchObject({
      error: { kode: "TERLALU_BANYAK" },
    });
  });

  it("membatasi reservasi baru per IP menjadi lima per jam", async () => {
    const meja = await mejaAktif(1);
    expect(meja.length).toBeGreaterThanOrEqual(6);
    const tanggalUji = tanggal(26);
    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;

    for (const mejaUji of meja.slice(0, 5)) {
      const respons = await postReservasi(
        {
          nama: "Uji Fase 2",
          no_wa: waUnik(),
          meja_id: mejaUji.id,
          tanggal: tanggalUji,
          jam: "11:00",
          tamu: 1,
          setuju: true,
        },
        { "x-forwarded-for": ip },
      );
      expect(respons.status).toBe(201);
      const body = (await respons.json()) as { token: string };
      tokenDibuat.push(body.token);
    }

    const keenam = await postReservasi(
      {
        nama: "Uji Fase 2",
        no_wa: waUnik(),
        meja_id: meja[5].id,
        tanggal: tanggalUji,
        jam: "11:00",
        tamu: 1,
        setuju: true,
      },
      { "x-forwarded-for": ip },
    );
    expect(keenam.status).toBe(429);
    expect(await keenam.json()).toMatchObject({
      error: { kode: "TERLALU_BANYAK" },
    });
  });

  it("Idempotency-Key mengembalikan reservasi yang sama dan menolak payload berbeda", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(29);
    const kunci = `uji-${randomUUID()}`;
    const body = {
      nama: "Uji Idempotensi",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      catatan: "payload pertama",
      setuju: true,
    };

    const pertama = await postReservasi(body, {
      "idempotency-key": kunci,
    });
    expect(pertama.status).toBe(201);
    const hasilPertama = (await pertama.json()) as {
      token: string;
      kode: string;
      nominal_dp: number;
      kedaluwarsa_pada: string;
    };
    tokenDibuat.push(hasilPertama.token);

    const ulang = await postReservasi(body, {
      "idempotency-key": kunci,
    });
    expect(ulang.status).toBe(201);
    expect(await ulang.json()).toEqual(hasilPertama);

    const konflik = await postReservasi(
      { ...body, catatan: "payload berbeda" },
      { "idempotency-key": kunci },
    );
    expect(konflik.status).toBe(422);
    expect(await konflik.json()).toMatchObject({
      error: { kode: "IDEMPOTENSI_KONFLIK" },
    });

    const tidakValid = await postReservasi(body, {
      "idempotency-key": "pendek",
    });
    expect(tidakValid.status).toBe(422);
    expect(await tidakValid.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const { count, error } = await db()
      .from("reservasi")
      .select("id", { count: "exact", head: true })
      .eq("idempotency_key", kunci);
    expect(error).toBeNull();
    expect(count).toBe(1);
  });

  it("dua POST serentak dengan Idempotency-Key sama hanya membuat satu reservasi", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(30);
    const kunci = `serentak-${randomUUID()}`;
    const body = {
      nama: "Uji Idempotensi Serentak",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    };

    const [pertama, kedua] = await Promise.all([
      postReservasi(body, { "idempotency-key": kunci }),
      postReservasi(body, { "idempotency-key": kunci }),
    ]);
    expect(pertama.status).toBe(201);
    expect(kedua.status).toBe(201);
    const hasilPertama = (await pertama.json()) as { token: string };
    const hasilKedua = (await kedua.json()) as { token: string };
    expect(hasilKedua.token).toBe(hasilPertama.token);
    tokenDibuat.push(hasilPertama.token);

    const { count, error } = await db()
      .from("reservasi")
      .select("id", { count: "exact", head: true })
      .eq("idempotency_key", kunci);
    expect(error).toBeNull();
    expect(count).toBe(1);
  });

  it("dua POST serentak untuk meja dan jam sama menghasilkan satu 201 dan satu 409", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(27);
    const bodyDasar = {
      nama: "Uji Fase 2",
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    };

    const [pertama, kedua] = await Promise.all([
      postReservasi({ ...bodyDasar, no_wa: waUnik() }),
      postReservasi({ ...bodyDasar, no_wa: waUnik() }),
    ]);
    const status = [pertama.status, kedua.status].sort((a, b) => a - b);
    expect(status).toEqual([201, 409]);

    const sukses = pertama.status === 201 ? pertama : kedua;
    const gagal = pertama.status === 409 ? pertama : kedua;
    const bodySukses = (await sukses.json()) as { token: string };
    tokenDibuat.push(bodySukses.token);
    expect(await gagal.json()).toMatchObject({
      error: { kode: "MEJA_TERISI" },
    });

    const { count, error } = await db()
      .from("reservasi")
      .select("id", { count: "exact", head: true })
      .eq("meja_id", mejaUji.id)
      .eq("mulai", `${tanggalUji}T04:00:00.000Z`);
    expect(error).toBeNull();
    expect(count).toBe(1);
  });

  it("reservasi 18.00 mengunci meja sampai 20.15: 20.00 ditolak 409 dan 20.15 ditolak 422", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(28);

    const awal = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "18:00",
      tamu: 1,
      setuju: true,
    });
    expect(awal.status).toBe(201);
    const dibuat = (await awal.json()) as { token: string };
    tokenDibuat.push(dibuat.token);

    const pukul2000 = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "20:00",
      tamu: 1,
      setuju: true,
    });
    expect(pukul2000.status).toBe(409);
    expect(await pukul2000.json()).toMatchObject({
      error: { kode: "MEJA_TERISI" },
    });

    const pukul2015 = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "20:15",
      tamu: 1,
      setuju: true,
    });
    expect(pukul2015.status).toBe(422);
    expect(await pukul2015.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const ketersediaan2000 = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalUji}&jam=20:00&tamu=1`,
      ),
    );
    expect(ketersediaan2000.status).toBe(200);
    const body2000 = (await ketersediaan2000.json()) as {
      meja: Array<{ id: number; status: string }>;
    };
    expect(body2000.meja.find((item) => item.id === mejaUji.id)?.status).toBe(
      "terisi",
    );
  });

  it("menolak tanggal tutup dan waktu lampau dengan 422", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalTutup = tanggal(29);
    const { error: tutupError } = await db()
      .from("tanggal_tutup")
      .insert({ tanggal: tanggalTutup, alasan: "uji integrasi" });
    expect(tutupError).toBeNull();
    tanggalTutupDibuat.push(tanggalTutup);

    const bodyTutup = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalTutup,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(bodyTutup.status).toBe(422);
    expect(await bodyTutup.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "tanggal tutup" },
    });

    const ketersediaanTutup = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalTutup}&jam=11:00&tamu=1`,
      ),
    );
    expect(ketersediaanTutup.status).toBe(422);
    expect(await ketersediaanTutup.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "tanggal tutup" },
    });

    const tanggalLampau = tanggal(-1);
    const bodyLampau = await postReservasi({
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalLampau,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    });
    expect(bodyLampau.status).toBe(422);
    expect(await bodyLampau.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const ketersediaanLampau = await ketersediaanGET(
      new Request(
        `http://localhost/api/ketersediaan?tanggal=${tanggalLampau}&jam=11:00&tamu=1`,
      ),
    );
    expect(ketersediaanLampau.status).toBe(422);
    expect(await ketersediaanLampau.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });
  });

  it("menolak input reservasi dan ketersediaan yang tidak valid dengan 422", async () => {
    const meja = await mejaAktif(1);
    const mejaUji = meja[0];
    const tanggalUji = tanggal(19);
    const bodyDasar = {
      nama: "Uji Fase 2",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      setuju: true,
    };

    const items = await postReservasi({
      ...bodyDasar,
      items: [{ menu_id: "bukan-angka", jumlah: 1 }],
    });
    expect(items.status).toBe(422);
    expect(await items.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const setuju = await postReservasi({ ...bodyDasar, setuju: false });
    expect(setuju.status).toBe(422);
    expect(await setuju.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const wa = await postReservasi({ ...bodyDasar, no_wa: "12345" });
    expect(wa.status).toBe(422);
    expect(await wa.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "nomor WA tidak valid" },
    });

    const namaPanjang = await postReservasi({
      ...bodyDasar,
      nama: "a".repeat(81),
    });
    expect(namaPanjang.status).toBe(422);
    expect(await namaPanjang.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "nama maksimal 80 karakter" },
    });

    const waPanjang = await postReservasi({
      ...bodyDasar,
      no_wa: "0".repeat(21),
    });
    expect(waPanjang.status).toBe(422);
    expect(await waPanjang.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "nomor WA maksimal 20 karakter" },
    });

    const catatanPanjang = await postReservasi({
      ...bodyDasar,
      catatan: "a".repeat(301),
    });
    expect(catatanPanjang.status).toBe(422);
    expect(await catatanPanjang.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "catatan maksimal 300 karakter" },
    });

    const tanggalSalah = await postReservasi({
      ...bodyDasar,
      tanggal: "2026-02-31",
    });
    expect(tanggalSalah.status).toBe(422);
    expect(await tanggalSalah.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const jsonSalah = await reservasiPOST(
      new Request("http://localhost/api/reservasi", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{bukan json",
      }),
    );
    expect(jsonSalah.status).toBe(422);
    expect(await jsonSalah.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "Body JSON tidak valid" },
    });

    const querySalah = await ketersediaanGET(
      new Request("http://localhost/api/ketersediaan?tanggal=2026-12-27"),
    );
    expect(querySalah.status).toBe(422);
    expect(await querySalah.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });

    const tanggalQuerySalah = await ketersediaanGET(
      new Request(
        "http://localhost/api/ketersediaan?tanggal=2026-02-31&jam=11:00&tamu=1",
      ),
    );
    expect(tanggalQuerySalah.status).toBe(422);
    expect(await tanggalQuerySalah.json()).toMatchObject({
      error: { kode: "VALIDASI" },
    });
  });

  it("POST /api/reservasi menyimpan snapshot pre-order dan GET mengembalikannya", async () => {
    const mejaUji = (await mejaAktif(1))[0];
    const menuUji = await buatMenuUji({ harga: 12500 });
    const tanggalUji = tanggal(18);
    const buat = await postReservasi({
      nama: "Uji Pre-order",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      items: [{ menu_id: menuUji.id, jumlah: 2 }],
      setuju: true,
    });
    expect(buat.status).toBe(201);
    const dibuat = (await buat.json()) as { token: string };
    tokenDibuat.push(dibuat.token);

    const itemTersimpan = [
      {
        nama_saat_pesan: menuUji.nama,
        harga_saat_pesan: 12500,
        jumlah: 2,
      },
    ];
    const ambilItem = async () => {
      const respons = await reservasiGET(
        new Request(`http://localhost/api/reservasi/${dibuat.token}`),
        { params: Promise.resolve({ token: dibuat.token }) },
      );
      expect(respons.status).toBe(200);
      return (await respons.json()) as { items: unknown[] };
    };

    const awal = await ambilItem();
    expect(awal.items).toEqual(itemTersimpan);
    expect(awal.items[0]).not.toHaveProperty("menu_id");

    const { error: ubahError } = await db()
      .from("menu")
      .update({ nama: `${menuUji.nama} Baru`, harga: 15000 })
      .eq("id", menuUji.id);
    expect(ubahError).toBeNull();

    const setelahUbah = await ambilItem();
    expect(setelahUbah.items).toEqual(itemTersimpan);
  });

  it("POST /api/reservasi menolak pre-order tidak valid secara atomik", async () => {
    const mejaUji = (await mejaAktif(1))[0];
    const tanggalUji = tanggal(17);
    const bodyPreOrder = (noWa: string, items: unknown[]) => ({
      nama: "Uji Pre-order Tidak Valid",
      no_wa: noWa,
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      items,
      setuju: true,
    });

    const menuOns = await buatMenuUji({ satuan: "ons" });
    const waOns = waUnik();
    const responsOns = await postReservasi(
      bodyPreOrder(waOns, [{ menu_id: menuOns.id, jumlah: 1 }]),
    );
    expect(responsOns.status).toBe(422);
    expect(await responsOns.json()).toMatchObject({
      error: {
        kode: "VALIDASI",
        pesan: "menu per ons tidak bisa di-pre-order",
      },
    });
    const { count: jumlahOns, error: hitungOnsError } = await db()
      .from("reservasi")
      .select("id", { count: "exact", head: true })
      .eq("no_wa", `62${waOns.slice(1)}`);
    expect(hitungOnsError).toBeNull();
    expect(jumlahOns).toBe(0);

    const menuHabis = await buatMenuUji({ tersedia: false });
    const responsHabis = await postReservasi(
      bodyPreOrder(waUnik(), [{ menu_id: menuHabis.id, jumlah: 1 }]),
    );
    expect(responsHabis.status).toBe(422);
    expect(await responsHabis.json()).toMatchObject({
      error: {
        kode: "VALIDASI",
        pesan: "menu pre-order sedang tidak tersedia",
      },
    });

    const menuNonaktif = await buatMenuUji({ aktif: false });
    const responsNonaktif = await postReservasi(
      bodyPreOrder(waUnik(), [{ menu_id: menuNonaktif.id, jumlah: 1 }]),
    );
    expect(responsNonaktif.status).toBe(422);
    expect(await responsNonaktif.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "menu pre-order tidak tersedia" },
    });

    const kategoriNonaktif = await buatKategoriUji(false);
    const menuKategoriNonaktif = await buatMenuUji({
      kategoriId: kategoriNonaktif,
    });
    const responsKategoriNonaktif = await postReservasi(
      bodyPreOrder(waUnik(), [{ menu_id: menuKategoriNonaktif.id, jumlah: 1 }]),
    );
    expect(responsKategoriNonaktif.status).toBe(422);
    expect(await responsKategoriNonaktif.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "menu pre-order tidak tersedia" },
    });

    const menuValid = await buatMenuUji();
    const responsDuplikat = await postReservasi(
      bodyPreOrder(waUnik(), [
        { menu_id: menuValid.id, jumlah: 1 },
        { menu_id: menuValid.id, jumlah: 2 },
      ]),
    );
    expect(responsDuplikat.status).toBe(422);
    expect(await responsDuplikat.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "item pre-order duplikat" },
    });

    for (const jumlah of [0, 100]) {
      const responsJumlah = await postReservasi(
        bodyPreOrder(waUnik(), [{ menu_id: menuValid.id, jumlah }]),
      );
      expect(responsJumlah.status).toBe(422);
      expect(await responsJumlah.json()).toMatchObject({
        error: {
          kode: "VALIDASI",
          pesan: "jumlah item pre-order tidak valid",
        },
      });
    }

    const responsTerlaluBanyak = await postReservasi(
      bodyPreOrder(
        waUnik(),
        Array.from({ length: 51 }, (_, indeks) => ({
          menu_id: menuValid.id + indeks,
          jumlah: 1,
        })),
      ),
    );
    expect(responsTerlaluBanyak.status).toBe(422);
    expect(await responsTerlaluBanyak.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "maksimal 50 item pre-order" },
    });

    const responsTidakAda = await postReservasi(
      bodyPreOrder(waUnik(), [{ menu_id: 2_000_000_000, jumlah: 1 }]),
    );
    expect(responsTidakAda.status).toBe(422);
    expect(await responsTidakAda.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "menu pre-order tidak tersedia" },
    });
  });

  it("Idempotency-Key membandingkan item pre-order tanpa memedulikan urutan", async () => {
    const mejaUji = (await mejaAktif(1))[0];
    const menuA = await buatMenuUji({ harga: 12500 });
    const menuB = await buatMenuUji({ harga: 8000 });
    const tanggalUji = tanggal(16);
    const kunci = `preorder-${randomUUID()}`;
    const body = {
      nama: "Uji Idempotensi Pre-order",
      no_wa: waUnik(),
      meja_id: mejaUji.id,
      tanggal: tanggalUji,
      jam: "11:00",
      tamu: 1,
      items: [
        { menu_id: menuA.id, jumlah: 1 },
        { menu_id: menuB.id, jumlah: 2 },
      ],
      setuju: true,
    };

    const pertama = await postReservasi(body, {
      "idempotency-key": kunci,
    });
    expect(pertama.status).toBe(201);
    const hasilPertama = (await pertama.json()) as { token: string };
    tokenDibuat.push(hasilPertama.token);

    const ulang = await postReservasi(
      { ...body, items: [...body.items].reverse() },
      { "idempotency-key": kunci },
    );
    expect(ulang.status).toBe(201);
    expect(await ulang.json()).toEqual(hasilPertama);

    const konflikJumlah = await postReservasi(
      {
        ...body,
        items: [
          { menu_id: menuA.id, jumlah: 2 },
          { menu_id: menuB.id, jumlah: 2 },
        ],
      },
      { "idempotency-key": kunci },
    );
    expect(konflikJumlah.status).toBe(422);
    expect(await konflikJumlah.json()).toMatchObject({
      error: { kode: "IDEMPOTENSI_KONFLIK" },
    });

    const konflikKosong = await postReservasi(
      { ...body, items: [] },
      { "idempotency-key": kunci },
    );
    expect(konflikKosong.status).toBe(422);
    expect(await konflikKosong.json()).toMatchObject({
      error: { kode: "IDEMPOTENSI_KONFLIK" },
    });

    const { count, error } = await db()
      .from("reservasi")
      .select("id", { count: "exact", head: true })
      .eq("idempotency_key", kunci);
    expect(error).toBeNull();
    expect(count).toBe(1);

    const detail = await reservasiGET(
      new Request(`http://localhost/api/reservasi/${hasilPertama.token}`),
      { params: Promise.resolve({ token: hasilPertama.token }) },
    );
    expect(detail.status).toBe(200);
    const bodyDetail = (await detail.json()) as { items: unknown[] };
    expect(bodyDetail.items).toEqual(
      [
        {
          nama_saat_pesan: menuA.nama,
          harga_saat_pesan: 12500,
          jumlah: 1,
        },
        {
          nama_saat_pesan: menuB.nama,
          harga_saat_pesan: 8000,
          jumlah: 2,
        },
      ].sort((a, b) =>
        a.nama_saat_pesan.localeCompare(b.nama_saat_pesan, "id-ID"),
      ),
    );
  });
});
