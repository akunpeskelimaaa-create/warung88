"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hitungSisaWaktu, parseWaktuServer } from "@/lib/reservasi/pembayaran";

export function useHitungMundurPembayaran(
  status: string,
  kedaluwarsaPada: string,
  waktuServer: string,
) {
  const [sekarangMs, setSekarangMs] = useState(() =>
    parseWaktuServer(waktuServer, Date.parse(kedaluwarsaPada)),
  );
  const jangkarRef = useRef<{ serverMs: number; perfMs: number } | null>(null);

  const sinkronkanWaktuServer = useCallback((header: string | null) => {
    if (!header) return;
    const serverMs = Date.parse(header);
    if (!Number.isFinite(serverMs)) return;
    jangkarRef.current = { serverMs, perfMs: performance.now() };
    setSekarangMs(serverMs);
  }, []);

  useEffect(() => {
    if (status !== "PENDING_PAYMENT") return;

    if (!jangkarRef.current) {
      jangkarRef.current = {
        serverMs: parseWaktuServer(waktuServer, Date.now()),
        perfMs: performance.now(),
      };
    }

    const id = window.setInterval(() => {
      const jangkar = jangkarRef.current;
      if (!jangkar) return;
      setSekarangMs(jangkar.serverMs + (performance.now() - jangkar.perfMs));
    }, 250);

    return () => window.clearInterval(id);
  }, [status, waktuServer]);

  const { sisaMs, habis } = hitungSisaWaktu(kedaluwarsaPada, sekarangMs);
  return { sinkronkanWaktuServer, sisaMs, habis };
}
