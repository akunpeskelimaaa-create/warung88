import { describe, expect, it } from "vitest";
import {
  formatJsonLog,
  hitungRentangTampilan,
  hitungTotalHalaman,
  labelAksiLog,
  labelEntitas,
  normalisasiFilterLog,
  rentangHalaman,
  SEMUA_ENTITAS,
  tautanHalamanLog,
} from "./aturan";

describe("filter log", () => {
  it("memakai bawaan semua entitas halaman 1", () => {
    expect(normalisasiFilterLog({})).toEqual({
      entitas: SEMUA_ENTITAS,
      halaman: 1,
    });
    expect(normalisasiFilterLog({ entitas: null, halaman: null })).toEqual({
      entitas: SEMUA_ENTITAS,
      halaman: 1,
    });
  });

  it("menerima entitas valid dan halaman positif", () => {
    expect(normalisasiFilterLog({ entitas: "menu", halaman: "2" })).toEqual({
      entitas: "menu",
      halaman: 2,
    });
    expect(
      normalisasiFilterLog({ entitas: "pengaturan", halaman: "1" }),
    ).toEqual({ entitas: "pengaturan", halaman: 1 });
  });

  it("mengembalikan bawaan untuk entitas atau halaman invalid", () => {
    for (const halaman of ["0", "-1", "2.5", "abc", ""]) {
      expect(normalisasiFilterLog({ entitas: "menu", halaman })).toEqual({
        entitas: "menu",
        halaman: 1,
      });
    }
    expect(
      normalisasiFilterLog({ entitas: "tidak_ada", halaman: "3" }),
    ).toEqual({ entitas: SEMUA_ENTITAS, halaman: 3 });
  });

  it("menghitung rentang 50 baris dan total halaman", () => {
    expect(rentangHalaman(1)).toEqual({ dari: 0, sampai: 49 });
    expect(rentangHalaman(3)).toEqual({ dari: 100, sampai: 149 });
    expect(hitungTotalHalaman(0)).toBe(1);
    expect(hitungTotalHalaman(50)).toBe(1);
    expect(hitungTotalHalaman(51)).toBe(2);
    expect(hitungTotalHalaman(100)).toBe(2);
  });

  it("menghitung rentang tampilan dan tautan halaman", () => {
    expect(hitungRentangTampilan(0, 1)).toEqual({ awal: 0, akhir: 0 });
    expect(hitungRentangTampilan(120, 2)).toEqual({ awal: 51, akhir: 100 });
    expect(tautanHalamanLog(SEMUA_ENTITAS, 1)).toBe("/admin/log");
    expect(tautanHalamanLog(SEMUA_ENTITAS, 2)).toBe("/admin/log?halaman=2");
    expect(tautanHalamanLog("menu", 1)).toBe("/admin/log?entitas=menu");
    expect(tautanHalamanLog("menu", 3)).toBe(
      "/admin/log?entitas=menu&halaman=3",
    );
  });
});

describe("label dan JSON log", () => {
  it("memberi label entitas dan aksi dengan fallback teks asli", () => {
    expect(labelEntitas("menu")).toBe("Menu");
    expect(labelEntitas("entitas_baru")).toBe("entitas_baru");
    expect(labelAksiLog("reservasi.konfirmasi")).toBe("Konfirmasi reservasi");
    expect(labelAksiLog("pengaturan.qris")).toBe("Ubah QRIS");
    expect(labelAksiLog("aksi.baru")).toBe("aksi.baru");
  });

  it("memformat JSON dengan aman dan menangani null serta nilai non-JSON", () => {
    expect(formatJsonLog(null)).toBeNull();
    expect(formatJsonLog(undefined)).toBeNull();
    expect(formatJsonLog({ status: "CONFIRMED" })).toBe(
      '{\n  "status": "CONFIRMED"\n}',
    );
    expect(formatJsonLog("<script>alert(1)</script>")).toBe(
      '"<script>alert(1)</script>"',
    );
    expect(formatJsonLog(12000)).toBe("12000");
    const melingkar: Record<string, unknown> = {};
    melingkar.diri = melingkar;
    expect(typeof formatJsonLog(melingkar)).toBe("string");
  });
});
