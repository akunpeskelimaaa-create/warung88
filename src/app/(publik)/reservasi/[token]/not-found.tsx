import Link from "next/link";

export default function ReservasiTidakDitemukan() {
  return (
    <div className="bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24 lg:pt-12">
        <p className="text-mikro font-medium text-teks-redup">Reservasi meja</p>
        <h1 className="mt-3 max-w-3xl font-judul text-judul-besar font-bold text-tinta lg:text-hero">
          Halaman reservasi tidak ditemukan
        </h1>
        <p className="mt-3 max-w-2xl text-lead text-teks-redup">
          Tautan reservasi ini tidak valid atau sudah tidak tersedia. Periksa
          kembali tautan dari admin, atau buat reservasi baru.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link
            href="/reservasi"
            className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Buat reservasi baru
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-isi font-medium text-tinta underline decoration-garis-kontrol underline-offset-4 transition-colors hover:text-kayu hover:decoration-kayu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
