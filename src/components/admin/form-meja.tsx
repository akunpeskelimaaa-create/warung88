"use client";

import { useActionState, useState } from "react";
import {
  simpanAreaAction,
  simpanMejaAction,
  simpanTanggalTutupAction,
} from "@/app/admin/(panel)/pengelolaan-actions";
import {
  KELAS_BANTUAN,
  KELAS_GALAT,
  KELAS_INPUT,
  KELAS_LABEL,
  KELAS_SUKSES,
  KELAS_TEXTAREA,
  KELAS_UTAMA,
} from "./gaya";

function PesanStatus({
  status,
}: {
  status: { ok: boolean; pesan: string } | null;
}) {
  if (!status) return null;
  return (
    <p
      role={status.ok ? "status" : "alert"}
      className={status.ok ? KELAS_SUKSES : KELAS_GALAT}
    >
      {status.pesan}
    </p>
  );
}

export function FormArea({
  awal,
}: {
  awal?: {
    id: number;
    nama: string;
    deskripsi: string;
    nominal_dp: number;
    aktif: boolean;
  };
}) {
  const awalanId = awal ? `area-${awal.id}` : "area-baru";
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(awal?.deskripsi ?? "");
  const [nominalDp, setNominalDp] = useState(
    awal ? String(awal.nominal_dp) : "100000",
  );
  const [status, formAction, pending] = useActionState(simpanAreaAction, null);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={awal?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${awalanId}-nama`} className={KELAS_LABEL}>
            Nama area
          </label>
          <input
            id={`${awalanId}-nama`}
            name="nama"
            type="text"
            required
            maxLength={80}
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
        <div>
          <label htmlFor={`${awalanId}-dp`} className={KELAS_LABEL}>
            Nominal DP (Rp)
          </label>
          <input
            id={`${awalanId}-dp`}
            name="nominal_dp"
            type="number"
            inputMode="numeric"
            min={0}
            max={2000000000}
            step={1}
            required
            value={nominalDp}
            onChange={(event) => setNominalDp(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
          <p className={KELAS_BANTUAN}>DP per reservasi untuk area ini.</p>
        </div>
      </div>
      <div>
        <label htmlFor={`${awalanId}-deskripsi`} className={KELAS_LABEL}>
          Deskripsi area
        </label>
        <textarea
          id={`${awalanId}-deskripsi`}
          name="deskripsi"
          rows={2}
          maxLength={1000}
          value={deskripsi}
          onChange={(event) => setDeskripsi(event.target.value)}
          className={`${KELAS_TEXTAREA} mt-1`}
        />
        <p className={KELAS_BANTUAN}>
          Boleh dikosongkan. Tampil sebagai keterangan area di halaman publik.
        </p>
      </div>
      <PesanStatus status={status} />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending ? "Menyimpan..." : awal ? "Simpan perubahan" : "Tambah area"}
      </button>
    </form>
  );
}

export function FormMeja({
  area,
  awal,
}: {
  area: { id: number; nama: string; aktif: boolean }[];
  awal?: {
    id: number;
    area_id: number;
    nomor: string;
    kapasitas: number;
    aktif: boolean;
  };
}) {
  const awalanId = awal ? `meja-${awal.id}` : "meja-baru";
  const [areaId, setAreaId] = useState(
    awal
      ? String(awal.area_id)
      : String((area.find((item) => item.aktif) ?? area[0])?.id ?? ""),
  );
  const [nomor, setNomor] = useState(awal?.nomor ?? "");
  const [kapasitas, setKapasitas] = useState(
    awal ? String(awal.kapasitas) : "2",
  );
  const [status, formAction, pending] = useActionState(simpanMejaAction, null);

  if (area.length === 0) {
    return (
      <p className="text-isi text-teks-redup">
        Belum ada area. Tambah area terlebih dahulu sebelum menambah meja.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={awal?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={`${awalanId}-area`} className={KELAS_LABEL}>
            Area
          </label>
          <select
            id={`${awalanId}-area`}
            name="area_id"
            required
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          >
            {area.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
                {item.aktif ? "" : " (nonaktif)"}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${awalanId}-nomor`} className={KELAS_LABEL}>
            Nomor meja
          </label>
          <input
            id={`${awalanId}-nomor`}
            name="nomor"
            type="text"
            required
            maxLength={30}
            value={nomor}
            onChange={(event) => setNomor(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
          <p className={KELAS_BANTUAN}>Harus unik di semua area.</p>
        </div>
        <div>
          <label htmlFor={`${awalanId}-kapasitas`} className={KELAS_LABEL}>
            Kapasitas (orang)
          </label>
          <input
            id={`${awalanId}-kapasitas`}
            name="kapasitas"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            required
            value={kapasitas}
            onChange={(event) => setKapasitas(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
      </div>
      <PesanStatus status={status} />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending ? "Menyimpan..." : awal ? "Simpan perubahan" : "Tambah meja"}
      </button>
    </form>
  );
}

export function FormTanggalTutup({
  awal,
  hariIni,
}: {
  awal?: { tanggal: string; alasan: string };
  hariIni: string;
}) {
  const awalanId = `tutup-${awal ? awal.tanggal : "baru"}`;
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? "");
  const [alasan, setAlasan] = useState(awal?.alasan ?? "");
  const [status, formAction, pending] = useActionState(
    simpanTanggalTutupAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      {awal ? (
        <>
          <input type="hidden" name="tanggal" value={awal.tanggal} />
          <p className={KELAS_LABEL}>
            Tanggal:{" "}
            <span className="font-normal text-tinta">{awal.tanggal}</span>
          </p>
        </>
      ) : (
        <div>
          <label htmlFor={`${awalanId}-tanggal`} className={KELAS_LABEL}>
            Tanggal tutup
          </label>
          <input
            id={`${awalanId}-tanggal`}
            name="tanggal"
            type="date"
            required
            min={hariIni}
            value={tanggal}
            onChange={(event) => setTanggal(event.target.value)}
            className={`${KELAS_INPUT} mt-1`}
          />
        </div>
      )}
      <div>
        <label htmlFor={`${awalanId}-alasan`} className={KELAS_LABEL}>
          Alasan tutup
        </label>
        <textarea
          id={`${awalanId}-alasan`}
          name="alasan"
          required
          minLength={3}
          maxLength={200}
          rows={2}
          value={alasan}
          onChange={(event) => setAlasan(event.target.value)}
          placeholder="Contoh: libur Idulfitri."
          className={`${KELAS_TEXTAREA} mt-1`}
        />
        <p className={KELAS_BANTUAN}>
          Minimal 3 karakter. Pelanggan tidak bisa memesan pada tanggal ini.
        </p>
      </div>
      <PesanStatus status={status} />
      <button type="submit" disabled={pending} className={KELAS_UTAMA}>
        {pending
          ? "Menyimpan..."
          : awal
            ? "Simpan alasan"
            : "Tambah tanggal tutup"}
      </button>
    </form>
  );
}
