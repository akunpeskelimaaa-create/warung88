import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormMenu } from "@/components/admin/form-menu";
import {
  KELAS_BADGE,
  KELAS_KARTU,
  KELAS_SEKUNDER,
} from "@/components/admin/gaya";
import {
  ambilKategoriAdmin,
  ambilMenuAdminById,
} from "@/lib/admin/pengelolaan";
import { wajibPemilik } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ubah menu",
};

export default async function HalamanUbahMenu({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await wajibPemilik();
  const { id: mentah } = await params;
  const id = Number(mentah);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [kategori, menu] = await Promise.all([
    ambilKategoriAdmin(),
    ambilMenuAdminById(id),
  ]);
  if (!menu) notFound();

  return (
    <div className="space-y-6">
      <header className="flex flex-col items-start gap-3">
        <Link href="/admin/menu" className={KELAS_SEKUNDER}>
          Kembali ke menu
        </Link>
        <div className="space-y-2">
          <h1 className="font-judul text-judul text-tinta">Ubah menu</h1>
          <p className="text-isi text-teks-redup">
            Perbarui data menu. Perubahan harga tercatat di log aktivitas.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`${KELAS_BADGE} ${
                menu.aktif ? "border-rumput text-rumput" : "text-teks-redup"
              }`}
            >
              {menu.aktif ? "Aktif" : "Nonaktif"}
            </span>
            <span
              className={`${KELAS_BADGE} ${
                menu.tersedia
                  ? "border-rumput text-rumput"
                  : "border-kayu text-kayu"
              }`}
            >
              {menu.tersedia ? "Tersedia" : "Habis"}
            </span>
          </div>
        </div>
      </header>

      {!menu.kategori_aktif ? (
        <p className="rounded-[2px] border border-kayu bg-putih px-4 py-3 text-isi text-kayu">
          Kategori menu ini sedang nonaktif. Menu tetap tersimpan, tetapi tidak
          tampil di halaman publik sampai kategorinya diaktifkan.
        </p>
      ) : null}

      {!menu.aktif ? (
        <p className="rounded-[2px] border border-garis bg-putih px-4 py-3 text-isi text-teks-redup">
          Menu ini sedang nonaktif dan tidak tampil di halaman publik. Centang
          atau aktifkan kembali dari daftar menu bila siap ditampilkan.
        </p>
      ) : null}

      <section className={KELAS_KARTU}>
        <FormMenu
          kategori={kategori}
          awal={{
            id: menu.id,
            kategori_id: menu.kategori_id,
            nama: menu.nama,
            harga: menu.harga,
            satuan: menu.satuan,
            urutan: menu.urutan,
            tersedia: menu.tersedia,
            aktif: menu.aktif,
            foto_url: menu.foto_url,
          }}
        />
      </section>
    </div>
  );
}
