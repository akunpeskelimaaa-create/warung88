"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU_PEMILIK = [
  { href: "/admin", label: "Antrian", cocok: "/admin" },
  { href: "/admin/reservasi", label: "Reservasi", cocok: "/admin/reservasi" },
  {
    href: "/admin/rombongan",
    label: "Rombongan",
    cocok: "/admin/rombongan",
  },
  { href: "/admin/menu", label: "Menu", cocok: "/admin/menu" },
  { href: "/admin/meja", label: "Meja", cocok: "/admin/meja" },
  { href: "/admin/laporan", label: "Laporan", cocok: "/admin/laporan" },
  { href: "/admin/log", label: "Log aktivitas", cocok: "/admin/log" },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan",
    cocok: "/admin/pengaturan",
  },
] as const;

const MENU_KASIR = [
  { href: "/admin", label: "Antrian", cocok: "/admin" },
  { href: "/admin/reservasi", label: "Reservasi", cocok: "/admin/reservasi" },
  {
    href: "/admin/rombongan",
    label: "Rombongan",
    cocok: "/admin/rombongan",
  },
  { href: "/admin/menu", label: "Menu", cocok: "/admin/menu" },
] as const;

export function NavAdmin({ peran }: { peran: "pemilik" | "kasir" }) {
  const pathname = usePathname();
  const menu = peran === "pemilik" ? MENU_PEMILIK : MENU_KASIR;

  return (
    <nav aria-label="Navigasi admin" className="flex flex-wrap gap-2">
      {menu.map((item) => {
        const aktif =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.cocok);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={aktif ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-[2px] px-4 py-2 text-isi font-bold ${
              aktif
                ? "bg-rumput text-putih"
                : "border border-garis-kontrol bg-putih text-tinta hover:bg-kertas"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
