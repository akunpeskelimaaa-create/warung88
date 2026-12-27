import type { Metadata } from "next";
import Link from "next/link";
import { KartuReservasi } from "@/components/admin/kartu-reservasi";
import { PengingatPembayaran } from "@/components/admin/pengingat-pembayaran";
import {
  ambilDaftarReservasi,
  normalisasiFilterReservasi,
  STATUS_RESERVASI,
} from "@/lib/admin/layanan";
import { wajibAktorAdmin } from "@/lib/admin/sesi";
import { ringkasanStatus } from "@/lib/reservasi/tampilan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar reservasi",
};

export default async function HalamanDaftarReservasi({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const aktor = await wajibAktorAdmin();
  const params = await searchParams;
  const filter = normalisasiFilterReservasi(params);
  const daftar = await ambilDaftarReservasi(filter);
  const adaFilter = filter.status !== "SEMUA" || filter.q.length > 0;
  const tampilCatatanAntrian =
    filter.status === "SEMUA" || filter.status === "WAITING_CONFIRMATION";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-judul text-judul text-tinta">Daftar reservasi</h1>
        <p className="text-isi text-teks-redup">
          Semua reservasi meja Warung 88 sesuai filter.
        </p>
      </header>

      <PengingatPembayaran />

      <form
        method="get"
        action="/admin/reservasi"
        className="grid grid-cols-1 gap-3 rounded-[2px] border border-garis bg-putih p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end"
      >
        <div className="space-y-1">
          <label
            htmlFor="status"
            className="block text-isi font-bold text-tinta"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={filter.status}
            className="min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
          >
            <option value="SEMUA">Semua status</option>
            {STATUS_RESERVASI.map((status) => (
              <option key={status} value={status}>
                {ringkasanStatus(status).label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="q" className="block text-isi font-bold text-tinta">
            Cari
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filter.q}
            maxLength={60}
            autoComplete="off"
            placeholder="Kode, nama, atau nomor WA"
            className="min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 py-2 text-isi font-bold text-putih hover:bg-rumput-gelap"
          >
            Terapkan
          </button>
          {adaFilter ? (
            <Link
              href="/admin/reservasi"
              className="inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 py-2 text-isi font-bold text-tinta hover:bg-kertas"
            >
              Hapus filter
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="judul-daftar" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="judul-daftar"
            className="font-judul text-judul-kecil text-tinta"
          >
            Hasil{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({daftar.length})
            </span>
          </h2>
          {tampilCatatanAntrian ? (
            <p className="text-mikro text-teks-redup">
              Menunggu verifikasi ditampilkan di atas, terlama dulu.
            </p>
          ) : null}
        </div>

        {daftar.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Tidak ada reservasi yang cocok dengan filter ini.
          </p>
        ) : (
          <ul className="space-y-4">
            {daftar.map((reservasi) => (
              <li key={reservasi.id}>
                <KartuReservasi reservasi={reservasi} aktor={aktor} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
