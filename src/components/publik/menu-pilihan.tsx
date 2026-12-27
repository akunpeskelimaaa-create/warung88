import Image from "next/image";
import Link from "next/link";
import { formatHarga, type MenuBeranda } from "@/lib/katalog/format";

export function MenuPilihan({ menu }: { menu: MenuBeranda[] }) {
  if (menu.length === 0) return null;

  const [utama, ...lainnya] = menu;

  return (
    <section
      id="menu-pilihan"
      className="bg-kertas"
      aria-labelledby="judul-menu-pilihan"
    >
      <div className="muncul-bagian mx-auto max-w-[75rem] px-4 py-12 sm:px-6 lg:px-10 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="judul-menu-pilihan"
              className="font-judul text-judul font-bold text-tinta lg:text-judul-besar"
            >
              Menu pilihan
            </h2>
            <p className="mt-2 max-w-xl text-isi text-teks-redup">
              Beberapa hidangan dari menu Warung 88.
            </p>
          </div>
          <Link
            href="/menu"
            className="inline-flex min-h-11 items-center text-isi font-medium text-tinta underline decoration-garis-kontrol underline-offset-4 transition-colors hover:text-kayu hover:decoration-kayu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Lihat semua menu
          </Link>
        </div>

        <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-12 lg:gap-12">
          <article className="lg:col-span-7">
            <div className="relative aspect-[4/5] overflow-hidden bg-putih">
              <Image
                src={utama.foto}
                alt={utama.alt}
                fill
                sizes="(min-width: 1024px) 58vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-judul text-judul-kecil font-bold text-tinta">
                  {utama.nama}
                </h3>
                {utama.tampilkanKategori && (
                  <p className="mt-1 text-mikro text-teks-redup">
                    {utama.kategori}
                  </p>
                )}
              </div>
              <p className="shrink-0 text-isi font-medium text-kayu tabular-nums">
                {formatHarga(utama.harga, utama.satuan)}
              </p>
            </div>
            {!utama.tersedia && (
              <p className="mt-2 inline-flex border border-kayu px-2 py-0.5 text-mikro font-medium text-kayu">
                Habis
              </p>
            )}
          </article>

          {lainnya.length > 0 && (
            <div className="flex flex-col divide-y divide-garis border-y border-garis lg:col-span-5">
              {lainnya.map((item) => (
                <article
                  key={item.id}
                  className="flex items-center gap-4 py-4 first:pt-0 last:pb-0 lg:py-5"
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden bg-putih sm:h-28 sm:w-28 lg:h-32 lg:w-32">
                    <Image
                      src={item.foto}
                      alt={item.alt}
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-judul text-lead font-bold text-tinta lg:text-judul-kecil">
                      {item.nama}
                    </h3>
                    {item.tampilkanKategori && (
                      <p className="mt-1 text-mikro text-teks-redup">
                        {item.kategori}
                      </p>
                    )}
                    <p className="mt-1 text-isi font-medium text-kayu tabular-nums">
                      {formatHarga(item.harga, item.satuan)}
                    </p>
                    {!item.tersedia && (
                      <p className="mt-2 inline-flex border border-kayu px-2 py-0.5 text-mikro font-medium text-kayu">
                        Habis
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
