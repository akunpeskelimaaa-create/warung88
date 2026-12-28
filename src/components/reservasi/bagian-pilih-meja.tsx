"use client";

import type { MejaDenah } from "@/lib/reservasi/tampilan";
import { DenahMeja } from "./denah-meja";
import { PesanGalat } from "./form-reservasi-ui";

type Props = {
  meja: MejaDenah[];
  terpilih: number | null;
  galatKetersediaan: string | null;
  memuat: boolean;
  tamuAngka: number;
  tamuValid: boolean;
  waAdmin: string;
  pesanGalatMeja: string | undefined;
  onPilih: (id: number) => void;
  onCobaUlang: () => void;
};

export function BagianPilihMeja({
  meja,
  terpilih,
  galatKetersediaan,
  memuat,
  tamuAngka,
  tamuValid,
  waAdmin,
  pesanGalatMeja,
  onPilih,
  onCobaUlang,
}: Props) {
  return (
    <section aria-labelledby="judul-pilih-meja">
      <h2
        id="judul-pilih-meja"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Pilih meja
      </h2>
      <p className="mt-2 max-w-2xl text-isi text-teks-redup">
        Meja kosong dapat dipilih. Jika meja terlalu kecil untuk jumlah tamu,
        kurangi jumlah tamu atau hubungi admin.
      </p>
      <div
        id="reservasi-denah"
        tabIndex={-1}
        className="mt-4 focus:outline-none"
        aria-describedby={pesanGalatMeja ? "reservasi-meja-galat" : undefined}
      >
        <DenahMeja
          meja={meja}
          terpilih={terpilih}
          onPilih={onPilih}
          memuat={memuat}
          galat={galatKetersediaan}
          onCobaUlang={onCobaUlang}
          tamu={tamuValid ? tamuAngka : null}
          waAdmin={waAdmin}
        />
      </div>
      <PesanGalat pesan={pesanGalatMeja} id="reservasi-meja-galat" />
    </section>
  );
}
