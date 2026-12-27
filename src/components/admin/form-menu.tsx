"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import {
  simpanKategoriAction,
  simpanMenuAction,
} from "@/app/admin/(panel)/pengelolaan-actions";
import {
  KELAS_BANTUAN,
  KELAS_GALAT,
  KELAS_INPUT,
  KELAS_LABEL,
  KELAS_SEKUNDER,
  KELAS_SUKSES,
  KELAS_UTAMA,
} from "./gaya";

export type KategoriPilihan = {
  id: number;
  nama: string;
  aktif: boolean;
};

export type MenuAwal = {
  id: number;
  kategori_id: number;
  nama: string;
  harga: number;
  satuan: "porsi" | "ons";
  urutan: number;
  tersedia: boolean;
  aktif: boolean;
  foto_url: string | null;
};

export function FormMenu({
  kategori,
  awal,
}: {
  kategori: KategoriPilihan[];
  awal?: MenuAwal;
}) {
  const kategoriAwal =
    awal !== undefined
      ? String(awal.kategori_id)
      : String((kategori.find((item) => item.aktif) ?? kategori[0])?.id ?? "");
  const [kategoriId, setKategoriId] = useState(kategoriAwal);
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [harga, setHarga] = useState(awal ? String(awal.harga) : "");
  const [satuan, setSatuan] = useState<"porsi" | "ons">(
    awal?.satuan ?? "porsi",
  );
  const [urutan, setUrutan] = useState(awal ? String(awal.urutan) : "0");
  const [tersedia, setTersedia] = useState(awal?.tersedia ?? true);
  const [hapusFoto, setHapusFoto] = useState(false);
  const [status, formAction, pending] = useActionState(simpanMenuAction, null);

  if (kategori.length === 0) {
    return (
      <p className="rounded-[2px] border border-garis bg-putih px-4 py-4 text-isi text-teks-redup">
        Belum ada kategori menu.{" "}
        <Link
          href="/admin/menu/kategori"
          className="font-bold text-kayu underline underline-offset-2"
        >
          Buat kategori terlebih dahulu
        </Link>
        .
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="id" value={awal?.id ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="menu-nama" className={KELAS_LABEL}>
            Nama menu
          </label>
          <input
            id="menu-nama"
            name="nama"
            type="text"
            required
            maxLength={120}
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>

        <div>
          <label htmlFor="menu-kategori" className={KELAS_LABEL}>
            Kategori
          </label>
          <select
            id="menu-kategori"
            name="kategori_id"
            required
            value={kategoriId}
            onChange={(event) => setKategoriId(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          >
            {kategori.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
                {item.aktif ? "" : " (nonaktif)"}
              </option>
            ))}
          </select>
          <p className={KELAS_BANTUAN}>
            Kategori nonaktif tidak dapat dipakai untuk menu aktif.
          </p>
        </div>

        <div>
          <label htmlFor="menu-satuan" className={KELAS_LABEL}>
            Satuan
          </label>
          <select
            id="menu-satuan"
            name="satuan"
            value={satuan}
            onChange={(event) =>
              setSatuan(event.target.value === "ons" ? "ons" : "porsi")
            }
            className={`${KELAS_INPUT} mt-1`}
          >
            <option value="porsi">Porsi</option>
            <option value="ons">Ons</option>
          </select>
          <p className={KELAS_BANTUAN}>
            Menu per ons tidak bisa di-pre-order, dihitung di kasir.
          </p>
        </div>

        <div>
          <label htmlFor="menu-harga" className={KELAS_LABEL}>
            Harga (Rp)
          </label>
          <input
            id="menu-harga"
            name="harga"
            type="number"
            inputMode="numeric"
            min={0}
            max={2000000000}
            step={1}
            required
            value={harga}
            onChange={(event) => setHarga(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>

        <div>
          <label htmlFor="menu-urutan" className={KELAS_LABEL}>
            Urutan
          </label>
          <input
            id="menu-urutan"
            name="urutan"
            type="number"
            inputMode="numeric"
            min={0}
            max={9999}
            step={1}
            required
            value={urutan}
            onChange={(event) => setUrutan(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
          <p className={KELAS_BANTUAN}>
            Angka lebih kecil tampil lebih dulu di kategorinya.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {awal?.foto_url && !hapusFoto ? (
          <div className="space-y-2">
            <Image
              src={awal.foto_url}
              alt={`Foto ${awal.nama}`}
              width={192}
              height={144}
              className="h-36 w-48 rounded-[2px] border border-garis object-cover"
            />
            <label className="flex items-center gap-2 text-isi text-tinta">
              <input
                type="checkbox"
                name="hapus_foto"
                value="1"
                checked={hapusFoto}
                onChange={(event) => setHapusFoto(event.target.checked)}
                className="h-5 w-5 accent-[var(--rumput)]"
              />
              Hapus foto saat ini
            </label>
          </div>
        ) : null}
        <label htmlFor="menu-foto" className={KELAS_LABEL}>
          {awal?.foto_url ? "Ganti foto menu" : "Foto menu"}
        </label>
        <input
          id="menu-foto"
          name="foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            if (event.target.files?.length) setHapusFoto(false);
          }}
          className={`${KELAS_INPUT} mt-1 file:mr-3 file:min-h-9 file:rounded-[2px] file:border-0 file:bg-kertas file:px-3 file:font-bold file:text-tinta`}
        />
        <p className={KELAS_BANTUAN}>
          JPG, PNG, atau WEBP, maksimal 2 MB. Nama file diacak otomatis.
        </p>
      </div>

      <div>
        <label className="flex items-start gap-2 text-isi text-tinta">
          <input
            type="checkbox"
            name="tersedia"
            value="1"
            checked={tersedia}
            onChange={(event) => setTersedia(event.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[var(--rumput)]"
          />
          <span>
            <span className="block font-bold">Tersedia untuk dipesan</span>
            <span className="block text-mikro text-teks-redup">
              Jika tidak dicentang, menu tampil dengan label habis.
              {awal && !awal.aktif
                ? " Menu nonaktif tetap tersembunyi dari halaman publik."
                : ""}
            </span>
          </span>
        </label>
      </div>

      {status ? (
        <p
          role={status.ok ? "status" : "alert"}
          className={status.ok ? KELAS_SUKSES : KELAS_GALAT}
        >
          {status.pesan}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={KELAS_UTAMA}>
          {pending ? "Menyimpan..." : "Simpan menu"}
        </button>
        <Link href="/admin/menu" className={KELAS_SEKUNDER}>
          Batal
        </Link>
      </div>
    </form>
  );
}

export function FormKategori({
  awal,
}: {
  awal?: { id: number; nama: string; urutan: number; aktif: boolean };
}) {
  const awalanId = awal ? `kategori-${awal.id}` : "kategori-baru";
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [urutan, setUrutan] = useState(awal ? String(awal.urutan) : "1");
  const [status, formAction, pending] = useActionState(
    simpanKategoriAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={awal?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <div>
          <label htmlFor={`${awalanId}-nama`} className={KELAS_LABEL}>
            Nama kategori
          </label>
          <input
            id={`${awalanId}-nama`}
            name="nama"
            type="text"
            required
            maxLength={60}
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
        <div>
          <label htmlFor={`${awalanId}-urutan`} className={KELAS_LABEL}>
            Urutan
          </label>
          <input
            id={`${awalanId}-urutan`}
            name="urutan"
            type="number"
            inputMode="numeric"
            min={1}
            max={9999}
            step={1}
            required
            value={urutan}
            onChange={(event) => setUrutan(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
      </div>
      <p className={KELAS_BANTUAN}>
        Urutan menentukan posisi kategori di halaman menu publik.
      </p>
      {status ? (
        <p role="alert" className={KELAS_GALAT}>
          {status.pesan}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending
          ? "Menyimpan..."
          : awal
            ? "Simpan perubahan"
            : "Tambah kategori"}
      </button>
    </form>
  );
}
