import type { Metadata } from "next";
import Link from "next/link";
import { KartuReservasi } from "@/components/admin/kartu-reservasi";
import { PengingatPembayaran } from "@/components/admin/pengingat-pembayaran";
import { ambilAntrianVerifikasi } from "@/lib/admin/layanan";
import { wajibAktorAdmin } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Antrian verifikasi",
};

export default async function HalamanAntrianAdmin() {
  const aktor = await wajibAktorAdmin();
  const antrian = await ambilAntrianVerifikasi();

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-judul text-judul text-tinta">Antrian verifikasi</h1>
        <p className="text-isi text-teks-redup">
          Reservasi yang sudah menandai pembayaran dan menunggu dicek, terlama
          dulu.
        </p>
      </header>

      <PengingatPembayaran />

      <section aria-labelledby="judul-antrian" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="judul-antrian"
            className="font-judul text-judul-kecil text-tinta"
          >
            Menunggu verifikasi{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({antrian.length})
            </span>
          </h2>
          <Link
            href="/admin/reservasi"
            className="inline-flex min-h-11 items-center rounded-[2px] border border-garis-kontrol bg-putih px-4 py-2 text-isi font-bold text-tinta hover:bg-kertas"
          >
            Lihat semua reservasi
          </Link>
        </div>

        {antrian.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Tidak ada reservasi yang menunggu verifikasi.
          </p>
        ) : (
          <ul className="space-y-4">
            {antrian.map((reservasi) => (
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
