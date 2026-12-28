import type { ReservasiTampilan } from "./tampilan";

export type DataResponsSudahBayar = {
  status?: string;
  error?: { kode?: string; pesan?: string };
} | null;

export type HasilResponsSudahBayar =
  | { jenis: "sukses"; status: string }
  | { jenis: "kedaluwarsa" }
  | { jenis: "status_tidak_valid" }
  | { jenis: "galat"; pesan: string };

export type SisaWaktuPembayaran = {
  batasValid: boolean;
  sisaMs: number;
  habis: boolean;
};

const PERINGKAT_STATUS: Record<string, number> = {
  PENDING_PAYMENT: 0,
  WAITING_CONFIRMATION: 1,
  CONFIRMED: 2,
  COMPLETED: 3,
  EXPIRED: 4,
  REJECTED: 4,
  CANCELLED: 4,
};

export const STATUS_DIPANTAU: ReadonlySet<string> = new Set([
  "PENDING_PAYMENT",
  "WAITING_CONFIRMATION",
]);

export const JEDA_POLLING_MS = 15_000;
export const JEDA_CEK_KEDALUWARSA_MS = 5_000;

export function peringkatStatus(status: string): number {
  return PERINGKAT_STATUS[status] ?? 0;
}

export function pilihReservasiTerbaru(
  sebelum: ReservasiTampilan,
  server: ReservasiTampilan,
): ReservasiTampilan {
  return peringkatStatus(server.status) >= peringkatStatus(sebelum.status)
    ? server
    : sebelum;
}

export function tampilkanBantuanAdmin(status: string): boolean {
  return (
    status === "REJECTED" || status === "CANCELLED" || !peringkatStatus(status)
  );
}

export function parseWaktuServer(
  waktuServer: string,
  fallbackMs: number,
): number {
  const ms = Date.parse(waktuServer);
  return Number.isFinite(ms) ? ms : fallbackMs;
}

export function hitungSisaWaktu(
  kedaluwarsaPada: string,
  sekarangMs: number,
): SisaWaktuPembayaran {
  const batasMs = Date.parse(kedaluwarsaPada);
  const batasValid = Number.isFinite(batasMs);
  const sisaMs = batasValid ? Math.max(0, batasMs - sekarangMs) : 0;
  return { batasValid, sisaMs, habis: batasValid && sisaMs <= 0 };
}

const PESAN_GALAT_CADANGAN =
  "Konfirmasi pembayaran gagal dikirim. Periksa koneksi lalu coba lagi.";

function statusSukses(statusHttp: number): boolean {
  return statusHttp >= 200 && statusHttp < 300;
}

function kodeStatusTidakValid(data: DataResponsSudahBayar): boolean {
  return data?.error?.kode === "STATUS_TIDAK_VALID";
}

function pesanGalat(data: DataResponsSudahBayar): string {
  return data?.error?.pesan ?? PESAN_GALAT_CADANGAN;
}

export function prosesResponsSudahBayar(
  statusHttp: number,
  data: DataResponsSudahBayar,
): HasilResponsSudahBayar {
  if (statusSukses(statusHttp)) {
    return { jenis: "sukses", status: data?.status ?? "WAITING_CONFIRMATION" };
  }
  if (statusHttp === 410) return { jenis: "kedaluwarsa" };
  if (statusHttp === 409 && kodeStatusTidakValid(data)) {
    return { jenis: "status_tidak_valid" };
  }
  return { jenis: "galat", pesan: pesanGalat(data) };
}
