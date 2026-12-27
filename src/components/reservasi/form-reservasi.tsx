"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  formatRupiah,
  tautanWhatsApp,
  type KelompokMenu,
  type PengaturanPublik,
} from "@/lib/katalog/format";
import { normalisasiNoWa } from "@/lib/reservasi/aturan";
import {
  ringkasPilihanPreOrder,
  type PilihanPreOrder,
} from "@/lib/reservasi/preorder";
import {
  formatSlot,
  formatTanggalPanjang,
  type MejaDenah,
} from "@/lib/reservasi/tampilan";
import { DenahMeja } from "./denah-meja";
import { PemilihPreOrder } from "./pemilih-preorder";

type Props = {
  pengaturan: PengaturanPublik;
  slot: string[];
  rentang: { min: string; maks: string };
  nilaiAwal: { tanggal: string; jam: string };
  katalogPreOrder: KelompokMenu[];
};

type KunciGalat =
  "tanggal" | "jam" | "tamu" | "meja" | "nama" | "no_wa" | "setuju";

type GalatUmum = {
  pesan: string;
  tautanWa?: boolean;
};

const URUTAN_GALAT: KunciGalat[] = [
  "tanggal",
  "jam",
  "tamu",
  "meja",
  "nama",
  "no_wa",
  "setuju",
];

const KELAS_KONTROL_DASAR =
  "w-full rounded-[2px] border bg-putih px-3 text-isi text-tinta placeholder:text-teks-redup focus:border-rumput focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu";

function kelasKontrol(adaGalat: boolean, tinggi = true): string {
  const ukuran = tinggi ? "h-12" : "min-h-28 py-3";
  return `${KELAS_KONTROL_DASAR} ${ukuran} ${adaGalat ? "border-kayu" : "border-garis-kontrol"}`;
}

function buatKunciIdempotensi(): string {
  if ("randomUUID" in crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const acak = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(acak, (nilai) => nilai.toString(16).padStart(2, "0")).join(
    "",
  );
}

export function FormReservasi({
  pengaturan,
  slot,
  rentang,
  nilaiAwal,
  katalogPreOrder,
}: Props) {
  const router = useRouter();
  const [tanggal, setTanggal] = useState(nilaiAwal.tanggal);
  const [jam, setJam] = useState(nilaiAwal.jam);
  const [tamu, setTamu] = useState("2");
  const [nama, setNama] = useState("");
  const [noWa, setNoWa] = useState("");
  const [catatan, setCatatan] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [pilihanPreOrder, setPilihanPreOrder] = useState<PilihanPreOrder>({});

  type HasilMeja = {
    kunci: string;
    meja: MejaDenah[];
    galat: string | null;
  };
  const [hasilMeja, setHasilMeja] = useState<HasilMeja | null>(null);
  const [mejaTerpilih, setMejaTerpilih] = useState<number | null>(null);
  const [cobaUlang, setCobaUlang] = useState(0);

  const [galatForm, setGalatForm] = useState<
    Partial<Record<KunciGalat, string>>
  >({});
  const [galatUmum, setGalatUmum] = useState<GalatUmum | null>(null);
  const [mengirim, setMengirim] = useState(false);

  const refTanggal = useRef<HTMLInputElement>(null);
  const refJam = useRef<HTMLSelectElement>(null);
  const refTamu = useRef<HTMLInputElement>(null);
  const refDenah = useRef<HTMLDivElement>(null);
  const refNama = useRef<HTMLInputElement>(null);
  const refWa = useRef<HTMLInputElement>(null);
  const refSetuju = useRef<HTMLInputElement>(null);

  const kirimRef = useRef(false);
  const kunciRef = useRef<string | null>(null);
  const payloadKunciRef = useRef<string | null>(null);

  const tamuAngka = Number(tamu);
  const tamuValid =
    /^\d+$/.test(tamu.trim()) && Number.isInteger(tamuAngka) && tamuAngka >= 1;
  const kunciMeja =
    tanggal && jam && tamuValid
      ? `${tanggal}|${jam}|${tamuAngka}|${cobaUlang}`
      : null;
  const hasilAktif =
    kunciMeja !== null && hasilMeja?.kunci === kunciMeja ? hasilMeja : null;
  const meja = hasilAktif && !hasilAktif.galat ? hasilAktif.meja : [];
  const galatMeja = hasilAktif?.galat ?? null;
  const memuatMeja = kunciMeja !== null && hasilAktif === null;

  useEffect(() => {
    kunciRef.current = null;
    payloadKunciRef.current = null;
  }, [
    tanggal,
    jam,
    tamu,
    mejaTerpilih,
    nama,
    noWa,
    catatan,
    setuju,
    pilihanPreOrder,
  ]);

  useEffect(() => {
    if (!kunciMeja) return;
    let aktif = true;
    const controller = new AbortController();

    const query = new URLSearchParams({
      tanggal,
      jam,
      tamu: String(tamuAngka),
    });
    fetch(`/api/ketersediaan?${query.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (respons) => {
        const data = (await respons.json().catch(() => null)) as {
          meja?: MejaDenah[];
          error?: { pesan?: string };
        } | null;
        if (!aktif) return;
        setHasilMeja({
          kunci: kunciMeja,
          meja: respons.ok && Array.isArray(data?.meja) ? data.meja : [],
          galat: respons.ok
            ? null
            : (data?.error?.pesan ?? "Ketersediaan meja gagal dimuat."),
        });
      })
      .catch((galat: unknown) => {
        if (!aktif) return;
        if (galat instanceof DOMException && galat.name === "AbortError")
          return;
        setHasilMeja({
          kunci: kunciMeja,
          meja: [],
          galat:
            "Ketersediaan meja gagal dimuat. Periksa koneksi lalu coba lagi.",
        });
      });

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [kunciMeja, tanggal, jam, tamuAngka]);

  const mejaDipilih =
    meja.find((item) => item.id === mejaTerpilih && item.status === "kosong") ??
    null;
  const ringkasanPreOrder = ringkasPilihanPreOrder(
    katalogPreOrder,
    pilihanPreOrder,
  );

  function bersihkanGalat(kunci: KunciGalat) {
    setGalatForm((sebelum) => {
      if (!sebelum[kunci]) return sebelum;
      const baru = { ...sebelum };
      delete baru[kunci];
      return baru;
    });
  }

  function fokusGalat(kunci: KunciGalat) {
    requestAnimationFrame(() => {
      if (kunci === "tanggal") refTanggal.current?.focus();
      else if (kunci === "jam") refJam.current?.focus();
      else if (kunci === "tamu") refTamu.current?.focus();
      else if (kunci === "meja") {
        const target =
          refDenah.current?.querySelector<HTMLButtonElement>(
            "button[data-meja-id]:not(:disabled)",
          ) ?? refDenah.current;
        target?.focus();
      } else if (kunci === "nama") refNama.current?.focus();
      else if (kunci === "no_wa") refWa.current?.focus();
      else refSetuju.current?.focus();
    });
  }

  function validasi(): Partial<Record<KunciGalat, string>> {
    const galat: Partial<Record<KunciGalat, string>> = {};

    if (!tanggal) galat.tanggal = "Pilih tanggal reservasi.";
    if (!jam) galat.jam = "Pilih jam kedatangan.";
    if (!tamuValid) galat.tamu = "Isi jumlah tamu minimal 1 orang.";

    if (!mejaDipilih) {
      if (memuatMeja) {
        galat.meja = "Tunggu ketersediaan meja selesai dimuat.";
      } else if (
        meja.length > 0 &&
        meja.every((item) => item.status === "terlalu_kecil")
      ) {
        galat.meja = "Tidak ada meja yang cukup untuk jumlah tamu ini.";
      } else if (galatMeja) {
        galat.meja = "Muat ulang ketersediaan meja sebelum memilih.";
      } else {
        galat.meja = "Pilih salah satu meja yang kosong.";
      }
    }

    if (!nama.trim()) {
      galat.nama = "Isi nama pemesan.";
    } else if (nama.trim().length > 80) {
      galat.nama = "Nama pemesan maksimal 80 karakter.";
    }

    if (!noWa.trim()) {
      galat.no_wa = "Isi nomor WhatsApp.";
    } else if (!normalisasiNoWa(noWa)) {
      galat.no_wa = "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.";
    }

    if (!setuju) {
      galat.setuju = "Centang persetujuan kebijakan DP sebelum melanjutkan.";
    }

    return galat;
  }

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (kirimRef.current) return;

    setGalatUmum(null);
    const galat = validasi();
    setGalatForm(galat);
    const pertama = URUTAN_GALAT.find((kunci) => galat[kunci]);
    if (pertama) {
      fokusGalat(pertama);
      return;
    }

    if (!mejaDipilih) return;

    const items = ringkasanPreOrder.item.map(({ menu_id, jumlah }) => ({
      menu_id,
      jumlah,
    }));
    const payload = JSON.stringify({
      tanggal,
      jam,
      tamu: tamuAngka,
      meja_id: mejaDipilih.id,
      nama: nama.trim(),
      no_wa: noWa.trim(),
      catatan: catatan.trim() || null,
      items,
    });
    if (!kunciRef.current || payloadKunciRef.current !== payload) {
      kunciRef.current = buatKunciIdempotensi();
      payloadKunciRef.current = payload;
    }
    const kunci = kunciRef.current;

    kirimRef.current = true;
    setMengirim(true);
    let pindah = false;

    try {
      const respons = await fetch("/api/reservasi", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": kunci,
        },
        body: JSON.stringify({
          nama: nama.trim(),
          no_wa: noWa.trim(),
          meja_id: mejaDipilih.id,
          tanggal,
          jam,
          tamu: tamuAngka,
          catatan: catatan.trim() || null,
          items,
          setuju: true,
        }),
      });
      const data = (await respons.json().catch(() => null)) as {
        token?: string;
        error?: { kode?: string; pesan?: string };
      } | null;

      if (respons.status === 201 && data?.token) {
        pindah = true;
        router.push(`/reservasi/${encodeURIComponent(data.token)}`);
        return;
      }

      const kode = data?.error?.kode;
      const pesan =
        data?.error?.pesan ?? "Reservasi gagal diproses. Coba lagi.";
      if (respons.status >= 400 && respons.status < 500) {
        kunciRef.current = null;
        payloadKunciRef.current = null;
      }

      if (respons.status === 409 && kode === "MEJA_TERISI") {
        muatUlangKetersediaan();
        setGalatUmum({
          pesan:
            "Meja yang dipilih baru saja terisi. Ketersediaan dimuat ulang; silakan pilih meja lain.",
        });
        return;
      }

      if (respons.status === 429) {
        setGalatUmum({ pesan, tautanWa: true });
        return;
      }

      if (respons.status === 422 && kode === "IDEMPOTENSI_KONFLIK") {
        setGalatUmum({
          pesan:
            "Permintaan sebelumnya tercatat dengan data berbeda. Periksa kembali lalu kirim ulang.",
        });
        return;
      }

      if (respons.status === 422) {
        setGalatUmum({ pesan });
        muatUlangKetersediaan();
        return;
      }

      if (respons.status >= 500) {
        setGalatUmum({
          pesan:
            "Server sedang bermasalah. Data formulir tetap tersimpan; tekan Reservasi untuk mencoba lagi.",
        });
        return;
      }

      setGalatUmum({ pesan });
    } catch {
      setGalatUmum({
        pesan:
          "Koneksi terputus. Data formulir tetap tersimpan; tekan Reservasi untuk mencoba lagi.",
      });
    } finally {
      kirimRef.current = false;
      if (!pindah) setMengirim(false);
    }
  }

  function muatUlangKetersediaan() {
    setMejaTerpilih(null);
    setCobaUlang((nilai) => nilai + 1);
  }

  function ubahTanggal(nilai: string) {
    setTanggal(nilai);
    setMejaTerpilih(null);
    bersihkanGalat("tanggal");
  }

  function ubahJam(nilai: string) {
    setJam(nilai);
    setMejaTerpilih(null);
    bersihkanGalat("jam");
  }

  function ubahTamu(nilai: string) {
    setTamu(nilai);
    setMejaTerpilih(null);
    bersihkanGalat("tamu");
  }

  function pilihMeja(id: number) {
    setMejaTerpilih(id);
    setGalatUmum(null);
    bersihkanGalat("meja");
  }

  function ubahPilihanPreOrder(baru: PilihanPreOrder) {
    setPilihanPreOrder(baru);
    setGalatUmum(null);
  }

  function pesanGalat(kunci: KunciGalat, id: string) {
    const pesan = galatForm[kunci];
    if (!pesan) return null;
    return (
      <p id={id} className="mt-1.5 text-mikro text-kayu">
        {pesan}
      </p>
    );
  }

  const waAdmin = tautanWhatsApp(
    pengaturan.waAdmin,
    "Halo admin, saya ingin bertanya tentang reservasi meja.",
  );

  return (
    <form
      noValidate
      onSubmit={kirim}
      className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12"
    >
      <div className="min-w-0 space-y-10">
        <section aria-labelledby="judul-waktu-tamu">
          <h2
            id="judul-waktu-tamu"
            className="font-judul text-judul-kecil font-bold text-tinta"
          >
            Waktu dan tamu
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label
                htmlFor="reservasi-tanggal"
                className="block text-mikro font-medium text-teks-redup"
              >
                Tanggal
              </label>
              <input
                ref={refTanggal}
                id="reservasi-tanggal"
                type="date"
                required
                min={rentang.min}
                max={rentang.maks}
                value={tanggal}
                onChange={(event) => ubahTanggal(event.target.value)}
                aria-invalid={Boolean(galatForm.tanggal)}
                aria-describedby={
                  galatForm.tanggal ? "reservasi-tanggal-galat" : undefined
                }
                className={`${kelasKontrol(Boolean(galatForm.tanggal))} mt-1.5`}
              />
              {pesanGalat("tanggal", "reservasi-tanggal-galat")}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="reservasi-jam"
                className="block text-mikro font-medium text-teks-redup"
              >
                Jam kedatangan
              </label>
              <select
                ref={refJam}
                id="reservasi-jam"
                required
                value={jam}
                onChange={(event) => ubahJam(event.target.value)}
                aria-invalid={Boolean(galatForm.jam)}
                aria-describedby={
                  galatForm.jam ? "reservasi-jam-galat" : undefined
                }
                className={`${kelasKontrol(Boolean(galatForm.jam))} mt-1.5 pr-8`}
              >
                {slot.map((item) => (
                  <option key={item} value={item}>
                    {formatSlot(item, pengaturan.durasiMenit)}
                  </option>
                ))}
              </select>
              {pesanGalat("jam", "reservasi-jam-galat")}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="reservasi-tamu"
                className="block text-mikro font-medium text-teks-redup"
              >
                Jumlah tamu
              </label>
              <input
                ref={refTamu}
                id="reservasi-tamu"
                type="number"
                required
                min={1}
                step={1}
                inputMode="numeric"
                value={tamu}
                onChange={(event) => ubahTamu(event.target.value)}
                aria-invalid={Boolean(galatForm.tamu)}
                aria-describedby={
                  galatForm.tamu ? "reservasi-tamu-galat" : undefined
                }
                className={`${kelasKontrol(Boolean(galatForm.tamu))} mt-1.5`}
              />
              {pesanGalat("tamu", "reservasi-tamu-galat")}
            </div>
          </div>
        </section>

        <section aria-labelledby="judul-pilih-meja">
          <h2
            id="judul-pilih-meja"
            className="font-judul text-judul-kecil font-bold text-tinta"
          >
            Pilih meja
          </h2>
          <p className="mt-2 max-w-2xl text-isi text-teks-redup">
            Meja kosong dapat dipilih. Jika meja terlalu kecil untuk jumlah
            tamu, kurangi jumlah tamu atau hubungi admin.
          </p>
          <div
            ref={refDenah}
            tabIndex={-1}
            className="mt-4 focus:outline-none"
            aria-describedby={
              galatForm.meja ? "reservasi-meja-galat" : undefined
            }
          >
            <DenahMeja
              meja={meja}
              terpilih={mejaTerpilih}
              onPilih={pilihMeja}
              memuat={memuatMeja}
              galat={galatMeja}
              onCobaUlang={muatUlangKetersediaan}
              tamu={tamuValid ? tamuAngka : null}
              waAdmin={pengaturan.waAdmin}
            />
          </div>
          {pesanGalat("meja", "reservasi-meja-galat")}
        </section>

        {katalogPreOrder.length > 0 && (
          <section aria-labelledby="judul-preorder">
            <h2
              id="judul-preorder"
              className="font-judul text-judul-kecil font-bold text-tinta"
            >
              Pre-order menu (opsional)
            </h2>
            <p className="mt-2 max-w-2xl text-isi text-teks-redup">
              Pilih menu porsi yang ingin disiapkan saat Anda datang. Pre-order
              dibayar di kasir dan tidak mengurangi DP.
            </p>
            <div className="mt-4">
              <PemilihPreOrder
                katalog={katalogPreOrder}
                pilihan={pilihanPreOrder}
                onUbah={ubahPilihanPreOrder}
              />
            </div>
          </section>
        )}

        <section aria-labelledby="judul-data-diri">
          <h2
            id="judul-data-diri"
            className="font-judul text-judul-kecil font-bold text-tinta"
          >
            Data diri
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="reservasi-nama"
                className="block text-mikro font-medium text-teks-redup"
              >
                Nama pemesan
              </label>
              <input
                ref={refNama}
                id="reservasi-nama"
                type="text"
                required
                autoComplete="name"
                maxLength={80}
                value={nama}
                onChange={(event) => {
                  setNama(event.target.value);
                  bersihkanGalat("nama");
                }}
                aria-invalid={Boolean(galatForm.nama)}
                aria-describedby={
                  galatForm.nama ? "reservasi-nama-galat" : undefined
                }
                className={`${kelasKontrol(Boolean(galatForm.nama))} mt-1.5`}
              />
              {pesanGalat("nama", "reservasi-nama-galat")}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="reservasi-no_wa"
                className="block text-mikro font-medium text-teks-redup"
              >
                Nomor WhatsApp
              </label>
              <input
                ref={refWa}
                id="reservasi-no_wa"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                maxLength={20}
                placeholder="0812-3456-7890"
                value={noWa}
                onChange={(event) => {
                  setNoWa(event.target.value);
                  bersihkanGalat("no_wa");
                }}
                aria-invalid={Boolean(galatForm.no_wa)}
                aria-describedby={
                  galatForm.no_wa
                    ? "reservasi-no_wa-galat reservasi-no_wa-bantuan"
                    : "reservasi-no_wa-bantuan"
                }
                className={`${kelasKontrol(Boolean(galatForm.no_wa))} mt-1.5`}
              />
              <p
                id="reservasi-no_wa-bantuan"
                className="mt-1.5 text-mikro text-teks-redup"
              >
                Dipakai admin untuk konfirmasi reservasi.
              </p>
              {pesanGalat("no_wa", "reservasi-no_wa-galat")}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label
                htmlFor="reservasi-catatan"
                className="block text-mikro font-medium text-teks-redup"
              >
                Catatan (opsional)
              </label>
              <textarea
                id="reservasi-catatan"
                maxLength={300}
                rows={3}
                value={catatan}
                onChange={(event) => setCatatan(event.target.value)}
                className={`${kelasKontrol(false, false)} mt-1.5 resize-y`}
              />
            </div>
          </div>
        </section>
      </div>

      <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:border-l lg:border-garis lg:pl-8">
        <section aria-labelledby="judul-ringkasan">
          <h2
            id="judul-ringkasan"
            className="font-judul text-judul-kecil font-bold text-tinta"
          >
            Ringkasan
          </h2>
          <dl className="mt-4 divide-y divide-garis border-y border-garis text-isi">
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">Tanggal</dt>
              <dd className="min-w-0 text-tinta">
                {tanggal ? formatTanggalPanjang(tanggal) : "-"}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">Jam</dt>
              <dd className="min-w-0 text-tinta">
                {jam ? formatSlot(jam, pengaturan.durasiMenit) : "-"}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">Tamu</dt>
              <dd className="min-w-0 text-tinta tabular-nums">
                {tamuValid ? `${tamuAngka} orang` : "-"}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">Meja</dt>
              <dd className="min-w-0 text-tinta">
                {mejaDipilih
                  ? `${mejaDipilih.nomor} (${mejaDipilih.area})`
                  : "Belum dipilih"}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">DP</dt>
              <dd className="min-w-0 font-medium text-kayu tabular-nums">
                {mejaDipilih ? formatRupiah(mejaDipilih.nominal_dp) : "-"}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-teks-redup">Pre-order</dt>
              <dd className="min-w-0 text-tinta tabular-nums">
                {ringkasanPreOrder.item.length > 0
                  ? `${ringkasanPreOrder.item.length} menu · ${formatRupiah(ringkasanPreOrder.total)}`
                  : "Tidak ada"}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-mikro text-teks-redup">
            DP mengikuti area meja yang dipilih.
          </p>
        </section>

        <section aria-labelledby="judul-kebijakan">
          <div className="border border-garis bg-kertas p-4">
            <h2
              id="judul-kebijakan"
              className="font-judul text-lead font-bold text-tinta"
            >
              Kebijakan DP
            </h2>
            <p className="mt-2 whitespace-pre-line text-isi text-tinta">
              {pengaturan.kebijakanDp}
            </p>
          </div>
          <div className="mt-3">
            <label
              htmlFor="reservasi-setuju"
              className="flex min-h-11 cursor-pointer items-start gap-3 py-2"
            >
              <input
                ref={refSetuju}
                id="reservasi-setuju"
                type="checkbox"
                required
                checked={setuju}
                onChange={(event) => {
                  setSetuju(event.target.checked);
                  bersihkanGalat("setuju");
                }}
                aria-invalid={Boolean(galatForm.setuju)}
                aria-describedby={
                  galatForm.setuju ? "reservasi-setuju-galat" : undefined
                }
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--rumput)]"
              />
              <span className="text-isi text-tinta">
                Saya sudah membaca dan menyetujui kebijakan DP.
              </span>
            </label>
            {pesanGalat("setuju", "reservasi-setuju-galat")}
          </div>
        </section>

        {galatUmum && (
          <div role="alert" className="border border-kayu bg-kertas p-4">
            <p className="text-isi text-tinta">{galatUmum.pesan}</p>
            {galatUmum.tautanWa && (
              <a
                href={waAdmin}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 text-isi font-medium text-tinta transition-colors hover:border-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
              >
                Hubungi admin lewat WhatsApp
              </a>
            )}
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={mengirim}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-rumput px-5 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-wait disabled:bg-rumput-gelap"
          >
            {mengirim ? "Mengirim..." : "Reservasi"}
          </button>
          <p className="mt-2 text-mikro text-teks-redup">
            Setelah reservasi, Anda akan diarahkan ke halaman pembayaran DP.
          </p>
        </div>
      </aside>
    </form>
  );
}
