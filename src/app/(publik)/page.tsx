import Image from "next/image";
import Link from "next/link";
import { MenuPilihan } from "@/components/publik/menu-pilihan";
import {
  ambilHero,
  formatRentangJam,
  pilihMenuBeranda,
  tautanWhatsApp,
} from "@/lib/katalog/format";
import { ambilKatalog, ambilPengaturan } from "@/lib/katalog/layanan";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [pengaturan, katalog] = await Promise.all([
    ambilPengaturan(),
    ambilKatalog(),
  ]);
  const hero = ambilHero(pengaturan);
  const heroBawaan = hero === "/images/area-outdoor.jpeg";
  const menuPilihan = pilihMenuBeranda(katalog);
  const jam = formatRentangJam(pengaturan.jamBuka, pengaturan.jamTutup);
  const wa = tautanWhatsApp(pengaturan.waAdmin);

  return (
    <>
      <section className="bg-putih">
        <div className="mx-auto grid max-w-[75rem] gap-8 px-4 pb-12 pt-8 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-10 lg:pb-24 lg:pt-16">
          <div className="lg:col-span-7">
            <p className="text-mikro font-medium text-teks-redup">
              Warung makan di Binjai Utara
            </p>
            <h1 className="mt-3 font-judul text-judul-besar font-bold text-tinta lg:text-hero">
              Cita Rasa Nusantara dalam Nuansa Hangat Binjai.
            </h1>
            <p className="mt-5 max-w-[34rem] text-lead text-teks-redup">
              Buka setiap hari, {jam}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/reservasi"
                className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Reservasi meja
              </Link>
              <a
                href={menuPilihan.length > 0 ? "#menu-pilihan" : "/menu"}
                className="inline-flex min-h-11 items-center text-isi font-medium text-tinta underline decoration-garis-kontrol underline-offset-4 transition-colors hover:text-kayu hover:decoration-kayu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Lihat menu
              </a>
            </div>
          </div>

          <figure className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-kertas">
              <Image
                src={hero}
                alt={
                  heroBawaan
                    ? "Meja dan bangku kayu di area outdoor Warung 88 dengan rumput hijau dan papan nama warung"
                    : `Suasana ${pengaturan.namaWarung}`
                }
                fill
                preload
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-2 text-mikro text-teks-redup">
              {heroBawaan
                ? "Area outdoor Warung 88."
                : `Suasana ${pengaturan.namaWarung}.`}
            </figcaption>
          </figure>
        </div>
      </section>

      <MenuPilihan menu={menuPilihan} />

      <section id="datang" className="bg-putih" aria-labelledby="judul-datang">
        <div className="muncul-bagian mx-auto max-w-[75rem] px-4 py-12 sm:px-6 lg:px-10 lg:py-24">
          <div className="grid lg:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden bg-kertas lg:aspect-auto lg:h-full lg:min-h-[28rem]">
              <Image
                src="/images/area-aula.jpeg"
                alt="Meja dan kursi kayu di area aula Warung 88 dengan panel ukir dan lampu gantung"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between bg-rumput p-6 text-putih sm:p-8 lg:p-12">
              <div>
                <h2
                  id="judul-datang"
                  className="font-judul text-judul font-bold text-putih lg:text-judul-besar"
                >
                  Datang ke {pengaturan.namaWarung}
                </h2>
                <p className="mt-4 max-w-md text-isi text-putih">
                  Buka setiap hari, {jam}.
                </p>
                <p className="mt-4 max-w-md text-isi text-putih">
                  {pengaturan.alamat}
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="/reservasi"
                  className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-putih px-4 text-isi font-medium text-rumput transition-colors hover:bg-kertas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-putih"
                >
                  Reservasi meja
                </Link>
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-isi font-medium text-putih underline decoration-putih underline-offset-4 transition-colors hover:text-kertas hover:decoration-kertas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-putih"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
