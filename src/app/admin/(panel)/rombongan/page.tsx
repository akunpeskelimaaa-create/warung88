import type { Metadata } from "next";
import Link from "next/link";
import { TombolAksi } from "@/components/admin/tombol-aksi";
import { wajibAktorAdmin } from "@/lib/admin/sesi";
import { formatJam, tautanWhatsApp } from "@/lib/katalog/format";
import { formatTanggalPanjang } from "@/lib/reservasi/tampilan";
import { normalisasiHalamanRombongan } from "@/lib/rombongan/aturan";
import { ambilDaftarRombongan } from "@/lib/rombongan/layanan";
import { hapusRombonganAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Permintaan rombongan",
};

const KELAS_TOMBOL =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] px-4 py-2 text-isi font-bold";

export default async function HalamanRombonganAdmin({
  searchParams,
}: {
  searchParams: Promise<{ halaman?: string }>;
}) {
  const aktor = await wajibAktorAdmin();
  const params = await searchParams;
  const halaman = normalisasiHalamanRombongan(params.halaman);
  const hasil = await ambilDaftarRombongan(halaman);
  const hrefSebelumnya =
    hasil.halaman > 1 ? `/admin/rombongan?halaman=${hasil.halaman - 1}` : null;
  const hrefBerikutnya =
    hasil.halaman < hasil.totalHalaman
      ? `/admin/rombongan?halaman=${hasil.halaman + 1}`
      : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-judul text-judul text-tinta">
          Permintaan rombongan
        </h1>
        <p className="text-isi text-teks-redup">
          Permintaan rombongan atau acara yang dikirim lewat halaman publik,
          urut tanggal dan jam kedatangan.
        </p>
      </header>

      <section aria-labelledby="judul-daftar-rombongan" className="space-y-4">
        <h2
          id="judul-daftar-rombongan"
          className="font-judul text-judul-kecil text-tinta"
        >
          Daftar permintaan{" "}
          <span className="font-isi text-isi font-bold text-teks-redup">
            ({hasil.total.toLocaleString("id-ID")})
          </span>
        </h2>

        {hasil.daftar.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada permintaan rombongan.
          </p>
        ) : (
          <ul className="space-y-4">
            {hasil.daftar.map((item) => (
              <li key={item.id}>
                <article className="rounded-[2px] border border-garis bg-putih p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-judul text-judul-kecil font-bold text-tinta">
                      {item.nama}
                    </h3>
                    <span className="inline-flex items-center rounded-[2px] border border-garis bg-kertas px-2 py-1 text-mikro font-bold text-tinta">
                      {item.status}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-1 gap-3 text-isi sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-mikro font-medium text-teks-redup">
                        Tanggal
                      </dt>
                      <dd className="mt-1 font-bold text-tinta">
                        {formatTanggalPanjang(item.tanggal)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-mikro font-medium text-teks-redup">
                        Jam
                      </dt>
                      <dd className="mt-1 font-bold text-tinta tabular-nums">
                        {formatJam(item.jam)} WIB
                      </dd>
                    </div>
                    <div>
                      <dt className="text-mikro font-medium text-teks-redup">
                        Jumlah tamu
                      </dt>
                      <dd className="mt-1 font-bold text-tinta tabular-nums">
                        {item.jumlahTamu.toLocaleString("id-ID")} orang
                      </dd>
                    </div>
                    <div>
                      <dt className="text-mikro font-medium text-teks-redup">
                        WhatsApp
                      </dt>
                      <dd className="mt-1">
                        <a
                          href={tautanWhatsApp(item.noWa)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center font-bold text-rumput underline underline-offset-4 hover:text-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
                        >
                          {item.noWa}
                        </a>
                      </dd>
                    </div>
                  </dl>

                  {item.catatan ? (
                    <p className="mt-4 border-t border-garis pt-3 text-isi text-teks-redup">
                      <span className="font-bold text-tinta">Catatan: </span>
                      {item.catatan}
                    </p>
                  ) : null}

                  {aktor.peran === "pemilik" ? (
                    <div className="mt-4 border-t border-garis pt-3">
                      <TombolAksi
                        aksi={hapusRombonganAction}
                        label="Hapus permintaan"
                        labelPending="Menghapus..."
                        kolom={{ id: String(item.id) }}
                        varian="bahaya"
                        konfirmasi={`Hapus permintaan rombongan dari ${item.nama}?`}
                      />
                    </div>
                  ) : null}
                </article>
              </li>
            ))}
          </ul>
        )}

        {hasil.totalHalaman > 1 ? (
          <nav
            aria-label="Halaman permintaan rombongan"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              {hrefSebelumnya ? (
                <Link
                  href={hrefSebelumnya}
                  className={`${KELAS_TOMBOL} border border-garis-kontrol bg-putih text-tinta hover:bg-kertas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
                >
                  Sebelumnya
                </Link>
              ) : null}
              {hrefBerikutnya ? (
                <Link
                  href={hrefBerikutnya}
                  className={`${KELAS_TOMBOL} bg-rumput text-putih hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
                >
                  Berikutnya
                </Link>
              ) : null}
            </div>
            <p className="text-mikro text-teks-redup">
              Halaman {hasil.halaman.toLocaleString("id-ID")} dari{" "}
              {hasil.totalHalaman.toLocaleString("id-ID")}
            </p>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
