import type { Metadata } from "next";
import Link from "next/link";
import { FormMenu } from "@/components/admin/form-menu";
import { KELAS_KARTU, KELAS_SEKUNDER } from "@/components/admin/gaya";
import { ambilKategoriAdmin } from "@/lib/admin/pengelolaan";
import { wajibPemilik } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tambah menu",
};

export default async function HalamanTambahMenu() {
  await wajibPemilik();
  const kategori = await ambilKategoriAdmin();

  return (
    <div className="space-y-6">
      <header className="flex flex-col items-start gap-3">
        <Link href="/admin/menu" className={KELAS_SEKUNDER}>
          Kembali ke menu
        </Link>
        <div className="space-y-1">
          <h1 className="font-judul text-judul text-tinta">Tambah menu</h1>
          <p className="text-isi text-teks-redup">
            Menu baru langsung tampil di halaman publik kecuali kategori atau
            menunya nonaktif.
          </p>
        </div>
      </header>

      <section className={KELAS_KARTU}>
        <FormMenu kategori={kategori} />
      </section>
    </div>
  );
}
