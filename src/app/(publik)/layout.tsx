import type { ReactNode } from "react";
import { Footer } from "@/components/publik/footer";
import { Header } from "@/components/publik/header";
import { ambilPengaturan } from "@/lib/katalog/layanan";

export const dynamic = "force-dynamic";

export default async function LayoutPublik({
  children,
}: {
  children: ReactNode;
}) {
  const pengaturan = await ambilPengaturan();

  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-[2px] focus:bg-putih focus:px-4 focus:text-isi focus:font-medium focus:text-tinta focus:outline-2 focus:outline-offset-2 focus:outline-kayu"
      >
        Lewati ke konten
      </a>
      <Header namaWarung={pengaturan.namaWarung} />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <Footer pengaturan={pengaturan} />
    </>
  );
}
