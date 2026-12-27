import { describe, expect, it } from "vitest";
import {
  formatHitungMundur,
  formatJamReservasi,
  formatSlot,
  formatTanggalPanjang,
  formatTanggalReservasi,
  formatTanggalWaktuJakarta,
  kelompokkanMeja,
  pesanWhatsAppReservasi,
  pilihDataReservasi,
  ringkasanStatus,
  tanggalReservasiJakarta,
  type MejaDenah,
} from "./tampilan";

const meja: MejaDenah[] = [
  {
    id: 1,
    nomor: "A-01",
    area: "Aula",
    kapasitas: 2,
    nominal_dp: 100000,
    status: "kosong",
  },
  {
    id: 2,
    nomor: "V-01",
    area: "VIP",
    kapasitas: 6,
    nominal_dp: 100000,
    status: "terisi",
  },
  {
    id: 3,
    nomor: "A-02",
    area: "Aula",
    kapasitas: 4,
    nominal_dp: 100000,
    status: "terlalu_kecil",
  },
];

describe("kelompokkanMeja", () => {
  it("mengelompokkan meja sesuai urutan area kemunculan dan merangkum kapasitas", () => {
    expect(kelompokkanMeja(meja)).toEqual([
      {
        area: "Aula",
        meja: [meja[0], meja[2]],
        jumlahMeja: 2,
        kapasitasMin: 2,
        kapasitasMaks: 4,
      },
      {
        area: "VIP",
        meja: [meja[1]],
        jumlahMeja: 1,
        kapasitasMin: 6,
        kapasitasMaks: 6,
      },
    ]);
    expect(kelompokkanMeja([])).toEqual([]);
  });
});

describe("pilihDataReservasi", () => {
  it("hanya mengambil field tampilan dan melepas field internal", () => {
    const data = {
      kode: "W88-20261227-ABCD",
      nama: "Siti",
      jumlah_tamu: 2,
      catatan: null,
      mulai: "2026-12-27T04:00:00Z",
      selesai: "2026-12-27T06:00:00Z",
      nominal_dp: 100000,
      status: "PENDING_PAYMENT",
      kedaluwarsa_pada: "2026-12-27T04:30:00Z",
      alasan: null,
      diverifikasi_pada: null,
      dp_dikembalikan_pada: null,
      dibuat_pada: "2026-12-27T03:30:00Z",
      meja: { nomor: "A-01", area: "Aula" },
      items: [
        {
          nama_saat_pesan: "Nasi Ayam Pop",
          harga_saat_pesan: 25000,
          jumlah: 2,
        },
      ],
      no_wa: "6281234567890",
      terkunci_sampai: "2026-12-27T06:15:00Z",
    };

    const hasil = pilihDataReservasi(data);

    expect(hasil).toEqual({
      kode: "W88-20261227-ABCD",
      nama: "Siti",
      jumlah_tamu: 2,
      catatan: null,
      mulai: "2026-12-27T04:00:00Z",
      selesai: "2026-12-27T06:00:00Z",
      nominal_dp: 100000,
      status: "PENDING_PAYMENT",
      kedaluwarsa_pada: "2026-12-27T04:30:00Z",
      alasan: null,
      diverifikasi_pada: null,
      dp_dikembalikan_pada: null,
      dibuat_pada: "2026-12-27T03:30:00Z",
      meja: { nomor: "A-01", area: "Aula" },
      items: [
        {
          nama_saat_pesan: "Nasi Ayam Pop",
          harga_saat_pesan: 25000,
          jumlah: 2,
        },
      ],
    });
    expect(hasil).not.toHaveProperty("no_wa");
    expect(hasil).not.toHaveProperty("terkunci_sampai");
  });
});

describe("ringkasanStatus", () => {
  it("memakai teks persis SPEK untuk menunggu verifikasi", () => {
    expect(ringkasanStatus("WAITING_CONFIRMATION")).toMatchObject({
      label: "Menunggu verifikasi",
      keterangan:
        "Pesanan Anda tercatat dan sedang menunggu verifikasi admin. Screenshot halaman ini beserta bukti transfer, lalu kirim ke WhatsApp admin.",
    });
    expect(ringkasanStatus("WAITING_CONFIRMATION").keterangan).not.toMatch(
      /berhasil/i,
    );
  });

  it("menyediakan ringkasan untuk semua status dan fallback", () => {
    for (const status of [
      "PENDING_PAYMENT",
      "CONFIRMED",
      "COMPLETED",
      "REJECTED",
      "CANCELLED",
      "EXPIRED",
    ]) {
      const hasil = ringkasanStatus(status);
      expect(hasil.label).not.toBe("");
      expect(hasil.judul).not.toBe("");
      expect(hasil.keterangan).not.toBe("");
    }
    expect(ringkasanStatus("TIDAK_DIKENAL").label).toBe("Status reservasi");
  });
});

describe("format tanggal dan waktu reservasi", () => {
  it("memformat tanggal panjang Bahasa Indonesia", () => {
    expect(formatTanggalPanjang("2026-12-27")).toBe("Minggu, 27 Desember 2026");
    expect(formatTanggalPanjang("bukan-tanggal")).toBe("bukan-tanggal");
  });

  it("menampilkan waktu dalam WIB dari instant UTC", () => {
    expect(tanggalReservasiJakarta("2026-12-26T17:30:00Z")).toBe("2026-12-27");
    expect(formatTanggalReservasi("2026-12-27T04:00:00Z")).toBe(
      "Minggu, 27 Desember 2026",
    );
    expect(formatJamReservasi("2026-12-27T04:00:00Z")).toBe("11.00 WIB");
    expect(formatTanggalWaktuJakarta("2026-12-27T04:00:00Z")).toBe(
      "Minggu, 27 Desember 2026, 11.00 WIB",
    );
    expect(formatJamReservasi("bukan-waktu")).toBe("-");
  });

  it("memformat rentang slot dengan durasi", () => {
    expect(formatSlot("11:00", 120)).toBe("11.00-13.00 WIB");
    expect(formatSlot("20:00:00", 120)).toBe("20.00-22.00 WIB");
  });
});

describe("formatHitungMundur", () => {
  it("membulatkan ke atas ke detik dan tidak pernah negatif", () => {
    expect(formatHitungMundur(0)).toBe("00:00:00");
    expect(formatHitungMundur(-5000)).toBe("00:00:00");
    expect(formatHitungMundur(59_001)).toBe("00:01:00");
    expect(formatHitungMundur(1_800_000)).toBe("00:30:00");
    expect(formatHitungMundur(3_661_000)).toBe("01:01:01");
  });
});

describe("pesanWhatsAppReservasi", () => {
  const ringkasan = {
    kode: "W88-20261227-ABCD",
    nama: "Siti",
    mulai: "2026-12-27T04:00:00Z",
    meja: { nomor: "A-01", area: "Aula" },
    nominal_dp: 100000,
  };

  it("memuat data reservasi untuk pengiriman bukti transfer", () => {
    expect(pesanWhatsAppReservasi(ringkasan, "bukti")).toBe(
      [
        "Halo admin, saya sudah transfer DP dan ingin mengirim bukti pembayaran.",
        "Kode: W88-20261227-ABCD",
        "Nama: Siti",
        "Tanggal: Minggu, 27 Desember 2026",
        "Jam: 11.00 WIB",
        "Meja: A-01 (Aula)",
        "Nominal DP: Rp 100.000",
      ].join("\n"),
    );
  });

  it("membedakan konteks kedaluwarsa dan pertanyaan umum", () => {
    expect(pesanWhatsAppReservasi(ringkasan, "kedaluwarsa")).toContain(
      "batas waktu pembayaran di halaman reservasi sudah habis",
    );
    expect(pesanWhatsAppReservasi(ringkasan)).toContain(
      "saya ingin bertanya tentang reservasi ini",
    );
  });

  it("menambahkan rincian, total, dan perkiraan sisa bayar bila ada pre-order", () => {
    expect(
      pesanWhatsAppReservasi(
        {
          ...ringkasan,
          items: [
            {
              nama_saat_pesan: "Nasi Ayam Pop",
              harga_saat_pesan: 25000,
              jumlah: 2,
            },
            {
              nama_saat_pesan: "Ayam Bakar",
              harga_saat_pesan: 30000,
              jumlah: 2,
            },
          ],
        },
        "bukti",
      ),
    ).toBe(
      [
        "Halo admin, saya sudah transfer DP dan ingin mengirim bukti pembayaran.",
        "Kode: W88-20261227-ABCD",
        "Nama: Siti",
        "Tanggal: Minggu, 27 Desember 2026",
        "Jam: 11.00 WIB",
        "Meja: A-01 (Aula)",
        "Nominal DP: Rp 100.000",
        "Pre-order:",
        "- Nasi Ayam Pop x2: Rp 50.000",
        "- Ayam Bakar x2: Rp 60.000",
        "Total pre-order: Rp 110.000",
        "Perkiraan sisa bayar: Rp 10.000",
      ].join("\n"),
    );
  });
});
