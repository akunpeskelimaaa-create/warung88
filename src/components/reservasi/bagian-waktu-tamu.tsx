"use client";

import type { KunciGalat } from "@/lib/reservasi/form-reservasi";
import { formatSlot } from "@/lib/reservasi/tampilan";
import { kelasKontrol, PesanGalat } from "./form-reservasi-ui";

type Props = {
  tanggal: string;
  jam: string;
  tamu: string;
  galat: Partial<Record<KunciGalat, string>>;
  slot: string[];
  durasiMenit: number;
  rentang: { min: string; maks: string };
  onUbah: (kunci: "tanggal" | "jam" | "tamu", nilai: string) => void;
};

export function BagianWaktuTamu({
  tanggal,
  jam,
  tamu,
  galat,
  slot,
  durasiMenit,
  rentang,
  onUbah,
}: Props) {
  return (
    <section aria-labelledby="judul-waktu-tamu">
      <h2
        id="judul-waktu-tamu"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Waktu dan tamu
      </h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <KolomTanggal
          tanggal={tanggal}
          galat={galat}
          rentang={rentang}
          onUbah={onUbah}
        />
        <KolomJam
          jam={jam}
          galat={galat}
          slot={slot}
          durasiMenit={durasiMenit}
          onUbah={onUbah}
        />
        <KolomTamu tamu={tamu} galat={galat} onUbah={onUbah} />
      </div>
    </section>
  );
}

function KolomTanggal({
  tanggal,
  galat,
  rentang,
  onUbah,
}: Pick<Props, "tanggal" | "galat" | "rentang" | "onUbah">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="reservasi-tanggal"
        className="block text-mikro font-medium text-teks-redup"
      >
        Tanggal
      </label>
      <input
        id="reservasi-tanggal"
        type="date"
        required
        min={rentang.min}
        max={rentang.maks}
        value={tanggal}
        onChange={(event) => onUbah("tanggal", event.target.value)}
        aria-invalid={Boolean(galat.tanggal)}
        aria-describedby={galat.tanggal ? "reservasi-tanggal-galat" : undefined}
        className={`${kelasKontrol(Boolean(galat.tanggal))} mt-1.5`}
      />
      <PesanGalat pesan={galat.tanggal} id="reservasi-tanggal-galat" />
    </div>
  );
}

function KolomJam({
  jam,
  galat,
  slot,
  durasiMenit,
  onUbah,
}: Pick<Props, "jam" | "galat" | "slot" | "durasiMenit" | "onUbah">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="reservasi-jam"
        className="block text-mikro font-medium text-teks-redup"
      >
        Jam kedatangan
      </label>
      <select
        id="reservasi-jam"
        required
        value={jam}
        onChange={(event) => onUbah("jam", event.target.value)}
        aria-invalid={Boolean(galat.jam)}
        aria-describedby={galat.jam ? "reservasi-jam-galat" : undefined}
        className={`${kelasKontrol(Boolean(galat.jam))} mt-1.5 pr-8`}
      >
        {slot.map((item) => (
          <option key={item} value={item}>
            {formatSlot(item, durasiMenit)}
          </option>
        ))}
      </select>
      <PesanGalat pesan={galat.jam} id="reservasi-jam-galat" />
    </div>
  );
}

function KolomTamu({
  tamu,
  galat,
  onUbah,
}: Pick<Props, "tamu" | "galat" | "onUbah">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="reservasi-tamu"
        className="block text-mikro font-medium text-teks-redup"
      >
        Jumlah tamu
      </label>
      <input
        id="reservasi-tamu"
        type="number"
        required
        min={1}
        step={1}
        inputMode="numeric"
        value={tamu}
        onChange={(event) => onUbah("tamu", event.target.value)}
        aria-invalid={Boolean(galat.tamu)}
        aria-describedby={galat.tamu ? "reservasi-tamu-galat" : undefined}
        className={`${kelasKontrol(Boolean(galat.tamu))} mt-1.5`}
      />
      <PesanGalat pesan={galat.tamu} id="reservasi-tamu-galat" />
    </div>
  );
}
