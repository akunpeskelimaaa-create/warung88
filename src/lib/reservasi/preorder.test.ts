import { describe, expect, it } from "vitest";
import type { KelompokMenu, MenuPublik } from "../katalog/format";
import {
  daftarMenuPreOrder,
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
  petakanItemPreOrder,
  ringkasPilihanPreOrder,
} from "./preorder";

function menu(ubah: Partial<MenuPublik> & Pick<MenuPublik, "id" | "nama">) {
  return {
    kategoriId: 1,
    harga: 15000,
    satuan: "porsi" as const,
    fotoPath: null,
    tersedia: true,
    urutan: 1,
    ...ubah,
  };
}

const katalog: KelompokMenu[] = [
  {
    kategori: { id: 1, nama: "Nasi", urutan: 1 },
    item: [
      menu({ id: 1, nama: "Nasi Ayam Pop", harga: 25000 }),
      menu({ id: 2, nama: "Nasi Putih", harga: 8000 }),
      menu({
        id: 3,
        nama: "Nasi Ayam Pop Habis",
        tersedia: false,
      }),
    ],
  },
  {
    kategori: { id: 2, nama: "Lauk", urutan: 2 },
    item: [
      menu({ id: 4, nama: "Ayam Bakar", harga: 30000 }),
      menu({ id: 5, nama: "Ikan Nila", satuan: "ons", harga: 12000 }),
    ],
  },
  {
    kategori: { id: 3, nama: "Kosong", urutan: 3 },
    item: [menu({ id: 6, nama: "Hanya Per Ons", satuan: "ons" })],
  },
];

describe("daftarMenuPreOrder", () => {
  it("hanya memuat menu porsi tersedia dan membuang kategori kosong", () => {
    const hasil = daftarMenuPreOrder(katalog);

    expect(hasil.map((kelompok) => kelompok.kategori.nama)).toEqual([
      "Nasi",
      "Lauk",
    ]);
    expect(hasil[0].item.map((item) => item.id)).toEqual([1, 2]);
    expect(hasil[1].item.map((item) => item.id)).toEqual([4]);
  });

  it("tidak mengubah katalog asal", () => {
    daftarMenuPreOrder(katalog);
    expect(katalog[0].item.map((item) => item.id)).toEqual([1, 2, 3]);
  });
});

describe("ringkasPilihanPreOrder", () => {
  it("menghitung item terpilih dan total berdasarkan harga katalog", () => {
    const hasil = ringkasPilihanPreOrder(katalog, { 1: 2, 4: 1, 5: 3 });

    expect(hasil).toEqual({
      item: [
        { menu_id: 1, nama: "Nasi Ayam Pop", harga: 25000, jumlah: 2 },
        { menu_id: 4, nama: "Ayam Bakar", harga: 30000, jumlah: 1 },
        { menu_id: 5, nama: "Ikan Nila", harga: 12000, jumlah: 3 },
      ],
      total: 116000,
    });
  });

  it("mengabaikan jumlah nol atau negatif dan pilihan tanpa menu", () => {
    expect(ringkasPilihanPreOrder(katalog, { 1: 0, 2: -1, 999: 4 })).toEqual({
      item: [],
      total: 0,
    });
  });
});

describe("hitungTotalPreOrder", () => {
  it("menjumlahkan harga snapshot dikali jumlah", () => {
    expect(
      hitungTotalPreOrder([
        {
          nama_saat_pesan: "Nasi Ayam Pop",
          harga_saat_pesan: 25000,
          jumlah: 2,
        },
        { nama_saat_pesan: "Ayam Bakar", harga_saat_pesan: 30000, jumlah: 1 },
      ]),
    ).toBe(80000);
    expect(hitungTotalPreOrder([])).toBe(0);
  });
});

describe("hitungPerkiraanSisaBayar", () => {
  it("mengurangi total pre-order dengan DP dan tidak pernah negatif", () => {
    expect(hitungPerkiraanSisaBayar(150000, 100000)).toBe(50000);
    expect(hitungPerkiraanSisaBayar(100000, 100000)).toBe(0);
    expect(hitungPerkiraanSisaBayar(40000, 100000)).toBe(0);
    expect(hitungPerkiraanSisaBayar(0, 100000)).toBe(0);
  });
});

describe("petakanItemPreOrder", () => {
  it("mengubah nilai numerik dan mengurutkan item berdasarkan nama", () => {
    expect(
      petakanItemPreOrder([
        { nama_saat_pesan: "Nasi Putih", harga_saat_pesan: "8000", jumlah: 2 },
        { nama_saat_pesan: "Ayam Bakar", harga_saat_pesan: 30000, jumlah: 1 },
      ]),
    ).toEqual([
      { nama_saat_pesan: "Ayam Bakar", harga_saat_pesan: 30000, jumlah: 1 },
      { nama_saat_pesan: "Nasi Putih", harga_saat_pesan: 8000, jumlah: 2 },
    ]);
    expect(petakanItemPreOrder(null)).toEqual([]);
    expect(petakanItemPreOrder(undefined)).toEqual([]);
  });
});
