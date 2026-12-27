import { describe, expect, it } from "vitest";
import {
  aksiTersedia,
  bolehAksi,
  butuhAlasan,
  labelAksi,
  SEMUA_AKSI_ADMIN,
  type AktorAdmin,
} from "./izin";

const pemilik: AktorAdmin = {
  id: "11111111-1111-4111-8111-111111111111",
  nama: "Pemilik Uji",
  peran: "pemilik",
};
const kasir: AktorAdmin = {
  id: "22222222-2222-4222-8222-222222222222",
  nama: "Kasir Uji",
  peran: "kasir",
};

describe("matriks izin admin", () => {
  it("menolak aktor kosong untuk semua aksi", () => {
    for (const aksi of SEMUA_AKSI_ADMIN) {
      expect(bolehAksi(null, aksi)).toBe(false);
    }
    expect(aksiTersedia(null, "WAITING_CONFIRMATION", false)).toEqual([]);
  });

  it("kasir hanya boleh konfirmasi, tolak, dan selesaikan", () => {
    expect(bolehAksi(kasir, "konfirmasi")).toBe(true);
    expect(bolehAksi(kasir, "tolak")).toBe(true);
    expect(bolehAksi(kasir, "selesaikan")).toBe(true);
    expect(bolehAksi(kasir, "batalkan")).toBe(false);
    expect(bolehAksi(kasir, "pulihkan")).toBe(false);
    expect(bolehAksi(kasir, "tandai_dp_dikembalikan")).toBe(false);
  });

  it("pemilik boleh semua aksi", () => {
    for (const aksi of SEMUA_AKSI_ADMIN) {
      expect(bolehAksi(pemilik, aksi)).toBe(true);
    }
    expect([...SEMUA_AKSI_ADMIN].sort()).toEqual(
      [
        "batalkan",
        "konfirmasi",
        "pulihkan",
        "selesaikan",
        "tandai_dp_dikembalikan",
        "tolak",
      ].sort(),
    );
  });

  it("aksi tersedia mengikuti status dan peran", () => {
    expect(aksiTersedia(kasir, "PENDING_PAYMENT", false)).toEqual([]);
    expect(aksiTersedia(pemilik, "PENDING_PAYMENT", false)).toEqual([
      "batalkan",
    ]);

    expect(aksiTersedia(kasir, "WAITING_CONFIRMATION", false)).toEqual([
      "konfirmasi",
      "tolak",
    ]);
    expect(aksiTersedia(pemilik, "WAITING_CONFIRMATION", false)).toEqual([
      "konfirmasi",
      "tolak",
      "batalkan",
    ]);

    expect(aksiTersedia(kasir, "CONFIRMED", false)).toEqual(["selesaikan"]);
    expect(aksiTersedia(pemilik, "CONFIRMED", false)).toEqual([
      "selesaikan",
      "batalkan",
    ]);

    expect(aksiTersedia(kasir, "EXPIRED", false)).toEqual([]);
    expect(aksiTersedia(pemilik, "EXPIRED", false)).toEqual(["pulihkan"]);

    expect(aksiTersedia(kasir, "REJECTED", false)).toEqual([]);
    expect(aksiTersedia(pemilik, "REJECTED", false)).toEqual([
      "tandai_dp_dikembalikan",
    ]);
    expect(aksiTersedia(pemilik, "REJECTED", true)).toEqual([]);

    expect(aksiTersedia(pemilik, "CANCELLED", false)).toEqual([
      "tandai_dp_dikembalikan",
    ]);
    expect(aksiTersedia(pemilik, "CANCELLED", true)).toEqual([]);

    expect(aksiTersedia(pemilik, "COMPLETED", false)).toEqual([]);
    expect(aksiTersedia(pemilik, "STATUS_TIDAK_DIKENAL", false)).toEqual([]);
  });

  it("alasan wajib hanya untuk tolak dan batalkan", () => {
    expect(butuhAlasan("tolak")).toBe(true);
    expect(butuhAlasan("batalkan")).toBe(true);
    for (const aksi of [
      "konfirmasi",
      "selesaikan",
      "pulihkan",
      "tandai_dp_dikembalikan",
    ] as const) {
      expect(butuhAlasan(aksi)).toBe(false);
    }
  });

  it("label aksi menyebut aksinya", () => {
    expect(labelAksi("konfirmasi")).toBe("Konfirmasi");
    expect(labelAksi("tolak")).toBe("Tolak");
    expect(labelAksi("selesaikan")).toBe("Selesaikan");
    expect(labelAksi("batalkan")).toBe("Batalkan");
    expect(labelAksi("pulihkan")).toBe("Pulihkan");
    expect(labelAksi("tandai_dp_dikembalikan")).toBe("Tandai DP dikembalikan");
  });
});
