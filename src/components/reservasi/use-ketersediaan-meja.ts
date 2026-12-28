"use client";

import { useEffect, useState } from "react";
import type { MejaDenah } from "@/lib/reservasi/tampilan";

type HasilMeja = {
  kunci: string;
  meja: MejaDenah[];
  galat: string | null;
};

export type KetersediaanMeja = {
  meja: MejaDenah[];
  galatMeja: string | null;
  memuatMeja: boolean;
};

export function useKetersediaanMeja({
  kunciMeja,
  tanggal,
  jam,
  tamuAngka,
}: {
  kunciMeja: string | null;
  tanggal: string;
  jam: string;
  tamuAngka: number;
}): KetersediaanMeja {
  const [hasilMeja, setHasilMeja] = useState<HasilMeja | null>(null);

  useEffect(() => {
    if (!kunciMeja) return;
    let aktif = true;
    const controller = new AbortController();

    const query = new URLSearchParams({
      tanggal,
      jam,
      tamu: String(tamuAngka),
    });
    fetch(`/api/ketersediaan?${query.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (respons) => {
        const data = (await respons.json().catch(() => null)) as {
          meja?: MejaDenah[];
          error?: { pesan?: string };
        } | null;
        if (!aktif) return;
        setHasilMeja({
          kunci: kunciMeja,
          meja: respons.ok && Array.isArray(data?.meja) ? data.meja : [],
          galat: respons.ok
            ? null
            : (data?.error?.pesan ?? "Ketersediaan meja gagal dimuat."),
        });
      })
      .catch((galat: unknown) => {
        if (!aktif) return;
        if (galat instanceof DOMException && galat.name === "AbortError")
          return;
        setHasilMeja({
          kunci: kunciMeja,
          meja: [],
          galat:
            "Ketersediaan meja gagal dimuat. Periksa koneksi lalu coba lagi.",
        });
      });

    return () => {
      aktif = false;
      controller.abort();
    };
  }, [kunciMeja, tanggal, jam, tamuAngka]);

  const hasilAktif =
    kunciMeja !== null && hasilMeja?.kunci === kunciMeja ? hasilMeja : null;
  const meja = hasilAktif && !hasilAktif.galat ? hasilAktif.meja : [];
  const galatMeja = hasilAktif?.galat ?? null;
  const memuatMeja = kunciMeja !== null && hasilAktif === null;

  return { meja, galatMeja, memuatMeja };
}
