"use client";

import type { GalatUmum } from "@/lib/reservasi/form-reservasi";

type Props = {
  galat: GalatUmum;
  waAdminHref: string;
};

export function PesanGalatUmum({ galat, waAdminHref }: Props) {
  return (
    <div role="alert" className="border border-kayu bg-kertas p-4">
      <p className="text-isi text-tinta">{galat.pesan}</p>
      {galat.tautanWa && (
        <a
          href={waAdminHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
        >
          Hubungi admin lewat WhatsApp
        </a>
      )}
    </div>
  );
}
