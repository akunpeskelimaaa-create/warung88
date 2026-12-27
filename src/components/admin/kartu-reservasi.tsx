import { aksiTersedia, type AktorAdmin } from "@/lib/admin/izin";
import type { ReservasiAdmin } from "@/lib/admin/layanan";
import { formatRupiah, tautanWhatsApp } from "@/lib/katalog/format";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
} from "@/lib/reservasi/preorder";
import {
  formatJamReservasi,
  formatTanggalReservasi,
  formatTanggalWaktuJakarta,
  ringkasanStatus,
} from "@/lib/reservasi/tampilan";
import { FormAksiReservasi } from "./form-aksi-reservasi";

const KELAS_LENCANA: Record<string, string> = {
  PENDING_PAYMENT: "border border-garis-kontrol bg-putih text-tinta",
  WAITING_CONFIRMATION: "bg-kayu text-putih",
  CONFIRMED: "bg-rumput text-putih",
  COMPLETED: "bg-rumput-gelap text-putih",
  REJECTED: "border border-kayu bg-putih text-kayu",
  CANCELLED: "border border-garis-kontrol bg-kertas text-tinta",
  EXPIRED: "border border-garis-kontrol bg-kertas text-teks-redup",
};

export function KartuReservasi({
  reservasi,
  aktor,
}: {
  reservasi: ReservasiAdmin;
  aktor: AktorAdmin;
}) {
  const status = ringkasanStatus(reservasi.status);
  const meja = reservasi.meja
    ? `${reservasi.meja.nomor}, ${reservasi.meja.area?.nama ?? "Area tidak diketahui"}`
    : "Meja tidak tersedia";
  const aksi = aksiTersedia(
    aktor,
    reservasi.status,
    Boolean(reservasi.dp_dikembalikan_pada),
  );
  const pesanWa = `Halo ${reservasi.nama}, ini admin Warung 88 tentang reservasi ${reservasi.kode}.`;
  const totalPreOrder = hitungTotalPreOrder(reservasi.items);
  const perkiraanSisaBayar = hitungPerkiraanSisaBayar(
    totalPreOrder,
    reservasi.nominal_dp,
  );

  return (
    <article className="rounded-[2px] border border-garis bg-putih p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-mikro font-bold tracking-[0.06em] text-kayu">
            {reservasi.kode}
          </p>
          <h3 className="mt-1 break-words font-judul text-lead text-tinta">
            {reservasi.nama}
          </h3>
        </div>
        <span
          className={`inline-flex items-center rounded-[2px] px-2.5 py-1 text-mikro font-bold ${
            KELAS_LENCANA[reservasi.status] ??
            "border border-garis-kontrol bg-kertas text-tinta"
          }`}
        >
          {status.label}
        </span>
      </header>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-isi sm:grid-cols-2">
        <div>
          <dt className="text-mikro font-bold text-teks-redup">Jadwal</dt>
          <dd>
            {formatTanggalReservasi(reservasi.mulai)},{" "}
            {formatJamReservasi(reservasi.mulai)}
          </dd>
        </div>
        <div>
          <dt className="text-mikro font-bold text-teks-redup">Meja</dt>
          <dd>{meja}</dd>
        </div>
        <div>
          <dt className="text-mikro font-bold text-teks-redup">Tamu</dt>
          <dd>{reservasi.jumlah_tamu} orang</dd>
        </div>
        <div>
          <dt className="text-mikro font-bold text-teks-redup">DP</dt>
          <dd>{formatRupiah(reservasi.nominal_dp)}</dd>
        </div>
        <div>
          <dt className="text-mikro font-bold text-teks-redup">Dibuat</dt>
          <dd>{formatTanggalWaktuJakarta(reservasi.dibuat_pada)}</dd>
        </div>
        <div>
          <dt className="text-mikro font-bold text-teks-redup">WhatsApp</dt>
          <dd>
            <a
              href={tautanWhatsApp(reservasi.no_wa, pesanWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-bold text-rumput underline underline-offset-4"
            >
              +{reservasi.no_wa}
            </a>
          </dd>
        </div>
      </dl>

      {reservasi.items.length > 0 && (
        <div className="mt-4 border-t border-garis pt-3 text-isi">
          <p className="text-mikro font-bold text-teks-redup">Pre-order</p>
          <ul className="mt-1.5 space-y-1.5">
            {reservasi.items.map((item, indeks) => (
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
          <dl className="mt-2.5 space-y-1">
            <div className="flex justify-between gap-3">
              <dt>Total pre-order</dt>
              <dd className="font-medium tabular-nums">
                {formatRupiah(totalPreOrder)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Perkiraan sisa bayar</dt>
              <dd className="font-medium text-kayu tabular-nums">
                {formatRupiah(perkiraanSisaBayar)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {reservasi.catatan ? (
        <p className="mt-3 text-isi text-tinta">
          <span className="font-bold">Catatan:</span> {reservasi.catatan}
        </p>
      ) : null}

      {reservasi.alasan ? (
        <p className="mt-2 text-isi text-tinta">
          <span className="font-bold">Alasan:</span> {reservasi.alasan}
        </p>
      ) : null}

      {reservasi.dp_dikembalikan_pada ? (
        <p className="mt-2 text-isi text-rumput">
          <span className="font-bold">DP ditandai dikembalikan</span> pada{" "}
          {formatTanggalWaktuJakarta(reservasi.dp_dikembalikan_pada)}.
        </p>
      ) : null}

      <FormAksiReservasi id={reservasi.id} aksi={aksi} />
    </article>
  );
}
