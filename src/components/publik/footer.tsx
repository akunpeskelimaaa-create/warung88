import Link from "next/link";
import {
  formatRentangJam,
  tautanWhatsApp,
  urlAman,
  type PengaturanPublik,
} from "@/lib/katalog/format";

export function Footer({ pengaturan }: { pengaturan: PengaturanPublik }) {
  const tautanLuar = [
    { label: "WhatsApp", href: tautanWhatsApp(pengaturan.waAdmin) },
    { label: "Instagram", href: urlAman(pengaturan.igUrl) },
    { label: "GoFood", href: urlAman(pengaturan.gofoodUrl) },
    { label: "Peta lokasi", href: urlAman(pengaturan.mapsUrl) },
  ].filter((tautan): tautan is { label: string; href: string } =>
    Boolean(tautan.href),
  );

  return (
    <footer className="border-t border-garis bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-12 md:gap-8">
          <div className="col-span-2 md:col-span-5">
            <p className="font-judul text-judul-kecil font-bold text-tinta">
              {pengaturan.namaWarung}
            </p>
            <p className="mt-3 max-w-sm text-isi text-teks-redup">
              {pengaturan.alamat}
            </p>
            <p className="mt-2 text-isi text-teks-redup">
              Buka setiap hari,{" "}
              {formatRentangJam(pengaturan.jamBuka, pengaturan.jamTutup)}.
            </p>
          </div>

          <nav aria-label="Tautan footer" className="md:col-span-3">
            <p className="text-mikro font-medium text-teks-redup">Jelajahi</p>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-11 items-center text-isi text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                >
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  href="/menu"
                  className="inline-flex min-h-11 items-center text-isi text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                >
                  Menu
                </Link>
              </li>
              <li>
                <Link
                  href="/reservasi"
                  className="inline-flex min-h-11 items-center text-isi text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                >
                  Reservasi meja
                </Link>
              </li>
              <li>
                <Link
                  href="/rombongan"
                  className="inline-flex min-h-11 items-center text-isi text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                >
                  Permintaan rombongan
                </Link>
              </li>
            </ul>
          </nav>

          {tautanLuar.length > 0 && (
            <div className="md:col-span-4">
              <p className="text-mikro font-medium text-teks-redup">
                Terhubung
              </p>
              <ul className="mt-3 space-y-1">
                {tautanLuar.map((tautan) => (
                  <li key={tautan.label}>
                    <a
                      href={tautan.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-isi text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                    >
                      {tautan.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {pengaturan.modeDemo && (
          <p className="mt-10 border-t border-garis pt-6 text-mikro font-medium text-kayu">
            Versi percobaan, jangan mentransfer uang
          </p>
        )}
        <p className="mt-2 text-mikro text-teks-redup">
          © {new Date().getFullYear()} {pengaturan.namaWarung}
        </p>
      </div>
    </footer>
  );
}
