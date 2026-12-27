import { describe, expect, it } from "vitest";
import {
  buatWaktuJakarta,
  daftarSlot,
  normalisasiNoWa,
  nilaiAwalReservasi,
  rentangBentrok,
  rentangTanggal,
  statusMeja,
  tanggalJakarta,
  validasiWaktu,
  type PengaturanWaktu,
} from "./aturan";

function wib(jam: string) {
  return new Date(`2026-12-27T${jam}:00+07:00`);
}

describe("rentangBentrok", () => {
  it("menganggap mulai tepat di batas 20.15 tidak bentrok", () => {
    const ada = { mulai: wib("18:00"), terkunciSampai: wib("20:15") };
    const baru = { mulai: wib("20:15"), terkunciSampai: wib("22:30") };

    expect(rentangBentrok(baru, ada)).toBe(false);
  });

  it("menganggap mulai 20.00 bentrok dengan reservasi yang mengunci sampai 20.15", () => {
    const ada = { mulai: wib("18:00"), terkunciSampai: wib("20:15") };
    const baru = { mulai: wib("20:00"), terkunciSampai: wib("22:15") };

    expect(rentangBentrok(baru, ada)).toBe(true);
  });
});

describe("waktu Asia/Jakarta", () => {
  it("mengubah instant UTC menjadi tanggal Jakarta", () => {
    expect(tanggalJakarta(new Date("2026-12-26T17:30:00Z"))).toBe("2026-12-27");
  });

  it("mengubah jam Jakarta menjadi instant UTC yang benar", () => {
    expect(buatWaktuJakarta("2026-12-27", "11:00").toISOString()).toBe(
      "2026-12-27T04:00:00.000Z",
    );
  });
});

const pengaturan: PengaturanWaktu = {
  jamBuka: "11:00:00",
  jamTutup: "22:00:00",
  durasiMenit: 120,
  jedaMenit: 15,
  holdMenit: 30,
  minJamSebelum: 60,
  maksHari: 30,
};

const sekarang = new Date("2026-12-26T03:00:00Z");

describe("validasiWaktu", () => {
  it("menerima 11.00 dan 20.00 serta menolak jam di luar slot", () => {
    const tanggal = "2026-12-27";
    const opsi = { sekarang };

    expect(validasiWaktu({ tanggal, jam: "11:00" }, pengaturan, opsi).ok).toBe(
      true,
    );
    expect(validasiWaktu({ tanggal, jam: "20:00" }, pengaturan, opsi).ok).toBe(
      true,
    );
    expect(validasiWaktu({ tanggal, jam: "10:30" }, pengaturan, opsi).ok).toBe(
      false,
    );
    expect(validasiWaktu({ tanggal, jam: "11:15" }, pengaturan, opsi).ok).toBe(
      false,
    );
    expect(validasiWaktu({ tanggal, jam: "20:15" }, pengaturan, opsi).ok).toBe(
      false,
    );
    expect(validasiWaktu({ tanggal, jam: "20:30" }, pengaturan, opsi).ok).toBe(
      false,
    );
  });

  it("menolak tanggal tutup", () => {
    const hasil = validasiWaktu(
      { tanggal: "2026-12-27", jam: "11:00" },
      pengaturan,
      { sekarang, tanggalTutup: true },
    );

    expect(hasil).toEqual({ ok: false, pesan: "tanggal tutup" });
  });

  it("menolak waktu lampau, kurang dari 60 menit, dan lebih dari 30 hari", () => {
    const opsi = { sekarang };

    expect(
      validasiWaktu({ tanggal: "2026-12-25", jam: "11:00" }, pengaturan, opsi)
        .ok,
    ).toBe(false);
    expect(
      validasiWaktu({ tanggal: "2026-12-26", jam: "11:00" }, pengaturan, {
        sekarang: new Date("2026-12-26T03:01:00Z"),
      }).ok,
    ).toBe(false);
    expect(
      validasiWaktu({ tanggal: "2027-01-25", jam: "11:00" }, pengaturan, opsi)
        .ok,
    ).toBe(true);
    expect(
      validasiWaktu({ tanggal: "2027-01-26", jam: "11:00" }, pengaturan, opsi)
        .ok,
    ).toBe(false);
  });
});

describe("daftarSlot dan tanggal awal", () => {
  it("membuat slot per 30 menit sampai durasi muat sebelum jam tutup", () => {
    const slots = daftarSlot(pengaturan);
    expect(slots).toHaveLength(19);
    expect(slots[0]).toBe("11:00");
    expect(slots.at(-1)).toBe("20:00");
    expect(slots).not.toContain("20:30");
    expect(daftarSlot({ ...pengaturan, durasiMenit: 0 })).toEqual([]);
  });

  it("membatasi tanggal dari hari ini sampai maksHari", () => {
    expect(rentangTanggal({ maksHari: 30 }, sekarang)).toEqual({
      min: "2026-12-26",
      maks: "2027-01-25",
    });
  });

  it("memilih slot valid paling awal pada hari ini atau hari berikutnya", () => {
    expect(
      nilaiAwalReservasi(pengaturan, new Date("2026-12-26T01:00:00Z")),
    ).toEqual({ tanggal: "2026-12-26", jam: "11:00" });
    expect(
      nilaiAwalReservasi(pengaturan, new Date("2026-12-26T10:30:00Z")),
    ).toEqual({ tanggal: "2026-12-26", jam: "18:30" });
    expect(
      nilaiAwalReservasi(pengaturan, new Date("2026-12-26T14:30:00Z")),
    ).toEqual({ tanggal: "2026-12-27", jam: "11:00" });
    expect(
      nilaiAwalReservasi(
        { ...pengaturan, maksHari: 0 },
        new Date("2026-12-26T14:30:00Z"),
      ),
    ).toBeNull();
  });
});

describe("normalisasiNoWa", () => {
  it("mengubah 08xx menjadi 628xx dan menolak nomor tidak valid", () => {
    expect(normalisasiNoWa("0812-3456-7890")).toBe("6281234567890");
    expect(normalisasiNoWa("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalisasiNoWa("81234567890")).toBe("6281234567890");
    expect(normalisasiNoWa("12345")).toBeNull();
  });
});

describe("statusMeja", () => {
  it("mendahulukan terlalu_kecil lalu terisi atau kosong", () => {
    expect(statusMeja(2, 3, true)).toBe("terlalu_kecil");
    expect(statusMeja(4, 2, true)).toBe("terisi");
    expect(statusMeja(4, 2, false)).toBe("kosong");
  });
});
