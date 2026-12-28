"use client";

import { useRouter } from "next/navigation";
import { type Dispatch, type FormEvent, useEffect, useRef } from "react";
import {
  buatKunciIdempotensi,
  prosesResponsReservasi,
  susunPayloadReservasi,
  URUTAN_GALAT,
  validasiReservasi,
  type HasilResponsReservasi,
  type JumlahTamu,
  type PayloadReservasi,
  type ResponsReservasiData,
} from "@/lib/reservasi/form-reservasi";
import type {
  AksiFormReservasi,
  StateFormReservasi,
} from "@/lib/reservasi/form-reservasi-state";
import type { ItemPreOrder } from "@/lib/reservasi/preorder";
import type { MejaDenah } from "@/lib/reservasi/tampilan";
import { fokusGalat } from "./form-reservasi-ui";

type OpsiKirimReservasi = {
  state: StateFormReservasi;
  tamu: JumlahTamu;
  meja: readonly MejaDenah[];
  mejaDipilih: MejaDenah | null;
  memuatMeja: boolean;
  galatMeja: string | null;
  items: ItemPreOrder[];
  dispatch: Dispatch<AksiFormReservasi>;
};

type RefLike<T> = { current: T };

type KonteksKirim = {
  event: FormEvent<HTMLFormElement>;
  opsi: OpsiKirimReservasi;
  router: ReturnType<typeof useRouter>;
  kirimRef: RefLike<boolean>;
  kunciRef: RefLike<string | null>;
  payloadKunciRef: RefLike<string | null>;
};

function validasiState(opsi: OpsiKirimReservasi) {
  const { state, tamu, meja, mejaDipilih, memuatMeja, galatMeja } = opsi;
  return validasiReservasi({
    tanggal: state.tanggal,
    jam: state.jam,
    tamuValid: tamu.valid,
    meja,
    mejaDipilih: Boolean(mejaDipilih),
    memuatMeja,
    galatMeja,
    nama: state.nama,
    noWa: state.noWa,
    setuju: state.setuju,
  });
}

function siapkanPermintaan(
  state: StateFormReservasi,
  items: ItemPreOrder[],
  tamuAngka: number,
  mejaDipilih: MejaDenah,
  kunciRef: RefLike<string | null>,
  payloadKunciRef: RefLike<string | null>,
): { payload: PayloadReservasi; kunci: string } {
  const { payload, kunciPayload } = susunPayloadReservasi({
    tanggal: state.tanggal,
    jam: state.jam,
    tamu: tamuAngka,
    mejaId: mejaDipilih.id,
    nama: state.nama,
    noWa: state.noWa,
    catatan: state.catatan,
    items,
  });
  if (!kunciRef.current || payloadKunciRef.current !== kunciPayload) {
    kunciRef.current = buatKunciIdempotensi();
    payloadKunciRef.current = kunciPayload;
  }
  return { payload, kunci: kunciRef.current };
}

async function kirimKeApi(
  payload: PayloadReservasi,
  kunci: string,
): Promise<HasilResponsReservasi | null> {
  try {
    const respons = await fetch("/api/reservasi", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": kunci,
      },
      body: JSON.stringify(payload),
    });
    const data = (await respons
      .json()
      .catch(() => null)) as ResponsReservasiData;
    return prosesResponsReservasi(respons.status, data);
  } catch {
    return null;
  }
}

function tetapkanGalatUmum(
  dispatch: Dispatch<AksiFormReservasi>,
  hasil: Extract<HasilResponsReservasi, { jenis: "galat" }>,
) {
  dispatch({
    type: "SET_GALAT_UMUM",
    galat: hasil.tautanWa
      ? { pesan: hasil.pesan, tautanWa: true }
      : { pesan: hasil.pesan },
  });
}

async function kirimPermintaan(konteks: KonteksKirim) {
  const { event, opsi, router, kirimRef, kunciRef, payloadKunciRef } = konteks;
  const { state, tamu, items, mejaDipilih, dispatch } = opsi;
  event.preventDefault();
  if (kirimRef.current) return;

  dispatch({ type: "SET_GALAT_UMUM", galat: null });
  const galat = validasiState(opsi);
  dispatch({ type: "SET_GALAT_FORM", galat });
  const pertama = URUTAN_GALAT.find((kunci) => galat[kunci]);
  if (pertama) {
    fokusGalat(pertama);
    return;
  }
  if (!mejaDipilih) return;

  const { payload, kunci } = siapkanPermintaan(
    state,
    items,
    tamu.angka,
    mejaDipilih,
    kunciRef,
    payloadKunciRef,
  );
  kirimRef.current = true;
  dispatch({ type: "SET_MENGIRIM", nilai: true });
  let pindah = false;

  try {
    const hasil = await kirimKeApi(payload, kunci);
    if (hasil === null) {
      dispatch({
        type: "SET_GALAT_UMUM",
        galat: {
          pesan:
            "Koneksi terputus. Data formulir tetap tersimpan; tekan Reservasi untuk mencoba lagi.",
        },
      });
      return;
    }
    if (hasil.jenis === "sukses") {
      pindah = true;
      router.push(`/reservasi/${encodeURIComponent(hasil.token)}`);
      return;
    }
    if (hasil.hapusKunci) {
      kunciRef.current = null;
      payloadKunciRef.current = null;
    }
    if (hasil.muatUlang) {
      dispatch({ type: "MUAT_ULANG_KETERSEDIAAN" });
    }
    tetapkanGalatUmum(dispatch, hasil);
  } finally {
    kirimRef.current = false;
    if (!pindah) dispatch({ type: "SET_MENGIRIM", nilai: false });
  }
}

export function useKirimReservasi(opsi: OpsiKirimReservasi) {
  const router = useRouter();
  const kirimRef = useRef(false);
  const kunciRef = useRef<string | null>(null);
  const payloadKunciRef = useRef<string | null>(null);

  useEffect(() => {
    kunciRef.current = null;
    payloadKunciRef.current = null;
  }, [
    opsi.state.tanggal,
    opsi.state.jam,
    opsi.state.tamu,
    opsi.state.mejaTerpilih,
    opsi.state.nama,
    opsi.state.noWa,
    opsi.state.catatan,
    opsi.state.setuju,
    opsi.state.pilihanPreOrder,
  ]);

  async function kirim(event: FormEvent<HTMLFormElement>) {
    await kirimPermintaan({
      event,
      opsi,
      router,
      kirimRef,
      kunciRef,
      payloadKunciRef,
    });
  }

  return { kirim };
}
