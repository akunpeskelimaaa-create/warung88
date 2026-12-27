import { describe, expect, it } from "vitest";
import { GalatApi } from "@/lib/http";
import type { AktorAdmin } from "./izin";
import {
  normalisasiFilterMenu,
  pastikanBoleh,
  petakanGalatRpc,
  saringMenuAdmin,
  STATUS_FILTER_MENU,
  type MenuAdmin,
} from "./pengelolaan";

const pemilik: AktorAdmin = {
  id: "11111111-1111-4111-8111-111111111111",
  nama: "Pemilik Uji",
  peran: "pemilik",
};
const kasir: AktorAdmin = {
  id: "22222222-2222-4222-8222-222222222222",
  nama: "Kasir Uji",
  peran: "kasir",
};

const daftarMenu: MenuAdmin[] = [
  {
    id: 1,
    kategori_id: 10,
    kategori_nama: "Makanan",
    kategori_aktif: true,
    nama: "Nasi Goreng",
    harga: 15000,
    satuan: "porsi",
    foto_path: null,
    foto_url: null,
    tersedia: true,
    aktif: true,
    urutan: 1,
  },
  {
    id: 2,
    kategori_id: 10,
    kategori_nama: "Makanan",
    kategori_aktif: true,
    nama: "Ayam Bakar",
    harga: 25000,
    satuan: "porsi",
    foto_path: null,
    foto_url: null,
    tersedia: false,
    aktif: true,
    urutan: 2,
  },
  {
    id: 3,
    kategori_id: 20,
    kategori_nama: "Minuman",
    kategori_aktif: false,
    nama: "Es Teh",
    harga: 5000,
    satuan: "porsi",
    foto_path: null,
    foto_url: null,
    tersedia: true,
    aktif: false,
    urutan: 1,
  },
];

describe("filter menu admin", () => {
  it("menormalkan query dan fallback ke nilai aman", () => {
    expect(normalisasiFilterMenu({})).toEqual({
      q: "",
      kategori: "SEMUA",
      status: "SEMUA",
    });
    expect(
      normalisasiFilterMenu({
        q: "  nasi  ",
        kategori: " 10 ",
        status: "HABIS",
      }),
    ).toEqual({ q: "nasi", kategori: "10", status: "HABIS" });
    expect(
      normalisasiFilterMenu({
        q: "x".repeat(81),
        kategori: "abc",
        status: "LAIN",
      }),
    ).toEqual({ q: "", kategori: "SEMUA", status: "SEMUA" });
    expect(STATUS_FILTER_MENU).toEqual([
      "SEMUA",
      "AKTIF",
      "NONAKTIF",
      "TERSEDIA",
      "HABIS",
    ]);
  });

  it("menyaring berdasarkan kategori, status, dan kata kunci", () => {
    const semua = { q: "", kategori: "SEMUA", status: "SEMUA" } as const;
    expect(saringMenuAdmin(daftarMenu, semua)).toHaveLength(3);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, kategori: "10" }).map(
        (m) => m.id,
      ),
    ).toEqual([1, 2]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, status: "AKTIF" }).map(
        (m) => m.id,
      ),
    ).toEqual([1, 2]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, status: "NONAKTIF" }).map(
        (m) => m.id,
      ),
    ).toEqual([3]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, status: "TERSEDIA" }).map(
        (m) => m.id,
      ),
    ).toEqual([1, 3]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, status: "HABIS" }).map(
        (m) => m.id,
      ),
    ).toEqual([2]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, q: "AYAM" }).map((m) => m.id),
    ).toEqual([2]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, q: "minuman" }).map((m) => m.id),
    ).toEqual([3]);
    expect(
      saringMenuAdmin(daftarMenu, { ...semua, kategori: "10", q: "es" }),
    ).toEqual([]);
  });
});

describe("pemetaan galat RPC", () => {
  it("memetakan kode error ke status HTTP dan pesan yang sesuai", () => {
    const kasus: Array<[string, number, string, string]> = [
      [
        "TIDAK_TERAUTENTIKASI",
        401,
        "TIDAK_TERAUTENTIKASI",
        "Sesi admin tidak ditemukan. Silakan masuk lagi.",
      ],
      ["AKSES_DITOLAK", 403, "AKSES_DITOLAK", "Detail uji."],
      ["VALIDASI", 422, "VALIDASI", "Detail uji."],
      ["DUPLIKAT", 409, "DUPLIKAT", "Detail uji."],
      ["TIDAK_DITEMUKAN", 404, "TIDAK_DITEMUKAN", "Detail uji."],
      ["KATEGORI_NONAKTIF", 409, "KATEGORI_NONAKTIF", "Detail uji."],
      ["MENU_NONAKTIF", 409, "MENU_NONAKTIF", "Detail uji."],
      ["TANGGAL_LEWAT", 422, "TANGGAL_LEWAT", "Detail uji."],
      ["KONFIRMASI_DIPERLUKAN", 409, "KONFIRMASI_DIPERLUKAN", "Detail uji."],
      ["QRIS_WAJIB", 409, "QRIS_WAJIB", "Detail uji."],
      [
        "PEMBAYARAN_BELUM_LENGKAP",
        409,
        "PEMBAYARAN_BELUM_LENGKAP",
        "Detail uji.",
      ],
    ];
    for (const [kode, status, kodeApi, pesan] of kasus) {
      const galat = petakanGalatRpc({ message: kode, details: "Detail uji." });
      expect(galat).toBeInstanceOf(GalatApi);
      expect(galat).toMatchObject({
        status,
        kode: kodeApi,
        message: pesan,
      });
    }
    const tanpaDetail = petakanGalatRpc({ message: "DUPLIKAT", details: "  " });
    expect(tanpaDetail).toBeInstanceOf(GalatApi);
    expect((tanpaDetail as GalatApi).status).toBe(409);
    expect((tanpaDetail as GalatApi).message).toBe("Data sudah dipakai.");
    expect((petakanGalatRpc({ message: "LAIN" }) as Error).message).toBe(
      "RPC gagal: LAIN",
    );
  });
});

describe("otorisasi pengelolaan", () => {
  it("menolak aktor kosong dan peran yang tidak berhak", () => {
    expect(() => pastikanBoleh(null, "kelola_menu")).toThrowError(GalatApi);
    try {
      pastikanBoleh(null, "kelola_menu");
    } catch (galat) {
      expect(galat).toMatchObject({
        status: 401,
        kode: "TIDAK_TERAUTENTIKASI",
      });
    }
    try {
      pastikanBoleh(kasir, "kelola_menu");
    } catch (galat) {
      expect(galat).toMatchObject({ status: 403, kode: "AKSES_DITOLAK" });
    }
    expect(pastikanBoleh(kasir, "menu_tersedia")).toBe(kasir);
    expect(pastikanBoleh(pemilik, "kelola_pengaturan")).toBe(pemilik);
  });
});
