"use client";

import type { KunciGalat } from "@/lib/reservasi/form-reservasi";
import { kelasKontrol, PesanGalat } from "./form-reservasi-ui";

type Props = {
  nama: string;
  noWa: string;
  catatan: string;
  galat: Partial<Record<KunciGalat, string>>;
  onUbah: (kunci: "nama" | "no_wa" | "catatan", nilai: string) => void;
};

export function BagianDataDiri({ nama, noWa, catatan, galat, onUbah }: Props) {
  return (
    <section aria-labelledby="judul-data-diri">
      <h2
        id="judul-data-diri"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Data diri
      </h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <KolomNama nama={nama} galat={galat} onUbah={onUbah} />
        <KolomWhatsApp noWa={noWa} galat={galat} onUbah={onUbah} />
        <KolomCatatan catatan={catatan} onUbah={onUbah} />
      </div>
    </section>
  );
}

function KolomNama({
  nama,
  galat,
  onUbah,
}: Pick<Props, "nama" | "galat" | "onUbah">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="reservasi-nama"
        className="block text-mikro font-medium text-teks-redup"
      >
        Nama pemesan
      </label>
      <input
        id="reservasi-nama"
        type="text"
        required
        autoComplete="name"
        maxLength={80}
        value={nama}
        onChange={(event) => onUbah("nama", event.target.value)}
        aria-invalid={Boolean(galat.nama)}
        aria-describedby={galat.nama ? "reservasi-nama-galat" : undefined}
        className={`${kelasKontrol(Boolean(galat.nama))} mt-1.5`}
      />
      <PesanGalat pesan={galat.nama} id="reservasi-nama-galat" />
    </div>
  );
}

function KolomWhatsApp({
  noWa,
  galat,
  onUbah,
}: Pick<Props, "noWa" | "galat" | "onUbah">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="reservasi-no_wa"
        className="block text-mikro font-medium text-teks-redup"
      >
        Nomor WhatsApp
      </label>
      <input
        id="reservasi-no_wa"
        type="tel"
        required
        autoComplete="tel"
        inputMode="tel"
        maxLength={20}
        placeholder="0812-3456-7890"
        value={noWa}
        onChange={(event) => onUbah("no_wa", event.target.value)}
        aria-invalid={Boolean(galat.no_wa)}
        aria-describedby={
          galat.no_wa
            ? "reservasi-no_wa-galat reservasi-no_wa-bantuan"
            : "reservasi-no_wa-bantuan"
        }
        className={`${kelasKontrol(Boolean(galat.no_wa))} mt-1.5`}
      />
      <p
        id="reservasi-no_wa-bantuan"
        className="mt-1.5 text-mikro text-teks-redup"
      >
        Dipakai admin untuk konfirmasi reservasi.
      </p>
      <PesanGalat pesan={galat.no_wa} id="reservasi-no_wa-galat" />
    </div>
  );
}

function KolomCatatan({ catatan, onUbah }: Pick<Props, "catatan" | "onUbah">) {
  return (
    <div className="min-w-0 sm:col-span-2">
      <label
        htmlFor="reservasi-catatan"
        className="block text-mikro font-medium text-teks-redup"
      >
        Catatan (opsional)
      </label>
      <textarea
        id="reservasi-catatan"
        maxLength={300}
        rows={3}
        value={catatan}
        onChange={(event) => onUbah("catatan", event.target.value)}
        className={`${kelasKontrol(false, false)} mt-1.5 resize-y`}
      />
    </div>
  );
}
