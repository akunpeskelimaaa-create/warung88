export type SatuanMenu = "porsi" | "ons";

export type KategoriMenu = {
  id: number;
  nama: string;
  urutan: number;
};

export type MenuPublik = {
  id: number;
  kategoriId: number;
  nama: string;
  harga: number;
  satuan: SatuanMenu;
  fotoPath: string | null;
  tersedia: boolean;
  urutan: number;
};

export type KelompokMenu = {
  kategori: KategoriMenu;
  item: MenuPublik[];
};

export type PengaturanPublik = {
  namaWarung: string;
  alamat: string;
  jamBuka: string;
  jamTutup: string;
  waAdmin: string;
  kebijakanDp: string;
  qrisPath: string | null;
  namaPenerima: string | null;
  durasiMenit: number;
  jedaMenit: number;
  holdMenit: number;
  minJamSebelum: number;
  maksHari: number;
  igUrl: string | null;
  gofoodUrl: string | null;
  mapsUrl: string | null;
  heroPath: string | null;
  modeDemo: boolean;
};

export type PilihanMenuBeranda = {
  kunci: string;
  nama: string;
  kategori?: string;
  tampilkanKategori?: boolean;
  fotoFallback: string;
  alt: string;
};

export type MenuBeranda = MenuPublik & {
  kategori: string;
  tampilkanKategori: boolean;
  foto: string;
  alt: string;
};

export type RingkasanKatalog = {
  menu: number;
  kategori: number;
};

export type FilterKatalog = {
  kategoriId: number | null;
  kueri: string;
};

export const PILIHAN_MENU_BERANDA: readonly PilihanMenuBeranda[] = [
  {
    kunci: "ayam-pop",
    nama: "Ayam Pop",
    fotoFallback: "/images/menu-nasi-ayam-pop.jpeg",
    alt: "Nasi ayam pop dengan lalapan, kerupuk, dan sambal",
  },
  {
    kunci: "ayam-ras-ketumbar",
    nama: "Ayam Ras",
    kategori: "Ketumbar",
    tampilkanKategori: true,
    fotoFallback: "/images/menu-ayam-ketumbar.jpeg",
    alt: "Ayam ras ketumbar dengan lalapan dan sambal",
  },
  {
    kunci: "nila",
    nama: "Nila",
    fotoFallback: "/images/menu-nila-bakar.jpeg",
    alt: "Ikan nila bakar dengan lalapan dan sambal",
  },
  {
    kunci: "pecal",
    nama: "Pecal",
    fotoFallback: "/images/menu-pecal.jpeg",
    alt: "Pecal dengan kuah kacang dan kerupuk merah di atas daun pisang",
  },
];

export function kelompokkanMenu(
  kategori: KategoriMenu[],
  menu: MenuPublik[],
): KelompokMenu[] {
  const urutKategori = [...kategori].sort(
    (a, b) => a.urutan - b.urutan || a.id - b.id,
  );
  const urutMenu = [...menu].sort((a, b) => a.urutan - b.urutan || a.id - b.id);

  return urutKategori
    .map((itemKategori) => ({
      kategori: itemKategori,
      item: urutMenu.filter(
        (itemMenu) => itemMenu.kategoriId === itemKategori.id,
      ),
    }))
    .filter((kelompok) => kelompok.item.length > 0);
}

export function saringKatalog(
  katalog: KelompokMenu[],
  filter: FilterKatalog,
): KelompokMenu[] {
  const kueri = filter.kueri.trim().toLocaleLowerCase("id-ID");

  return katalog
    .filter(
      (kelompok) =>
        filter.kategoriId === null ||
        kelompok.kategori.id === filter.kategoriId,
    )
    .map((kelompok) => {
      if (!kueri) return kelompok;

      const kategoriCocok = kelompok.kategori.nama
        .toLocaleLowerCase("id-ID")
        .includes(kueri);
      if (kategoriCocok) return kelompok;

      return {
        ...kelompok,
        item: kelompok.item.filter((item) =>
          item.nama.toLocaleLowerCase("id-ID").includes(kueri),
        ),
      };
    })
    .filter((kelompok) => kelompok.item.length > 0);
}

export function ringkasKatalog(katalog: KelompokMenu[]): RingkasanKatalog {
  return {
    menu: katalog.reduce(
      (jumlah, kelompok) => jumlah + kelompok.item.length,
      0,
    ),
    kategori: katalog.length,
  };
}

export function pilihMenuBeranda(katalog: KelompokMenu[]): MenuBeranda[] {
  const semua = katalog.flatMap((kelompok) =>
    kelompok.item.map((item) => ({
      ...item,
      kategori: kelompok.kategori.nama,
    })),
  );

  return PILIHAN_MENU_BERANDA.flatMap((pilihan) => {
    const item = semua.find(
      (menu) =>
        menu.nama === pilihan.nama &&
        (!pilihan.kategori || menu.kategori === pilihan.kategori),
    );
    if (!item) return [];

    return [
      {
        ...item,
        tampilkanKategori: pilihan.tampilkanKategori ?? false,
        foto: item.fotoPath?.trim() || pilihan.fotoFallback,
        alt: pilihan.alt,
      },
    ];
  });
}

export function formatRupiah(nilai: number): string {
  return `Rp ${nilai.toLocaleString("id-ID")}`;
}

export function formatHarga(harga: number, satuan: SatuanMenu): string {
  return `${formatRupiah(harga)}${satuan === "ons" ? "/ons" : ""}`;
}

export function formatJam(jam: string): string {
  const bagian = jam.split(":");
  if (bagian.length < 2) return jam;
  return `${bagian[0]}.${bagian[1]}`;
}

export function formatRentangJam(buka: string, tutup: string): string {
  return `${formatJam(buka)}-${formatJam(tutup)} WIB`;
}

export function ambilHero(pengaturan: PengaturanPublik): string {
  return pengaturan.heroPath?.trim() || "/images/area-outdoor.jpeg";
}

export function urlAman(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const hasil = new URL(url);
    if (hasil.protocol !== "https:" && hasil.protocol !== "http:") return null;
    return hasil.toString();
  } catch {
    return null;
  }
}

export function tautanWhatsApp(waAdmin: string, pesan?: string): string {
  const nomor = waAdmin.replace(/\D/g, "");
  const dasar = `https://wa.me/${nomor}`;
  if (!pesan) return dasar;
  return `${dasar}?text=${encodeURIComponent(pesan)}`;
}

export function urlPenyimpananPublik(
  path: string | null | undefined,
  supabaseUrl: string | undefined,
): string | null {
  const bersih = path?.trim();
  if (!bersih) return null;
  if (bersih.startsWith("/")) return bersih;
  if (/^[a-z][a-z0-9+.-]*:/i.test(bersih)) return urlAman(bersih);
  if (!supabaseUrl) return null;
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/gambar/${bersih.replace(/^\/+/, "")}`;
}
