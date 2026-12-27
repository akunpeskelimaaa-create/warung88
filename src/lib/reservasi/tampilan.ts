import { formatJam, formatRupiah } from "../katalog/format";
import { tanggalJakarta, type StatusMeja } from "./aturan";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
  type ItemPreOrderTersimpan,
} from "./preorder";

export type MejaDenah = {
  id: number;
  nomor: string;
  area: string;
  kapasitas: number;
  nominal_dp: number;
  status: StatusMeja;
};

export type KelompokMeja = {
  area: string;
  meja: MejaDenah[];
  jumlahMeja: number;
  kapasitasMin: number;
  kapasitasMaks: number;
};

export type ReservasiTampilan = {
  kode: string;
  nama: string;
  jumlah_tamu: number;
  catatan: string | null;
  mulai: string;
  selesai: string;
  nominal_dp: number;
  status: string;
  kedaluwarsa_pada: string;
  alasan: string | null;
  diverifikasi_pada: string | null;
  dp_dikembalikan_pada: string | null;
  dibuat_pada: string;
  meja: { nomor: string; area: string };
  items: ItemPreOrderTersimpan[];
};

export type RingkasanStatus = {
  label: string;
  judul: string;
  keterangan: string;
};

export type RingkasanPesanReservasi = {
  kode: string;
  nama: string;
  mulai: string;
  meja: { nomor: string; area: string };
  nominal_dp: number;
  items?: ItemPreOrderTersimpan[];
};

export type KeperluanPesan = "bukti" | "kedaluwarsa" | "umum";

export const TEKS_STATUS_MEJA: Record<StatusMeja, string> = {
  kosong: "Kosong",
  terisi: "Terisi",
  terlalu_kecil: "Terlalu kecil",
};

const RINGKASAN_STATUS: Record<string, RingkasanStatus> = {
  PENDING_PAYMENT: {
    label: "Menunggu pembayaran",
    judul: "Selesaikan pembayaran DP",
    keterangan:
      "Transfer DP sebelum batas waktu. Meja Anda ditahan sampai admin memverifikasi pembayaran.",
  },
  WAITING_CONFIRMATION: {
    label: "Menunggu verifikasi",
    judul: "Menunggu verifikasi admin",
    keterangan:
      "Pesanan Anda tercatat dan sedang menunggu verifikasi admin. Screenshot halaman ini beserta bukti transfer, lalu kirim ke WhatsApp admin.",
  },
  CONFIRMED: {
    label: "Terkonfirmasi",
    judul: "Reservasi sudah dikonfirmasi",
    keterangan:
      "Tunjukkan halaman ini atau sebutkan kode reservasi saat datang.",
  },
  COMPLETED: {
    label: "Selesai",
    judul: "Reservasi selesai",
    keterangan: "Terima kasih sudah datang.",
  },
  REJECTED: {
    label: "Ditolak",
    judul: "Reservasi tidak dapat diterima",
    keterangan: "Hubungi admin lewat WhatsApp bila ada pertanyaan.",
  },
  CANCELLED: {
    label: "Dibatalkan",
    judul: "Reservasi dibatalkan",
    keterangan: "Hubungi admin lewat WhatsApp bila ada pertanyaan.",
  },
  EXPIRED: {
    label: "Kedaluwarsa",
    judul: "Waktu pembayaran habis",
    keterangan:
      "Batas waktu pembayaran sudah lewat. Jika Anda sudah transfer, kirim kode reservasi ke WhatsApp admin agar dicek.",
  },
};

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const formatJamJakarta = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function kelompokkanMeja(meja: MejaDenah[]): KelompokMeja[] {
  const peta = new Map<string, MejaDenah[]>();
  for (const item of meja) {
    const daftar = peta.get(item.area);
    if (daftar) daftar.push(item);
    else peta.set(item.area, [item]);
  }

  return [...peta.entries()].map(([area, daftar]) => ({
    area,
    meja: daftar,
    jumlahMeja: daftar.length,
    kapasitasMin: Math.min(...daftar.map((item) => item.kapasitas)),
    kapasitasMaks: Math.max(...daftar.map((item) => item.kapasitas)),
  }));
}

export function pilihDataReservasi(data: ReservasiTampilan): ReservasiTampilan {
  return {
    kode: data.kode,
    nama: data.nama,
    jumlah_tamu: data.jumlah_tamu,
    catatan: data.catatan,
    mulai: data.mulai,
    selesai: data.selesai,
    nominal_dp: data.nominal_dp,
    status: data.status,
    kedaluwarsa_pada: data.kedaluwarsa_pada,
    alasan: data.alasan,
    diverifikasi_pada: data.diverifikasi_pada,
    dp_dikembalikan_pada: data.dp_dikembalikan_pada,
    dibuat_pada: data.dibuat_pada,
    meja: { nomor: data.meja.nomor, area: data.meja.area },
    items: (data.items ?? []).map((item) => ({
      nama_saat_pesan: item.nama_saat_pesan,
      harga_saat_pesan: item.harga_saat_pesan,
      jumlah: item.jumlah,
    })),
  };
}

export function ringkasanStatus(status: string): RingkasanStatus {
  return (
    RINGKASAN_STATUS[status] ?? {
      label: "Status reservasi",
      judul: "Status reservasi",
      keterangan:
        "Hubungi admin lewat WhatsApp untuk memeriksa status reservasi ini.",
    }
  );
}

export function formatTanggalPanjang(tanggal: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return tanggal;
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  if (Number.isNaN(waktu.getTime())) return tanggal;
  return formatTanggal.format(waktu);
}

function jamJakarta(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "";
  const bagian = formatJamJakarta.formatToParts(waktu);
  const ambil = (tipe: Intl.DateTimeFormatPartTypes) =>
    bagian.find((item) => item.type === tipe)?.value ?? "";
  return `${ambil("hour")}.${ambil("minute")}`;
}

export function tanggalReservasiJakarta(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "";
  return tanggalJakarta(waktu);
}

export function formatTanggalReservasi(iso: string): string {
  const tanggal = tanggalReservasiJakarta(iso);
  return tanggal ? formatTanggalPanjang(tanggal) : iso;
}

export function formatJamReservasi(iso: string): string {
  const jam = jamJakarta(iso);
  return jam ? `${jam} WIB` : "-";
}

export function formatTanggalWaktuJakarta(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return iso;
  const tanggal = formatTanggalPanjang(tanggalJakarta(waktu));
  const jam = jamJakarta(iso);
  return jam ? `${tanggal}, ${jam} WIB` : tanggal;
}

export function formatSlot(jam: string, durasiMenit: number): string {
  const cocok = /^([01]\d|2[0-3]):([0-5]\d)/.exec(jam);
  if (!cocok) return jam;
  const total = Number(cocok[1]) * 60 + Number(cocok[2]) + durasiMenit;
  const jamSelesai = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return `${formatJam(jam)}-${formatJam(jamSelesai)} WIB`;
}

export function formatHitungMundur(sisaMs: number): string {
  const totalDetik = Math.max(0, Math.ceil(sisaMs / 1000));
  const jam = Math.floor(totalDetik / 3600);
  const menit = Math.floor((totalDetik % 3600) / 60);
  const detik = totalDetik % 60;
  return [jam, menit, detik]
    .map((nilai) => String(nilai).padStart(2, "0"))
    .join(":");
}

export function pesanWhatsAppReservasi(
  ringkasan: RingkasanPesanReservasi,
  keperluan: KeperluanPesan = "umum",
): string {
  const pembuka =
    keperluan === "bukti"
      ? "Halo admin, saya sudah transfer DP dan ingin mengirim bukti pembayaran."
      : keperluan === "kedaluwarsa"
        ? "Halo admin, batas waktu pembayaran di halaman reservasi sudah habis. Jika saya sudah transfer, mohon dibantu pengecekan."
        : "Halo admin, saya ingin bertanya tentang reservasi ini.";
  const tanggal = tanggalReservasiJakarta(ringkasan.mulai);
  const baris = [
    pembuka,
    `Kode: ${ringkasan.kode}`,
    `Nama: ${ringkasan.nama}`,
    `Tanggal: ${tanggal ? formatTanggalPanjang(tanggal) : ringkasan.mulai}`,
    `Jam: ${formatJamReservasi(ringkasan.mulai)}`,
    `Meja: ${ringkasan.meja.nomor} (${ringkasan.meja.area})`,
    `Nominal DP: ${formatRupiah(ringkasan.nominal_dp)}`,
  ];

  if (ringkasan.items && ringkasan.items.length > 0) {
    const total = hitungTotalPreOrder(ringkasan.items);
    baris.push(
      "Pre-order:",
      ...ringkasan.items.map(
        (item) =>
          `- ${item.nama_saat_pesan} x${item.jumlah}: ${formatRupiah(item.harga_saat_pesan * item.jumlah)}`,
      ),
      `Total pre-order: ${formatRupiah(total)}`,
      `Perkiraan sisa bayar: ${formatRupiah(hitungPerkiraanSisaBayar(total, ringkasan.nominal_dp))}`,
    );
  }

  return baris.join("\n");
}
