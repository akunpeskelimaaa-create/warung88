"use client";

import { useId, useRef, useState } from "react";
import {
  formatHarga,
  ringkasKatalog,
  saringKatalog,
  type KelompokMenu,
} from "@/lib/katalog/format";

export function KatalogMenu({ katalog }: { katalog: KelompokMenu[] }) {
  const [kueri, setKueri] = useState("");
  const [kategoriId, setKategoriId] = useState<number | null>(null);
  const inputCari = useRef<HTMLInputElement>(null);
  const idCari = useId();

  const hasil = saringKatalog(katalog, { kategoriId, kueri });
  const ringkasan = ringkasKatalog(katalog);
  const ringkasanHasil = ringkasKatalog(hasil);
  const adaFilter = kueri.trim().length > 0 || kategoriId !== null;
  const labelReset =
    kueri.trim().length > 0 ? "Hapus pencarian" : "Tampilkan semua menu";

  function ubahKueri(nilai: string) {
    setKueri(nilai);
    setKategoriId(null);
  }

  function pilihKategori(id: number | null) {
    setKategoriId(id);
    setKueri("");
  }

  function hapusPencarian() {
    setKueri("");
    setKategoriId(null);
    inputCari.current?.focus();
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <div className="contents lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:bg-kertas lg:p-6 scroll-rail">
        <div className="min-w-0">
          <label
            htmlFor={idCari}
            className="block text-mikro font-medium text-teks-redup"
          >
            Cari menu
          </label>
          <div className="relative mt-2">
            <input
              ref={inputCari}
              id={idCari}
              type="search"
              value={kueri}
              onChange={(event) => ubahKueri(event.target.value)}
              placeholder="Nama atau kategori"
              autoComplete="off"
              enterKeyHint="search"
              aria-controls="daftar-menu"
              className="h-12 w-full rounded-[2px] border border-garis-kontrol bg-putih px-4 pr-12 text-isi text-tinta placeholder:text-teks-redup focus:border-rumput focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
            />
            {kueri && (
              <button
                type="button"
                onClick={hapusPencarian}
                aria-label="Hapus pencarian"
                className="absolute right-0 top-0 inline-flex h-12 w-12 items-center justify-center rounded-[2px] text-teks-redup transition-colors hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4"
                >
                  <path
                    d="M5 5l10 10M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>

        <nav
          aria-label="Kategori menu"
          className="sticky top-16 z-30 -mx-4 min-w-0 border-b border-garis bg-putih px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0"
        >
          <ul className="scroll-kategori flex gap-2 overflow-x-auto lg:flex-col lg:gap-1 lg:overflow-visible">
            <li className="shrink-0 lg:shrink">
              <button
                type="button"
                aria-pressed={kategoriId === null}
                onClick={() => pilihKategori(null)}
                className={`inline-flex min-h-11 w-auto items-center justify-between gap-2 whitespace-nowrap rounded-[2px] border px-3 text-isi transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu lg:w-full lg:text-left ${
                  kategoriId === null
                    ? "border-rumput bg-rumput text-putih"
                    : "border-garis-kontrol bg-putih text-tinta hover:border-tinta"
                }`}
              >
                <span>Semua</span>
                <span className="hidden text-mikro tabular-nums lg:inline">
                  {ringkasan.menu}
                </span>
              </button>
            </li>
            {katalog.map((kelompok) => {
              const aktif = kategoriId === kelompok.kategori.id;
              return (
                <li key={kelompok.kategori.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => pilihKategori(kelompok.kategori.id)}
                    className={`inline-flex min-h-11 w-auto items-center justify-between gap-2 whitespace-nowrap rounded-[2px] border px-3 py-2 text-left text-isi transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu lg:w-full lg:whitespace-normal ${
                      aktif
                        ? "border-rumput bg-rumput text-putih"
                        : "border-garis-kontrol bg-putih text-tinta hover:border-tinta"
                    }`}
                  >
                    <span>{kelompok.kategori.nama}</span>
                    <span className="hidden text-mikro tabular-nums lg:inline">
                      {kelompok.item.length}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div id="daftar-menu" className="min-w-0">
        <p role="status" className="sr-only">
          {ringkasanHasil.menu === 0
            ? "Tidak ada menu yang cocok"
            : `${ringkasanHasil.menu} menu ditemukan`}
        </p>

        {hasil.length === 0 ? (
          <div className="border-t border-garis py-12">
            <p className="font-judul text-judul-kecil font-bold text-tinta">
              Menu tidak ditemukan
            </p>
            <p className="mt-2 max-w-md text-isi text-teks-redup">
              Coba kata lain atau tampilkan semua menu.
            </p>
            {adaFilter && (
              <button
                type="button"
                onClick={hapusPencarian}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                {labelReset}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-10">
            {hasil.map((kelompok) => (
              <section
                key={kelompok.kategori.id}
                className="muncul-bagian"
                aria-labelledby={`kategori-${kelompok.kategori.id}`}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2
                    id={`kategori-${kelompok.kategori.id}`}
                    className="min-w-0 font-judul text-judul-kecil font-bold text-tinta"
                  >
                    {kelompok.kategori.nama}
                  </h2>
                  <span className="shrink-0 text-mikro text-teks-redup tabular-nums">
                    {kelompok.item.length} menu
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-garis border-y border-garis">
                  {kelompok.item.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-baseline justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <span className="text-isi text-tinta">{item.nama}</span>
                        {!item.tersedia && (
                          <span className="ml-2 inline-flex border border-kayu px-2 py-0.5 align-middle text-mikro font-medium text-kayu">
                            Habis
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 text-isi font-medium tabular-nums ${
                          item.tersedia ? "text-kayu" : "text-teks-redup"
                        }`}
                      >
                        {formatHarga(item.harga, item.satuan)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
