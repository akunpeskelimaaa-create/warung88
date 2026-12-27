export function PengingatPembayaran() {
  return (
    <aside
      aria-label="Pengingat verifikasi pembayaran"
      className="rounded-[2px] border border-garis bg-kertas px-4 py-3 text-isi text-tinta"
    >
      <p className="font-bold text-kayu">Pengingat pembayaran</p>
      <p className="mt-1 font-bold">
        Cocokkan pembayaran dengan mutasi rekening/QRIS, jangan hanya dari
        screenshot.
      </p>
      <p className="mt-1 text-teks-redup">
        Pastikan nominal dan waktu transfer sesuai sebelum menekan Konfirmasi.
      </p>
    </aside>
  );
}
