import type { Metadata } from "next";
import Link from "next/link";
import { FormKategori } from "@/components/admin/form-menu";
import {
  KELAS_BADGE,
  KELAS_KARTU,
  KELAS_SEKUNDER,
} from "@/components/admin/gaya";
import { PesanFlash } from "@/components/admin/pesan-flash";
import { TombolAksi } from "@/components/admin/tombol-aksi";
import { ubahAktifKategoriAction } from "@/app/admin/(panel)/pengelolaan-actions";
import { ambilKategoriDenganJumlah } from "@/lib/admin/pengelolaan";
import { wajibPemilik } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kelola kategori",
};

export default async function HalamanKelolaKategori({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await wajibPemilik();
  const params = await searchParams;
  const daftar = await ambilKategoriDenganJumlah();

  return (
    <div className="space-y-6">
      <header className="flex flex-col items-start gap-3">
        <Link href="/admin/menu" className={KELAS_SEKUNDER}>
          Kembali ke menu
        </Link>
        <div className="space-y-1">
          <h1 className="font-judul text-judul text-tinta">Kelola kategori</h1>
          <p className="text-isi text-teks-redup">
            Urutan menentukan posisi kategori di halaman menu publik. Kategori
            nonaktif menyembunyikan semua menunya dari publik tanpa menghapus
            data.
          </p>
        </div>
      </header>

      <PesanFlash pesan={params.pesan} />

      <section className={KELAS_KARTU} aria-labelledby="judul-tambah-kategori">
        <h2
          id="judul-tambah-kategori"
          className="font-judul text-lead font-bold text-tinta"
        >
          Tambah kategori
        </h2>
        <div className="mt-4">
          <FormKategori />
        </div>
      </section>

      <section aria-labelledby="judul-daftar-kategori" className="space-y-4">
        <h2
          id="judul-daftar-kategori"
          className="font-judul text-judul-kecil text-tinta"
        >
          Daftar kategori{" "}
          <span className="font-isi text-isi font-bold text-teks-redup">
            ({daftar.length})
          </span>
        </h2>

        {daftar.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada kategori.
          </p>
        ) : (
          <ul className="space-y-3">
            {daftar.map((item) => (
              <li
                key={item.id}
                className="rounded-[2px] border border-garis bg-putih p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words text-lead font-bold text-tinta">
                      {item.nama}
                    </h3>
                    <p className="text-isi text-teks-redup">
                      Urutan {item.urutan} · {item.jumlah_menu} menu
                    </p>
                    <div className="pt-1">
                      <span
                        className={`${KELAS_BADGE} ${
                          item.aktif
                            ? "border-rumput text-rumput"
                            : "text-teks-redup"
                        }`}
                      >
                        {item.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  </div>
                  <TombolAksi
                    aksi={ubahAktifKategoriAction}
                    label={item.aktif ? "Nonaktifkan" : "Aktifkan"}
                    kolom={{
                      id: String(item.id),
                      aktif: item.aktif ? "0" : "1",
                    }}
                    varian={item.aktif ? "bahaya" : "utama"}
                  />
                </div>

                {!item.aktif ? (
                  <p className="mt-3 rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-mikro text-kayu">
                    Kategori nonaktif: {item.jumlah_menu} menu di dalamnya
                    tersembunyi dari halaman publik.
                  </p>
                ) : null}

                <details className="mt-4 border-t border-garis pt-3">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-isi font-bold text-kayu underline underline-offset-2">
                    Ubah nama dan urutan
                  </summary>
                  <div className="mt-3">
                    <FormKategori
                      awal={{
                        id: item.id,
                        nama: item.nama,
                        urutan: item.urutan,
                        aktif: item.aktif,
                      }}
                    />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
