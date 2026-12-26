import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

assert.ok(url, "NEXT_PUBLIC_SUPABASE_URL belum diisi");
assert.ok(publishableKey, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi");
assert.ok(secretKey, "SUPABASE_SECRET_KEY belum diisi");

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false },
};
const anon = createClient(url, publishableKey, clientOptions);
const admin = createClient(url, secretKey, clientOptions);

function tanggalJakarta(offsetHari) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(Date.now() + offsetHari * 86_400_000));
  const ambil = (tipe) => parts.find((p) => p.type === tipe).value;
  return `${ambil("year")}-${ambil("month")}-${ambil("day")}`;
}

async function hitungReservasi() {
  const { count, error } = await admin
    .from("reservasi")
    .select("id", { count: "exact", head: true });
  assert.ifError(error);
  return count ?? 0;
}

const tokenDibuat = [];

try {
  const katalog = [
    ["menu", 136],
    ["kategori_menu", 21],
    ["area", 4],
    ["meja", 23],
  ];
  for (const [tabel, jumlah] of katalog) {
    let query = anon.from(tabel).select("id", { count: "exact", head: true });
    if (tabel === "meja") query = query.eq("aktif", true);
    const { count, error } = await query;
    assert.ifError(error);
    assert.equal(count, jumlah, `jumlah ${tabel} publik tidak sesuai`);
  }
  console.log(
    "OK katalog publik: menu 136, kategori 21, area 4, meja aktif 23",
  );

  const { data: meja, error: mejaError } = await admin
    .from("meja")
    .select("id, nomor, kapasitas")
    .eq("aktif", true)
    .gte("kapasitas", 2)
    .order("id")
    .limit(1)
    .single();
  assert.ifError(mejaError);
  assert.ok(meja, "tidak ada meja aktif untuk fixture");

  const jumlahAwal = await hitungReservasi();
  const tanggal = tanggalJakarta(29);
  const parameter = {
    p_meja_id: meja.id,
    p_nama: "Uji Fase 1",
    p_no_wa: "6280000000001",
    p_jumlah_tamu: 2,
    p_tanggal: tanggal,
    p_jam: "11:00",
    p_catatan: "uji otomatis fase 1",
    p_ip_hash: "uji-fase1",
  };

  const { data: dibuat, error: buatError } = await admin.rpc(
    "buat_reservasi",
    parameter,
  );
  assert.ifError(buatError);
  assert.ok(dibuat?.token, "token reservasi tidak dikembalikan");
  tokenDibuat.push(dibuat.token);
  assert.match(dibuat.kode, /^W88-\d{8}-[0-9A-F]{4}$/);
  assert.equal(dibuat.nominal_dp, 100000);
  assert.equal(await hitungReservasi(), jumlahAwal + 1);
  console.log(`OK buat_reservasi: ${dibuat.kode} di meja ${meja.nomor}`);

  const { data: bacaAnon, error: bacaAnonError } = await anon
    .from("reservasi")
    .select("id")
    .limit(1);
  assert.ok(
    bacaAnonError || (bacaAnon?.length ?? 0) === 0,
    "publishable key bisa membaca reservasi",
  );

  const { data: buatAnon, error: buatAnonError } = await anon.rpc(
    "buat_reservasi",
    parameter,
  );
  if (buatAnon?.token) tokenDibuat.push(buatAnon.token);
  assert.ok(buatAnonError, "publishable key bisa memanggil buat_reservasi");

  const { error: bayarAnonError } = await anon.rpc("tandai_sudah_bayar", {
    p_token: dibuat.token,
  });
  assert.ok(
    bayarAnonError,
    "publishable key bisa memanggil tandai_sudah_bayar",
  );

  const { data: setelahAnon, error: setelahAnonError } = await admin
    .from("reservasi")
    .select("status")
    .eq("token", dibuat.token)
    .single();
  assert.ifError(setelahAnonError);
  assert.equal(setelahAnon.status, "PENDING_PAYMENT");
  assert.equal(await hitungReservasi(), jumlahAwal + 1);
  console.log("OK publishable key ditolak untuk reservasi dan RPC");

  const { data: dibayar, error: bayarError } = await admin.rpc(
    "tandai_sudah_bayar",
    { p_token: dibuat.token },
  );
  assert.ifError(bayarError);
  assert.equal(dibayar?.status, "WAITING_CONFIRMATION");

  const { data: statusAkhir, error: statusError } = await admin
    .from("reservasi")
    .select("status")
    .eq("token", dibuat.token)
    .single();
  assert.ifError(statusError);
  assert.equal(statusAkhir.status, "WAITING_CONFIRMATION");
  console.log("OK tandai_sudah_bayar mengubah status ke WAITING_CONFIRMATION");
} catch (error) {
  console.error("GAGAL:", error.message ?? error);
  process.exitCode = 1;
} finally {
  for (const token of tokenDibuat) {
    const { error } = await admin.from("reservasi").delete().eq("token", token);
    if (error) {
      console.error("GAGAL membersihkan fixture:", error.message);
      process.exitCode = 1;
    }
  }
}
