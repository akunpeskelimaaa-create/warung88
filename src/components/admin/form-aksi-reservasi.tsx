"use client";

import { useActionState } from "react";
import { kelolaReservasiAction } from "@/app/admin/(panel)/actions";
import { butuhAlasan, labelAksi, type AksiAdmin } from "@/lib/admin/izin";

const KELAS_DASAR =
  "inline-flex min-h-11 items-center justify-center rounded-[2px] px-4 py-2 text-isi font-bold disabled:cursor-not-allowed disabled:opacity-60";

function kelasTombol(aksi: AksiAdmin): string {
  if (aksi === "batalkan") {
    return "border border-kayu bg-putih text-kayu hover:bg-kertas";
  }
  if (aksi === "tolak" || aksi === "tandai_dp_dikembalikan") {
    return "border border-garis-kontrol bg-putih text-tinta hover:bg-kertas";
  }
  return "bg-rumput text-putih hover:bg-rumput-gelap";
}

export function FormAksiReservasi({
  id,
  aksi,
}: {
  id: number;
  aksi: AksiAdmin[];
}) {
  const [status, formAction, pending] = useActionState(
    kelolaReservasiAction,
    null,
  );

  if (aksi.length === 0) return null;

  const langsung = aksi.filter((item) => !butuhAlasan(item));
  const denganAlasan = aksi.filter((item) => butuhAlasan(item));

  return (
    <div className="mt-5 space-y-3 border-t border-garis pt-4">
      {langsung.length > 0 ? (
        <form action={formAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={id} />
          {langsung.map((item) => (
            <button
              key={item}
              type="submit"
              name="aksi"
              value={item}
              disabled={pending}
              aria-busy={pending}
              className={`${KELAS_DASAR} ${kelasTombol(item)}`}
            >
              {pending ? "Memproses..." : labelAksi(item)}
            </button>
          ))}
        </form>
      ) : null}

      {denganAlasan.map((item) => (
        <details key={item}>
          <summary
            className={`cursor-pointer list-none ${KELAS_DASAR} ${kelasTombol(item)}`}
          >
            {labelAksi(item)}
          </summary>
          <form
            action={formAction}
            className="mt-2 space-y-2 rounded-[2px] border border-garis bg-kertas p-3"
          >
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="aksi" value={item} />
            <label
              htmlFor={`alasan-${id}-${item}`}
              className="block text-isi font-bold text-tinta"
            >
              Alasan {item === "tolak" ? "penolakan" : "pembatalan"} (wajib)
            </label>
            <textarea
              id={`alasan-${id}-${item}`}
              name="alasan"
              required
              minLength={3}
              maxLength={500}
              rows={2}
              placeholder="Tulis alasan yang akan dilihat pelanggan."
              className="min-h-20 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
            />
            <p className="text-mikro text-teks-redup">
              Alasan terlihat oleh pelanggan dan tercatat di log.
            </p>
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className={`${KELAS_DASAR} ${kelasTombol(item)}`}
            >
              {pending ? "Memproses..." : labelAksi(item)}
            </button>
          </form>
        </details>
      ))}

      {status ? (
        <p
          role={status.ok ? "status" : "alert"}
          className={
            status.ok
              ? "text-isi font-bold text-rumput"
              : "rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-isi text-kayu"
          }
        >
          {status.pesan}
        </p>
      ) : null}
    </div>
  );
}
