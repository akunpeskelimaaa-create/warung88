import { describe, expect, it } from "vitest";
import {
  hitungSisaWaktu,
  parseWaktuServer,
  peringkatStatus,
  pilihReservasiTerbaru,
  prosesResponsSudahBayar,
  tampilkanBantuanAdmin,
} from "./pembayaran";
import type { ReservasiTampilan } from "./tampilan";

function buatReservasi(
  status: string,
  ubahan: Partial<ReservasiTampilan> = {},
): ReservasiTampilan {
  return {
    kode: "W88-20261227-ABCD",
    nama: "Siti",
    jumlah_tamu: 2,
    catatan: null,
    mulai: "2026-12-27T04:00:00Z",
    selesai: "2026-12-27T06:00:00Z",
    nominal_dp: 100000,
    status,
    kedaluwarsa_pada: "2026-12-27T04:30:00Z",
    alasan: null,
    diverifikasi_pada: null,
    dp_dikembalikan_pada: null,
    dibuat_pada: "2026-12-27T03:00:00Z",
    meja: { nomor: "A-01", area: "Aula" },
    items: [],
    ...ubahan,
  };
}

describe("peringkatStatus", () => {
  it("memberi peringkat sesuai status dan nol untuk status tak dikenal", () => {
    expect(peringkatStatus("PENDING_PAYMENT")).toBe(0);
    expect(peringkatStatus("WAITING_CONFIRMATION")).toBe(1);
    expect(peringkatStatus("CONFIRMED")).toBe(2);
    expect(peringkatStatus("COMPLETED")).toBe(3);
    expect(peringkatStatus("REJECTED")).toBe(4);
    expect(peringkatStatus("STATUS_BARU")).toBe(0);
  });
});

describe("pilihReservasiTerbaru", () => {
  it("menerima data server dengan peringkat lebih tinggi", () => {
    const lama = buatReservasi("PENDING_PAYMENT");
    const baru = buatReservasi("WAITING_CONFIRMATION", { nama: "Siti Baru" });
    expect(pilihReservasiTerbaru(lama, baru)).toBe(baru);
  });

  it("menerima data server dengan peringkat sama", () => {
    const lama = buatReservasi("WAITING_CONFIRMATION", { nama: "Lama" });
    const baru = buatReservasi("WAITING_CONFIRMATION", { nama: "Baru" });
    expect(pilihReservasiTerbaru(lama, baru)).toBe(baru);
  });

  it("mempertahankan data lama saat server mengirim status lebih rendah", () => {
    const lama = buatReservasi("CONFIRMED");
    const baru = buatReservasi("PENDING_PAYMENT");
    expect(pilihReservasiTerbaru(lama, baru)).toBe(lama);
  });

  it("memperlakukan status tak dikenal seperti peringkat nol", () => {
    const dikenal = buatReservasi("CONFIRMED");
    const takDikenal = buatReservasi("STATUS_BARU");
    expect(pilihReservasiTerbaru(dikenal, takDikenal)).toBe(dikenal);
    expect(pilihReservasiTerbaru(takDikenal, dikenal)).toBe(dikenal);
  });
});

describe("tampilkanBantuanAdmin", () => {
  it("menampilkan bantuan untuk status yang ditolak, dibatalkan, atau tak dikenal", () => {
    expect(tampilkanBantuanAdmin("REJECTED")).toBe(true);
    expect(tampilkanBantuanAdmin("CANCELLED")).toBe(true);
    expect(tampilkanBantuanAdmin("STATUS_BARU")).toBe(true);
  });

  it("mempertahankan perilaku lama untuk PENDING_PAYMENT dan menyembunyikan status lain", () => {
    expect(tampilkanBantuanAdmin("PENDING_PAYMENT")).toBe(true);
    expect(tampilkanBantuanAdmin("WAITING_CONFIRMATION")).toBe(false);
    expect(tampilkanBantuanAdmin("CONFIRMED")).toBe(false);
    expect(tampilkanBantuanAdmin("COMPLETED")).toBe(false);
    expect(tampilkanBantuanAdmin("EXPIRED")).toBe(false);
  });
});

describe("parseWaktuServer", () => {
  it("memakai waktu server jika valid", () => {
    expect(parseWaktuServer("2026-12-27T04:00:00Z", 999)).toBe(
      Date.parse("2026-12-27T04:00:00Z"),
    );
  });

  it("memakai fallback jika waktu server tidak valid", () => {
    expect(parseWaktuServer("bukan-tanggal", 999)).toBe(999);
    expect(parseWaktuServer("", 123)).toBe(123);
  });
});

describe("hitungSisaWaktu", () => {
  it("menghitung sisa waktu saat batas belum lewat", () => {
    expect(
      hitungSisaWaktu(
        "2026-12-27T04:30:00Z",
        Date.parse("2026-12-27T04:00:00Z"),
      ),
    ).toEqual({ batasValid: true, sisaMs: 1_800_000, habis: false });
  });

  it("menandai habis saat batas sudah atau tepat lewat", () => {
    expect(
      hitungSisaWaktu(
        "2026-12-27T04:30:00Z",
        Date.parse("2026-12-27T04:31:00Z"),
      ),
    ).toEqual({ batasValid: true, sisaMs: 0, habis: true });
    expect(
      hitungSisaWaktu(
        "2026-12-27T04:30:00Z",
        Date.parse("2026-12-27T04:30:00Z"),
      ),
    ).toEqual({ batasValid: true, sisaMs: 0, habis: true });
  });

  it("mengembalikan nol dan tidak habis jika batas tidak valid", () => {
    expect(hitungSisaWaktu("bukan-tanggal", Date.now())).toEqual({
      batasValid: false,
      sisaMs: 0,
      habis: false,
    });
  });
});

describe("prosesResponsSudahBayar", () => {
  it("menganggap status 2xx sebagai sukses dan memakai status server", () => {
    expect(
      prosesResponsSudahBayar(200, { status: "WAITING_CONFIRMATION" }),
    ).toEqual({ jenis: "sukses", status: "WAITING_CONFIRMATION" });
    expect(prosesResponsSudahBayar(201, { status: "CONFIRMED" })).toEqual({
      jenis: "sukses",
      status: "CONFIRMED",
    });
  });

  it("memakai WAITING_CONFIRMATION jika respons sukses tanpa status", () => {
    expect(prosesResponsSudahBayar(200, null)).toEqual({
      jenis: "sukses",
      status: "WAITING_CONFIRMATION",
    });
    expect(prosesResponsSudahBayar(204, {})).toEqual({
      jenis: "sukses",
      status: "WAITING_CONFIRMATION",
    });
  });

  it("menandai 410 sebagai kedaluwarsa", () => {
    expect(prosesResponsSudahBayar(410, null)).toEqual({
      jenis: "kedaluwarsa",
    });
  });

  it("menandai 409 STATUS_TIDAK_VALID sebagai status tidak valid", () => {
    expect(
      prosesResponsSudahBayar(409, {
        error: { kode: "STATUS_TIDAK_VALID" },
      }),
    ).toEqual({ jenis: "status_tidak_valid" });
  });

  it("mengambil pesan galat dari server untuk respons gagal lain", () => {
    expect(
      prosesResponsSudahBayar(409, {
        error: { kode: "LAIN", pesan: "Status sudah berubah." },
      }),
    ).toEqual({ jenis: "galat", pesan: "Status sudah berubah." });
    expect(
      prosesResponsSudahBayar(500, { error: { pesan: "Server sibuk." } }),
    ).toEqual({ jenis: "galat", pesan: "Server sibuk." });
  });

  it("memakai pesan cadangan bila respons gagal tanpa pesan", () => {
    expect(prosesResponsSudahBayar(500, null)).toEqual({
      jenis: "galat",
      pesan:
        "Konfirmasi pembayaran gagal dikirim. Periksa koneksi lalu coba lagi.",
    });
    expect(prosesResponsSudahBayar(403, {})).toEqual({
      jenis: "galat",
      pesan:
        "Konfirmasi pembayaran gagal dikirim. Periksa koneksi lalu coba lagi.",
    });
  });
});
