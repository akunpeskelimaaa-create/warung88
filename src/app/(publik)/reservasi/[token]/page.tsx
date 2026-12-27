import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PembayaranReservasi } from "@/components/reservasi/pembayaran-reservasi";
import { urlPenyimpananPublik } from "@/lib/katalog/format";
import { ambilPengaturan } from "@/lib/katalog/layanan";
import { GalatApi } from "@/lib/http";
import { ambilReservasi } from "@/lib/reservasi/layanan";
import { pilihDataReservasi } from "@/lib/reservasi/tampilan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status reservasi",
  description: "Status dan pembayaran DP reservasi meja Warung 88.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function HalamanStatusReservasi({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let reservasi;
  try {
    reservasi = await ambilReservasi(token);
  } catch (galat) {
    if (galat instanceof GalatApi && galat.status === 404) notFound();
    throw galat;
  }

  const pengaturan = await ambilPengaturan();
  const waktuServer = new Date().toISOString();
  const qrisUrl = pengaturan.modeDemo
    ? "/images/qris-contoh.svg"
    : urlPenyimpananPublik(
        pengaturan.qrisPath,
        process.env.NEXT_PUBLIC_SUPABASE_URL,
      );

  return (
    <div className="bg-putih">
      <div className="mx-auto max-w-[75rem] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:pb-24 lg:pt-12">
        <PembayaranReservasi
          token={token}
          awal={pilihDataReservasi(reservasi)}
          waktuServer={waktuServer}
          pengaturan={pengaturan}
          qrisUrl={qrisUrl}
        />
      </div>
    </div>
  );
}
