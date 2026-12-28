"use client";

import type { KunciGalat } from "@/lib/reservasi/form-reservasi";

const KELAS_KONTROL_DASAR =
  "w-full rounded-[2px] border bg-putih px-3 text-isi text-tinta placeholder:text-teks-redup focus:border-rumput focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu";

const ID_KONTROL: Record<Exclude<KunciGalat, "meja">, string> = {
  tanggal: "reservasi-tanggal",
  jam: "reservasi-jam",
  tamu: "reservasi-tamu",
  nama: "reservasi-nama",
  no_wa: "reservasi-no_wa",
  setuju: "reservasi-setuju",
};

export function kelasKontrol(adaGalat: boolean, tinggi = true): string {
  const ukuran = tinggi ? "h-12" : "min-h-28 py-3";
  return `${KELAS_KONTROL_DASAR} ${ukuran} ${adaGalat ? "border-kayu" : "border-garis-kontrol"}`;
}

export function PesanGalat({
  pesan,
  id,
}: {
  pesan: string | undefined;
  id: string;
}) {
  if (!pesan) return null;
  return (
    <p id={id} className="mt-1.5 text-mikro text-kayu">
      {pesan}
    </p>
  );
}

export function fokusGalat(kunci: KunciGalat) {
  requestAnimationFrame(() => {
    if (kunci === "meja") {
      const denah = document.getElementById("reservasi-denah");
      const target =
        denah?.querySelector<HTMLButtonElement>(
          "button[data-meja-id]:not(:disabled)",
        ) ?? denah;
      target?.focus();
      return;
    }
    document.getElementById(ID_KONTROL[kunci])?.focus();
  });
}
