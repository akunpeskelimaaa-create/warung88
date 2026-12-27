import type { Metadata } from "next";
import {
  FormArea,
  FormMeja,
  FormTanggalTutup,
} from "@/components/admin/form-meja";
import { KELAS_BADGE, KELAS_SEKUNDER } from "@/components/admin/gaya";
import { PesanFlash } from "@/components/admin/pesan-flash";
import { TombolAksi } from "@/components/admin/tombol-aksi";
import {
  hapusTanggalTutupAction,
  ubahAktifAreaAction,
  ubahAktifMejaAction,
} from "@/app/admin/(panel)/pengelolaan-actions";
import { ambilDataMejaAdmin } from "@/lib/admin/pengelolaan";
import { wajibPemilik } from "@/lib/admin/sesi";
import { formatRupiah } from "@/lib/katalog/format";
import { tanggalJakarta } from "@/lib/reservasi/aturan";
import { formatTanggalPanjang } from "@/lib/reservasi/tampilan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kelola meja",
};

const KELAS_KARTU_ITEM =
  "rounded-[2px] border border-garis bg-putih p-4 sm:p-5";
const KELAS_SUMMARY =
  "inline-flex min-h-11 cursor-pointer items-center text-isi font-bold text-kayu underline underline-offset-2";

export default async function HalamanKelolaMeja({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string | string[] }>;
}) {
  await wajibPemilik();
  const params = await searchParams;
  const data = await ambilDataMejaAdmin();
  const hariIni = tanggalJakarta(new Date());

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-judul text-judul text-tinta">Kelola meja</h1>
        <p className="text-isi text-teks-redup">
          Atur area, meja, dan tanggal tutup. Perubahan langsung berlaku di
          halaman reservasi publik.
        </p>
      </header>

      <PesanFlash pesan={params.pesan} />

      <nav aria-label="Bagian kelola meja" className="flex flex-wrap gap-2">
        <a href="#area" className={KELAS_SEKUNDER}>
          Area ({data.area.length})
        </a>
        <a href="#meja" className={KELAS_SEKUNDER}>
          Meja ({data.meja.length})
        </a>
        <a href="#tanggal-tutup" className={KELAS_SEKUNDER}>
          Tanggal tutup ({data.tanggalTutup.length})
        </a>
      </nav>

      <section
        id="area"
        aria-labelledby="judul-area"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-area"
            className="font-judul text-judul-kecil text-tinta"
          >
            Area{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({data.area.length})
            </span>
          </h2>
          <p className="text-isi text-teks-redup">
            Area menentukan nominal DP per reservasi. Area nonaktif tidak bisa
            dipilih pelanggan dan tercatat di log aktivitas.
          </p>
        </div>

        <details className={KELAS_KARTU_ITEM}>
          <summary className={KELAS_SUMMARY}>Tambah area</summary>
          <div className="mt-4">
            <FormArea />
          </div>
        </details>

        {data.area.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada area.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.area.map((area) => {
              const jumlahMeja = data.meja.filter(
                (meja) => meja.area_id === area.id,
              ).length;
              return (
                <li key={area.id} className={KELAS_KARTU_ITEM}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <h3 className="break-words text-lead font-bold text-tinta">
                        {area.nama}
                      </h3>
                      <p className="text-isi text-tinta">
                        DP {formatRupiah(area.nominal_dp)}
                      </p>
                      {area.deskripsi ? (
                        <p className="break-words text-isi text-teks-redup">
                          {area.deskripsi}
                        </p>
                      ) : (
                        <p className="text-mikro text-teks-redup">
                          Tanpa deskripsi.
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span
                          className={`${KELAS_BADGE} ${
                            area.aktif
                              ? "border-rumput text-rumput"
                              : "text-teks-redup"
                          }`}
                        >
                          {area.aktif ? "Aktif" : "Nonaktif"}
                        </span>
                        <span className="text-mikro text-teks-redup">
                          {jumlahMeja} meja
                        </span>
                      </div>
                    </div>
                    <TombolAksi
                      aksi={ubahAktifAreaAction}
                      label={area.aktif ? "Nonaktifkan" : "Aktifkan"}
                      kolom={{
                        id: String(area.id),
                        aktif: area.aktif ? "0" : "1",
                      }}
                      varian={area.aktif ? "bahaya" : "utama"}
                    />
                  </div>

                  {!area.aktif ? (
                    <p className="mt-3 rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-mikro text-kayu">
                      Area nonaktif: {jumlahMeja} meja di dalamnya tidak tampil
                      di pilihan reservasi publik.
                    </p>
                  ) : null}

                  <details className="mt-4 border-t border-garis pt-3">
                    <summary className={KELAS_SUMMARY}>Ubah area</summary>
                    <div className="mt-3">
                      <FormArea
                        awal={{
                          id: area.id,
                          nama: area.nama,
                          deskripsi: area.deskripsi,
                          nominal_dp: area.nominal_dp,
                          aktif: area.aktif,
                        }}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        id="meja"
        aria-labelledby="judul-meja"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-meja"
            className="font-judul text-judul-kecil text-tinta"
          >
            Meja{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({data.meja.length})
            </span>
          </h2>
          <p className="text-isi text-teks-redup">
            Nomor meja harus unik di semua area. Meja nonaktif atau berada di
            area nonaktif tidak bisa dipesan.
          </p>
        </div>

        {data.area.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Tambah area terlebih dahulu sebelum menambah meja.
          </p>
        ) : (
          <details className={KELAS_KARTU_ITEM}>
            <summary className={KELAS_SUMMARY}>Tambah meja</summary>
            <div className="mt-4">
              <FormMeja area={data.area} />
            </div>
          </details>
        )}

        {data.meja.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada meja.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.meja.map((meja) => (
              <li key={meja.id} className={KELAS_KARTU_ITEM}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words text-lead font-bold text-tinta">
                      Meja {meja.nomor}
                    </h3>
                    <p className="text-isi text-teks-redup">
                      {meja.area_nama} · {meja.kapasitas} orang
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span
                        className={`${KELAS_BADGE} ${
                          meja.aktif
                            ? "border-rumput text-rumput"
                            : "text-teks-redup"
                        }`}
                      >
                        {meja.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                      {!meja.area_aktif ? (
                        <span
                          className={`${KELAS_BADGE} border-kayu text-kayu`}
                        >
                          Area nonaktif
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <TombolAksi
                    aksi={ubahAktifMejaAction}
                    label={meja.aktif ? "Nonaktifkan" : "Aktifkan"}
                    kolom={{
                      id: String(meja.id),
                      aktif: meja.aktif ? "0" : "1",
                    }}
                    varian={meja.aktif ? "bahaya" : "utama"}
                  />
                </div>

                {!meja.area_aktif ? (
                  <p className="mt-3 rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-mikro text-kayu">
                    Area {meja.area_nama} sedang nonaktif. Aktifkan areanya agar
                    meja ini bisa dipesan.
                  </p>
                ) : null}

                <details className="mt-4 border-t border-garis pt-3">
                  <summary className={KELAS_SUMMARY}>Ubah meja</summary>
                  <div className="mt-3">
                    <FormMeja
                      area={data.area}
                      awal={{
                        id: meja.id,
                        area_id: meja.area_id,
                        nomor: meja.nomor,
                        kapasitas: meja.kapasitas,
                        aktif: meja.aktif,
                      }}
                    />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        id="tanggal-tutup"
        aria-labelledby="judul-tanggal-tutup"
        className="scroll-mt-24 space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="judul-tanggal-tutup"
            className="font-judul text-judul-kecil text-tinta"
          >
            Tanggal tutup{" "}
            <span className="font-isi text-isi font-bold text-teks-redup">
              ({data.tanggalTutup.length})
            </span>
          </h2>
          <p className="text-isi text-teks-redup">
            Pelanggan tidak bisa membuat reservasi pada tanggal yang ditutup.
            Tanggal baru tidak boleh tanggal yang sudah lewat.
          </p>
        </div>

        <details className={KELAS_KARTU_ITEM}>
          <summary className={KELAS_SUMMARY}>Tambah tanggal tutup</summary>
          <div className="mt-4">
            <FormTanggalTutup hariIni={hariIni} />
          </div>
        </details>

        {data.tanggalTutup.length === 0 ? (
          <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
            Belum ada tanggal tutup.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.tanggalTutup.map((tanggal) => {
              const sudahLewat = tanggal.tanggal < hariIni;
              return (
                <li key={tanggal.tanggal} className={KELAS_KARTU_ITEM}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <h3 className="break-words text-lead font-bold text-tinta">
                        {formatTanggalPanjang(tanggal.tanggal)}
                      </h3>
                      <p className="text-mikro text-teks-redup">
                        {tanggal.tanggal}
                      </p>
                      <p className="break-words text-isi text-tinta">
                        {tanggal.alasan}
                      </p>
                      {sudahLewat ? (
                        <span className={`${KELAS_BADGE} text-teks-redup`}>
                          Sudah lewat
                        </span>
                      ) : null}
                    </div>
                    <TombolAksi
                      aksi={hapusTanggalTutupAction}
                      label="Hapus"
                      labelPending="Menghapus..."
                      kolom={{ tanggal: tanggal.tanggal }}
                      varian="bahaya"
                    />
                  </div>
                  <details className="mt-4 border-t border-garis pt-3">
                    <summary className={KELAS_SUMMARY}>Ubah alasan</summary>
                    <div className="mt-3">
                      <FormTanggalTutup
                        awal={{
                          tanggal: tanggal.tanggal,
                          alasan: tanggal.alasan,
                        }}
                        hariIni={hariIni}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
