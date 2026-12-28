"use client";

import { type Dispatch, useReducer } from "react";
import {
  tautanWhatsApp,
  type KelompokMenu,
  type PengaturanPublik,
} from "@/lib/katalog/format";
import {
  bacaJumlahTamu,
  buatKunciMeja,
  cariMejaDipilih,
  type JumlahTamu,
} from "@/lib/reservasi/form-reservasi";
import {
  buatStateAwal,
  reducerFormReservasi,
  type AksiFormReservasi,
  type StateFormReservasi,
} from "@/lib/reservasi/form-reservasi-state";
import {
  ringkasPilihanPreOrder,
  type ItemPilihanPreOrder,
} from "@/lib/reservasi/preorder";
import type { MejaDenah } from "@/lib/reservasi/tampilan";
import { BagianDataDiri } from "./bagian-data-diri";
import { BagianKebijakanReservasi } from "./bagian-kebijakan-reservasi";
import { BagianPilihMeja } from "./bagian-pilih-meja";
import { BagianPreOrder } from "./bagian-preorder";
import { BagianWaktuTamu } from "./bagian-waktu-tamu";
import { PesanGalatUmum } from "./pesan-galat-umum";
import { RingkasanReservasi } from "./ringkasan-reservasi";
import { TombolKirimReservasi } from "./tombol-kirim-reservasi";
import {
  useKetersediaanMeja,
  type KetersediaanMeja,
} from "./use-ketersediaan-meja";
import { useKirimReservasi } from "./use-kirim-reservasi";

type Props = {
  pengaturan: PengaturanPublik;
  slot: string[];
  rentang: { min: string; maks: string };
  nilaiAwal: { tanggal: string; jam: string };
  katalogPreOrder: KelompokMenu[];
};

type PropsKolomUtama = {
  state: StateFormReservasi;
  dispatch: Dispatch<AksiFormReservasi>;
  pengaturan: PengaturanPublik;
  slot: string[];
  rentang: { min: string; maks: string };
  katalogPreOrder: KelompokMenu[];
  tamu: JumlahTamu;
  ketersediaan: KetersediaanMeja;
};

type PropsKolomSamping = {
  state: StateFormReservasi;
  dispatch: Dispatch<AksiFormReservasi>;
  pengaturan: PengaturanPublik;
  tamu: JumlahTamu;
  mejaDipilih: MejaDenah | null;
  ringkasan: { item: ItemPilihanPreOrder[]; total: number };
  waAdminHref: string;
};

export function FormReservasi({
  pengaturan,
  slot,
  rentang,
  nilaiAwal,
  katalogPreOrder,
}: Props) {
  const [state, dispatch] = useReducer(
    reducerFormReservasi,
    nilaiAwal,
    buatStateAwal,
  );
  const tamu = bacaJumlahTamu(state.tamu);
  const kunciMeja = buatKunciMeja(
    state.tanggal,
    state.jam,
    tamu,
    state.cobaUlang,
  );
  const ketersediaan = useKetersediaanMeja({
    kunciMeja,
    tanggal: state.tanggal,
    jam: state.jam,
    tamuAngka: tamu.angka,
  });
  const mejaDipilih = cariMejaDipilih(ketersediaan.meja, state.mejaTerpilih);
  const ringkasan = ringkasPilihanPreOrder(
    katalogPreOrder,
    state.pilihanPreOrder,
  );
  const items = ringkasan.item.map(({ menu_id, jumlah }) => ({
    menu_id,
    jumlah,
  }));
  const { kirim } = useKirimReservasi({
    state,
    tamu,
    meja: ketersediaan.meja,
    mejaDipilih,
    memuatMeja: ketersediaan.memuatMeja,
    galatMeja: ketersediaan.galatMeja,
    items,
    dispatch,
  });
  const waAdminHref = tautanWhatsApp(
    pengaturan.waAdmin,
    "Halo admin, saya ingin bertanya tentang reservasi meja.",
  );

  return (
    <form
      noValidate
      onSubmit={kirim}
      className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12"
    >
      <KolomUtamaReservasi
        state={state}
        dispatch={dispatch}
        pengaturan={pengaturan}
        slot={slot}
        rentang={rentang}
        katalogPreOrder={katalogPreOrder}
        tamu={tamu}
        ketersediaan={ketersediaan}
      />
      <KolomSampingReservasi
        state={state}
        dispatch={dispatch}
        pengaturan={pengaturan}
        tamu={tamu}
        mejaDipilih={mejaDipilih}
        ringkasan={ringkasan}
        waAdminHref={waAdminHref}
      />
    </form>
  );
}

function KolomUtamaReservasi({
  state,
  dispatch,
  pengaturan,
  slot,
  rentang,
  katalogPreOrder,
  tamu,
  ketersediaan,
}: PropsKolomUtama) {
  return (
    <div className="min-w-0 space-y-10">
      <BagianWaktuTamu
        tanggal={state.tanggal}
        jam={state.jam}
        tamu={state.tamu}
        galat={state.galatForm}
        slot={slot}
        durasiMenit={pengaturan.durasiMenit}
        rentang={rentang}
        onUbah={(kunci, nilai) =>
          dispatch({ type: "UBAH_WAKTU", kunci, nilai })
        }
      />
      <BagianPilihMeja
        meja={ketersediaan.meja}
        terpilih={state.mejaTerpilih}
        galatKetersediaan={ketersediaan.galatMeja}
        memuat={ketersediaan.memuatMeja}
        tamuAngka={tamu.angka}
        tamuValid={tamu.valid}
        waAdmin={pengaturan.waAdmin}
        pesanGalatMeja={state.galatForm.meja}
        onPilih={(id) => dispatch({ type: "PILIH_MEJA", id })}
        onCobaUlang={() => dispatch({ type: "MUAT_ULANG_KETERSEDIAAN" })}
      />
      <BagianPreOrder
        katalog={katalogPreOrder}
        pilihan={state.pilihanPreOrder}
        onUbah={(pilihan) => dispatch({ type: "UBAH_PREORDER", pilihan })}
      />
      <BagianDataDiri
        nama={state.nama}
        noWa={state.noWa}
        catatan={state.catatan}
        galat={state.galatForm}
        onUbah={(kunci, nilai) => dispatch({ type: "UBAH_DATA", kunci, nilai })}
      />
    </div>
  );
}

function KolomSampingReservasi({
  state,
  dispatch,
  pengaturan,
  tamu,
  mejaDipilih,
  ringkasan,
  waAdminHref,
}: PropsKolomSamping) {
  return (
    <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:border-l lg:border-garis lg:pl-8">
      <RingkasanReservasi
        tanggal={state.tanggal}
        jam={state.jam}
        tamuValid={tamu.valid}
        tamuAngka={tamu.angka}
        mejaDipilih={mejaDipilih}
        durasiMenit={pengaturan.durasiMenit}
        ringkasan={ringkasan}
      />
      <BagianKebijakanReservasi
        kebijakanDp={pengaturan.kebijakanDp}
        setuju={state.setuju}
        galatSetuju={state.galatForm.setuju}
        onUbah={(nilai) => dispatch({ type: "UBAH_SETUJU", nilai })}
      />
      {state.galatUmum && (
        <PesanGalatUmum galat={state.galatUmum} waAdminHref={waAdminHref} />
      )}
      <TombolKirimReservasi mengirim={state.mengirim} />
    </aside>
  );
}
