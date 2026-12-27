import { KELAS_SUKSES } from "./gaya";

export function PesanFlash({ pesan }: { pesan?: string | string[] | null }) {
  const teks = Array.isArray(pesan) ? pesan[0] : pesan;
  if (!teks) return null;
  return (
    <p role="status" className={KELAS_SUKSES}>
      {teks.slice(0, 240)}
    </p>
  );
}
