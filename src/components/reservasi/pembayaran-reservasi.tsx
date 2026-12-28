"use client";

import { useState } from "react";
import type { PengaturanPublik } from "@/lib/katalog/format";
import {
  hitungPerkiraanSisaBayar,
  hitungTotalPreOrder,
} from "@/lib/reservasi/preorder";
import {
  ringkasanStatus,
  type ReservasiTampilan,
} from "@/lib/reservasi/tampilan";
import { BagianLangkahReservasi } from "./bagian-langkah-reservasi";
import { BagianPembayaranDp } from "./bagian-pembayaran-dp";
import {
  BagianStatusReservasi,
  KepalaStatusReservasi,
  PeringatanPolling,
} from "./bagian-status-reservasi";
import { buatTautanWa } from "./pembayaran-reservasi-ui";
import { SampingPembayaranReservasi } from "./rincian-pembayaran-reservasi";
import { useHitungMundurPembayaran } from "./use-hitung-mundur-pembayaran";
import { useKirimSudahBayar } from "./use-kirim-sudah-bayar";
import { useStatusPembayaran } from "./use-status-pembayaran";

type Props = {
  token: string;
  awal: ReservasiTampilan;
  waktuServer: string;
  pengaturan: PengaturanPublik;
  qrisUrl: string | null;
};

export function PembayaranReservasi({
  token,
  awal,
  waktuServer,
  pengaturan,
  qrisUrl,
}: Props) {
  const [reservasi, setReservasi] = useState<ReservasiTampilan>(awal);
  const { sinkronkanWaktuServer, sisaMs, habis } = useHitungMundurPembayaran(
    reservasi.status,
    reservasi.kedaluwarsa_pada,
    waktuServer,
  );
  const { galatPolling, memuatManual, perbarui, muatStatusManual } =
    useStatusPembayaran(
      token,
      reservasi.status,
      setReservasi,
      sinkronkanWaktuServer,
      habis,
    );
  const { galatAksi, mengirimSudahBayar, kirimSudahBayar } = useKirimSudahBayar(
    token,
    habis,
    setReservasi,
    perbarui,
  );
  const ringkasan = ringkasanStatus(reservasi.status);
  const totalPreOrder = hitungTotalPreOrder(reservasi.items);
  const perkiraanSisaBayar = hitungPerkiraanSisaBayar(
    totalPreOrder,
    reservasi.nominal_dp,
  );
  const wa = buatTautanWa(pengaturan, reservasi);

  return (
    <div className="min-w-0">
      <KepalaStatusReservasi reservasi={reservasi} ringkasan={ringkasan} />
      <BagianStatusReservasi
        reservasi={reservasi}
        ringkasan={ringkasan}
        memuatManual={memuatManual}
        onMuatStatus={muatStatusManual}
      />
      <PeringatanPolling
        pesan={galatPolling}
        memuatManual={memuatManual}
        onMuatStatus={muatStatusManual}
      />
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12">
        <div className="min-w-0 space-y-6">
          {reservasi.status === "PENDING_PAYMENT" && (
            <BagianPembayaranDp
              nominalDp={reservasi.nominal_dp}
              kedaluwarsaPada={reservasi.kedaluwarsa_pada}
              sisaMs={sisaMs}
              habis={habis}
              pengaturan={pengaturan}
              qrisUrl={qrisUrl}
              galatAksi={galatAksi}
              mengirimSudahBayar={mengirimSudahBayar}
              wa={wa}
              onKirimSudahBayar={kirimSudahBayar}
            />
          )}
          <BagianLangkahReservasi
            status={reservasi.status}
            kode={reservasi.kode}
            wa={wa}
          />
        </div>
        <SampingPembayaranReservasi
          reservasi={reservasi}
          totalPreOrder={totalPreOrder}
          perkiraanSisaBayar={perkiraanSisaBayar}
          wa={wa}
        />
      </div>
    </div>
  );
}
