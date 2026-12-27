import type { Metadata } from "next";
import Link from "next/link";
import { wajibPemilik } from "@/lib/admin/sesi";
import { formatRupiah } from "@/lib/katalog/format";
import {
  jamWib,
  normalisasiPeriodeLaporan,
  ringkasLaporan,
  tanggalWib,
} from "@/lib/laporan/aturan";
import { ambilLaporan } from "@/lib/laporan/layanan";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
} from "@/lib/reservasi/preorder";
import {
  formatTanggalPanjang,
  ringkasanStatus,
} from "@/lib/reservasi/tampilan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Laporan reservasi",
};

const KELAS_TOMBOL =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] px-4 py-2 text-isi font-bold";

const KELAS_INPUT =
  "min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta";

export default async function HalamanLaporan({
  searchParams,
}: {
  searchParams: Promise<{ mulai?: string; sampai?: string }>;
}) {
  await wajibPemilik();
  const params = await searchParams;
  const periode = normalisasiPeriodeLaporan(params, new Date());
  const daftar = await ambilLaporan(periode);
  const ringkasan = ringkasLaporan(daftar);
  const tautanEkspor = `/admin/laporan/ekspor?mulai=${encodeURIComponent(periode.mulai)}&sampai=${encodeURIComponent(periode.sampai)}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-judul text-judul text-tinta">Laporan reservasi</h1>
        <p className="text-isi text-teks-redup">
          Ringkasan reservasi berdasarkan tanggal dan jam kedatangan (WIB).
        </p>
      </header>

      <form
        method="get"
        action="/admin/laporan"
        className="grid grid-cols-1 gap-3 rounded-[2px] border border-garis bg-putih p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
      >
        <div className="space-y-1">
          <label
            htmlFor="mulai"
            className="block text-isi font-bold text-tinta"
          >
            Mulai
          </label>
          <input
            id="mulai"
            name="mulai"
            type="date"
            required
            defaultValue={periode.mulai}
            className={KELAS_INPUT}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="sampai"
            className="block text-isi font-bold text-tinta"
          >
            Sampai
          </label>
          <input
            id="sampai"
            name="sampai"
            type="date"
            required
            defaultValue={periode.sampai}
            className={KELAS_INPUT}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className={`${KELAS_TOMBOL} bg-rumput text-putih hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
          >
            Tampilkan
          </button>
          <Link
            href="/admin/laporan"
            className={`${KELAS_TOMBOL} border border-garis-kontrol bg-putih text-tinta hover:bg-kertas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
          >
            Bulan ini
          </Link>
          <a
            href={tautanEkspor}
            className={`${KELAS_TOMBOL} bg-rumput text-putih hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
          >
            Ekspor CSV
          </a>
        </div>
      </form>

      <section aria-labelledby="judul-ringkasan" className="space-y-4">
        <h2
          id="judul-ringkasan"
          className="font-judul text-judul-kecil text-tinta"
        >
          Ringkasan periode
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-[2px] border border-garis bg-putih p-4">
            <dt className="text-mikro font-medium text-teks-redup">
              Jumlah reservasi
            </dt>
            <dd className="mt-1 font-judul text-judul-kecil font-bold text-tinta tabular-nums">
              {ringkasan.jumlahReservasi}
            </dd>
          </div>
          <div className="rounded-[2px] border border-garis bg-putih p-4">
            <dt className="text-mikro font-medium text-teks-redup">
              Jumlah tamu
            </dt>
            <dd className="mt-1 font-judul text-judul-kecil font-bold text-tinta tabular-nums">
              {ringkasan.jumlahTamu.toLocaleString("id-ID")}
            </dd>
          </div>
          <div className="rounded-[2px] border border-garis bg-putih p-4">
            <dt className="text-mikro font-medium text-teks-redup">
              DP terkonfirmasi
            </dt>
            <dd className="mt-1 font-judul text-judul-kecil font-bold text-tinta tabular-nums">
              {formatRupiah(ringkasan.dpTerkonfirmasi)}
            </dd>
          </div>
          <div className="rounded-[2px] border border-garis bg-putih p-4">
            <dt className="text-mikro font-medium text-teks-redup">
              Total pre-order
            </dt>
            <dd className="mt-1 font-judul text-judul-kecil font-bold text-tinta tabular-nums">
              {formatRupiah(ringkasan.totalPreOrder)}
            </dd>
          </div>
          <div className="rounded-[2px] border border-garis bg-putih p-4">
            <dt className="text-mikro font-medium text-teks-redup">
              Perkiraan sisa bayar
            </dt>
            <dd className="mt-1 font-judul text-judul-kecil font-bold text-tinta tabular-nums">
              {formatRupiah(ringkasan.perkiraanSisaBayar)}
            </dd>
            <p className="mt-1 text-mikro text-teks-redup">
              Dari reservasi terkonfirmasi dan selesai.
            </p>
          </div>
        </dl>

        <ul className="flex flex-wrap gap-2" aria-label="Jumlah per status">
          {Object.entries(ringkasan.perStatus).map(([status, jumlah]) => (
            <li
              key={status}
              className="inline-flex items-center rounded-[2px] border border-garis bg-kertas px-2 py-1 text-mikro font-bold text-tinta"
            >
              {ringkasanStatus(status).label}:{" "}
              <span className="ml-1 tabular-nums">{jumlah}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-daftar-laporan" className="space-y-4">
        <h2
          id="judul-daftar-laporan"
          className="font-judul text-judul-kecil text-tinta"
        >
          Reservasi pada periode{" "}
          <span className="font-isi text-isi font-bold text-teks-redup">
            ({daftar.length})
          </span>
        </h2>

        {daftar.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Tidak ada reservasi pada periode ini.
          </p>
        ) : (
          <ul className="space-y-4">
            {daftar.map((item) => {
              const totalPreOrder = hitungTotalPreOrder(item.items);
              const sisaBayar = hitungPerkiraanSisaBayar(
                totalPreOrder,
                item.nominal_dp,
              );
              return (
                <li key={item.id}>
                  <article className="rounded-[2px] border border-garis bg-putih p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-judul text-judul-kecil font-bold text-tinta">
                        {item.kode} - {item.nama}
                      </h3>
                      <span className="inline-flex items-center rounded-[2px] border border-garis bg-kertas px-2 py-1 text-mikro font-bold text-tinta">
                        {ringkasanStatus(item.status).label}
                      </span>
                    </div>
                    <p className="mt-2 text-isi text-teks-redup">
                      {formatTanggalPanjang(tanggalWib(item.mulai))} -{" "}
                      {jamWib(item.mulai)} WIB -{" "}
                      {item.jumlah_tamu.toLocaleString("id-ID")} tamu
                    </p>
                    <dl className="mt-3 grid grid-cols-1 gap-2 text-isi sm:grid-cols-3">
                      <div>
                        <dt className="text-mikro font-medium text-teks-redup">
                          DP
                        </dt>
                        <dd className="font-bold text-tinta tabular-nums">
                          {formatRupiah(item.nominal_dp)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-mikro font-medium text-teks-redup">
                          Total pre-order
                        </dt>
                        <dd className="font-bold text-tinta tabular-nums">
                          {formatRupiah(totalPreOrder)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-mikro font-medium text-teks-redup">
                          Perkiraan sisa bayar
                        </dt>
                        <dd className="font-bold text-tinta tabular-nums">
                          {formatRupiah(sisaBayar)}
                        </dd>
                      </div>
                    </dl>
                    {item.items.length > 0 ? (
                      <p className="mt-3 text-isi text-teks-redup">
                        <span className="font-bold text-tinta">
                          Pre-order:{" "}
                        </span>
                        {item.items
                          .map(
                            (preOrder) =>
                              `${preOrder.nama_saat_pesan} x${preOrder.jumlah}`,
                          )
                          .join("; ")}
                      </p>
                    ) : null}
                    {item.catatan ? (
                      <p className="mt-2 text-isi text-teks-redup">
                        <span className="font-bold text-tinta">Catatan: </span>
                        {item.catatan}
                      </p>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
