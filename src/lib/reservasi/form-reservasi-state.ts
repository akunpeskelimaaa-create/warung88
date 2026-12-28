import type { PilihanPreOrder } from "./preorder";
import type { GalatUmum, KunciGalat } from "./form-reservasi";

export type StateFormReservasi = {
  tanggal: string;
  jam: string;
  tamu: string;
  nama: string;
  noWa: string;
  catatan: string;
  setuju: boolean;
  pilihanPreOrder: PilihanPreOrder;
  mejaTerpilih: number | null;
  cobaUlang: number;
  galatForm: Partial<Record<KunciGalat, string>>;
  galatUmum: GalatUmum | null;
  mengirim: boolean;
};

export type AksiFormReservasi =
  | { type: "UBAH_WAKTU"; kunci: "tanggal" | "jam" | "tamu"; nilai: string }
  | { type: "PILIH_MEJA"; id: number }
  | { type: "UBAH_PREORDER"; pilihan: PilihanPreOrder }
  | {
      type: "UBAH_DATA";
      kunci: "nama" | "no_wa" | "catatan";
      nilai: string;
    }
  | { type: "UBAH_SETUJU"; nilai: boolean }
  | { type: "MUAT_ULANG_KETERSEDIAAN" }
  | { type: "SET_GALAT_FORM"; galat: Partial<Record<KunciGalat, string>> }
  | { type: "SET_GALAT_UMUM"; galat: GalatUmum | null }
  | { type: "SET_MENGIRIM"; nilai: boolean };

export function buatStateAwal(nilaiAwal: {
  tanggal: string;
  jam: string;
}): StateFormReservasi {
  return {
    tanggal: nilaiAwal.tanggal,
    jam: nilaiAwal.jam,
    tamu: "2",
    nama: "",
    noWa: "",
    catatan: "",
    setuju: false,
    pilihanPreOrder: {},
    mejaTerpilih: null,
    cobaUlang: 0,
    galatForm: {},
    galatUmum: null,
    mengirim: false,
  };
}

function tanpaGalat(
  galatForm: Partial<Record<KunciGalat, string>>,
  kunci: KunciGalat,
): Partial<Record<KunciGalat, string>> {
  if (!galatForm[kunci]) return galatForm;
  const baru = { ...galatForm };
  delete baru[kunci];
  return baru;
}

function ubahWaktu(
  state: StateFormReservasi,
  kunci: "tanggal" | "jam" | "tamu",
  nilai: string,
): StateFormReservasi {
  const galatForm = tanpaGalat(state.galatForm, kunci);
  if (kunci === "tanggal") {
    return { ...state, tanggal: nilai, mejaTerpilih: null, galatForm };
  }
  if (kunci === "jam") {
    return { ...state, jam: nilai, mejaTerpilih: null, galatForm };
  }
  return { ...state, tamu: nilai, mejaTerpilih: null, galatForm };
}

function ubahData(
  state: StateFormReservasi,
  kunci: "nama" | "no_wa" | "catatan",
  nilai: string,
): StateFormReservasi {
  if (kunci === "nama") {
    return {
      ...state,
      nama: nilai,
      galatForm: tanpaGalat(state.galatForm, "nama"),
    };
  }
  if (kunci === "no_wa") {
    return {
      ...state,
      noWa: nilai,
      galatForm: tanpaGalat(state.galatForm, "no_wa"),
    };
  }
  return { ...state, catatan: nilai };
}

export function reducerFormReservasi(
  state: StateFormReservasi,
  aksi: AksiFormReservasi,
): StateFormReservasi {
  switch (aksi.type) {
    case "UBAH_WAKTU":
      return ubahWaktu(state, aksi.kunci, aksi.nilai);
    case "PILIH_MEJA":
      return {
        ...state,
        mejaTerpilih: aksi.id,
        galatUmum: null,
        galatForm: tanpaGalat(state.galatForm, "meja"),
      };
    case "UBAH_PREORDER":
      return { ...state, pilihanPreOrder: aksi.pilihan, galatUmum: null };
    case "UBAH_DATA":
      return ubahData(state, aksi.kunci, aksi.nilai);
    case "UBAH_SETUJU":
      return {
        ...state,
        setuju: aksi.nilai,
        galatForm: tanpaGalat(state.galatForm, "setuju"),
      };
    case "MUAT_ULANG_KETERSEDIAAN":
      return {
        ...state,
        mejaTerpilih: null,
        cobaUlang: state.cobaUlang + 1,
      };
    case "SET_GALAT_FORM":
      return { ...state, galatForm: aksi.galat, galatUmum: null };
    case "SET_GALAT_UMUM":
      return { ...state, galatUmum: aksi.galat };
    case "SET_MENGIRIM":
      return { ...state, mengirim: aksi.nilai };
  }
  return state;
}
