import type { Metadata } from "next";
import {
  FormHero,
  FormNomorWa,
  FormPembayaran,
  FormPengaturanUmum,
  FormQris,
} from "@/components/admin/form-pengaturan";
import { KELAS_KARTU, KELAS_SEKUNDER } from "@/components/admin/gaya";
import { PesanFlash } from "@/components/admin/pesan-flash";
import { ambilPengaturanAdmin } from "@/lib/admin/pengelolaan";
import { wajibPemilik } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function HalamanPengaturan({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await wajibPemilik();
  const params = await searchParams;
  const pengaturan = await ambilPengaturanAdmin();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-judul text-judul text-tinta">Pengaturan</h1>
        <p className="text-isi text-teks-redup">
          Ubah identitas warung, aturan reservasi, pembayaran, dan tampilan
          beranda. Perubahan penting tercatat di log aktivitas.
        </p>
      </header>

      <PesanFlash pesan={params.pesan} />

      <nav aria-label="Bagian pengaturan" className="flex flex-wrap gap-2">
        <a href="#pengaturan-umum" className={KELAS_SEKUNDER}>
          Umum
        </a>
        <a href="#nomor-wa" className={KELAS_SEKUNDER}>
          Nomor WA
        </a>
        <a href="#pembayaran" className={KELAS_SEKUNDER}>
          Pembayaran
        </a>
        <a href="#foto-hero" className={KELAS_SEKUNDER}>
          Foto hero
        </a>
      </nav>

      <section
        id="pengaturan-umum"
        aria-labelledby="judul-umum"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-umum"
            className="font-judul text-judul-kecil text-tinta"
          >
            Umum
          </h2>
          <p className="text-isi text-teks-redup">
            Identitas warung, jam buka, aturan slot reservasi, kebijakan DP, dan
            tautan publik.
          </p>
        </div>
        <div className={KELAS_KARTU}>
          <FormPengaturanUmum awal={pengaturan} />
        </div>
      </section>

      <section
        id="nomor-wa"
        aria-labelledby="judul-nomor-wa"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-nomor-wa"
            className="font-judul text-judul-kecil text-tinta"
          >
            Nomor WhatsApp admin
          </h2>
          <p className="text-isi text-teks-redup">
            Nomor yang menerima konfirmasi reservasi dan menjadi tujuan tombol
            WhatsApp pelanggan. Penggantian nomor meminta konfirmasi dan masuk
            log aktivitas.
          </p>
        </div>
        <div className={KELAS_KARTU}>
          <FormNomorWa waAdmin={pengaturan.wa_admin} />
        </div>
      </section>

      <section
        id="pembayaran"
        aria-labelledby="judul-pembayaran"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-pembayaran"
            className="font-judul text-judul-kecil text-tinta"
          >
            Pembayaran
          </h2>
          <p className="text-isi text-teks-redup">
            Kelola gambar QRIS, nama penerima, dan mode demo. Setiap perubahan
            QRIS tercatat di log aktivitas.
          </p>
        </div>
        <div className={`${KELAS_KARTU} space-y-6`}>
          <div className="space-y-3">
            <h3 className="font-judul text-lead font-bold text-tinta">QRIS</h3>
            <FormQris
              qrisUrl={pengaturan.qris_url}
              modeDemo={pengaturan.mode_demo}
            />
          </div>
          <div className="space-y-3 border-t border-garis pt-6">
            <h3 className="font-judul text-lead font-bold text-tinta">
              Nama penerima dan mode demo
            </h3>
            <FormPembayaran
              namaPenerima={pengaturan.nama_penerima}
              modeDemo={pengaturan.mode_demo}
              qrisUrl={pengaturan.qris_url}
            />
          </div>
        </div>
      </section>

      <section
        id="foto-hero"
        aria-labelledby="judul-foto-hero"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-foto-hero"
            className="font-judul text-judul-kecil text-tinta"
          >
            Foto hero beranda
          </h2>
          <p className="text-isi text-teks-redup">
            Foto utama di bagian atas beranda. Jika kosong, beranda memakai foto
            bawaan.
          </p>
        </div>
        <div className={KELAS_KARTU}>
          <FormHero heroUrl={pengaturan.hero_url} />
        </div>
      </section>
    </div>
  );
}
