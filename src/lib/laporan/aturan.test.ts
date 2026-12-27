import { describe, expect, it } from "vitest";
import {
  amanSelCsv,
  buatCsvLaporan,
  jamWib,
  normalisasiPeriodeLaporan,
  periodeBulanBerjalan,
  rentangWaktuLaporan,
  ringkasLaporan,
  tanggalWib,
  type BarisLaporan,
} from "./aturan";

const desember = new Date("2026-12-27T03:00:00Z");
const februariKabisat = new Date("2028-02-15T03:00:00Z");

function baris(
  ubah: Partial<BarisLaporan> & Pick<BarisLaporan, "id" | "status">,
): BarisLaporan {
  return {
    kode: `W88-${ubah.id}`,
    nama: "Tamu",
    no_wa: "6281234567890",
    jumlah_tamu: 2,
    catatan: null,
    mulai: "2026-12-10T10:00:00+07:00",
    nominal_dp: 100000,
    items: [],
    ...ubah,
  };
}

describe("periode laporan", () => {
  it("memakai bulan berjalan WIB sebagai bawaan", () => {
    expect(periodeBulanBerjalan(desember)).toEqual({
      mulai: "2026-12-01",
      sampai: "2026-12-31",
    });
    expect(periodeBulanBerjalan(februariKabisat)).toEqual({
      mulai: "2028-02-01",
      sampai: "2028-02-29",
    });
  });

  it("menerima periode valid dan memakai bawaan untuk input invalid atau terbalik", () => {
    expect(
      normalisasiPeriodeLaporan(
        { mulai: "2026-12-05", sampai: "2026-12-10" },
        desember,
      ),
    ).toEqual({ mulai: "2026-12-05", sampai: "2026-12-10" });

    expect(
      normalisasiPeriodeLaporan({ mulai: "2026-12-05" }, desember),
    ).toEqual({ mulai: "2026-12-05", sampai: "2026-12-31" });

    expect(
      normalisasiPeriodeLaporan(
        { mulai: "2026-02-30", sampai: "2026-12-10" },
        desember,
      ),
    ).toEqual({ mulai: "2026-12-01", sampai: "2026-12-31" });

    expect(
      normalisasiPeriodeLaporan(
        { mulai: "2026-12-10", sampai: "2026-12-05" },
        desember,
      ),
    ).toEqual({ mulai: "2026-12-01", sampai: "2026-12-31" });
  });

  it("menghitung batas waktu WIB inklusif sampai akhir hari", () => {
    expect(
      rentangWaktuLaporan({ mulai: "2026-12-01", sampai: "2026-12-31" }),
    ).toEqual({
      awal: "2026-12-01T00:00:00+07:00",
      akhir: "2027-01-01T00:00:00+07:00",
    });
  });

  it("mengonversi waktu ISO ke tanggal dan jam WIB", () => {
    expect(tanggalWib("2026-12-31T17:30:00+00:00")).toBe("2027-01-01");
    expect(jamWib("2026-12-31T17:30:00+00:00")).toBe("00:30");
    expect(tanggalWib("bukan tanggal")).toBe("");
    expect(jamWib("bukan tanggal")).toBe("");
  });
});

describe("ringkasan laporan", () => {
  it("menghitung reservasi, tamu, status, DP terkonfirmasi, pre-order, dan sisa bayar", () => {
    const daftar = [
      baris({
        id: 1,
        status: "CONFIRMED",
        nominal_dp: 100000,
        items: [
          {
            nama_saat_pesan: "Nasi Goreng",
            harga_saat_pesan: 40000,
            jumlah: 2,
          },
        ],
      }),
      baris({
        id: 2,
        status: "COMPLETED",
        nominal_dp: 50000,
        jumlah_tamu: 3,
        items: [
          {
            nama_saat_pesan: "Ayam Bakar",
            harga_saat_pesan: 150000,
            jumlah: 1,
          },
        ],
      }),
      baris({
        id: 3,
        status: "PENDING_PAYMENT",
        nominal_dp: 100000,
        items: [
          { nama_saat_pesan: "Es Teh", harga_saat_pesan: 5000, jumlah: 2 },
        ],
      }),
      baris({ id: 4, status: "REJECTED", nominal_dp: 100000 }),
    ];

    expect(ringkasLaporan(daftar)).toEqual({
      jumlahReservasi: 4,
      jumlahTamu: 9,
      perStatus: {
        PENDING_PAYMENT: 1,
        WAITING_CONFIRMATION: 0,
        CONFIRMED: 1,
        COMPLETED: 1,
        REJECTED: 1,
        CANCELLED: 0,
        EXPIRED: 0,
      },
      dpTerkonfirmasi: 150000,
      totalPreOrder: 240000,
      perkiraanSisaBayar: 100000,
    });
  });
});

describe("CSV laporan", () => {
  it("memberi prefix kutip pada sel yang berpotensi formula", () => {
    expect(amanSelCsv("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(amanSelCsv("+cmd")).toBe("'+cmd");
    expect(amanSelCsv("-2")).toBe("'-2");
    expect(amanSelCsv("@x")).toBe("'@x");
    expect(amanSelCsv("\tx")).toBe("'\tx");
    expect(amanSelCsv("\rx")).toBe("'\rx");
    expect(amanSelCsv("=1,2")).toBe("'=1,2");
    expect(amanSelCsv("biasa")).toBe("biasa");
    expect(amanSelCsv(12000)).toBe("12000");
    expect(amanSelCsv(null)).toBe("");
  });

  it("membuat CSV UTF-8 BOM, header, baris per reservasi, dan item pre-order", () => {
    const csv = buatCsvLaporan([
      baris({
        id: 1,
        kode: "W88-ABC123",
        nama: "=SUM(A1:A2)",
        no_wa: "6281234567890",
        jumlah_tamu: 4,
        mulai: "2026-12-10T17:30:00+07:00",
        status: "CONFIRMED",
        nominal_dp: 100000,
        catatan: 'Nasi "spesial", tanpa sambal',
        items: [
          {
            nama_saat_pesan: "Nasi Goreng",
            harga_saat_pesan: 40000,
            jumlah: 2,
          },
          { nama_saat_pesan: "+Ayam", harga_saat_pesan: 20000, jumlah: 1 },
        ],
      }),
      baris({
        id: 2,
        kode: "W88-DEF456",
        nama: "Tamu Biasa",
        status: "PENDING_PAYMENT",
      }),
    ]);

    expect(csv.startsWith("\uFEFFKode,Nama,No WhatsApp,")).toBe(true);
    const barisCsv = csv.slice(1).trimEnd().split("\r\n");
    expect(barisCsv).toHaveLength(3);
    expect(barisCsv[1]).toBe(
      [
        "W88-ABC123",
        "'=SUM(A1:A2)",
        "6281234567890",
        "4",
        "2026-12-10",
        "17:30",
        "CONFIRMED",
        "100000",
        "100000",
        "0",
        "Nasi Goreng x2; +Ayam x1",
        '"Nasi ""spesial"", tanpa sambal"',
      ].join(","),
    );
    expect(barisCsv[2]).toContain(
      "W88-DEF456,Tamu Biasa,6281234567890,2,2026-12-10,10:00,PENDING_PAYMENT,100000,0,0,,",
    );
  });
});
