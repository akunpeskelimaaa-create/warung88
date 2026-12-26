import type { Metadata } from "next";
import { KatalogMenu } from "@/components/publik/katalog-menu";
import { ringkasKatalog } from "@/lib/katalog/format";
import { ambilKatalog } from "@/lib/katalog/layanan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "Daftar menu dan harga Warung 88 di Binjai Utara, lengkap dengan pencarian dan kategori.",
};

export default async function HalamanMenu() {
  const katalog = await ambilKatalog();
  const ringkasan = ringkasKatalog(katalog);

  return (
    <div className="bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24 lg:pt-12">
        <h1 className="font-judul text-judul-besar font-bold text-tinta lg:text-hero">
          Menu Warung 88
        </h1>
        <p className="mt-3 text-lead text-teks-redup tabular-nums">
          {ringkasan.menu} menu - {ringkasan.kategori} kategori
        </p>
        <KatalogMenu katalog={katalog} />
      </div>
    </div>
  );
}
