import Link from "next/link";

export function Header({ namaWarung }: { namaWarung: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-garis bg-putih">
      <div className="mx-auto flex h-16 max-w-[75rem] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:h-20 lg:px-10">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap font-judul text-lead font-bold text-tinta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kayu lg:text-judul-kecil"
        >
          {namaWarung}
        </Link>
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-1 sm:gap-4"
        >
          <Link
            href="/"
            className="hidden min-h-11 items-center px-3 text-isi font-medium text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu lg:inline-flex"
          >
            Beranda
          </Link>
          <Link
            href="/menu"
            className="inline-flex min-h-11 items-center px-2 text-isi font-medium text-tinta underline-offset-4 transition-colors hover:text-kayu hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu sm:px-3"
          >
            Menu
          </Link>
          <Link
            href="/reservasi"
            className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[2px] bg-rumput px-2.5 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu sm:px-4"
          >
            Reservasi meja
          </Link>
        </nav>
      </div>
    </header>
  );
}
