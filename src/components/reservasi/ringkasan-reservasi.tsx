"use client";

import { formatRupiah } from "@/lib/katalog/format";
import type { ItemPilihanPreOrder } from "@/lib/reservasi/preorder";
import {
  formatSlot,
  formatTanggalPanjang,
  type MejaDenah,
} from "@/lib/reservasi/tampilan";

type Props = {
  tanggal: string;
  jam: string;
  tamuValid: boolean;
  tamuAngka: number;
  mejaDipilih: MejaDenah | null;
  durasiMenit: number;
  ringkasan: { item: ItemPilihanPreOrder[]; total: number };
};

export function RingkasanReservasi({
  tanggal,
  jam,
  tamuValid,
  tamuAngka,
  mejaDipilih,
  durasiMenit,
  ringkasan,
}: Props) {
  return (
    <section aria-labelledby="judul-ringkasan">
      <h2
        id="judul-ringkasan"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Ringkasan
      </h2>
      <dl className="mt-4 divide-y divide-garis border-y border-garis text-isi">
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">Tanggal</dt>
          <dd className="min-w-0 text-tinta">
            {tanggal ? formatTanggalPanjang(tanggal) : "-"}
          </dd>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">Jam</dt>
          <dd className="min-w-0 text-tinta">
            {jam ? formatSlot(jam, durasiMenit) : "-"}
          </dd>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">Tamu</dt>
          <dd className="min-w-0 text-tinta tabular-nums">
            {tamuValid ? `${tamuAngka} orang` : "-"}
          </dd>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">Meja</dt>
          <dd className="min-w-0 text-tinta">
            {mejaDipilih
              ? `${mejaDipilih.nomor} (${mejaDipilih.area})`
              : "Belum dipilih"}
          </dd>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">DP</dt>
          <dd className="min-w-0 font-medium text-kayu tabular-nums">
            {mejaDipilih ? formatRupiah(mejaDipilih.nominal_dp) : "-"}
          </dd>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-teks-redup">Pre-order</dt>
          <dd className="min-w-0 text-tinta tabular-nums">
            {ringkasan.item.length > 0
              ? `${ringkasan.item.length} menu · ${formatRupiah(ringkasan.total)}`
              : "Tidak ada"}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-mikro text-teks-redup">
        DP mengikuti area meja yang dipilih.
      </p>
    </section>
  );
}
