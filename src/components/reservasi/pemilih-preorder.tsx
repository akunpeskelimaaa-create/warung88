"use client";

import { useId, useRef, useState } from "react";
import {
  formatHarga,
  formatRupiah,
  saringKatalog,
  type KelompokMenu,
  type MenuPublik,
} from "@/lib/katalog/format";
import {
  MAKS_ITEM_PREORDER,
  MAKS_JUMLAH_ITEM_PREORDER,
  ringkasPilihanPreOrder,
  type PilihanPreOrder,
} from "@/lib/reservasi/preorder";

type Props = {
  katalog: KelompokMenu[];
  pilihan: PilihanPreOrder;
  onUbah: (pilihan: PilihanPreOrder) => void;
};

const KELAS_TOMBOL_JUMLAH =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih text-lead text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-not-allowed disabled:text-teks-redup";

export function PemilihPreOrder({ katalog, pilihan, onUbah }: Props) {
  const [kueri, setKueri] = useState("");
  const [kategoriId, setKategoriId] = useState<number | null>(null);
  const [pesanBatas, setPesanBatas] = useState<string | null>(null);
  const inputCari = useRef<HTMLInputElement>(null);
  const idCari = useId();
  const idDaftar = useId();

  const hasil = saringKatalog(katalog, { kategoriId, kueri });
  const ringkasan = ringkasPilihanPreOrder(katalog, pilihan);
  const jenisTerpilih = Object.values(pilihan).filter(
    (jumlah) => jumlah > 0,
  ).length;
  const adaFilter = kueri.trim().length > 0 || kategoriId !== null;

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

  function ubahJumlah(menu: MenuPublik, nilai: number) {
    const jumlah = Math.max(
      0,
      Math.min(MAKS_JUMLAH_ITEM_PREORDER, Math.floor(nilai)),
    );
    const sudahDipilih = (pilihan[menu.id] ?? 0) > 0;

    if (jumlah > 0 && !sudahDipilih && jenisTerpilih >= MAKS_ITEM_PREORDER) {
      setPesanBatas(
        `Maksimal ${MAKS_ITEM_PREORDER} jenis menu pre-order dalam satu reservasi.`,
      );
      return;
    }

    setPesanBatas(null);
    const baru = { ...pilihan };
    if (jumlah === 0) delete baru[menu.id];
    else baru[menu.id] = jumlah;
    onUbah(baru);
  }

  return (
    <div>
      <div className="max-w-md">
        <label
          htmlFor={idCari}
          className="block text-mikro font-medium text-teks-redup"
        >
          Cari menu pre-order
        </label>
        <div className="relative mt-1.5">
          <input
            ref={inputCari}
            id={idCari}
            type="search"
            value={kueri}
            onChange={(event) => ubahKueri(event.target.value)}
            placeholder="Nama atau kategori"
            autoComplete="off"
            enterKeyHint="search"
            aria-controls={idDaftar}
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

      <nav aria-label="Kategori menu pre-order" className="mt-4 min-w-0">
        <ul className="scroll-kategori flex gap-2 overflow-x-auto pb-1">
          <li className="shrink-0">
            <button
              type="button"
              aria-pressed={kategoriId === null}
              onClick={() => pilihKategori(null)}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-[2px] border px-3 text-isi transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu ${
                kategoriId === null
                  ? "border-rumput bg-rumput text-putih"
                  : "border-garis-kontrol bg-putih text-tinta hover:border-tinta"
              }`}
            >
              Semua
            </button>
          </li>
          {katalog.map((kelompok) => {
            const aktif = kategoriId === kelompok.kategori.id;
            return (
              <li key={kelompok.kategori.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => pilihKategori(kelompok.kategori.id)}
                  className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-[2px] border px-3 text-isi transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu ${
                    aktif
                      ? "border-rumput bg-rumput text-putih"
                      : "border-garis-kontrol bg-putih text-tinta hover:border-tinta"
                  }`}
                >
                  {kelompok.kategori.nama}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-garis py-3">
        <p role="status" className="min-w-0 text-isi text-tinta">
          {ringkasan.item.length === 0
            ? "Belum ada menu pre-order dipilih."
            : `${ringkasan.item.length} menu dipilih · Total ${formatRupiah(ringkasan.total)}`}
        </p>
        {ringkasan.item.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPesanBatas(null);
              onUbah({});
            }}
            className="inline-flex min-h-11 items-center text-isi font-medium text-kayu underline underline-offset-4 transition-colors hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
          >
            Kosongkan pilihan
          </button>
        )}
      </div>

      {pesanBatas && (
        <p role="alert" className="mt-3 text-mikro text-kayu">
          {pesanBatas}
        </p>
      )}

      <div id={idDaftar} className="mt-5">
        {hasil.length === 0 ? (
          <div className="border-t border-garis py-8">
            <p className="font-judul text-lead font-bold text-tinta">
              Menu pre-order tidak ditemukan
            </p>
            <p className="mt-1.5 text-isi text-teks-redup">
              Coba kata lain atau tampilkan semua menu.
            </p>
            {adaFilter && (
              <button
                type="button"
                onClick={hapusPencarian}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Tampilkan semua menu
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-7">
            {hasil.map((kelompok) => (
              <section
                key={kelompok.kategori.id}
                aria-labelledby={`${idDaftar}-${kelompok.kategori.id}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3
                    id={`${idDaftar}-${kelompok.kategori.id}`}
                    className="min-w-0 font-judul text-lead font-bold text-tinta"
                  >
                    {kelompok.kategori.nama}
                  </h3>
                  <span className="shrink-0 text-mikro text-teks-redup tabular-nums">
                    {kelompok.item.length} menu
                  </span>
                </div>
                <ul className="mt-2 divide-y divide-garis border-y border-garis">
                  {kelompok.item.map((item) => {
                    const jumlah = pilihan[item.id] ?? 0;
                    return (
                      <li
                        key={item.id}
                        className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4"
                      >
                        <div className="min-w-0">
                          <p className="break-words text-isi text-tinta">
                            {item.nama}
                          </p>
                          <p className="mt-0.5 text-mikro text-teks-redup tabular-nums">
                            {formatHarga(item.harga, item.satuan)} · per porsi
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => ubahJumlah(item, jumlah - 1)}
                            disabled={jumlah === 0}
                            aria-label={`Kurangi ${item.nama}`}
                            className={KELAS_TOMBOL_JUMLAH}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={MAKS_JUMLAH_ITEM_PREORDER}
                            step={1}
                            value={jumlah === 0 ? "" : jumlah}
                            placeholder="0"
                            onChange={(event) => {
                              if (event.target.value === "") {
                                ubahJumlah(item, 0);
                                return;
                              }
                              const angka = Number(event.target.value);
                              if (Number.isFinite(angka))
                                ubahJumlah(item, angka);
                            }}
                            onFocus={(event) => event.currentTarget.select()}
                            aria-label={`Jumlah ${item.nama}`}
                            className="h-11 w-14 rounded-[2px] border border-garis-kontrol bg-putih text-center text-isi text-tinta tabular-nums placeholder:text-teks-redup focus:border-rumput focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                          />
                          <button
                            type="button"
                            onClick={() => ubahJumlah(item, jumlah + 1)}
                            disabled={jumlah >= MAKS_JUMLAH_ITEM_PREORDER}
                            aria-label={`Tambah ${item.nama}`}
                            className={KELAS_TOMBOL_JUMLAH}
                          >
                            +
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
