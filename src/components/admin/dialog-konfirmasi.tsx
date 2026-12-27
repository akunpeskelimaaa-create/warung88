"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { KELAS_BAHAYA, KELAS_SEKUNDER, KELAS_UTAMA } from "./gaya";

export function DialogKonfirmasi({
  terbuka,
  judul,
  children,
  labelKonfirmasi,
  labelBatal = "Batal",
  onKonfirmasi,
  onBatal,
  bahaya = false,
}: {
  terbuka: boolean;
  judul: string;
  children: ReactNode;
  labelKonfirmasi: string;
  labelBatal?: string;
  onKonfirmasi: () => void;
  onBatal: () => void;
  bahaya?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idJudul = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (terbuka && !dialog.open) dialog.showModal();
    if (!terbuka && dialog.open) dialog.close();
  }, [terbuka]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idJudul}
      onCancel={(event) => {
        event.preventDefault();
        onBatal();
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-[2px] border border-garis bg-putih p-0 text-tinta backdrop:bg-tinta/50"
    >
      <div className="space-y-4 p-5">
        <h2 id={idJudul} className="font-judul text-judul-kecil text-tinta">
          {judul}
        </h2>
        <div className="space-y-2 text-isi text-teks-redup">{children}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onBatal} className={KELAS_SEKUNDER}>
            {labelBatal}
          </button>
          <button
            type="button"
            onClick={onKonfirmasi}
            className={bahaya ? KELAS_BAHAYA : KELAS_UTAMA}
          >
            {labelKonfirmasi}
          </button>
        </div>
      </div>
    </dialog>
  );
}
