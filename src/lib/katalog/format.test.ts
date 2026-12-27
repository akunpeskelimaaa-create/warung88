import { describe, expect, it } from "vitest";
import {
  ambilHero,
  formatHarga,
  formatJam,
  formatRentangJam,
  formatRupiah,
  kelompokkanMenu,
  pilihMenuBeranda,
  ringkasKatalog,
  saringKatalog,
  tautanWhatsApp,
  urlAman,
  urlPenyimpananPublik,
  type KategoriMenu,
  type MenuPublik,
  type PengaturanPublik,
} from "./format";

const kategori: KategoriMenu[] = [
  { id: 2, nama: "Sayur", urutan: 2 },
  { id: 1, nama: "Ayam", urutan: 1 },
  { id: 3, nama: "Ketumbar", urutan: 3 },
  { id: 4, nama: "Ikan", urutan: 4 },
  { id: 5, nama: "Kosong", urutan: 5 },
];

const menu: MenuPublik[] = [
  {
    id: 1,
    kategoriId: 1,
    nama: "Ayam Pop",
    harga: 28000,
    satuan: "porsi",
    fotoPath: null,
    tersedia: true,
    urutan: 5,
  },
  {
    id: 2,
    kategoriId: 1,
    nama: "Ayam Bakar",
    harga: 30000,
    satuan: "porsi",
    fotoPath: "/images/ayam-bakar.jpeg",
    tersedia: false,
    urutan: 1,
  },
  {
    id: 3,
    kategoriId: 2,
    nama: "Pecal",
    harga: 18000,
    satuan: "porsi",
    fotoPath: null,
    tersedia: true,
    urutan: 1,
  },
  {
    id: 4,
    kategoriId: 3,
    nama: "Ayam Ras",
    harga: 26000,
    satuan: "porsi",
    fotoPath: null,
    tersedia: true,
    urutan: 1,
  },
  {
    id: 5,
    kategoriId: 4,
    nama: "Nila",
    harga: 11000,
    satuan: "ons",
    fotoPath: "/images/nila-db.jpeg",
    tersedia: true,
    urutan: 5,
  },
  {
    id: 6,
    kategoriId: 1,
    nama: "Ayam Ras",
    harga: 25000,
    satuan: "porsi",
    fotoPath: null,
    tersedia: true,
    urutan: 3,
  },
  {
    id: 7,
    kategoriId: 2,
    nama: "Gado-Gado",
    harga: 22000,
    satuan: "porsi",
    fotoPath: null,
    tersedia: true,
    urutan: 2,
  },
];

const katalog = kelompokkanMenu(kategori, menu);

describe("kelompokkanMenu", () => {
  it("mengurutkan kategori dan menu lalu membuang kategori kosong", () => {
    expect(katalog.map((kelompok) => kelompok.kategori.nama)).toEqual([
      "Ayam",
      "Sayur",
      "Ketumbar",
      "Ikan",
    ]);
    expect(katalog[0].item.map((item) => item.nama)).toEqual([
      "Ayam Bakar",
      "Ayam Ras",
      "Ayam Pop",
    ]);
    expect(katalog[1].item.map((item) => item.nama)).toEqual([
      "Pecal",
      "Gado-Gado",
    ]);
  });

  it("mempertahankan status ketersediaan", () => {
    expect(katalog[0].item[0].tersedia).toBe(false);
  });
});

describe("saringKatalog", () => {
  it("menyaring berdasarkan kategori", () => {
    const hasil = saringKatalog(katalog, { kategoriId: 2, kueri: "" });
    expect(hasil).toHaveLength(1);
    expect(hasil[0].kategori.nama).toBe("Sayur");
    expect(hasil[0].item).toHaveLength(2);
  });

  it("mencocokkan nama menu tanpa membedakan huruf besar", () => {
    const hasil = saringKatalog(katalog, {
      kategoriId: null,
      kueri: "  AYAM ",
    });
    expect(hasil.map((kelompok) => kelompok.kategori.nama)).toEqual([
      "Ayam",
      "Ketumbar",
    ]);
    expect(hasil[0].item.map((item) => item.nama)).toEqual([
      "Ayam Bakar",
      "Ayam Ras",
      "Ayam Pop",
    ]);
    expect(hasil[1].item.map((item) => item.nama)).toEqual(["Ayam Ras"]);
  });

  it("mencocokkan nama kategori dan menampilkan seluruh itemnya", () => {
    const hasil = saringKatalog(katalog, { kategoriId: null, kueri: "sayur" });
    expect(hasil).toHaveLength(1);
    expect(hasil[0].item.map((item) => item.nama)).toEqual([
      "Pecal",
      "Gado-Gado",
    ]);
  });

  it("mengembalikan daftar kosong bila tidak ada yang cocok", () => {
    expect(
      saringKatalog(katalog, { kategoriId: null, kueri: "tidak ada" }),
    ).toEqual([]);
  });
});

describe("ringkasKatalog", () => {
  it("menghitung menu dan kategori yang tampil", () => {
    expect(ringkasKatalog(katalog)).toEqual({ menu: 7, kategori: 4 });
  });
});

describe("pilihMenuBeranda", () => {
  it("memilih menu sesuai urutan dan membedakan Ayam Ras Ketumbar", () => {
    const hasil = pilihMenuBeranda(katalog);
    expect(hasil.map((item) => item.nama)).toEqual([
      "Ayam Pop",
      "Ayam Ras",
      "Nila",
      "Pecal",
    ]);
    expect(hasil[1].kategori).toBe("Ketumbar");
    expect(hasil[1].tampilkanKategori).toBe(true);
    expect(hasil[0].foto).toBe("/images/menu-nasi-ayam-pop.jpeg");
    expect(hasil[2].foto).toBe("/images/nila-db.jpeg");
  });

  it("melewati menu yang tidak ada tanpa error", () => {
    expect(pilihMenuBeranda([])).toEqual([]);
  });
});

describe("format harga dan jam", () => {
  it("memformat rupiah dan satuan ons", () => {
    expect(formatRupiah(17000)).toBe("Rp 17.000");
    expect(formatHarga(18000, "porsi")).toBe("Rp 18.000");
    expect(formatHarga(11000, "ons")).toBe("Rp 11.000/ons");
  });

  it("memformat jam dari kolom time", () => {
    expect(formatJam("11:00:00")).toBe("11.00");
    expect(formatRentangJam("11:00:00", "22:00:00")).toBe("11.00-22.00 WIB");
  });
});

describe("pengaturan publik", () => {
  const pengaturan: PengaturanPublik = {
    namaWarung: "Warung 88",
    alamat: "Binjai",
    jamBuka: "11:00:00",
    jamTutup: "22:00:00",
    waAdmin: "62812-6390-9900",
    kebijakanDp:
      "DP memotong tagihan makan Anda. Jika Anda membatalkan atau tidak datang, DP tidak dikembalikan.",
    qrisPath: null,
    namaPenerima: null,
    durasiMenit: 120,
    jedaMenit: 15,
    holdMenit: 30,
    minJamSebelum: 60,
    maksHari: 30,
    igUrl: "https://www.instagram.com/warung88_binjai/",
    gofoodUrl: null,
    mapsUrl: null,
    heroPath: null,
    modeDemo: true,
  };

  it("memakai foto hero bawaan bila hero_path kosong", () => {
    expect(ambilHero(pengaturan)).toBe("/images/area-outdoor.jpeg");
    expect(ambilHero({ ...pengaturan, heroPath: "/images/hero.jpg" })).toBe(
      "/images/hero.jpg",
    );
  });

  it("hanya menerima URL http atau https", () => {
    expect(urlAman("https://contoh.id/peta")).toBe("https://contoh.id/peta");
    expect(urlAman("javascript:alert(1)")).toBeNull();
    expect(urlAman("bukan url")).toBeNull();
    expect(urlAman(null)).toBeNull();
  });

  it("membuat tautan WhatsApp dari nomor admin", () => {
    expect(tautanWhatsApp(pengaturan.waAdmin)).toBe(
      "https://wa.me/6281263909900",
    );
    expect(tautanWhatsApp(pengaturan.waAdmin, "Halo Warung 88")).toBe(
      "https://wa.me/6281263909900?text=Halo%20Warung%2088",
    );
  });

  it("membentuk URL QRIS dari path bucket, URL penuh, atau path lokal", () => {
    expect(
      urlPenyimpananPublik("qris/warung.png", "https://proyek.supabase.co/"),
    ).toBe(
      "https://proyek.supabase.co/storage/v1/object/public/gambar/qris/warung.png",
    );
    expect(
      urlPenyimpananPublik(
        "/images/qris-contoh.svg",
        "https://proyek.supabase.co",
      ),
    ).toBe("/images/qris-contoh.svg");
    expect(
      urlPenyimpananPublik(
        "https://cdn.contoh.id/qris.png",
        "https://proyek.supabase.co",
      ),
    ).toBe("https://cdn.contoh.id/qris.png");
    expect(
      urlPenyimpananPublik("javascript:alert(1)", "https://proyek.supabase.co"),
    ).toBeNull();
    expect(urlPenyimpananPublik(null, "https://proyek.supabase.co")).toBeNull();
    expect(urlPenyimpananPublik("qris/warung.png", undefined)).toBeNull();
  });
});
