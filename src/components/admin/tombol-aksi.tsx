"use client";

import { useActionState } from "react";
import type { StatusForm } from "@/lib/admin/validasi";
import { KELAS_BAHAYA, KELAS_SEKUNDER, KELAS_UTAMA } from "./gaya";

export function TombolAksi({
  aksi,
  label,
  labelPending,
  kolom,
  varian = "sekunder",
  konfirmasi,
}: {
  aksi: (
    sebelumnya: StatusForm | null,
    formData: FormData,
  ) => Promise<StatusForm>;
  label: string;
  labelPending?: string;
  kolom: Record<string, string>;
  varian?: "utama" | "sekunder" | "bahaya";
  konfirmasi?: string;
}) {
  const [status, formAction, pending] = useActionState(aksi, null);
  const kelas =
    varian === "utama"
      ? KELAS_UTAMA
      : varian === "bahaya"
        ? KELAS_BAHAYA
        : KELAS_SEKUNDER;

  return (
    <div className="flex flex-col items-start gap-1">
      <form
        action={formAction}
        onSubmit={
          konfirmasi
            ? (event) => {
                if (!window.confirm(konfirmasi)) event.preventDefault();
              }
            : undefined
        }
      >
        {Object.entries(kolom).map(([nama, nilai]) => (
          <input key={nama} type="hidden" name={nama} value={nilai} />
        ))}
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={kelas}
        >
          {pending ? (labelPending ?? "Memproses...") : label}
        </button>
      </form>
      {status ? (
        <p
          role={status.ok ? "status" : "alert"}
          className={
            status.ok
              ? "text-mikro font-bold text-rumput"
              : "rounded-[2px] border border-kayu bg-kertas px-2 py-1 text-mikro text-kayu"
          }
        >
          {status.pesan}
        </p>
      ) : null}
    </div>
  );
}
