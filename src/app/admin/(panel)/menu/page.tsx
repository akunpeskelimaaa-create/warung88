import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PesanFlash } from "@/components/admin/pesan-flash";
import {
  KELAS_BADGE,
  KELAS_INPUT,
  KELAS_LABEL,
  KELAS_SEKUNDER,
  KELAS_UTAMA,
} from "@/components/admin/gaya";
import { TombolAksi } from "@/components/admin/tombol-aksi";
import {
  ubahAktifMenuAction,
  ubahTersediaMenuAction,
} from "@/app/admin/(panel)/pengelolaan-actions";
import { bolehKelola } from "@/lib/admin/izin";
import {
  ambilKategoriAdmin,
  ambilMenuAdmin,
  normalisasiFilterMenu,
  saringMenuAdmin,
  STATUS_FILTER_MENU,
  type StatusFilterMenu,
} from "@/lib/admin/pengelolaan";
import { wajibAktorAdmin } from "@/lib/admin/sesi";
import { formatHarga } from "@/lib/katalog/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kelola menu",
};

const LABEL_STATUS: Record<StatusFilterMenu, string> = {
  SEMUA: "Semua status",
  AKTIF: "Aktif",
  NONAKTIF: "Nonaktif",
  TERSEDIA: "Tersedia",
  HABIS: "Habis",
};

export default async function HalamanKelolaMenu({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    kategori?: string;
    status?: string;
    pesan?: string | string[];
  }>;
}) {
  const aktor = await wajibAktorAdmin();
  const params = await searchParams;
  const filter = normalisasiFilterMenu(params);
  const [daftar, kategori] = await Promise.all([
    ambilMenuAdmin(),
    ambilKategoriAdmin(),
  ]);
  const hasil = saringMenuAdmin(daftar, filter);
  const bolehUbah = bolehKelola(aktor, "kelola_menu");
  const bolehTandai = bolehKelola(aktor, "menu_tersedia");
  const adaFilter =
    filter.q.length > 0 ||
    filter.kategori !== "SEMUA" ||
    filter.status !== "SEMUA";
  const jumlahTersedia = daftar.filter((menu) => menu.tersedia).length;
  const jumlahHabis = daftar.length - jumlahTersedia;
  const jumlahNonaktif = daftar.filter((menu) => !menu.aktif).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-judul text-judul text-tinta">Kelola menu</h1>
          <p className="text-isi text-teks-redup">
            {bolehUbah
              ? "Tambah, ubah, dan atur ketersediaan menu Warung 88."
              : "Tandai menu habis atau tersedia. Perubahan lain hanya untuk pemilik."}
          </p>
        </div>
        {bolehUbah ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/menu/baru" className={KELAS_UTAMA}>
              Tambah menu
            </Link>
            <Link href="/admin/menu/kategori" className={KELAS_SEKUNDER}>
              Kelola kategori
            </Link>
          </div>
        ) : null}
      </header>

      <PesanFlash pesan={params.pesan} />

      <section
        aria-label="Ringkasan menu"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-[2px] border border-garis bg-putih p-4">
          <p className="text-mikro text-teks-redup">Total menu</p>
          <p className="font-judul text-judul-kecil font-bold text-tinta">
            {daftar.length}
          </p>
        </div>
        <div className="rounded-[2px] border border-garis bg-putih p-4">
          <p className="text-mikro text-teks-redup">Tersedia</p>
          <p className="font-judul text-judul-kecil font-bold text-rumput">
            {jumlahTersedia}
          </p>
        </div>
        <div className="rounded-[2px] border border-garis bg-putih p-4">
          <p className="text-mikro text-teks-redup">Habis</p>
          <p className="font-judul text-judul-kecil font-bold text-kayu">
            {jumlahHabis}
          </p>
        </div>
        <div className="rounded-[2px] border border-garis bg-putih p-4">
          <p className="text-mikro text-teks-redup">Nonaktif</p>
          <p className="font-judul text-judul-kecil font-bold text-teks-redup">
            {jumlahNonaktif}
          </p>
        </div>
      </section>

      <form
        method="get"
        action="/admin/menu"
        className="grid grid-cols-1 gap-3 rounded-[2px] border border-garis bg-putih p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
      >
        <div>
          <label htmlFor="menu-q" className={KELAS_LABEL}>
            Cari menu
          </label>
          <input
            id="menu-q"
            name="q"
            type="search"
            defaultValue={filter.q}
            maxLength={80}
            autoComplete="off"
            placeholder="Nama menu atau kategori"
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
        <div>
          <label htmlFor="menu-filter-kategori" className={KELAS_LABEL}>
            Kategori
          </label>
          <select
            id="menu-filter-kategori"
            name="kategori"
            defaultValue={filter.kategori}
            className={`${KELAS_INPUT} mt-1`}
          >
            <option value="SEMUA">Semua kategori</option>
            {kategori.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.nama}
                {item.aktif ? "" : " (nonaktif)"}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="menu-filter-status" className={KELAS_LABEL}>
            Status
          </label>
          <select
            id="menu-filter-status"
            name="status"
            defaultValue={filter.status}
            className={`${KELAS_INPUT} mt-1`}
          >
            {STATUS_FILTER_MENU.map((status) => (
              <option key={status} value={status}>
                {LABEL_STATUS[status]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1">
          <button type="submit" className={KELAS_UTAMA}>
            Terapkan
          </button>
          {adaFilter ? (
            <Link href="/admin/menu" className={KELAS_SEKUNDER}>
              Hapus filter
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="judul-hasil-menu" className="space-y-4">
        <h2
          id="judul-hasil-menu"
          className="font-judul text-judul-kecil text-tinta"
        >
          Hasil{" "}
          <span className="font-isi text-isi font-bold text-teks-redup">
            ({hasil.length})
          </span>
        </h2>

        {hasil.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            {daftar.length === 0
              ? "Belum ada menu."
              : "Tidak ada menu yang cocok dengan filter ini."}
          </p>
        ) : (
          <ul className="space-y-3">
            {hasil.map((menu) => (
              <li
                key={menu.id}
                className="rounded-[2px] border border-garis bg-putih p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    {menu.foto_url ? (
                      <Image
                        src={menu.foto_url}
                        alt={`Foto ${menu.nama}`}
                        width={64}
                        height={64}
                        className="h-16 w-16 shrink-0 rounded-[2px] border border-garis object-cover"
                      />
                    ) : null}
                    <div className="min-w-0 space-y-1">
                      <h3 className="break-words text-lead font-bold text-tinta">
                        {menu.nama}
                      </h3>
                      <p className="text-isi text-teks-redup">
                        {formatHarga(menu.harga, menu.satuan)} ·{" "}
                        {menu.kategori_nama}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span
                          className={`${KELAS_BADGE} ${
                            menu.aktif
                              ? "border-rumput text-rumput"
                              : "text-teks-redup"
                          }`}
                        >
                          {menu.aktif ? "Aktif" : "Nonaktif"}
                        </span>
                        <span
                          className={`${KELAS_BADGE} ${
                            menu.tersedia
                              ? "border-rumput text-rumput"
                              : "border-kayu text-kayu"
                          }`}
                        >
                          {menu.tersedia ? "Tersedia" : "Habis"}
                        </span>
                        {!menu.kategori_aktif ? (
                          <span
                            className={`${KELAS_BADGE} border-kayu text-kayu`}
                          >
                            Kategori nonaktif
                          </span>
                        ) : null}
                        <span className="text-mikro text-teks-redup">
                          Urutan {menu.urutan}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-start gap-2 lg:justify-end">
                    {bolehTandai && menu.aktif ? (
                      <TombolAksi
                        aksi={ubahTersediaMenuAction}
                        label={
                          menu.tersedia ? "Tandai habis" : "Tandai tersedia"
                        }
                        kolom={{
                          id: String(menu.id),
                          tersedia: menu.tersedia ? "0" : "1",
                        }}
                        varian={menu.tersedia ? "sekunder" : "utama"}
                      />
                    ) : null}
                    {bolehUbah ? (
                      <>
                        <Link
                          href={`/admin/menu/${menu.id}`}
                          className={KELAS_SEKUNDER}
                        >
                          Ubah
                        </Link>
                        <TombolAksi
                          aksi={ubahAktifMenuAction}
                          label={menu.aktif ? "Nonaktifkan" : "Aktifkan"}
                          kolom={{
                            id: String(menu.id),
                            aktif: menu.aktif ? "0" : "1",
                          }}
                          varian={menu.aktif ? "bahaya" : "utama"}
                        />
                      </>
                    ) : null}
                    {!menu.aktif ? (
                      <p className="w-full text-mikro text-teks-redup lg:text-right">
                        Menu nonaktif tidak tampil di publik.
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
