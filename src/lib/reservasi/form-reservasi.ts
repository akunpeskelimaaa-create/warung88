import { normalisasiNoWa } from "./aturan";
import type { ItemPreOrder } from "./preorder";
import type { MejaDenah } from "./tampilan";

export type KunciGalat =
  "tanggal" | "jam" | "tamu" | "meja" | "nama" | "no_wa" | "setuju";

export type GalatUmum = {
  pesan: string;
  tautanWa?: boolean;
};

export type JumlahTamu = {
  angka: number;
  valid: boolean;
};

export type ResponsReservasiData = {
  token?: string;
  error?: { kode?: string; pesan?: string };
} | null;

export type HasilResponsReservasi =
  | { jenis: "sukses"; token: string }
  | {
      jenis: "galat";
      pesan: string;
      tautanWa?: boolean;
      muatUlang?: boolean;
      hapusKunci: boolean;
    };

export type PayloadReservasi = {
  nama: string;
  no_wa: string;
  meja_id: number;
  tanggal: string;
  jam: string;
  tamu: number;
  catatan: string | null;
  items: ItemPreOrder[];
  setuju: true;
};

export type DataValidasiReservasi = {
  tanggal: string;
  jam: string;
  tamuValid: boolean;
  meja: readonly MejaDenah[];
  mejaDipilih: boolean;
  memuatMeja: boolean;
  galatMeja: string | null;
  nama: string;
  noWa: string;
  setuju: boolean;
};

export const URUTAN_GALAT: readonly KunciGalat[] = [
  "tanggal",
  "jam",
  "tamu",
  "meja",
  "nama",
  "no_wa",
  "setuju",
];

export function bacaJumlahTamu(tamu: string): JumlahTamu {
  const angka = Number(tamu);
  const valid =
    /^\d+$/.test(tamu.trim()) && Number.isInteger(angka) && angka >= 1;
  return { angka, valid };
}

export function buatKunciMeja(
  tanggal: string,
  jam: string,
  tamu: JumlahTamu,
  cobaUlang: number,
): string | null {
  return tanggal && jam && tamu.valid
    ? `${tanggal}|${jam}|${tamu.angka}|${cobaUlang}`
    : null;
}

export function cariMejaDipilih(
  meja: readonly MejaDenah[],
  mejaTerpilih: number | null,
): MejaDenah | null {
  return (
    meja.find((item) => item.id === mejaTerpilih && item.status === "kosong") ??
    null
  );
}

function validasiWaktuTamu(
  tanggal: string,
  jam: string,
  tamuValid: boolean,
): Partial<Record<KunciGalat, string>> {
  const galat: Partial<Record<KunciGalat, string>> = {};
  if (!tanggal) galat.tanggal = "Pilih tanggal reservasi.";
  if (!jam) galat.jam = "Pilih jam kedatangan.";
  if (!tamuValid) galat.tamu = "Isi jumlah tamu minimal 1 orang.";
  return galat;
}

function pesanGalatMeja(input: DataValidasiReservasi): string | undefined {
  if (input.mejaDipilih) return undefined;
  if (input.memuatMeja) return "Tunggu ketersediaan meja selesai dimuat.";
  if (
    input.meja.length > 0 &&
    input.meja.every((item) => item.status === "terlalu_kecil")
  ) {
    return "Tidak ada meja yang cukup untuk jumlah tamu ini.";
  }
  if (input.galatMeja) return "Muat ulang ketersediaan meja sebelum memilih.";
  return "Pilih salah satu meja yang kosong.";
}

function validasiIdentitas(
  nama: string,
  noWa: string,
): Partial<Record<KunciGalat, string>> {
  const galat: Partial<Record<KunciGalat, string>> = {};
  if (!nama.trim()) {
    galat.nama = "Isi nama pemesan.";
  } else if (nama.trim().length > 80) {
    galat.nama = "Nama pemesan maksimal 80 karakter.";
  }
  if (!noWa.trim()) {
    galat.no_wa = "Isi nomor WhatsApp.";
  } else if (!normalisasiNoWa(noWa)) {
    galat.no_wa = "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.";
  }
  return galat;
}

function validasiPersetujuan(
  setuju: boolean,
): Partial<Record<KunciGalat, string>> {
  return setuju
    ? {}
    : { setuju: "Centang persetujuan kebijakan DP sebelum melanjutkan." };
}

export function validasiReservasi(
  input: DataValidasiReservasi,
): Partial<Record<KunciGalat, string>> {
  const galatMeja = pesanGalatMeja(input);
  return {
    ...validasiWaktuTamu(input.tanggal, input.jam, input.tamuValid),
    ...(galatMeja ? { meja: galatMeja } : {}),
    ...validasiIdentitas(input.nama, input.noWa),
    ...validasiPersetujuan(input.setuju),
  };
}

export function susunPayloadReservasi(input: {
  tanggal: string;
  jam: string;
  tamu: number;
  mejaId: number;
  nama: string;
  noWa: string;
  catatan: string;
  items: ItemPreOrder[];
}): { payload: PayloadReservasi; kunciPayload: string } {
  const kunciData = {
    tanggal: input.tanggal,
    jam: input.jam,
    tamu: input.tamu,
    meja_id: input.mejaId,
    nama: input.nama.trim(),
    no_wa: input.noWa.trim(),
    catatan: input.catatan.trim() || null,
    items: input.items,
  };
  const payload: PayloadReservasi = {
    nama: kunciData.nama,
    no_wa: kunciData.no_wa,
    meja_id: kunciData.meja_id,
    tanggal: kunciData.tanggal,
    jam: kunciData.jam,
    tamu: kunciData.tamu,
    catatan: kunciData.catatan,
    items: kunciData.items,
    setuju: true,
  };
  return { payload, kunciPayload: JSON.stringify(kunciData) };
}

export function buatKunciIdempotensi(): string {
  if ("randomUUID" in crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const acak = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(acak, (nilai) => nilai.toString(16).padStart(2, "0")).join(
    "",
  );
}

function hasilGalat(
  pesan: string,
  hapusKunci: boolean,
  opsi: { tautanWa?: boolean; muatUlang?: boolean } = {},
): HasilResponsReservasi {
  return { jenis: "galat", pesan, hapusKunci, ...opsi };
}

function responsGalat(
  status: number,
  kode: string | undefined,
  pesan: string,
  hapusKunci: boolean,
): HasilResponsReservasi {
  if (status === 409 && kode === "MEJA_TERISI") {
    return hasilGalat(
      "Meja yang dipilih baru saja terisi. Ketersediaan dimuat ulang; silakan pilih meja lain.",
      hapusKunci,
      { muatUlang: true },
    );
  }
  if (status === 429) {
    return hasilGalat(pesan, hapusKunci, { tautanWa: true });
  }
  if (status === 422 && kode === "IDEMPOTENSI_KONFLIK") {
    return hasilGalat(
      "Permintaan sebelumnya tercatat dengan data berbeda. Periksa kembali lalu kirim ulang.",
      hapusKunci,
    );
  }
  if (status === 422) {
    return hasilGalat(pesan, hapusKunci, { muatUlang: true });
  }
  if (status >= 500) {
    return hasilGalat(
      "Server sedang bermasalah. Data formulir tetap tersimpan; tekan Reservasi untuk mencoba lagi.",
      hapusKunci,
    );
  }
  return hasilGalat(pesan, hapusKunci);
}

export function prosesResponsReservasi(
  status: number,
  data: ResponsReservasiData,
): HasilResponsReservasi {
  if (status === 201 && data?.token) {
    return { jenis: "sukses", token: data.token };
  }
  const kode = data?.error?.kode;
  const pesan = data?.error?.pesan ?? "Reservasi gagal diproses. Coba lagi.";
  const hapusKunci = status >= 400 && status < 500;
  return responsGalat(status, kode, pesan, hapusKunci);
}
