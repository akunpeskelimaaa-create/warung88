import type { Metadata } from "next";
import { formatJam, tautanWhatsApp } from "@/lib/katalog/format";
import { formatTanggalPanjang } from "@/lib/reservasi/tampilan";
import { ambilDaftarRombongan } from "@/lib/rombongan/layanan";
import { wajibAktorAdmin } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Permintaan rombongan",
};

export default async function HalamanRombonganAdmin() {
  await wajibAktorAdmin();
  const daftar = await ambilDaftarRombongan();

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
            ({daftar.length})
          </span>
        </h2>

        {daftar.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada permintaan rombongan.
          </p>
        ) : (
          <ul className="space-y-4">
            {daftar.map((item) => (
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
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
