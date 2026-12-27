"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatRupiah,
  tautanWhatsApp,
  type PengaturanPublik,
} from "@/lib/katalog/format";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
} from "@/lib/reservasi/preorder";
import {
  formatHitungMundur,
  formatJamReservasi,
  formatTanggalReservasi,
  formatTanggalWaktuJakarta,
  pesanWhatsAppReservasi,
  pilihDataReservasi,
  ringkasanStatus,
  type ReservasiTampilan,
} from "@/lib/reservasi/tampilan";

type Props = {
  token: string;
  awal: ReservasiTampilan;
  waktuServer: string;
  pengaturan: PengaturanPublik;
  qrisUrl: string | null;
};

const PERINGKAT_STATUS: Record<string, number> = {
  PENDING_PAYMENT: 0,
  WAITING_CONFIRMATION: 1,
  CONFIRMED: 2,
  COMPLETED: 3,
  EXPIRED: 4,
  REJECTED: 4,
  CANCELLED: 4,
};

const STATUS_DIPANTAU = new Set(["PENDING_PAYMENT", "WAITING_CONFIRMATION"]);
const JEDA_POLLING_MS = 15_000;
const JEDA_CEK_KEDALUWARSA_MS = 5_000;

function peringkat(status: string): number {
  return PERINGKAT_STATUS[status] ?? 0;
}

function kelasLencana(status: string): string {
  if (
    status === "WAITING_CONFIRMATION" ||
    status === "CONFIRMED" ||
    status === "COMPLETED"
  ) {
    return "border-rumput bg-putih text-rumput";
  }
  if (status === "PENDING_PAYMENT") {
    return "border-kayu bg-kertas text-kayu";
  }
  return "border-garis-kontrol bg-kertas text-teks-redup";
}

const KELAS_TOMBOL_SEKUNDER =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-wait disabled:text-teks-redup";

const KELAS_TOMBOL_UTAMA =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-rumput px-5 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-not-allowed disabled:bg-rumput-gelap";

export function PembayaranReservasi({
  token,
  awal,
  waktuServer,
  pengaturan,
  qrisUrl,
}: Props) {
  const [reservasi, setReservasi] = useState<ReservasiTampilan>(awal);
  const [sekarangMs, setSekarangMs] = useState<number>(() => {
    const ms = Date.parse(waktuServer);
    return Number.isFinite(ms) ? ms : Date.parse(awal.kedaluwarsa_pada);
  });
  const [memuatManual, setMemuatManual] = useState(false);
  const [galatPolling, setGalatPolling] = useState<string | null>(null);
  const [galatAksi, setGalatAksi] = useState<string | null>(null);
  const [mengirimSudahBayar, setMengirimSudahBayar] = useState(false);

  const jangkarRef = useRef<{ serverMs: number; perfMs: number } | null>(null);
  const nomorRef = useRef(0);
  const nomorDiterapkanRef = useRef(0);
  const aksiRef = useRef(false);

  const terapkanWaktuServer = useCallback((respons: Response) => {
    const header = respons.headers.get("x-waktu-server");
    if (!header) return;
    const serverMs = Date.parse(header);
    if (!Number.isFinite(serverMs)) return;
    jangkarRef.current = { serverMs, perfMs: performance.now() };
    setSekarangMs(serverMs);
  }, []);

  const perbarui = useCallback(async (): Promise<ReservasiTampilan | null> => {
    const nomor = ++nomorRef.current;

    try {
      const respons = await fetch(
        `/api/reservasi/${encodeURIComponent(token)}`,
        { cache: "no-store" },
      );
      const data = (await respons.json().catch(() => null)) as {
        error?: { pesan?: string };
      } | null;

      if (nomor < nomorDiterapkanRef.current) return null;

      if (!respons.ok) {
        setGalatPolling(
          data?.error?.pesan ??
            "Status gagal diperbarui. Data yang tampil mungkin sudah tidak terbaru.",
        );
        return null;
      }

      nomorDiterapkanRef.current = nomor;
      terapkanWaktuServer(respons);
      const server = pilihDataReservasi(data as unknown as ReservasiTampilan);
      setReservasi((sebelum) =>
        peringkat(server.status) >= peringkat(sebelum.status)
          ? server
          : sebelum,
      );
      setGalatPolling(null);
      return server;
    } catch {
      if (nomor >= nomorDiterapkanRef.current) {
        setGalatPolling(
          "Koneksi terputus. Data yang tampil adalah status terakhir dari server.",
        );
      }
      return null;
    }
  }, [token, terapkanWaktuServer]);

  useEffect(() => {
    if (reservasi.status !== "PENDING_PAYMENT") return;

    if (!jangkarRef.current) {
      const ms = Date.parse(waktuServer);
      jangkarRef.current = {
        serverMs: Number.isFinite(ms) ? ms : Date.now(),
        perfMs: performance.now(),
      };
    }

    const id = window.setInterval(() => {
      const jangkar = jangkarRef.current;
      if (!jangkar) return;
      setSekarangMs(jangkar.serverMs + (performance.now() - jangkar.perfMs));
    }, 250);

    return () => window.clearInterval(id);
  }, [reservasi.status, waktuServer]);

  useEffect(() => {
    if (!STATUS_DIPANTAU.has(reservasi.status)) return;

    const id = window.setInterval(() => {
      void perbarui();
    }, JEDA_POLLING_MS);

    function saatTerlihat() {
      if (document.visibilityState === "visible") void perbarui();
    }
    function saatOnline() {
      void perbarui();
    }

    document.addEventListener("visibilitychange", saatTerlihat);
    window.addEventListener("online", saatOnline);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.removeEventListener("online", saatOnline);
    };
  }, [reservasi.status, perbarui]);

  const batasMs = Date.parse(reservasi.kedaluwarsa_pada);
  const batasValid = Number.isFinite(batasMs);
  const sisaMs = batasValid ? Math.max(0, batasMs - sekarangMs) : 0;
  const habis = batasValid && sisaMs <= 0;

  useEffect(() => {
    if (reservasi.status !== "PENDING_PAYMENT" || !habis) return;
    const segera = window.setTimeout(() => {
      void perbarui();
    }, 0);
    const id = window.setInterval(() => {
      void perbarui();
    }, JEDA_CEK_KEDALUWARSA_MS);
    return () => {
      window.clearTimeout(segera);
      window.clearInterval(id);
    };
  }, [habis, reservasi.status, perbarui]);

  async function kirimSudahBayar() {
    if (aksiRef.current || habis) return;
    aksiRef.current = true;
    setMengirimSudahBayar(true);
    setGalatAksi(null);

    try {
      const respons = await fetch(
        `/api/reservasi/${encodeURIComponent(token)}/sudah-bayar`,
        { method: "POST" },
      );
      const data = (await respons.json().catch(() => null)) as {
        status?: string;
        error?: { kode?: string; pesan?: string };
      } | null;

      if (respons.ok) {
        setReservasi((sebelum) => ({
          ...sebelum,
          status: data?.status ?? "WAITING_CONFIRMATION",
        }));
        void perbarui();
        return;
      }

      if (respons.status === 410) {
        setReservasi((sebelum) => ({ ...sebelum, status: "EXPIRED" }));
        return;
      }

      if (
        respons.status === 409 &&
        data?.error?.kode === "STATUS_TIDAK_VALID"
      ) {
        const server = await perbarui();
        if (server?.status === "PENDING_PAYMENT") {
          setGalatAksi(
            "Status reservasi belum dapat diubah. Muat ulang status lalu coba lagi.",
          );
        }
        return;
      }

      setGalatAksi(
        data?.error?.pesan ??
          "Konfirmasi pembayaran gagal dikirim. Periksa koneksi lalu coba lagi.",
      );
    } catch {
      setGalatAksi(
        "Koneksi terputus. Pembayaran belum tercatat di halaman ini; periksa koneksi lalu coba lagi.",
      );
    } finally {
      aksiRef.current = false;
      setMengirimSudahBayar(false);
    }
  }

  function muatStatusManual() {
    setMemuatManual(true);
    void perbarui().finally(() => setMemuatManual(false));
  }

  const ringkasan = ringkasanStatus(reservasi.status);
  const ringkasanPesan = {
    kode: reservasi.kode,
    nama: reservasi.nama,
    mulai: reservasi.mulai,
    meja: reservasi.meja,
    nominal_dp: reservasi.nominal_dp,
    items: reservasi.items,
  };
  const totalPreOrder = hitungTotalPreOrder(reservasi.items);
  const perkiraanSisaBayar = hitungPerkiraanSisaBayar(
    totalPreOrder,
    reservasi.nominal_dp,
  );
  const wa = (keperluan: "bukti" | "kedaluwarsa" | "umum") =>
    tautanWhatsApp(
      pengaturan.waAdmin,
      pesanWhatsAppReservasi(ringkasanPesan, keperluan),
    );

  return (
    <div className="min-w-0">
      <p className="text-mikro font-medium text-teks-redup">Reservasi meja</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="min-w-0 break-words font-judul text-judul font-bold text-tinta">
          Reservasi {reservasi.kode}
        </h1>
        <span
          className={`inline-flex shrink-0 items-center rounded-[2px] border px-3 py-1 text-mikro font-medium ${kelasLencana(reservasi.status)}`}
        >
          {ringkasan.label}
        </span>
      </div>

      <section
        aria-labelledby="judul-status"
        className="mt-6 border-y border-garis py-6"
      >
        <h2
          id="judul-status"
          className="font-judul text-judul-kecil font-bold text-tinta"
        >
          {ringkasan.judul}
        </h2>
        <p className="mt-2 max-w-2xl text-isi text-teks-redup">
          {ringkasan.keterangan}
        </p>
        {reservasi.alasan && (
          <p className="mt-3 max-w-2xl text-isi text-tinta">
            <span className="font-medium">Alasan:</span> {reservasi.alasan}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={muatStatusManual}
            disabled={memuatManual}
            className={KELAS_TOMBOL_SEKUNDER}
          >
            {memuatManual ? "Memuat status..." : "Muat ulang status"}
          </button>
          {STATUS_DIPANTAU.has(reservasi.status) && (
            <p className="text-mikro text-teks-redup">
              Status diperbarui otomatis setiap 15 detik.
            </p>
          )}
        </div>
      </section>

      {galatPolling && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-kayu bg-kertas p-4"
        >
          <p className="min-w-0 text-isi text-tinta">{galatPolling}</p>
          <button
            type="button"
            onClick={muatStatusManual}
            disabled={memuatManual}
            className={KELAS_TOMBOL_SEKUNDER}
          >
            Coba muat ulang status
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12">
        <div className="min-w-0 space-y-6">
          {reservasi.status === "PENDING_PAYMENT" && (
            <section
              aria-labelledby="judul-pembayaran"
              className="border border-garis bg-putih p-5 sm:p-6"
            >
              <h2
                id="judul-pembayaran"
                className="font-judul text-judul-kecil font-bold text-tinta"
              >
                Pembayaran DP
              </h2>

              <p className="mt-4 font-judul text-judul font-bold text-tinta tabular-nums">
                {formatRupiah(reservasi.nominal_dp)}
              </p>

              {pengaturan.modeDemo && (
                <p
                  role="note"
                  className="mt-4 border border-kayu bg-kertas px-4 py-3 text-isi font-medium text-tinta"
                >
                  Versi percobaan, jangan mentransfer uang
                </p>
              )}

              <div className="mt-5 border-y border-garis py-4">
                <p className="text-mikro text-teks-redup">
                  Sisa waktu pembayaran
                </p>
                <p
                  role="timer"
                  className="mt-1 font-judul text-judul font-bold text-tinta tabular-nums"
                >
                  {formatHitungMundur(sisaMs)}
                </p>
                <p className="mt-1 text-mikro text-teks-redup">
                  Bayar sebelum{" "}
                  {formatTanggalWaktuJakarta(reservasi.kedaluwarsa_pada)}
                </p>
                {habis && (
                  <p
                    role="status"
                    className="mt-2 text-isi font-medium text-kayu"
                  >
                    Waktu pembayaran habis. Memeriksa status reservasi...
                  </p>
                )}
              </div>

              <div className="mt-5 grid gap-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:items-start">
                {qrisUrl ? (
                  <div>
                    <div className="w-full max-w-[13rem] border border-garis bg-putih p-3">
                      <Image
                        src={qrisUrl}
                        alt="Kode QRIS untuk pembayaran DP reservasi"
                        width={512}
                        height={512}
                        unoptimized
                        className="h-auto w-full"
                      />
                    </div>
                    {pengaturan.namaPenerima && (
                      <p className="mt-2 text-mikro text-teks-redup">
                        Atas nama: {pengaturan.namaPenerima}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="border border-garis bg-kertas p-4">
                    <p className="text-isi font-medium text-tinta">
                      Gambar QRIS belum tersedia
                    </p>
                    <p className="mt-1 text-mikro text-teks-redup">
                      Minta QRIS pembayaran ke admin lewat WhatsApp.
                    </p>
                    <a
                      href={wa("umum")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${KELAS_TOMBOL_SEKUNDER} mt-3`}
                    >
                      Minta QRIS lewat WhatsApp
                    </a>
                  </div>
                )}

                <div className="min-w-0">
                  <h3 className="font-judul text-lead font-bold text-tinta">
                    Cara membayar
                  </h3>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-isi text-teks-redup">
                    <li>Scan QRIS atau minta gambar QRIS ke admin.</li>
                    <li>Transfer tepat sebesar nominal DP.</li>
                    <li>
                      Klik Saya sudah bayar, lalu kirim screenshot halaman ini
                      beserta bukti transfer ke WhatsApp admin.
                    </li>
                  </ol>
                  <p className="mt-2 text-mikro text-teks-redup">
                    Meja ditahan sampai admin memverifikasi pembayaran.
                  </p>
                </div>
              </div>

              {galatAksi && (
                <div
                  role="alert"
                  className="mt-5 border border-kayu bg-kertas p-4"
                >
                  <p className="text-isi text-tinta">{galatAksi}</p>
                </div>
              )}

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => void kirimSudahBayar()}
                  disabled={habis || mengirimSudahBayar}
                  className={KELAS_TOMBOL_UTAMA}
                >
                  {habis
                    ? "Waktu pembayaran habis"
                    : mengirimSudahBayar
                      ? "Mengirim konfirmasi..."
                      : "Saya sudah bayar"}
                </button>
              </div>
            </section>
          )}

          {reservasi.status === "WAITING_CONFIRMATION" && (
            <section
              aria-labelledby="judul-langkah"
              className="border border-garis bg-putih p-5 sm:p-6"
            >
              <h2
                id="judul-langkah"
                className="font-judul text-judul-kecil font-bold text-tinta"
              >
                Langkah berikutnya
              </h2>
              <p className="mt-2 text-isi text-teks-redup">
                Tombol di bawah membuka WhatsApp dengan pesan berisi kode, nama,
                tanggal, jam, meja, dan nominal DP. Lampirkan screenshot halaman
                ini beserta bukti transfer.
              </p>
              <a
                href={wa("bukti")}
                target="_blank"
                rel="noopener noreferrer"
                className={`${KELAS_TOMBOL_UTAMA} mt-5`}
              >
                Kirim bukti ke WhatsApp
              </a>
            </section>
          )}

          {reservasi.status === "EXPIRED" && (
            <section
              aria-labelledby="judul-kedaluwarsa"
              className="border border-garis bg-putih p-5 sm:p-6"
            >
              <h2
                id="judul-kedaluwarsa"
                className="font-judul text-judul-kecil font-bold text-tinta"
              >
                Kirim kode reservasi
              </h2>
              <p className="mt-2 text-isi text-teks-redup">
                Jika Anda sudah transfer, kirim kode reservasi ke WhatsApp admin
                agar dicek. Tombol di bawah membuka WhatsApp dengan data
                reservasi.
              </p>
              <a
                href={wa("kedaluwarsa")}
                target="_blank"
                rel="noopener noreferrer"
                className={`${KELAS_TOMBOL_UTAMA} mt-5`}
              >
                Kirim kode reservasi ke WhatsApp
              </a>
            </section>
          )}

          {(reservasi.status === "CONFIRMED" ||
            reservasi.status === "COMPLETED") && (
            <section
              aria-labelledby="judul-kode-reservasi"
              className="border border-garis bg-putih p-5 sm:p-6"
            >
              <h2
                id="judul-kode-reservasi"
                className="font-judul text-lead font-bold text-tinta"
              >
                Kode reservasi
              </h2>
              <p className="mt-2 break-words font-judul text-judul font-bold tracking-wide text-tinta">
                {reservasi.kode}
              </p>
              <p className="mt-2 text-isi text-teks-redup">
                Tunjukkan halaman ini atau sebutkan kode reservasi saat datang.
              </p>
            </section>
          )}

          {(reservasi.status === "REJECTED" ||
            reservasi.status === "CANCELLED" ||
            !PERINGKAT_STATUS[reservasi.status]) && (
            <section
              aria-labelledby="judul-bantuan"
              className="border border-garis bg-putih p-5 sm:p-6"
            >
              <h2
                id="judul-bantuan"
                className="font-judul text-judul-kecil font-bold text-tinta"
              >
                Hubungi admin
              </h2>
              <p className="mt-2 text-isi text-teks-redup">
                Hubungi admin lewat WhatsApp bila ada pertanyaan tentang
                reservasi ini. Tombol di bawah membuka WhatsApp dengan data
                reservasi.
              </p>
              <a
                href={wa("umum")}
                target="_blank"
                rel="noopener noreferrer"
                className={`${KELAS_TOMBOL_UTAMA} mt-5`}
              >
                Hubungi admin lewat WhatsApp
              </a>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-8 lg:border-l lg:border-garis lg:pl-8">
          <section aria-labelledby="judul-rincian">
            <h2
              id="judul-rincian"
              className="font-judul text-judul-kecil font-bold text-tinta"
            >
              Rincian reservasi
            </h2>
            <dl className="mt-4 divide-y divide-garis border-y border-garis text-isi">
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Kode</dt>
                <dd className="min-w-0 break-words text-tinta">
                  {reservasi.kode}
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Nama</dt>
                <dd className="min-w-0 break-words text-tinta">
                  {reservasi.nama}
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Tanggal</dt>
                <dd className="min-w-0 text-tinta">
                  {formatTanggalReservasi(reservasi.mulai)}
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Jam</dt>
                <dd className="min-w-0 text-tinta">
                  {formatJamReservasi(reservasi.mulai)}
                  <span className="block text-mikro text-teks-redup">
                    Sampai {formatJamReservasi(reservasi.selesai)}
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Meja</dt>
                <dd className="min-w-0 text-tinta">
                  {reservasi.meja.nomor} ({reservasi.meja.area})
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Tamu</dt>
                <dd className="min-w-0 text-tinta tabular-nums">
                  {reservasi.jumlah_tamu} orang
                </dd>
              </div>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-teks-redup">Nominal DP</dt>
                <dd className="min-w-0 font-medium text-kayu tabular-nums">
                  {formatRupiah(reservasi.nominal_dp)}
                </dd>
              </div>
              {reservasi.items.length > 0 && (
                <>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-teks-redup">Pre-order</dt>
                    <dd className="min-w-0 text-tinta">
                      <ul className="space-y-1.5">
                        {reservasi.items.map((item, indeks) => (
                          <li
                            key={`${item.nama_saat_pesan}-${indeks}`}
                            className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"
                          >
                            <span className="min-w-0 break-words">
                              {item.nama_saat_pesan}{" "}
                              <span className="whitespace-nowrap text-mikro text-teks-redup tabular-nums">
                                x{item.jumlah}
                              </span>
                            </span>
                            <span className="shrink-0 tabular-nums">
                              {formatRupiah(
                                item.harga_saat_pesan * item.jumlah,
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-teks-redup">Total pre-order</dt>
                    <dd className="min-w-0 text-tinta tabular-nums">
                      {formatRupiah(totalPreOrder)}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-teks-redup">Perkiraan sisa bayar</dt>
                    <dd className="min-w-0 font-medium text-tinta tabular-nums">
                      {formatRupiah(perkiraanSisaBayar)}
                    </dd>
                  </div>
                </>
              )}
              {reservasi.catatan && (
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                  <dt className="text-teks-redup">Catatan</dt>
                  <dd className="min-w-0 whitespace-pre-line break-words text-tinta">
                    {reservasi.catatan}
                  </dd>
                </div>
              )}
            </dl>
            {reservasi.items.length > 0 && (
              <p className="mt-2 text-mikro text-teks-redup">
                Pre-order dibayar di kasir. Perkiraan sisa bayar adalah total
                pre-order dikurangi DP.
              </p>
            )}
          </section>

          <section aria-labelledby="judul-bantuan-admin">
            <h2
              id="judul-bantuan-admin"
              className="font-judul text-lead font-bold text-tinta"
            >
              Ada kendala?
            </h2>
            <p className="mt-2 text-isi text-teks-redup">
              Hubungi admin lewat WhatsApp. Pesan akan berisi data reservasi
              agar admin mudah mengecek.
            </p>
            <a
              href={wa("umum")}
              target="_blank"
              rel="noopener noreferrer"
              className={`${KELAS_TOMBOL_SEKUNDER} mt-3`}
            >
              Hubungi admin lewat WhatsApp
            </a>
          </section>
        </aside>
      </div>
    </div>
  );
}
