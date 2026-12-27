import { keluarAction } from "@/app/admin/(panel)/actions";

export function TombolKeluar() {
  return (
    <form action={keluarAction}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center rounded-[2px] border border-garis-kontrol bg-putih px-4 py-2 text-isi font-bold text-tinta hover:bg-kertas"
      >
        Keluar
      </button>
    </form>
  );
}
