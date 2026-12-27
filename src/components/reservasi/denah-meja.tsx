"use client";

import { tautanWhatsApp } from "@/lib/katalog/format";
import {
  kelompokkanMeja,
  TEKS_STATUS_MEJA,
  type MejaDenah,
} from "@/lib/reservasi/tampilan";

type Props = {
  meja: MejaDenah[];
  terpilih: number | null;
  onPilih: (id: number) => void;
  memuat: boolean;
  galat: string | null;
  onCobaUlang: () => void;
  tamu: number | null;
  waAdmin: string;
};

const KELAS_TOMBOL_AKTIF =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu";

export function DenahMeja({
  meja,
  terpilih,
  onPilih,
  memuat,
  galat,
  onCobaUlang,
  tamu,
  waAdmin,
}: Props) {
  if (memuat) {
    return (
      <div aria-busy="true">
        <p role="status" className="text-mikro text-teks-redup">
          Memuat ketersediaan meja...
        </p>
        <div
          aria-hidden="true"
          className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4"
        >
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="min-h-[6.75rem] rounded-[2px] border border-garis bg-kertas"
            />
          ))}
        </div>
      </div>
    );
  }

  if (galat) {
    return (
      <div role="alert" className="border border-kayu bg-kertas p-4">
        <p className="text-isi text-tinta">{galat}</p>
        <button
          type="button"
          onClick={onCobaUlang}
          className={`${KELAS_TOMBOL_AKTIF} mt-4`}
        >
          Muat ulang ketersediaan
        </button>
      </div>
    );
  }

  if (meja.length === 0) {
    return (
      <div className="border border-garis bg-kertas p-4">
        <p className="text-isi text-tinta">
          Belum ada meja aktif untuk jadwal ini.
        </p>
        <p className="mt-1 text-mikro text-teks-redup">
          Hubungi admin lewat WhatsApp untuk membantu pemesanan.
        </p>
        <a
          href={tautanWhatsApp(waAdmin)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${KELAS_TOMBOL_AKTIF} mt-4`}
        >
          Hubungi admin lewat WhatsApp
        </a>
      </div>
    );
  }

  const kelompok = kelompokkanMeja(meja);
  const semuaTerlaluKecil = meja.every(
    (item) => item.status === "terlalu_kecil",
  );

  return (
    <div>
      <ul
        aria-label="Keterangan status meja"
        className="flex flex-wrap gap-x-4 gap-y-2 text-mikro text-teks-redup"
      >
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-4 w-4 shrink-0 rounded-[2px] border border-garis-kontrol bg-putih"
          />
          Kosong
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-4 w-4 shrink-0 rounded-[2px] border border-garis bg-meja-terisi"
          />
          Terisi
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-4 w-4 shrink-0 rounded-[2px] border border-dashed border-garis-kontrol bg-putih"
          />
          Terlalu kecil
        </li>
      </ul>

      {semuaTerlaluKecil && (
        <div className="mt-4 border border-kayu bg-kertas p-4">
          <p className="text-isi text-tinta">
            Tidak ada meja yang cukup untuk {tamu ?? "jumlah tamu"} tamu.
          </p>
          <p className="mt-1 text-mikro text-teks-redup">
            Kurangi jumlah tamu atau hubungi admin lewat WhatsApp.
          </p>
          <a
            href={tautanWhatsApp(waAdmin)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${KELAS_TOMBOL_AKTIF} mt-4`}
          >
            Hubungi admin lewat WhatsApp
          </a>
        </div>
      )}

      <div className="mt-6 space-y-8">
        {kelompok.map((grup, indeks) => {
          const idArea = `area-meja-${indeks}`;
          const rentangKapasitas =
            grup.kapasitasMin === grup.kapasitasMaks
              ? `${grup.kapasitasMin}`
              : `${grup.kapasitasMin}-${grup.kapasitasMaks}`;

          return (
            <section key={grup.area} aria-labelledby={idArea}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3
                  id={idArea}
                  className="font-judul text-lead font-bold text-tinta"
                >
                  {grup.area}
                </h3>
                <p className="text-mikro text-teks-redup tabular-nums">
                  {grup.jumlahMeja} meja, kapasitas {rentangKapasitas} orang
                </p>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                {grup.meja.map((item) => {
                  const bisaDipilih = item.status === "kosong";
                  const dipilih = bisaDipilih && terpilih === item.id;
                  const kelasStatus = dipilih
                    ? "border-rumput bg-kertas text-tinta"
                    : item.status === "kosong"
                      ? "border-garis-kontrol bg-putih text-tinta hover:border-rumput"
                      : item.status === "terisi"
                        ? "border-garis bg-meja-terisi text-teks-redup"
                        : "border-dashed border-garis-kontrol bg-putih text-teks-redup";

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        data-meja-id={item.id}
                        disabled={!bisaDipilih}
                        aria-pressed={bisaDipilih ? dipilih : undefined}
                        aria-label={`Meja ${item.nomor}, ${grup.area}, kapasitas ${item.kapasitas} orang, status ${TEKS_STATUS_MEJA[item.status].toLowerCase()}${dipilih ? ", dipilih" : ""}`}
                        onClick={() => onPilih(item.id)}
                        className={`flex min-h-[6.75rem] w-full flex-col items-start rounded-[2px] border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu ${
                          bisaDipilih ? "cursor-pointer" : "cursor-not-allowed"
                        } ${kelasStatus}`}
                      >
                        <span className="flex w-full items-center justify-between gap-2">
                          <span className="font-judul text-isi font-bold">
                            {item.nomor}
                          </span>
                          {dipilih && (
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 20 20"
                              fill="none"
                              className="h-4 w-4 shrink-0 text-rumput"
                            >
                              <path
                                d="M4.5 10.5l3.5 3.5 7.5-8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        <span className="mt-1.5 block text-mikro">
                          Kapasitas {item.kapasitas}
                        </span>
                        <span className="mt-0.5 block text-mikro">
                          {TEKS_STATUS_MEJA[item.status]}
                        </span>
                        {dipilih && (
                          <span className="mt-1 block text-mikro font-medium text-rumput">
                            Dipilih
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
