import { GalatApi } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  petakanItemPreOrder,
  type BarisItemPreOrder,
  type ItemPreOrder,
} from "./preorder";
import {
  normalisasiNoWa,
  statusMeja,
  tanggalValid,
  validasiWaktu,
  type PengaturanWaktu,
  type StatusMeja,
} from "./aturan";

type BarisPengaturan = {
  jam_buka: string;
  jam_tutup: string;
  durasi_menit: number;
  jeda_menit: number;
  hold_menit: number;
  min_jam_sebelum: number;
  maks_hari: number;
};

type BarisMeja = {
  id: number;
  nomor: string;
  kapasitas: number;
  area: { nama: string; nominal_dp: number; aktif: boolean } | null;
};

export type MejaKetersediaan = {
  id: number;
  nomor: string;
  area: string;
  kapasitas: number;
  nominal_dp: number;
  status: StatusMeja;
};

export type InputBuatReservasi = {
  nama: string;
  no_wa: string;
  meja_id: number;
  tanggal: string;
  jam: string;
  tamu: number;
  catatan?: string | null;
  items?: ItemPreOrder[];
};

export type HasilBuatReservasi = {
  token: string;
  kode: string;
  nominal_dp: number;
  kedaluwarsa_pada: string;
};

type BarisReservasi = {
  kode: string;
  nama: string;
  no_wa: string;
  jumlah_tamu: number;
  catatan: string | null;
  mulai: string;
  selesai: string;
  terkunci_sampai: string;
  nominal_dp: number;
  status: string;
  kedaluwarsa_pada: string;
  alasan: string | null;
  diverifikasi_pada: string | null;
  dp_dikembalikan_pada: string | null;
  dibuat_pada: string;
  meja: { nomor: string; area: { nama: string } | null } | null;
  reservasi_item: BarisItemPreOrder[] | null;
};

type GalatRpc = {
  message?: string;
  details?: string | null;
};

function petakanGalatRpc(galat: GalatRpc): Error {
  const kode = galat.message ?? "";
  if (kode === "MEJA_TERISI") {
    return new GalatApi(
      409,
      "MEJA_TERISI",
      "Meja sudah terisi pada waktu tersebut",
    );
  }
  if (kode === "TERLALU_BANYAK") {
    return new GalatApi(
      429,
      "TERLALU_BANYAK",
      galat.details ?? "Terlalu banyak reservasi",
    );
  }
  if (kode === "VALIDASI") {
    return new GalatApi(
      422,
      "VALIDASI",
      galat.details ?? "Data reservasi tidak valid",
    );
  }
  if (kode === "TIDAK_DITEMUKAN") {
    return new GalatApi(404, "TIDAK_DITEMUKAN", "Reservasi tidak ditemukan");
  }
  if (kode === "KEDALUWARSA") {
    return new GalatApi(
      410,
      "KEDALUWARSA",
      "Batas waktu pembayaran sudah lewat",
    );
  }
  if (kode === "STATUS_TIDAK_VALID") {
    return new GalatApi(
      409,
      "STATUS_TIDAK_VALID",
      "Status reservasi tidak dapat diubah",
    );
  }
  if (kode === "IDEMPOTENSI_KONFLIK") {
    return new GalatApi(
      422,
      "IDEMPOTENSI_KONFLIK",
      "Kunci idempotensi sudah dipakai untuk data reservasi berbeda",
    );
  }
  return new Error(`RPC gagal: ${kode || "tidak diketahui"}`);
}

function kePengaturan(row: BarisPengaturan): PengaturanWaktu {
  return {
    jamBuka: row.jam_buka,
    jamTutup: row.jam_tutup,
    durasiMenit: row.durasi_menit,
    jedaMenit: row.jeda_menit,
    holdMenit: row.hold_menit,
    minJamSebelum: row.min_jam_sebelum,
    maksHari: row.maks_hari,
  };
}

export async function ambilKetersediaan(input: {
  tanggal: string;
  jam: string;
  tamu: number;
}): Promise<MejaKetersediaan[]> {
  const admin = getSupabaseAdmin();

  const { data: pengaturanRow, error: pengaturanError } = await admin
    .from("pengaturan")
    .select(
      "jam_buka, jam_tutup, durasi_menit, jeda_menit, hold_menit, min_jam_sebelum, maks_hari",
    )
    .eq("id", 1)
    .maybeSingle();
  if (pengaturanError) throw pengaturanError;
  if (!pengaturanRow) {
    throw new GalatApi(500, "KESALAHAN_SERVER", "Pengaturan belum tersedia");
  }

  if (
    !tanggalValid(input.tanggal) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.jam)
  ) {
    throw new GalatApi(422, "VALIDASI", "tanggal atau jam tidak valid");
  }

  const { data: tutup, error: tutupError } = await admin
    .from("tanggal_tutup")
    .select("tanggal")
    .eq("tanggal", input.tanggal)
    .maybeSingle();
  if (tutupError) throw tutupError;

  const sekarang = new Date();
  const hasilWaktu = validasiWaktu(
    input,
    kePengaturan(pengaturanRow as BarisPengaturan),
    { sekarang, tanggalTutup: Boolean(tutup) },
  );
  if (!hasilWaktu.ok) {
    throw new GalatApi(422, "VALIDASI", hasilWaktu.pesan);
  }

  const { data: mejaRows, error: mejaError } = await admin
    .from("meja")
    .select("id, nomor, kapasitas, area:area_id(nama, nominal_dp, aktif)")
    .eq("aktif", true)
    .order("nomor");
  if (mejaError) throw mejaError;

  const mejaAktif = ((mejaRows ?? []) as unknown as BarisMeja[]).filter(
    (row) => row.area?.aktif,
  );

  const { data: reservasiRows, error: reservasiError } = await admin
    .from("reservasi")
    .select("meja_id, status, kedaluwarsa_pada")
    .in("status", ["PENDING_PAYMENT", "WAITING_CONFIRMATION", "CONFIRMED"])
    .lt("mulai", hasilWaktu.terkunciSampai.toISOString())
    .gt("terkunci_sampai", hasilWaktu.mulai.toISOString());
  if (reservasiError) throw reservasiError;

  const mejaTerisi = new Set<number>();
  for (const row of reservasiRows ?? []) {
    if (
      row.status === "PENDING_PAYMENT" &&
      new Date(row.kedaluwarsa_pada).getTime() <= sekarang.getTime()
    ) {
      continue;
    }
    mejaTerisi.add(Number(row.meja_id));
  }

  return mejaAktif.map((row) => ({
    id: Number(row.id),
    nomor: row.nomor,
    area: row.area!.nama,
    kapasitas: row.kapasitas,
    nominal_dp: row.area!.nominal_dp,
    status: statusMeja(
      row.kapasitas,
      input.tamu,
      mejaTerisi.has(Number(row.id)),
    ),
  }));
}

export async function buatReservasi(
  input: InputBuatReservasi,
  ipHash: string | null,
  kunciIdempotensi: string | null = null,
): Promise<HasilBuatReservasi> {
  const noWa = normalisasiNoWa(input.no_wa);
  if (!noWa) {
    throw new GalatApi(422, "VALIDASI", "nomor WA tidak valid");
  }

  const { data, error } = await getSupabaseAdmin().rpc("buat_reservasi", {
    p_meja_id: input.meja_id,
    p_nama: input.nama,
    p_no_wa: noWa,
    p_jumlah_tamu: input.tamu,
    p_tanggal: input.tanggal,
    p_jam: input.jam,
    p_catatan: input.catatan ?? null,
    p_ip_hash: ipHash,
    p_idempotency_key: kunciIdempotensi,
    p_items: input.items ?? [],
  });
  if (error) throw petakanGalatRpc(error);

  return data as HasilBuatReservasi;
}

export async function ambilReservasi(token: string) {
  if (!token || token.length < 32) {
    throw new GalatApi(404, "TIDAK_DITEMUKAN", "Reservasi tidak ditemukan");
  }

  const { data, error } = await getSupabaseAdmin()
    .from("reservasi")
    .select(
      "kode, nama, no_wa, jumlah_tamu, catatan, mulai, selesai, terkunci_sampai, nominal_dp, status, kedaluwarsa_pada, alasan, diverifikasi_pada, dp_dikembalikan_pada, dibuat_pada, meja:meja_id(nomor, area:area_id(nama)), reservasi_item(nama_saat_pesan, harga_saat_pesan, jumlah)",
    )
    .eq("token", token)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new GalatApi(404, "TIDAK_DITEMUKAN", "Reservasi tidak ditemukan");
  }

  const baris = data as unknown as BarisReservasi;
  if (!baris.meja?.area) {
    throw new Error("Relasi meja reservasi tidak ditemukan");
  }

  const status =
    baris.status === "PENDING_PAYMENT" &&
    new Date(baris.kedaluwarsa_pada).getTime() <= Date.now()
      ? "EXPIRED"
      : baris.status;

  return {
    kode: baris.kode,
    nama: baris.nama,
    no_wa: baris.no_wa,
    jumlah_tamu: baris.jumlah_tamu,
    catatan: baris.catatan,
    mulai: baris.mulai,
    selesai: baris.selesai,
    terkunci_sampai: baris.terkunci_sampai,
    nominal_dp: baris.nominal_dp,
    status,
    kedaluwarsa_pada: baris.kedaluwarsa_pada,
    alasan: baris.alasan,
    diverifikasi_pada: baris.diverifikasi_pada,
    dp_dikembalikan_pada: baris.dp_dikembalikan_pada,
    dibuat_pada: baris.dibuat_pada,
    meja: { nomor: baris.meja.nomor, area: baris.meja.area.nama },
    items: petakanItemPreOrder(baris.reservasi_item),
  };
}

export async function tandaiSudahBayar(
  token: string,
): Promise<{ status: string }> {
  if (!token || token.length < 32) {
    throw new GalatApi(404, "TIDAK_DITEMUKAN", "Reservasi tidak ditemukan");
  }

  const { data, error } = await getSupabaseAdmin().rpc("tandai_sudah_bayar", {
    p_token: token,
  });
  if (error) throw petakanGalatRpc(error);

  return data as { status: string };
}
