"use client";

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  JEDA_CEK_KEDALUWARSA_MS,
  JEDA_POLLING_MS,
  pilihReservasiTerbaru,
  STATUS_DIPANTAU,
} from "@/lib/reservasi/pembayaran";
import {
  pilihDataReservasi,
  type ReservasiTampilan,
} from "@/lib/reservasi/tampilan";

export type FungsiPerbarui = () => Promise<ReservasiTampilan | null>;

function usePerbaruiStatus(
  token: string,
  setReservasi: Dispatch<SetStateAction<ReservasiTampilan>>,
  sinkronkanWaktuServer: (header: string | null) => void,
) {
  const [galatPolling, setGalatPolling] = useState<string | null>(null);
  const nomorRef = useRef(0);
  const nomorDiterapkanRef = useRef(0);

  const perbarui = useCallback(async (): Promise<ReservasiTampilan | null> => {
    const nomor = ++nomorRef.current;

    try {
      const respons = await fetch(
        `/api/reservasi/${encodeURIComponent(token)}`,
        { cache: "no-store" },
      );
      const data = (await respons.json().catch(() => null)) as {
        error?: { pesan?: string };
      } | null;

      if (nomor < nomorDiterapkanRef.current) return null;

      if (!respons.ok) {
        setGalatPolling(
          data?.error?.pesan ??
            "Status gagal diperbarui. Data yang tampil mungkin sudah tidak terbaru.",
        );
        return null;
      }

      nomorDiterapkanRef.current = nomor;
      sinkronkanWaktuServer(respons.headers.get("x-waktu-server"));
      const server = pilihDataReservasi(data as unknown as ReservasiTampilan);
      setReservasi((sebelum) => pilihReservasiTerbaru(sebelum, server));
      setGalatPolling(null);
      return server;
    } catch {
      if (nomor >= nomorDiterapkanRef.current) {
        setGalatPolling(
          "Koneksi terputus. Data yang tampil adalah status terakhir dari server.",
        );
      }
      return null;
    }
  }, [token, setReservasi, sinkronkanWaktuServer]);

  return { perbarui, galatPolling };
}

function usePantauStatus(status: string, perbarui: FungsiPerbarui) {
  useEffect(() => {
    if (!STATUS_DIPANTAU.has(status)) return;

    const id = window.setInterval(() => {
      void perbarui();
    }, JEDA_POLLING_MS);

    function saatTerlihat() {
      if (document.visibilityState === "visible") void perbarui();
    }
    function saatOnline() {
      void perbarui();
    }

    document.addEventListener("visibilitychange", saatTerlihat);
    window.addEventListener("online", saatOnline);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.removeEventListener("online", saatOnline);
    };
  }, [status, perbarui]);
}

function useCekKedaluwarsa(
  status: string,
  habis: boolean,
  perbarui: FungsiPerbarui,
) {
  useEffect(() => {
    if (status !== "PENDING_PAYMENT" || !habis) return;
    const segera = window.setTimeout(() => {
      void perbarui();
    }, 0);
    const id = window.setInterval(() => {
      void perbarui();
    }, JEDA_CEK_KEDALUWARSA_MS);
    return () => {
      window.clearTimeout(segera);
      window.clearInterval(id);
    };
  }, [habis, status, perbarui]);
}

export function useStatusPembayaran(
  token: string,
  status: string,
  setReservasi: Dispatch<SetStateAction<ReservasiTampilan>>,
  sinkronkanWaktuServer: (header: string | null) => void,
  habis: boolean,
) {
  const { perbarui, galatPolling } = usePerbaruiStatus(
    token,
    setReservasi,
    sinkronkanWaktuServer,
  );
  usePantauStatus(status, perbarui);
  useCekKedaluwarsa(status, habis, perbarui);
  const [memuatManual, setMemuatManual] = useState(false);

  function muatStatusManual() {
    setMemuatManual(true);
    void perbarui().finally(() => setMemuatManual(false));
  }

  return { galatPolling, memuatManual, perbarui, muatStatusManual };
}
