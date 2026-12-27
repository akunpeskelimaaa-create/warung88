import type { KelompokMenu } from "../katalog/format";

export const MAKS_ITEM_PREORDER = 50;
export const MAKS_JUMLAH_ITEM_PREORDER = 99;

export type ItemPreOrder = {
  menu_id: number;
  jumlah: number;
};

export type ItemPreOrderTersimpan = {
  nama_saat_pesan: string;
  harga_saat_pesan: number;
  jumlah: number;
};

export type BarisItemPreOrder = {
  nama_saat_pesan: string;
  harga_saat_pesan: number | string;
  jumlah: number | string;
};

export type PilihanPreOrder = Record<number, number>;

export type ItemPilihanPreOrder = {
  menu_id: number;
  nama: string;
  harga: number;
  jumlah: number;
};

export function daftarMenuPreOrder(
  katalog: readonly KelompokMenu[],
): KelompokMenu[] {
  return katalog
    .map((kelompok) => ({
      ...kelompok,
      item: kelompok.item.filter(
        (item) => item.satuan === "porsi" && item.tersedia,
      ),
    }))
    .filter((kelompok) => kelompok.item.length > 0);
}

export function ringkasPilihanPreOrder(
  katalog: readonly KelompokMenu[],
  pilihan: Readonly<PilihanPreOrder>,
): { item: ItemPilihanPreOrder[]; total: number } {
  const item: ItemPilihanPreOrder[] = [];
  for (const kelompok of katalog) {
    for (const menu of kelompok.item) {
      const jumlah = pilihan[menu.id] ?? 0;
      if (jumlah > 0) {
        item.push({
          menu_id: menu.id,
          nama: menu.nama,
          harga: menu.harga,
          jumlah,
        });
      }
    }
  }
  item.sort((a, b) => a.menu_id - b.menu_id);
  return {
    item,
    total: item.reduce((jumlah, menu) => jumlah + menu.harga * menu.jumlah, 0),
  };
}

export function hitungTotalPreOrder(
  items: readonly ItemPreOrderTersimpan[],
): number {
  return items.reduce(
    (total, item) => total + item.harga_saat_pesan * item.jumlah,
    0,
  );
}

export function hitungPerkiraanSisaBayar(
  totalPreOrder: number,
  nominalDp: number,
): number {
  return Math.max(0, totalPreOrder - nominalDp);
}

export function petakanItemPreOrder(
  baris: readonly BarisItemPreOrder[] | null | undefined,
): ItemPreOrderTersimpan[] {
  return (baris ?? [])
    .map((item) => ({
      nama_saat_pesan: item.nama_saat_pesan,
      harga_saat_pesan: Number(item.harga_saat_pesan),
      jumlah: Number(item.jumlah),
    }))
    .sort((a, b) =>
      a.nama_saat_pesan.localeCompare(b.nama_saat_pesan, "id-ID"),
    );
}
