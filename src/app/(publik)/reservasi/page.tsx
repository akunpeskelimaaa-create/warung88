import type { Metadata } from "next";
import Link from "next/link";
import { FormReservasi } from "@/components/reservasi/form-reservasi";
import { formatRentangJam, tautanWhatsApp } from "@/lib/katalog/format";
import { ambilKatalog, ambilPengaturan } from "@/lib/katalog/layanan";
import {
  daftarSlot,
  nilaiAwalReservasi,
  rentangTanggal,
} from "@/lib/reservasi/aturan";
import { daftarMenuPreOrder } from "@/lib/reservasi/preorder";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservasi meja",
  description:
    "Reservasi meja di Warung 88 Binjai Utara. Pilih tanggal, jam kedatangan, jumlah tamu, dan meja favorit Anda.",
};

export default async function HalamanReservasi() {
  const [pengaturan, katalog] = await Promise.all([
    ambilPengaturan(),
    ambilKatalog(),
  ]);
  const katalogPreOrder = daftarMenuPreOrder(katalog);
  const sekarang = new Date();
  const slot = daftarSlot(pengaturan);
  const rentang = rentangTanggal(pengaturan, sekarang);
  const nilaiAwal = nilaiAwalReservasi(pengaturan, sekarang);
  const tersedia = slot.length > 0 && nilaiAwal !== null;
  const waAdmin = tautanWhatsApp(
    pengaturan.waAdmin,
    "Halo admin, saya ingin bertanya tentang reservasi meja.",
  );

  return (
    <div className="bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24 lg:pt-12">
        <p className="text-mikro font-medium text-teks-redup">Warung 88</p>
        <h1 className="mt-3 font-judul text-judul-besar font-bold text-tinta lg:text-hero">
          Reservasi meja
        </h1>
        <p className="mt-3 max-w-2xl text-lead text-teks-redup">
          Pilih tanggal, jam kedatangan, jumlah tamu, dan meja. Reservasi
          dikonfirmasi admin setelah DP diverifikasi.
        </p>
        <p className="mt-2 text-mikro text-teks-redup">
          Jam operasional{" "}
          {formatRentangJam(pengaturan.jamBuka, pengaturan.jamTutup)}.
        </p>

        {tersedia && nilaiAwal ? (
          <FormReservasi
            pengaturan={pengaturan}
            slot={slot}
            rentang={rentang}
            nilaiAwal={nilaiAwal}
            katalogPreOrder={katalogPreOrder}
          />
        ) : (
          <section
            aria-labelledby="judul-reservasi-belum-tersedia"
            className="mt-8 max-w-2xl border border-garis bg-kertas p-5 sm:p-6"
          >
            <h2
              id="judul-reservasi-belum-tersedia"
              className="font-judul text-judul-kecil font-bold text-tinta"
            >
              Reservasi online belum tersedia
            </h2>
            <p className="mt-2 text-isi text-teks-redup">
              Saat ini belum ada jadwal reservasi yang bisa dipesan lewat
              halaman ini. Hubungi admin lewat WhatsApp untuk membantu
              pemesanan, atau lihat menu terlebih dahulu.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              <a
                href={waAdmin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Hubungi admin lewat WhatsApp
              </a>
              <Link
                href="/menu"
                className="inline-flex min-h-11 items-center text-isi font-medium text-tinta underline decoration-garis-kontrol underline-offset-4 transition-colors hover:text-kayu hover:decoration-kayu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Lihat menu
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
