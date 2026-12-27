import type { Metadata } from "next";
import Link from "next/link";
import { wajibPemilik } from "@/lib/admin/sesi";
import { jamWib, tanggalWib } from "@/lib/laporan/aturan";
import {
  ENTITAS_LOG,
  formatJsonLog,
  hitungRentangTampilan,
  labelAksiLog,
  labelEntitas,
  normalisasiFilterLog,
  SEMUA_ENTITAS,
  tautanHalamanLog,
} from "@/lib/log/aturan";
import { ambilLog } from "@/lib/log/layanan";
import { formatTanggalPanjang } from "@/lib/reservasi/tampilan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log aktivitas",
};

const KELAS_TOMBOL =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] px-4 py-2 text-isi font-bold";

function teksWaktu(waktu: string): string {
  const tanggal = tanggalWib(waktu);
  const jam = jamWib(waktu);
  if (!tanggal || !jam) return "Waktu tidak diketahui";
  return `${formatTanggalPanjang(tanggal)} - ${jam} WIB`;
}

function namaPelaku(baris: {
  pelaku_id: string | null;
  pelaku_nama: string | null;
}): string {
  if (baris.pelaku_nama) return baris.pelaku_nama;
  return baris.pelaku_id ? "Tidak diketahui" : "Sistem";
}

export default async function HalamanLog({
  searchParams,
}: {
  searchParams: Promise<{ entitas?: string; halaman?: string }>;
}) {
  await wajibPemilik();
  const params = await searchParams;
  const filter = normalisasiFilterLog(params);
  const hasil = await ambilLog(filter);
  const rentang = hitungRentangTampilan(hasil.total, hasil.halaman);
  const adaFilter = filter.entitas !== SEMUA_ENTITAS;
  const hrefSebelumnya =
    hasil.halaman > 1
      ? tautanHalamanLog(filter.entitas, hasil.halaman - 1)
      : null;
  const hrefBerikutnya =
    hasil.halaman < hasil.totalHalaman
      ? tautanHalamanLog(filter.entitas, hasil.halaman + 1)
      : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-judul text-judul text-tinta">Log aktivitas</h1>
        <p className="text-isi text-teks-redup">
          Catatan perubahan data oleh admin. Waktu ditampilkan dalam WIB.
        </p>
      </header>

      <form
        method="get"
        action="/admin/log"
        className="flex flex-col gap-3 rounded-[2px] border border-garis bg-putih p-4 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <div className="min-w-0 flex-1 space-y-1 sm:max-w-xs">
          <label
            htmlFor="entitas"
            className="block text-isi font-bold text-tinta"
          >
            Entitas
          </label>
          <select
            id="entitas"
            name="entitas"
            defaultValue={filter.entitas}
            className="min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
          >
            <option value={SEMUA_ENTITAS}>Semua entitas</option>
            {ENTITAS_LOG.map((item) => (
              <option key={item.nilai} value={item.nilai}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className={`${KELAS_TOMBOL} bg-rumput text-putih hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
          >
            Tampilkan
          </button>
          {adaFilter ? (
            <Link
              href="/admin/log"
              className={`${KELAS_TOMBOL} border border-garis-kontrol bg-putih text-tinta hover:bg-kertas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu`}
            >
              Semua entitas
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="judul-daftar-log" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="judul-daftar-log"
            className="font-judul text-judul-kecil text-tinta"
          >
            Aktivitas tercatat{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({hasil.total.toLocaleString("id-ID")})
            </span>
          </h2>
          {hasil.total > 0 ? (
            <p className="text-mikro text-teks-redup">
              Menampilkan {rentang.awal.toLocaleString("id-ID")}–
              {rentang.akhir.toLocaleString("id-ID")} dari{" "}
              {hasil.total.toLocaleString("id-ID")} aktivitas
            </p>
          ) : null}
        </div>

        {hasil.baris.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            {adaFilter
              ? "Tidak ada aktivitas untuk entitas ini."
              : "Belum ada aktivitas tercatat."}
          </p>
        ) : (
          <ol className="space-y-3">
            {hasil.baris.map((baris) => {
              const sebelum = formatJsonLog(baris.sebelum);
              const sesudah = formatJsonLog(baris.sesudah);
              return (
                <li key={baris.id}>
                  <article className="rounded-[2px] border border-garis bg-putih p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-judul text-judul-kecil font-bold text-tinta">
                          {labelAksiLog(baris.aksi)}
                        </h3>
                        <p className="text-mikro text-teks-redup">
                          <code className="break-all rounded-[2px] bg-kertas px-1 py-0.5 text-tinta">
                            {baris.aksi}
                          </code>{" "}
                          · {labelEntitas(baris.entitas)}
                          {baris.entitas_id ? ` ${baris.entitas_id}` : ""}
                        </p>
                        <p className="text-isi text-teks-redup">
                          <span className="font-bold text-tinta">Pelaku: </span>
                          {namaPelaku(baris)}
                        </p>
                      </div>
                      <p className="text-mikro text-teks-redup sm:text-right">
                        {teksWaktu(baris.waktu)}
                      </p>
                    </div>

                    {sebelum !== null || sesudah !== null ? (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="min-w-0">
                          <h4 className="text-mikro font-bold text-tinta">
                            Sebelum
                          </h4>
                          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-[2px] border border-garis bg-kertas p-3 text-mikro text-tinta">
                            {sebelum ?? "—"}
                          </pre>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-mikro font-bold text-tinta">
                            Sesudah
                          </h4>
                          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-[2px] border border-garis bg-kertas p-3 text-mikro text-tinta">
                            {sesudah ?? "—"}
                          </pre>
                        </div>
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ol>
        )}

        {hasil.totalHalaman > 1 ? (
          <nav
            aria-label="Halaman log aktivitas"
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
