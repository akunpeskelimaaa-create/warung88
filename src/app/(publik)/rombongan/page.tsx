import type { Metadata } from "next";
import Link from "next/link";
import { FormRombongan } from "@/components/publik/form-rombongan";
import { formatRentangJam, tautanWhatsApp } from "@/lib/katalog/format";
import { ambilPengaturan } from "@/lib/katalog/layanan";
import {
  daftarSlotRombongan,
  rentangTanggalRombongan,
} from "@/lib/rombongan/aturan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Permintaan rombongan",
  description:
    "Kirim permintaan reservasi rombongan atau acara di Warung 88 Binjai Utara. Admin akan menghubungi Anda lewat WhatsApp.",
};

export default async function HalamanRombongan() {
  const pengaturan = await ambilPengaturan();
  const slot = daftarSlotRombongan(pengaturan);
  const rentang = rentangTanggalRombongan(pengaturan, new Date());
  const waAdmin = tautanWhatsApp(
    pengaturan.waAdmin,
    "Halo admin, saya ingin bertanya tentang permintaan rombongan.",
  );

  return (
    <div className="bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24 lg:pt-12">
        <p className="text-mikro font-medium text-teks-redup">Warung 88</p>
        <h1 className="mt-3 font-judul text-judul-besar font-bold text-tinta lg:text-hero">
          Permintaan rombongan
        </h1>
        <p className="mt-3 max-w-2xl text-lead text-teks-redup">
          Untuk kumpul keluarga, acara kantor, atau komunitas. Isi data
          rombongan Anda, lalu admin akan menghubungi lewat WhatsApp untuk
          konfirmasi ketersediaan dan DP.
        </p>
        <p className="mt-2 text-mikro text-teks-redup">
          Jam operasional{" "}
          {formatRentangJam(pengaturan.jamBuka, pengaturan.jamTutup)}.
        </p>

        {slot.length > 0 ? (
          <FormRombongan
            jamBuka={pengaturan.jamBuka}
            jamTutup={pengaturan.jamTutup}
            slot={slot}
            rentang={rentang}
          />
        ) : (
          <section
            aria-labelledby="judul-rombongan-belum-tersedia"
            className="mt-8 max-w-2xl border border-garis bg-kertas p-5 sm:p-6"
          >
            <h2
              id="judul-rombongan-belum-tersedia"
              className="font-judul text-judul-kecil font-bold text-tinta"
            >
              Permintaan rombongan belum tersedia
            </h2>
            <p className="mt-2 text-isi text-teks-redup">
              Saat ini belum ada jadwal yang bisa diajukan lewat halaman ini.
              Hubungi admin lewat WhatsApp untuk membantu pemesanan, atau lihat
              menu terlebih dahulu.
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
