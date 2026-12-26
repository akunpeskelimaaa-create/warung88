"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-1 items-center bg-putih">
      <div className="mx-auto w-full max-w-[75rem] px-4 sm:px-6 lg:px-10">
        <p className="font-judul text-lead font-bold text-tinta">Warung 88</p>
        <h1 className="mt-4 font-judul text-judul-besar font-bold text-tinta lg:text-hero">
          Halaman gagal dimuat
        </h1>
        <p className="mt-4 max-w-xl text-isi text-teks-redup">
          Data warung belum bisa diambil. Coba muat ulang beberapa saat lagi.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Coba lagi
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-isi font-medium text-tinta underline decoration-garis-kontrol underline-offset-4 transition-colors hover:text-kayu hover:decoration-kayu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
