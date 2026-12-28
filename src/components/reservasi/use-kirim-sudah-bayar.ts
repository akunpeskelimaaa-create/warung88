"use client";

import { type Dispatch, type SetStateAction, useRef, useState } from "react";
import {
  prosesResponsSudahBayar,
  type DataResponsSudahBayar,
} from "@/lib/reservasi/pembayaran";
import type { ReservasiTampilan } from "@/lib/reservasi/tampilan";
import type { FungsiPerbarui } from "./use-status-pembayaran";

type RefLike<T> = { current: T };

type KonteksKirim = {
  token: string;
  habis: boolean;
  aksiRef: RefLike<boolean>;
  setMengirimSudahBayar: Dispatch<SetStateAction<boolean>>;
  setGalatAksi: Dispatch<SetStateAction<string | null>>;
  setReservasi: Dispatch<SetStateAction<ReservasiTampilan>>;
  perbarui: FungsiPerbarui;
};

type HasilKirimApi = {
  statusHttp: number;
  data: DataResponsSudahBayar;
};

async function kirimKeApi(token: string): Promise<HasilKirimApi | null> {
  try {
    const respons = await fetch(
      `/api/reservasi/${encodeURIComponent(token)}/sudah-bayar`,
      { method: "POST" },
    );
    const data = (await respons
      .json()
      .catch(() => null)) as DataResponsSudahBayar;
    return { statusHttp: respons.status, data };
  } catch {
    return null;
  }
}

async function kirimSudahBayarAksi(konteks: KonteksKirim) {
  const {
    token,
    habis,
    aksiRef,
    setMengirimSudahBayar,
    setGalatAksi,
    setReservasi,
    perbarui,
  } = konteks;
  if (aksiRef.current || habis) return;
  aksiRef.current = true;
  setMengirimSudahBayar(true);
  setGalatAksi(null);

  try {
    const kirim = await kirimKeApi(token);
    if (!kirim) {
      setGalatAksi(
        "Koneksi terputus. Pembayaran belum tercatat di halaman ini; periksa koneksi lalu coba lagi.",
      );
      return;
    }

    const hasil = prosesResponsSudahBayar(kirim.statusHttp, kirim.data);
    if (hasil.jenis === "sukses") {
      setReservasi((sebelum) => ({ ...sebelum, status: hasil.status }));
      void perbarui();
      return;
    }
    if (hasil.jenis === "kedaluwarsa") {
      setReservasi((sebelum) => ({ ...sebelum, status: "EXPIRED" }));
      return;
    }
    if (hasil.jenis === "status_tidak_valid") {
      const server = await perbarui();
      if (server?.status === "PENDING_PAYMENT") {
        setGalatAksi(
          "Status reservasi belum dapat diubah. Muat ulang status lalu coba lagi.",
        );
      }
      return;
    }
    setGalatAksi(hasil.pesan);
  } finally {
    aksiRef.current = false;
    setMengirimSudahBayar(false);
  }
}

export function useKirimSudahBayar(
  token: string,
  habis: boolean,
  setReservasi: Dispatch<SetStateAction<ReservasiTampilan>>,
  perbarui: FungsiPerbarui,
) {
  const [galatAksi, setGalatAksi] = useState<string | null>(null);
  const [mengirimSudahBayar, setMengirimSudahBayar] = useState(false);
  const aksiRef = useRef(false);

  async function kirimSudahBayar() {
    await kirimSudahBayarAksi({
      token,
      habis,
      aksiRef,
      setMengirimSudahBayar,
      setGalatAksi,
      setReservasi,
      perbarui,
    });
  }

  return { galatAksi, mengirimSudahBayar, kirimSudahBayar };
}
