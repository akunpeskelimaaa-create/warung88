"use client";

import { useActionState, useState } from "react";
import { kirimRombonganAction } from "@/app/(publik)/rombongan/actions";
import { formatRentangJam } from "@/lib/katalog/format";
import {
  MAKS_CATATAN,
  MAKS_TAMU,
  type StatusFormRombongan,
} from "@/lib/rombongan/aturan";

type Props = {
  jamBuka: string;
  jamTutup: string;
  slot: string[];
  rentang: { min: string; maks: string };
};

const KELAS_KONTROL =
  "min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta placeholder:text-teks-redup focus:border-rumput focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu";

export function FormRombongan({ jamBuka, jamTutup, slot, rentang }: Props) {
  const [status, formAction, pending] = useActionState<
    StatusFormRombongan | null,
    FormData
  >(kirimRombonganAction, null);
  const [nama, setNama] = useState("");
  const [noWa, setNoWa] = useState("");
  const [tanggal, setTanggal] = useState(rentang.min);
  const [jam, setJam] = useState(slot[0] ?? "");
  const [jumlahTamu, setJumlahTamu] = useState("");
  const [catatan, setCatatan] = useState("");

  return (
    <form action={formAction} className="mt-8 max-w-2xl space-y-5">
      <div className="space-y-1">
        <label htmlFor="nama" className="block text-isi font-bold text-tinta">
          Nama pemesan atau komunitas
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          value={nama}
          onChange={(event) => setNama(event.target.value)}
          className={KELAS_KONTROL}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="no_wa"
            className="block text-isi font-bold text-tinta"
          >
            Nomor WhatsApp
          </label>
          <input
            id="no_wa"
            name="no_wa"
            type="tel"
            inputMode="tel"
            required
            maxLength={20}
            autoComplete="tel"
            placeholder="08xxxxxxxxxx"
            value={noWa}
            onChange={(event) => setNoWa(event.target.value)}
            className={KELAS_KONTROL}
          />
          <p className="text-mikro text-teks-redup">
            Admin akan menghubungi lewat nomor ini.
          </p>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="jumlah_tamu"
            className="block text-isi font-bold text-tinta"
          >
            Jumlah tamu
          </label>
          <input
            id="jumlah_tamu"
            name="jumlah_tamu"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={MAKS_TAMU}
            step={1}
            placeholder="Contoh: 20"
            value={jumlahTamu}
            onChange={(event) => setJumlahTamu(event.target.value)}
            className={KELAS_KONTROL}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="tanggal"
            className="block text-isi font-bold text-tinta"
          >
            Tanggal
          </label>
          <input
            id="tanggal"
            name="tanggal"
            type="date"
            required
            min={rentang.min}
            max={rentang.maks}
            value={tanggal}
            onChange={(event) => setTanggal(event.target.value)}
            className={KELAS_KONTROL}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="jam" className="block text-isi font-bold text-tinta">
            Jam kedatangan
          </label>
          <select
            id="jam"
            name="jam"
            required
            value={jam}
            onChange={(event) => setJam(event.target.value)}
            className={KELAS_KONTROL}
          >
            {slot.map((nilai) => (
              <option key={nilai} value={nilai}>
                {nilai.replace(":", ".")} WIB
              </option>
            ))}
          </select>
          <p className="text-mikro text-teks-redup">
            Jam operasional {formatRentangJam(jamBuka, jamTutup)}.
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="catatan"
          className="block text-isi font-bold text-tinta"
        >
          Catatan{" "}
          <span className="font-isi font-normal text-teks-redup">
            (opsional)
          </span>
        </label>
        <textarea
          id="catatan"
          name="catatan"
          rows={4}
          maxLength={MAKS_CATATAN}
          placeholder="Contoh: acara keluarga, butuh area lesehan, jumlah meja yang diinginkan."
          value={catatan}
          onChange={(event) => setCatatan(event.target.value)}
          className={`${KELAS_KONTROL} min-h-28 py-3`}
        />
      </div>

      {status ? (
        <p
          role={status.ok ? "status" : "alert"}
          className={
            status.ok
              ? "rounded-[2px] border border-rumput bg-putih px-3 py-2 text-isi font-bold text-rumput"
              : "rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-isi text-kayu"
          }
        >
          {status.pesan}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-[2px] bg-rumput px-4 py-2 text-isi font-bold text-putih transition-colors hover:bg-rumput-gelap disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu"
      >
        {pending ? "Mengirim..." : "Kirim permintaan rombongan"}
      </button>
    </form>
  );
}
