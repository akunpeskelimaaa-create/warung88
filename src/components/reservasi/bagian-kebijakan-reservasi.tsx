"use client";

import { PesanGalat } from "./form-reservasi-ui";

type Props = {
  kebijakanDp: string;
  setuju: boolean;
  galatSetuju: string | undefined;
  onUbah: (nilai: boolean) => void;
};

export function BagianKebijakanReservasi({
  kebijakanDp,
  setuju,
  galatSetuju,
  onUbah,
}: Props) {
  return (
    <section aria-labelledby="judul-kebijakan">
      <div className="border border-garis bg-kertas p-4">
        <h2
          id="judul-kebijakan"
          className="font-judul text-lead font-bold text-tinta"
        >
          Kebijakan DP
        </h2>
        <p className="mt-2 whitespace-pre-line text-isi text-tinta">
          {kebijakanDp}
        </p>
      </div>
      <div className="mt-3">
        <label
          htmlFor="reservasi-setuju"
          className="flex min-h-11 cursor-pointer items-start gap-3 py-2"
        >
          <input
            id="reservasi-setuju"
            type="checkbox"
            required
            checked={setuju}
            onChange={(event) => onUbah(event.target.checked)}
            aria-invalid={Boolean(galatSetuju)}
            aria-describedby={
              galatSetuju ? "reservasi-setuju-galat" : undefined
            }
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--rumput)]"
          />
          <span className="text-isi text-tinta">
            Saya sudah membaca dan menyetujui kebijakan DP.
          </span>
        </label>
        <PesanGalat pesan={galatSetuju} id="reservasi-setuju-galat" />
      </div>
    </section>
  );
}
