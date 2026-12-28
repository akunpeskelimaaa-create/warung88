"use client";

import type { KelompokMenu } from "@/lib/katalog/format";
import type { PilihanPreOrder } from "@/lib/reservasi/preorder";
import { PemilihPreOrder } from "./pemilih-preorder";

type Props = {
  katalog: KelompokMenu[];
  pilihan: PilihanPreOrder;
  onUbah: (pilihan: PilihanPreOrder) => void;
};

export function BagianPreOrder({ katalog, pilihan, onUbah }: Props) {
  if (katalog.length === 0) return null;
  return (
    <section aria-labelledby="judul-preorder">
      <h2
        id="judul-preorder"
        className="font-judul text-judul-kecil font-bold text-tinta"
      >
        Pre-order menu (opsional)
      </h2>
      <p className="mt-2 max-w-2xl text-isi text-teks-redup">
        Pilih menu porsi yang ingin disiapkan saat Anda datang. Pre-order
        dibayar di kasir dan tidak mengurangi DP.
      </p>
      <div className="mt-4">
        <PemilihPreOrder katalog={katalog} pilihan={pilihan} onUbah={onUbah} />
      </div>
    </section>
  );
}
