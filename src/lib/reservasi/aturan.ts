export type Rentang = {
  mulai: Date;
  terkunciSampai: Date;
};

const formatTanggalJakarta = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function rentangBentrok(a: Rentang, b: Rentang): boolean {
  return a.mulai < b.terkunciSampai && a.terkunciSampai > b.mulai;
}

export function tanggalJakarta(waktu: Date): string {
  const bagian = formatTanggalJakarta.formatToParts(waktu);
  const ambil = (tipe: Intl.DateTimeFormatPartTypes) =>
    bagian.find((item) => item.type === tipe)?.value ?? "";

  return `${ambil("year")}-${ambil("month")}-${ambil("day")}`;
}

export function buatWaktuJakarta(tanggal: string, jam: string): Date {
  return new Date(`${tanggal}T${jam}:00+07:00`);
}

export type PengaturanWaktu = {
  jamBuka: string;
  jamTutup: string;
  durasiMenit: number;
  jedaMenit: number;
  holdMenit: number;
  minJamSebelum: number;
  maksHari: number;
};

export type OpsiValidasiWaktu = {
  sekarang: Date;
  tanggalTutup?: boolean;
};

export type HasilValidasiWaktu =
  | { ok: true; mulai: Date; selesai: Date; terkunciSampai: Date }
  | { ok: false; pesan: string };

export function tanggalValid(tanggal: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  return (
    !Number.isNaN(waktu.getTime()) &&
    waktu.toISOString().slice(0, 10) === tanggal
  );
}

function tambahHari(tanggal: string, jumlah: number): string {
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  waktu.setUTCDate(waktu.getUTCDate() + jumlah);
  return waktu.toISOString().slice(0, 10);
}

function detikDariJam(jam: string): number | null {
  const cocok = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(jam);
  if (!cocok) return null;
  return (
    Number(cocok[1]) * 3600 + Number(cocok[2]) * 60 + Number(cocok[3] ?? 0)
  );
}

export function validasiWaktu(
  input: { tanggal: string; jam: string },
  pengaturan: PengaturanWaktu,
  opsi: OpsiValidasiWaktu,
): HasilValidasiWaktu {
  if (
    !tanggalValid(input.tanggal) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.jam)
  ) {
    return { ok: false, pesan: "tanggal atau jam tidak valid" };
  }

  const mulai = buatWaktuJakarta(input.tanggal, input.jam);
  if (Number.isNaN(mulai.getTime())) {
    return { ok: false, pesan: "tanggal atau jam tidak valid" };
  }

  if (
    mulai.getTime() <
    opsi.sekarang.getTime() + pengaturan.minJamSebelum * 60_000
  ) {
    return { ok: false, pesan: "waktu mulai terlalu dekat" };
  }

  const hariIni = tanggalJakarta(opsi.sekarang);
  if (input.tanggal > tambahHari(hariIni, pengaturan.maksHari)) {
    return { ok: false, pesan: "tanggal terlalu jauh" };
  }

  if (opsi.tanggalTutup) {
    return { ok: false, pesan: "tanggal tutup" };
  }

  const buka = detikDariJam(pengaturan.jamBuka);
  const tutup = detikDariJam(pengaturan.jamTutup);
  const jam = detikDariJam(input.jam);
  if (buka === null || tutup === null || jam === null) {
    return { ok: false, pesan: "pengaturan jam tidak valid" };
  }

  const selisih = jam - buka;
  if (selisih < 0 || selisih % 1800 !== 0) {
    return { ok: false, pesan: "jam tidak sesuai slot" };
  }

  if (selisih + pengaturan.durasiMenit * 60 > tutup - buka) {
    return { ok: false, pesan: "melewati jam tutup" };
  }

  const selesai = new Date(mulai.getTime() + pengaturan.durasiMenit * 60_000);
  const terkunciSampai = new Date(
    selesai.getTime() + pengaturan.jedaMenit * 60_000,
  );

  return { ok: true, mulai, selesai, terkunciSampai };
}

export function daftarSlot(
  pengaturan: Pick<PengaturanWaktu, "jamBuka" | "jamTutup" | "durasiMenit">,
): string[] {
  const buka = detikDariJam(pengaturan.jamBuka);
  const tutup = detikDariJam(pengaturan.jamTutup);
  if (
    buka === null ||
    tutup === null ||
    !Number.isInteger(pengaturan.durasiMenit) ||
    pengaturan.durasiMenit <= 0
  ) {
    return [];
  }

  const slots: string[] = [];
  const durasiDetik = pengaturan.durasiMenit * 60;
  for (let detik = buka; detik + durasiDetik <= tutup; detik += 1800) {
    const jam = String(Math.floor(detik / 3600)).padStart(2, "0");
    const menit = String(Math.floor((detik % 3600) / 60)).padStart(2, "0");
    slots.push(`${jam}:${menit}`);
  }
  return slots;
}

export function rentangTanggal(
  pengaturan: Pick<PengaturanWaktu, "maksHari">,
  sekarang: Date,
): { min: string; maks: string } {
  const min = tanggalJakarta(sekarang);
  return { min, maks: tambahHari(min, Math.max(0, pengaturan.maksHari)) };
}

export function nilaiAwalReservasi(
  pengaturan: PengaturanWaktu,
  sekarang: Date,
): { tanggal: string; jam: string } | null {
  const slots = daftarSlot(pengaturan);
  if (slots.length === 0 || !Number.isFinite(pengaturan.maksHari)) return null;

  const { min, maks } = rentangTanggal(pengaturan, sekarang);
  for (let tanggal = min; tanggal <= maks; tanggal = tambahHari(tanggal, 1)) {
    for (const jam of slots) {
      if (validasiWaktu({ tanggal, jam }, pengaturan, { sekarang }).ok) {
        return { tanggal, jam };
      }
    }
  }
  return null;
}

export function normalisasiNoWa(noWa: string): string | null {
  let nomor = noWa.replace(/[^0-9]/g, "");
  if (nomor.startsWith("0")) {
    nomor = `62${nomor.slice(1)}`;
  } else if (nomor.startsWith("8")) {
    nomor = `62${nomor}`;
  }

  return /^628[0-9]{7,12}$/.test(nomor) ? nomor : null;
}

export type StatusMeja = "kosong" | "terisi" | "terlalu_kecil";

export function statusMeja(
  kapasitas: number,
  tamu: number,
  terisi: boolean,
): StatusMeja {
  if (tamu > kapasitas) return "terlalu_kecil";
  return terisi ? "terisi" : "kosong";
}
