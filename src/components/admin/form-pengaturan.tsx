"use client";

import Image from "next/image";
import {
  useActionState,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  simpanHeroAction,
  simpanNomorWaAction,
  simpanPembayaranAction,
  simpanPengaturanUmumAction,
  simpanQrisAction,
} from "@/app/admin/(panel)/pengelolaan-actions";
import type { StatusForm } from "@/lib/admin/validasi";
import { DialogKonfirmasi } from "./dialog-konfirmasi";
import {
  KELAS_BAHAYA,
  KELAS_BANTUAN,
  KELAS_GALAT,
  KELAS_INPUT,
  KELAS_LABEL,
  KELAS_SUKSES,
  KELAS_TEXTAREA,
  KELAS_UTAMA,
} from "./gaya";

export type PengaturanUmumAwal = {
  nama_warung: string;
  alamat: string;
  jam_buka: string;
  jam_tutup: string;
  durasi_menit: number;
  jeda_menit: number;
  hold_menit: number;
  min_jam_sebelum: number;
  maks_hari: number;
  kebijakan_dp: string;
  ig_url: string | null;
  gofood_url: string | null;
  maps_url: string | null;
};

function PesanForm({
  status,
  sembunyikanKonfirmasi = false,
}: {
  status: StatusForm | null;
  sembunyikanKonfirmasi?: boolean;
}) {
  if (!status) return null;
  if (sembunyikanKonfirmasi && !status.ok && status.butuhKonfirmasi) {
    return null;
  }
  return (
    <p
      role={status.ok ? "status" : "alert"}
      className={status.ok ? KELAS_SUKSES : KELAS_GALAT}
    >
      {status.pesan}
    </p>
  );
}

function Bidang({
  id,
  label,
  bantuan,
  children,
}: {
  id: string;
  label: string;
  bantuan?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={KELAS_LABEL}>
        {label}
      </label>
      <div className="mt-1">{children}</div>
      {bantuan ? <p className={KELAS_BANTUAN}>{bantuan}</p> : null}
    </div>
  );
}

type NilaiUmum = {
  nama_warung: string;
  alamat: string;
  jam_buka: string;
  jam_tutup: string;
  durasi_menit: string;
  jeda_menit: string;
  hold_menit: string;
  min_jam_sebelum: string;
  maks_hari: string;
  kebijakan_dp: string;
  ig_url: string;
  gofood_url: string;
  maps_url: string;
};

export function FormPengaturanUmum({ awal }: { awal: PengaturanUmumAwal }) {
  const [nilai, setNilai] = useState<NilaiUmum>({
    nama_warung: awal.nama_warung,
    alamat: awal.alamat,
    jam_buka: awal.jam_buka,
    jam_tutup: awal.jam_tutup,
    durasi_menit: String(awal.durasi_menit),
    jeda_menit: String(awal.jeda_menit),
    hold_menit: String(awal.hold_menit),
    min_jam_sebelum: String(awal.min_jam_sebelum),
    maks_hari: String(awal.maks_hari),
    kebijakan_dp: awal.kebijakan_dp,
    ig_url: awal.ig_url ?? "",
    gofood_url: awal.gofood_url ?? "",
    maps_url: awal.maps_url ?? "",
  });
  const [status, formAction, pending] = useActionState(
    simpanPengaturanUmumAction,
    null,
  );

  function ubah<K extends keyof NilaiUmum>(kunci: K, nilaiBaru: string) {
    setNilai((sebelumnya) => ({ ...sebelumnya, [kunci]: nilaiBaru }));
  }

  return (
    <form action={formAction} className="space-y-7">
      <section className="space-y-4" aria-labelledby="judul-umum-identitas">
        <h3
          id="judul-umum-identitas"
          className="font-judul text-lead font-bold text-tinta"
        >
          Identitas dan jam buka
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Bidang id="umum-nama" label="Nama warung">
              <input
                id="umum-nama"
                name="nama_warung"
                type="text"
                required
                maxLength={80}
                value={nilai.nama_warung}
                onChange={(event) => ubah("nama_warung", event.target.value)}
                className={KELAS_INPUT}
              />
            </Bidang>
          </div>
          <div className="sm:col-span-2">
            <Bidang id="umum-alamat" label="Alamat">
              <textarea
                id="umum-alamat"
                name="alamat"
                required
                maxLength={300}
                rows={2}
                value={nilai.alamat}
                onChange={(event) => ubah("alamat", event.target.value)}
                className={KELAS_TEXTAREA}
              />
            </Bidang>
          </div>
          <Bidang id="umum-jam-buka" label="Jam buka">
            <input
              id="umum-jam-buka"
              name="jam_buka"
              type="time"
              required
              value={nilai.jam_buka}
              onChange={(event) => ubah("jam_buka", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang id="umum-jam-tutup" label="Jam tutup">
            <input
              id="umum-jam-tutup"
              name="jam_tutup"
              type="time"
              required
              value={nilai.jam_tutup}
              onChange={(event) => ubah("jam_tutup", event.target.value)}
              className={KELAS_INPUT}
            />
            <p className={KELAS_BANTUAN}>Harus setelah jam buka.</p>
          </Bidang>
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="judul-umum-aturan">
        <h3
          id="judul-umum-aturan"
          className="font-judul text-lead font-bold text-tinta"
        >
          Aturan reservasi
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Bidang
            id="umum-durasi"
            label="Durasi makan (menit)"
            bantuan="Lama meja dipakai setelah jam mulai."
          >
            <input
              id="umum-durasi"
              name="durasi_menit"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              step={1}
              required
              value={nilai.durasi_menit}
              onChange={(event) => ubah("durasi_menit", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang
            id="umum-jeda"
            label="Jeda bersih meja (menit)"
            bantuan="Waktu bersih-bersih sebelum meja bisa dipakai lagi."
          >
            <input
              id="umum-jeda"
              name="jeda_menit"
              type="number"
              inputMode="numeric"
              min={0}
              max={1440}
              step={1}
              required
              value={nilai.jeda_menit}
              onChange={(event) => ubah("jeda_menit", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang
            id="umum-hold"
            label="Lama kunci sebelum bayar (menit)"
            bantuan="Batas waktu pelanggan membayar DP."
          >
            <input
              id="umum-hold"
              name="hold_menit"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              step={1}
              required
              value={nilai.hold_menit}
              onChange={(event) => ubah("hold_menit", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang
            id="umum-min-jam"
            label="Paling cepat memesan (jam sebelum)"
            bantuan="Jumlah jam minimal sebelum jam mulai."
          >
            <input
              id="umum-min-jam"
              name="min_jam_sebelum"
              type="number"
              inputMode="numeric"
              min={0}
              max={43200}
              step={1}
              required
              value={nilai.min_jam_sebelum}
              onChange={(event) => ubah("min_jam_sebelum", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang
            id="umum-maks-hari"
            label="Paling jauh memesan (hari)"
            bantuan="Batas hari ke depan yang bisa dipesan."
          >
            <input
              id="umum-maks-hari"
              name="maks_hari"
              type="number"
              inputMode="numeric"
              min={0}
              max={365}
              step={1}
              required
              value={nilai.maks_hari}
              onChange={(event) => ubah("maks_hari", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
        </div>
        <Bidang
          id="umum-kebijakan"
          label="Kebijakan DP"
          bantuan="Teks ini ditampilkan di halaman reservasi. Minimal 1 karakter."
        >
          <textarea
            id="umum-kebijakan"
            name="kebijakan_dp"
            required
            maxLength={2000}
            rows={4}
            value={nilai.kebijakan_dp}
            onChange={(event) => ubah("kebijakan_dp", event.target.value)}
            className={KELAS_TEXTAREA}
          />
        </Bidang>
      </section>

      <section className="space-y-4" aria-labelledby="judul-umum-tautan">
        <h3
          id="judul-umum-tautan"
          className="font-judul text-lead font-bold text-tinta"
        >
          Tautan
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Bidang
            id="umum-ig"
            label="Tautan Instagram"
            bantuan="Opsional. Harus diawali http:// atau https://."
          >
            <input
              id="umum-ig"
              name="ig_url"
              type="url"
              maxLength={500}
              placeholder="https://instagram.com/..."
              value={nilai.ig_url}
              onChange={(event) => ubah("ig_url", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <Bidang
            id="umum-gofood"
            label="Tautan GoFood"
            bantuan="Opsional. Harus diawali http:// atau https://."
          >
            <input
              id="umum-gofood"
              name="gofood_url"
              type="url"
              maxLength={500}
              placeholder="https://..."
              value={nilai.gofood_url}
              onChange={(event) => ubah("gofood_url", event.target.value)}
              className={KELAS_INPUT}
            />
          </Bidang>
          <div className="sm:col-span-2">
            <Bidang
              id="umum-maps"
              label="Tautan Google Maps"
              bantuan="Opsional. Harus diawali http:// atau https://."
            >
              <input
                id="umum-maps"
                name="maps_url"
                type="url"
                maxLength={500}
                placeholder="https://maps.google.com/..."
                value={nilai.maps_url}
                onChange={(event) => ubah("maps_url", event.target.value)}
                className={KELAS_INPUT}
              />
            </Bidang>
          </div>
        </div>
      </section>

      <PesanForm status={status} />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending ? "Menyimpan..." : "Simpan pengaturan umum"}
      </button>
    </form>
  );
}

export function FormNomorWa({ waAdmin }: { waAdmin: string }) {
  const [wa, setWa] = useState(waAdmin);
  const [ditutupUntuk, setDitutupUntuk] = useState<StatusForm | null>(null);
  const [status, formAction, pending] = useActionState(
    simpanNomorWaAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const konfirmasiRef = useRef<HTMLButtonElement>(null);
  const butuhKonfirmasi =
    status && !status.ok && status.butuhKonfirmasi ? status : null;
  const dialogTerbuka =
    butuhKonfirmasi !== null && ditutupUntuk !== butuhKonfirmasi;

  function konfirmasi() {
    setDitutupUntuk(butuhKonfirmasi);
    formRef.current?.requestSubmit(konfirmasiRef.current);
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <Bidang
        id="wa-admin"
        label="Nomor WhatsApp admin"
        bantuan="Gunakan nomor Indonesia, misalnya 081234567890. Nomor disimpan dalam format 628.... Nomor ini menerima konfirmasi reservasi."
      >
        <input
          id="wa-admin"
          name="wa_admin"
          type="tel"
          inputMode="tel"
          required
          maxLength={30}
          value={wa}
          onChange={(event) => setWa(event.target.value)}
          className={KELAS_INPUT}
        />
      </Bidang>
      <PesanForm status={status} sembunyikanKonfirmasi />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending ? "Memproses..." : "Simpan nomor WA"}
      </button>
      <button
        ref={konfirmasiRef}
        type="submit"
        name="konfirmasi"
        value="1"
        hidden
        tabIndex={-1}
        aria-hidden="true"
      />

      <DialogKonfirmasi
        terbuka={dialogTerbuka}
        judul="Ganti nomor WhatsApp admin?"
        labelKonfirmasi="Ganti nomor"
        onKonfirmasi={konfirmasi}
        onBatal={() => setDitutupUntuk(butuhKonfirmasi)}
      >
        <p>
          Nomor WhatsApp admin akan diganti dari{" "}
          <span className="font-bold text-tinta">{waAdmin}</span> menjadi{" "}
          <span className="font-bold text-tinta">
            {status && !status.ok ? (status.waBaru ?? wa) : wa}
          </span>
          .
        </p>
        <p>
          Tombol WhatsApp pelanggan dan konfirmasi reservasi akan memakai nomor
          baru. Perubahan ini tercatat di log aktivitas.
        </p>
      </DialogKonfirmasi>
    </form>
  );
}

export function FormPembayaran({
  namaPenerima,
  modeDemo,
  qrisUrl,
}: {
  namaPenerima: string | null;
  modeDemo: boolean;
  qrisUrl: string | null;
}) {
  const [nama, setNama] = useState(namaPenerima ?? "");
  const [demo, setDemo] = useState(modeDemo);
  const [status, formAction, pending] = useActionState(
    simpanPembayaranAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <Bidang
        id="bayar-nama"
        label="Nama penerima pembayaran"
        bantuan="Harus sama dengan nama pada QRIS. Wajib diisi sebelum mode demo dinonaktifkan."
      >
        <input
          id="bayar-nama"
          name="nama_penerima"
          type="text"
          maxLength={100}
          value={nama}
          onChange={(event) => setNama(event.target.value)}
          className={KELAS_INPUT}
        />
      </Bidang>
      <label className="flex items-start gap-2 text-isi text-tinta">
        <input
          type="checkbox"
          name="mode_demo"
          value="1"
          checked={demo}
          onChange={(event) => setDemo(event.target.checked)}
          className="mt-0.5 h-5 w-5 accent-[var(--rumput)]"
        />
        <span>
          <span className="block font-bold">Mode demo (versi percobaan)</span>
          <span className="block text-mikro text-teks-redup">
            Saat aktif, halaman pembayaran menampilkan peringatan versi
            percobaan dan gambar QRIS contoh. Nonaktifkan setelah QRIS asli dan
            nama penerima siap.
          </span>
        </span>
      </label>
      {!demo && (!qrisUrl || nama.trim() === "") ? (
        <p className="rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-isi text-kayu">
          Mode demo hanya bisa dinonaktifkan jika QRIS sudah diunggah dan nama
          penerima sudah diisi.
        </p>
      ) : null}
      <PesanForm status={status} />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending ? "Menyimpan..." : "Simpan pengaturan pembayaran"}
      </button>
    </form>
  );
}

export function FormQris({
  qrisUrl,
  modeDemo,
}: {
  qrisUrl: string | null;
  modeDemo: boolean;
}) {
  const [mode, setMode] = useState<"ganti" | "hapus">("ganti");
  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [galatLokal, setGalatLokal] = useState<string | null>(null);
  const [status, formAction, pending] = useActionState(simpanQrisAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const konfirmasiRef = useRef<HTMLButtonElement>(null);
  const lanjutkanRef = useRef(false);
  const modeRef = useRef<"ganti" | "hapus">("ganti");

  function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    if (lanjutkanRef.current) return;
    if (modeRef.current === "ganti" && !fileRef.current?.files?.length) {
      event.preventDefault();
      setGalatLokal("Pilih file gambar QRIS terlebih dahulu.");
      return;
    }
    if (qrisUrl) {
      event.preventDefault();
      setDialogTerbuka(true);
    }
  }

  function konfirmasi() {
    setDialogTerbuka(false);
    lanjutkanRef.current = true;
    formRef.current?.requestSubmit(konfirmasiRef.current);
    lanjutkanRef.current = false;
  }

  return (
    <>
      <div className="space-y-3">
        {qrisUrl ? (
          <Image
            src={qrisUrl}
            alt="Pratinjau QRIS saat ini"
            width={240}
            height={240}
            className="h-48 w-48 rounded-[2px] border border-garis bg-putih object-contain p-2"
          />
        ) : (
          <p className="rounded-[2px] border border-garis bg-kertas px-3 py-2 text-isi text-teks-redup">
            Belum ada QRIS diunggah.
          </p>
        )}
        <p className={KELAS_BANTUAN}>
          {modeDemo
            ? "Mode demo aktif: pelanggan melihat peringatan versi percobaan dan gambar QRIS contoh, bukan QRIS di atas."
            : "Mode demo nonaktif: pelanggan melihat QRIS di atas."}
        </p>
      </div>

      <form
        ref={formRef}
        action={formAction}
        onSubmit={tanganiSubmit}
        className="mt-4 space-y-4"
      >
        <input type="hidden" name="mode" value={mode} />
        <Bidang
          id="qris-foto"
          label={qrisUrl ? "Ganti file QRIS" : "File QRIS"}
          bantuan="JPG, PNG, atau WEBP, maksimal 2 MB. Nama file diacak otomatis."
        >
          <input
            ref={fileRef}
            id="qris-foto"
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={() => setGalatLokal(null)}
            className={`${KELAS_INPUT} file:mr-3 file:min-h-9 file:rounded-[2px] file:border-0 file:bg-kertas file:px-3 file:font-bold file:text-tinta`}
          />
        </Bidang>
        {galatLokal ? (
          <p role="alert" className={KELAS_GALAT}>
            {galatLokal}
          </p>
        ) : null}
        <PesanForm status={status} />
        <div className="flex flex-wrap items-start gap-2">
          <button
            type="submit"
            disabled={pending}
            onClick={() => {
              modeRef.current = "ganti";
              setMode("ganti");
              setGalatLokal(null);
            }}
            className={KELAS_UTAMA}
          >
            {pending ? "Memproses..." : qrisUrl ? "Ganti QRIS" : "Unggah QRIS"}
          </button>
          {qrisUrl && modeDemo ? (
            <button
              type="submit"
              disabled={pending}
              onClick={() => {
                modeRef.current = "hapus";
                setMode("hapus");
                setGalatLokal(null);
              }}
              className={KELAS_BAHAYA}
            >
              {pending ? "Memproses..." : "Hapus QRIS"}
            </button>
          ) : null}
        </div>
        <button
          ref={konfirmasiRef}
          type="submit"
          name="konfirmasi"
          value="1"
          hidden
          tabIndex={-1}
          aria-hidden="true"
        />
        {qrisUrl && !modeDemo ? (
          <p className={KELAS_BANTUAN}>
            QRIS tidak dapat dihapus saat mode demo nonaktif.
          </p>
        ) : null}
        <DialogKonfirmasi
          terbuka={dialogTerbuka}
          judul={mode === "hapus" ? "Hapus QRIS?" : "Ganti QRIS?"}
          labelKonfirmasi={mode === "hapus" ? "Hapus QRIS" : "Ganti QRIS"}
          onKonfirmasi={konfirmasi}
          onBatal={() => setDialogTerbuka(false)}
          bahaya={mode === "hapus"}
        >
          {mode === "hapus" ? (
            <p>
              QRIS akan dihapus dari halaman pembayaran. Pelanggan tidak bisa
              lagi melihat QRIS sampai Anda mengunggahnya kembali.
            </p>
          ) : (
            <p>
              QRIS lama akan diganti dengan gambar yang Anda pilih. Pastikan
              gambar adalah QRIS asli Warung 88.
            </p>
          )}
          <p>Perubahan ini tercatat di log aktivitas.</p>
        </DialogKonfirmasi>
      </form>
    </>
  );
}

export function FormHero({ heroUrl }: { heroUrl: string | null }) {
  const [mode, setMode] = useState<"unggah" | "hapus">("unggah");
  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [galatLokal, setGalatLokal] = useState<string | null>(null);
  const [status, formAction, pending] = useActionState(simpanHeroAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lanjutkanRef = useRef(false);
  const modeRef = useRef<"unggah" | "hapus">("unggah");

  function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    if (lanjutkanRef.current) return;
    if (modeRef.current === "unggah" && !fileRef.current?.files?.length) {
      event.preventDefault();
      setGalatLokal("Pilih file gambar hero terlebih dahulu.");
      return;
    }
    if (heroUrl) {
      event.preventDefault();
      setDialogTerbuka(true);
    }
  }

  function konfirmasi() {
    setDialogTerbuka(false);
    lanjutkanRef.current = true;
    formRef.current?.requestSubmit();
    lanjutkanRef.current = false;
  }

  return (
    <>
      <div className="space-y-3">
        {heroUrl ? (
          <Image
            src={heroUrl}
            alt="Pratinjau foto hero saat ini"
            width={480}
            height={270}
            className="aspect-[16/9] w-full max-w-md rounded-[2px] border border-garis object-cover"
          />
        ) : (
          <p className="rounded-[2px] border border-garis bg-kertas px-3 py-2 text-isi text-teks-redup">
            Belum ada foto hero kustom. Beranda memakai tampilan bawaan.
          </p>
        )}
      </div>

      <form
        ref={formRef}
        action={formAction}
        onSubmit={tanganiSubmit}
        className="mt-4 space-y-4"
      >
        <input type="hidden" name="mode" value={mode} />
        <Bidang
          id="hero-foto"
          label={heroUrl ? "Ganti foto hero" : "Foto hero"}
          bantuan="JPG, PNG, atau WEBP, maksimal 2 MB. Nama file diacak otomatis."
        >
          <input
            ref={fileRef}
            id="hero-foto"
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={() => setGalatLokal(null)}
            className={`${KELAS_INPUT} file:mr-3 file:min-h-9 file:rounded-[2px] file:border-0 file:bg-kertas file:px-3 file:font-bold file:text-tinta`}
          />
        </Bidang>
        {galatLokal ? (
          <p role="alert" className={KELAS_GALAT}>
            {galatLokal}
          </p>
        ) : null}
        <PesanForm status={status} />
        <div className="flex flex-wrap items-start gap-2">
          <button
            type="submit"
            disabled={pending}
            onClick={() => {
              modeRef.current = "unggah";
              setMode("unggah");
              setGalatLokal(null);
            }}
            className={KELAS_UTAMA}
          >
            {pending
              ? "Memproses..."
              : heroUrl
                ? "Ganti foto hero"
                : "Unggah foto hero"}
          </button>
          {heroUrl ? (
            <button
              type="submit"
              disabled={pending}
              onClick={() => {
                modeRef.current = "hapus";
                setMode("hapus");
                setGalatLokal(null);
              }}
              className={KELAS_BAHAYA}
            >
              {pending ? "Memproses..." : "Hapus foto hero"}
            </button>
          ) : null}
        </div>
        <DialogKonfirmasi
          terbuka={dialogTerbuka}
          judul={mode === "hapus" ? "Hapus foto hero?" : "Ganti foto hero?"}
          labelKonfirmasi={mode === "hapus" ? "Hapus foto" : "Ganti foto"}
          onKonfirmasi={konfirmasi}
          onBatal={() => setDialogTerbuka(false)}
          bahaya={mode === "hapus"}
        >
          {mode === "hapus" ? (
            <p>
              Foto hero akan dihapus dan beranda memakai tampilan bawaan. Foto
              lama tidak bisa dikembalikan.
            </p>
          ) : (
            <p>
              Foto hero lama akan diganti dengan gambar yang Anda pilih. Foto
              lama tidak bisa dikembalikan.
            </p>
          )}
        </DialogKonfirmasi>
      </form>
    </>
  );
}
