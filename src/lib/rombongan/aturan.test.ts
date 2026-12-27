import { describe, expect, it } from "vitest";
import {
  daftarSlotRombongan,
  MAKS_CATATAN,
  MAKS_TAMU,
  normalisasiHalamanRombongan,
  PESAN_TANGGAL_TUTUP,
  rentangHalamanRombongan,
  rentangTanggalRombongan,
  totalHalamanRombongan,
  validasiPermintaanRombongan,
  type BatasRombongan,
} from "./aturan";

const pengaturan: BatasRombongan = {
  jamBuka: "11:00",
  jamTutup: "22:00",
  maksHari: 30,
};

const sekarang = new Date("2026-12-27T03:00:00Z");

const inputValid = {
  nama: "Rombongan Keluarga",
  no_wa: "0812-3456-7890",
  tanggal: "2026-12-28",
  jam: "11:00",
  jumlah_tamu: "20",
  catatan: " Meja depan ",
};

describe("aturan permintaan rombongan", () => {
  it("menerima input valid, menormalkan WA, dan merapikan catatan", () => {
    const hasil = validasiPermintaanRombongan(inputValid, pengaturan, {
      sekarang,
      tanggalTutup: false,
    });

    expect(hasil).toEqual({
      ok: true,
      data: {
        nama: "Rombongan Keluarga",
        no_wa: "6281234567890",
        tanggal: "2026-12-28",
        jam: "11:00",
        jumlah_tamu: 20,
        catatan: "Meja depan",
      },
    });
  });

  it("mengubah catatan kosong menjadi null", () => {
    const hasil = validasiPermintaanRombongan(
      { ...inputValid, catatan: "   " },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(hasil.ok && hasil.data.catatan).toBeNull();
  });

  it("menolak nama dan nomor WhatsApp tidak valid", () => {
    const nama = validasiPermintaanRombongan(
      { ...inputValid, nama: "A" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(nama).toEqual({ ok: false, pesan: "Nama minimal 2 karakter." });

    const wa = validasiPermintaanRombongan(
      { ...inputValid, no_wa: "12345" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(wa.ok).toBe(false);
  });

  it("menolak tanggal tidak valid, lampau, dan di luar batas", () => {
    const kalender = validasiPermintaanRombongan(
      { ...inputValid, tanggal: "2026-02-30" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(kalender).toEqual({ ok: false, pesan: "Tanggal tidak valid." });

    const lampau = validasiPermintaanRombongan(
      { ...inputValid, tanggal: "2026-12-26" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(lampau.ok).toBe(false);

    const batas = validasiPermintaanRombongan(
      { ...inputValid, tanggal: "2027-01-26" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(batas.ok).toBe(true);

    const lewat = validasiPermintaanRombongan(
      { ...inputValid, tanggal: "2027-01-27" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(lewat.ok).toBe(false);
  });

  it("menolak tanggal tutup", () => {
    const hasil = validasiPermintaanRombongan(inputValid, pengaturan, {
      sekarang,
      tanggalTutup: true,
    });
    expect(hasil).toEqual({ ok: false, pesan: PESAN_TANGGAL_TUTUP });
  });

  it("hanya menerima slot 30 menit di dalam jam buka-tutup", () => {
    const slot = daftarSlotRombongan(pengaturan);
    expect(slot[0]).toBe("11:00");
    expect(slot[slot.length - 1]).toBe("21:30");

    for (const jam of ["10:30", "11:15", "22:00"]) {
      const hasil = validasiPermintaanRombongan(
        { ...inputValid, jam },
        pengaturan,
        { sekarang, tanggalTutup: false },
      );
      expect(hasil.ok).toBe(false);
    }

    const terakhir = validasiPermintaanRombongan(
      { ...inputValid, jam: "21:30" },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(terakhir.ok).toBe(true);
  });

  it("menolak jumlah tamu di luar batas dan catatan kepanjangan", () => {
    for (const jumlah_tamu of ["0", "501", "1.5", "abc", ""]) {
      const hasil = validasiPermintaanRombongan(
        { ...inputValid, jumlah_tamu },
        pengaturan,
        { sekarang, tanggalTutup: false },
      );
      expect(hasil.ok).toBe(false);
    }

    const batasAtas = validasiPermintaanRombongan(
      { ...inputValid, jumlah_tamu: String(MAKS_TAMU) },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(batasAtas.ok).toBe(true);

    const catatan = validasiPermintaanRombongan(
      { ...inputValid, catatan: "a".repeat(MAKS_CATATAN + 1) },
      pengaturan,
      { sekarang, tanggalTutup: false },
    );
    expect(catatan.ok).toBe(false);
  });

  it("menghitung rentang tanggal dari hari ini WIB", () => {
    expect(rentangTanggalRombongan(pengaturan, sekarang)).toEqual({
      min: "2026-12-27",
      maks: "2027-01-26",
    });
  });
});

describe("halaman daftar rombongan", () => {
  it("menormalkan halaman dan menghitung rentang serta total halaman", () => {
    expect(normalisasiHalamanRombongan(undefined)).toBe(1);
    expect(normalisasiHalamanRombongan("0")).toBe(1);
    expect(normalisasiHalamanRombongan("-2")).toBe(1);
    expect(normalisasiHalamanRombongan("abc")).toBe(1);
    expect(normalisasiHalamanRombongan("3")).toBe(3);
    expect(rentangHalamanRombongan(2)).toEqual({ dari: 50, sampai: 99 });
    expect(totalHalamanRombongan(0)).toBe(1);
    expect(totalHalamanRombongan(50)).toBe(1);
    expect(totalHalamanRombongan(51)).toBe(2);
    expect(totalHalamanRombongan(101)).toBe(3);
  });
});
