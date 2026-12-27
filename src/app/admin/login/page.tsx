import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormLogin } from "@/components/admin/form-login";
import { ambilAktorAdmin } from "@/lib/admin/sesi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk admin",
  description: "Halaman masuk admin Warung 88.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function HalamanLoginAdmin() {
  const aktor = await ambilAktorAdmin();
  if (aktor) redirect("/admin");

  return (
    <div className="flex min-h-dvh flex-col bg-kertas">
      <main
        id="konten"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6"
      >
        <div className="rounded-[2px] border border-garis bg-putih p-6 sm:p-8">
          <p className="text-mikro font-bold uppercase tracking-[0.08em] text-kayu">
            Warung 88
          </p>
          <h1 className="mt-2 font-judul text-judul text-tinta">Masuk admin</h1>
          <p className="mt-2 text-isi text-teks-redup">
            Halaman ini khusus pemilik dan kasir Warung 88.
          </p>
          <FormLogin />
          <p className="mt-6 text-mikro text-teks-redup">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center font-bold text-rumput underline underline-offset-4"
            >
              Kembali ke halaman utama
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
