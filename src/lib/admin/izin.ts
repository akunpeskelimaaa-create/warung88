export type PeranStaf = "pemilik" | "kasir";

export type AksiAdmin =
  | "konfirmasi"
  | "tolak"
  | "selesaikan"
  | "batalkan"
  | "pulihkan"
  | "tandai_dp_dikembalikan";

export type AktorAdmin = {
  id: string;
  nama: string;
  peran: PeranStaf;
};

const AKSI_KASIR: ReadonlySet<AksiAdmin> = new Set([
  "konfirmasi",
  "tolak",
  "selesaikan",
]);

const AKSI_PEMILIK: ReadonlySet<AksiAdmin> = new Set([
  "konfirmasi",
  "tolak",
  "selesaikan",
  "batalkan",
  "pulihkan",
  "tandai_dp_dikembalikan",
]);

const AKSI_PER_STATUS: Record<string, readonly AksiAdmin[]> = {
  PENDING_PAYMENT: ["batalkan"],
  WAITING_CONFIRMATION: ["konfirmasi", "tolak", "batalkan"],
  CONFIRMED: ["selesaikan", "batalkan"],
  EXPIRED: ["pulihkan"],
  REJECTED: ["tandai_dp_dikembalikan"],
  CANCELLED: ["tandai_dp_dikembalikan"],
};

export const SEMUA_AKSI_ADMIN: readonly AksiAdmin[] = [...AKSI_PEMILIK];

export function aksiTersedia(
  aktor: AktorAdmin | null,
  status: string,
  dpDikembalikan: boolean,
): AksiAdmin[] {
  return (AKSI_PER_STATUS[status] ?? [])
    .filter((aksi) => !(dpDikembalikan && aksi === "tandai_dp_dikembalikan"))
    .filter((aksi) => bolehAksi(aktor, aksi));
}

export function bolehAksi(aktor: AktorAdmin | null, aksi: AksiAdmin): boolean {
  if (!aktor) return false;
  return (aktor.peran === "pemilik" ? AKSI_PEMILIK : AKSI_KASIR).has(aksi);
}

export function butuhAlasan(aksi: AksiAdmin): boolean {
  return aksi === "tolak" || aksi === "batalkan";
}

export function labelAksi(aksi: AksiAdmin): string {
  switch (aksi) {
    case "konfirmasi":
      return "Konfirmasi";
    case "tolak":
      return "Tolak";
    case "selesaikan":
      return "Selesaikan";
    case "batalkan":
      return "Batalkan";
    case "pulihkan":
      return "Pulihkan";
    case "tandai_dp_dikembalikan":
      return "Tandai DP dikembalikan";
  }
}

export type AksiPengelolaan =
  | "menu_tersedia"
  | "kelola_menu"
  | "kelola_kategori"
  | "kelola_area"
  | "kelola_meja"
  | "kelola_tanggal_tutup"
  | "kelola_pengaturan";

const AKSI_PENGELOLAAN_KASIR: ReadonlySet<AksiPengelolaan> = new Set([
  "menu_tersedia",
]);

const AKSI_PENGELOLAAN_PEMILIK: ReadonlySet<AksiPengelolaan> = new Set([
  "menu_tersedia",
  "kelola_menu",
  "kelola_kategori",
  "kelola_area",
  "kelola_meja",
  "kelola_tanggal_tutup",
  "kelola_pengaturan",
]);

export const SEMUA_AKSI_PENGELOLAAN: readonly AksiPengelolaan[] = [
  ...AKSI_PENGELOLAAN_PEMILIK,
];

export function bolehKelola(
  aktor: AktorAdmin | null,
  aksi: AksiPengelolaan,
): boolean {
  if (!aktor) return false;
  return (
    aktor.peran === "pemilik"
      ? AKSI_PENGELOLAAN_PEMILIK
      : AKSI_PENGELOLAAN_KASIR
  ).has(aksi);
}
