import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavAdmin } from "@/components/admin/nav-admin";
import { TombolKeluar } from "@/components/admin/tombol-keluar";
import { wajibAktorAdmin } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function LayoutPanelAdmin({
  children,
}: {
  children: ReactNode;
}) {
  const aktor = await wajibAktorAdmin();
  const labelPeran = aktor.peran === "pemilik" ? "Pemilik" : "Kasir";

  return (
    <div className="min-h-dvh bg-kertas">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-[2px] focus:bg-putih focus:px-4 focus:text-isi focus:font-medium focus:text-tinta focus:outline-2 focus:outline-offset-2 focus:outline-kayu"
      >
        Lewati ke konten
      </a>
      <header className="border-b border-garis bg-putih">
        <div className="mx-auto flex max-w-[75rem] flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center font-judul text-lead font-bold text-tinta"
            >
              Warung 88
              <span className="ml-2 text-mikro font-bold uppercase tracking-[0.08em] text-kayu">
                Admin
              </span>
            </Link>
            <div className="lg:hidden">
              <TombolKeluar />
            </div>
          </div>
          <NavAdmin peran={aktor.peran} />
          <p className="text-mikro text-teks-redup lg:hidden">
            Masuk sebagai{" "}
            <span className="font-bold text-tinta">{aktor.nama}</span> (
            {labelPeran})
          </p>
          <div className="hidden items-center gap-3 lg:flex">
            <p className="text-isi text-tinta">
              <span className="font-bold">{aktor.nama}</span>
              <span className="text-teks-redup"> · {labelPeran}</span>
            </p>
            <TombolKeluar />
          </div>
        </div>
      </header>
      <main
        id="konten"
        className="mx-auto w-full max-w-[75rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-8"
      >
        {children}
      </main>
    </div>
  );
}
