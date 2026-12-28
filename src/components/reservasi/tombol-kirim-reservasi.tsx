"use client";

export function TombolKirimReservasi({ mengirim }: { mengirim: boolean }) {
  return (
    <div>
      <button
        type="submit"
        disabled={mengirim}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-rumput px-5 text-isi font-medium text-putih transition-colors hover:bg-rumput-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kayu disabled:cursor-wait disabled:bg-rumput-gelap"
      >
        {mengirim ? "Mengirim..." : "Reservasi"}
      </button>
      <p className="mt-2 text-mikro text-teks-redup">
        Setelah reservasi, Anda akan diarahkan ke halaman pembayaran DP.
      </p>
    </div>
  );
}
