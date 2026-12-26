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
let nomorUrut = 0;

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
    const body = (await respons.json()) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual([
      "alasan",
      "catatan",
      "dibuat_pada",
      "diverifikasi_pada",
      "dp_dikembalikan_pada",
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
      items: [{ menu_id: 1, jumlah: 1 }],
    });
    expect(items.status).toBe(422);
    expect(await items.json()).toMatchObject({
      error: { kode: "VALIDASI", pesan: "pre-order belum tersedia" },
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
});
