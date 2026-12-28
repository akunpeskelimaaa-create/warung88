"use client";

import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/katalog/format";
import {
  formatJamReservasi,
  formatTanggalReservasi,
  type ReservasiTampilan,
} from "@/lib/reservasi/tampilan";
import {
  KELAS_TOMBOL_SEKUNDER,
  type TautanWa,
} from "./pembayaran-reservasi-ui";

type PropsRincian = {
  reservasi: ReservasiTampilan;
  totalPreOrder: number;
  perkiraanSisaBayar: number;
};

type PropsBaris = {
  label: string;
  kelasNilai?: string;
  children: ReactNode;
};

function BarisRincian({
  label,
  kelasNilai = "min-w-0 text-tinta",
  children,
}: PropsBaris) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
      <dt className="text-teks-redup">{label}</dt>
      <dd className={kelasNilai}>{children}</dd>
    </div>
  );
}

function RincianDasar({ reservasi }: { reservasi: ReservasiTampilan }) {
  return (
    <>
      <BarisRincian label="Kode" kelasNilai="min-w-0 break-words text-tinta">
        {reservasi.kode}
      </BarisRincian>
      <BarisRincian label="Nama" kelasNilai="min-w-0 break-words text-tinta">
        {reservasi.nama}
      </BarisRincian>
      <BarisRincian label="Tanggal">
        {formatTanggalReservasi(reservasi.mulai)}
      </BarisRincian>
      <BarisRincian label="Jam">
        {formatJamReservasi(reservasi.mulai)}
        <span className="block text-mikro text-teks-redup">
          Sampai {formatJamReservasi(reservasi.selesai)}
        </span>
      </BarisRincian>
      <BarisRincian label="Meja">
        {reservasi.meja.nomor} ({reservasi.meja.area})
      </BarisRincian>
      <BarisRincian label="Tamu" kelasNilai="min-w-0 text-tinta tabular-nums">
        {reservasi.jumlah_tamu} orang
      </BarisRincian>
      <BarisRincian
        label="Nominal DP"
        kelasNilai="min-w-0 font-medium text-kayu tabular-nums"
      >
        {formatRupiah(reservasi.nominal_dp)}
      </BarisRincian>
    </>
  );
}

function DaftarPreOrder({ items }: { items: ReservasiTampilan["items"] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item, indeks) => (
        <li
          key={`${item.nama_saat_pesan}-${indeks}`}
          className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"
        >
          <span className="min-w-0 break-words">
            {item.nama_saat_pesan}{" "}
            <span className="whitespace-nowrap text-mikro text-teks-redup tabular-nums">
              x{item.jumlah}
            </span>
          </span>
          <span className="shrink-0 tabular-nums">
            {formatRupiah(item.harga_saat_pesan * item.jumlah)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RincianPreOrder({
  items,
  totalPreOrder,
  perkiraanSisaBayar,
}: Pick<PropsRincian, "totalPreOrder" | "perkiraanSisaBayar"> & {
  items: ReservasiTampilan["items"];
}) {
  return (
    <>
      <BarisRincian label="Pre-order">
        <DaftarPreOrder items={items} />
      </BarisRincian>
      <BarisRincian
        label="Total pre-order"
        kelasNilai="min-w-0 text-tinta tabular-nums"
      >
        {formatRupiah(totalPreOrder)}
      </BarisRincian>
      <BarisRincian
        label="Perkiraan sisa bayar"
        kelasNilai="min-w-0 font-medium text-tinta tabular-nums"
      >
        {formatRupiah(perkiraanSisaBayar)}
      </BarisRincian>
    </>
  );
}

function RincianDaftarReservasi({
  reservasi,
  totalPreOrder,
  perkiraanSisaBayar,
}: PropsRincian) {
  return (
    <section aria-labelledby="judul-rincian">
      <h2
        id="judul-rincian"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Rincian reservasi
      </h2>
      <dl className="mt-4 divide-y divide-garis border-y border-garis text-isi">
        <RincianDasar reservasi={reservasi} />
        {reservasi.items.length > 0 && (
          <RincianPreOrder
            items={reservasi.items}
            totalPreOrder={totalPreOrder}
            perkiraanSisaBayar={perkiraanSisaBayar}
          />
        )}
        {reservasi.catatan && (
          <BarisRincian
            label="Catatan"
            kelasNilai="min-w-0 whitespace-pre-line break-words text-tinta"
          >
            {reservasi.catatan}
          </BarisRincian>
        )}
      </dl>
      {reservasi.items.length > 0 && (
        <p className="mt-2 text-mikro text-teks-redup">
          Pre-order dibayar di kasir. Perkiraan sisa bayar adalah total
          pre-order dikurangi DP.
        </p>
      )}
    </section>
  );
}

function BantuanAdminSamping({ wa }: { wa: TautanWa }) {
  return (
    <section aria-labelledby="judul-bantuan-admin">
      <h2
        id="judul-bantuan-admin"
        className="font-judul text-lead font-bold text-tinta"
      >
        Ada kendala?
      </h2>
      <p className="mt-2 text-isi text-teks-redup">
        Hubungi admin lewat WhatsApp. Pesan akan berisi data reservasi agar
        admin mudah mengecek.
      </p>
      <a
        href={wa("umum")}
        target="_blank"
        rel="noopener noreferrer"
        className={`${KELAS_TOMBOL_SEKUNDER} mt-3`}
      >
        Hubungi admin lewat WhatsApp
      </a>
    </section>
  );
}

export function SampingPembayaranReservasi({
  reservasi,
  totalPreOrder,
  perkiraanSisaBayar,
  wa,
}: PropsRincian & { wa: TautanWa }) {
  return (
    <aside className="min-w-0 space-y-8 lg:border-l lg:border-garis lg:pl-8">
      <RincianDaftarReservasi
        reservasi={reservasi}
        totalPreOrder={totalPreOrder}
        perkiraanSisaBayar={perkiraanSisaBayar}
      />
      <BantuanAdminSamping wa={wa} />
    </aside>
  );
}
