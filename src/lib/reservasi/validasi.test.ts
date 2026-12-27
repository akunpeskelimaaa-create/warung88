import { describe, expect, it } from "vitest";
import {
  MAKS_CATATAN_RESERVASI,
  MAKS_NAMA_RESERVASI,
  MAKS_NO_WA_RESERVASI,
  skemaBuat,
} from "./validasi";

const dasar = {
  nama: "Uji Validasi",
  no_wa: "081234567890",
  meja_id: 1,
  tanggal: "2026-12-28",
  jam: "11:00",
  tamu: 1,
  setuju: true,
};

describe("skemaBuat reservasi", () => {
  it("menerima panjang teks tepat di batas", () => {
    const hasil = skemaBuat.safeParse({
      ...dasar,
      nama: "a".repeat(MAKS_NAMA_RESERVASI),
      no_wa: "0".repeat(MAKS_NO_WA_RESERVASI),
      catatan: "b".repeat(MAKS_CATATAN_RESERVASI),
    });
    expect(hasil.success).toBe(true);
  });

  it("menolak nama, nomor WA, dan catatan yang melebihi batas", () => {
    const nama = skemaBuat.safeParse({
      ...dasar,
      nama: "a".repeat(MAKS_NAMA_RESERVASI + 1),
    });
    expect(nama.success).toBe(false);
    expect(nama.error?.issues[0]?.message).toBe("nama maksimal 80 karakter");

    const wa = skemaBuat.safeParse({
      ...dasar,
      no_wa: "0".repeat(MAKS_NO_WA_RESERVASI + 1),
    });
    expect(wa.success).toBe(false);
    expect(wa.error?.issues[0]?.message).toBe("nomor WA maksimal 20 karakter");

    const catatan = skemaBuat.safeParse({
      ...dasar,
      catatan: "b".repeat(MAKS_CATATAN_RESERVASI + 1),
    });
    expect(catatan.success).toBe(false);
    expect(catatan.error?.issues[0]?.message).toBe(
      "catatan maksimal 300 karakter",
    );
  });
});
