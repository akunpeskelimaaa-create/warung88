import { describe, expect, it } from "vitest";
import type { MejaDenah } from "./tampilan";
import {
  bacaJumlahTamu,
  buatKunciIdempotensi,
  buatKunciMeja,
  cariMejaDipilih,
  prosesResponsReservasi,
  susunPayloadReservasi,
  URUTAN_GALAT,
  validasiReservasi,
  type DataValidasiReservasi,
} from "./form-reservasi";
import { buatStateAwal, reducerFormReservasi } from "./form-reservasi-state";

const mejaKosong: MejaDenah = {
  id: 7,
  nomor: "A7",
  area: "Indoor",
  kapasitas: 4,
  nominal_dp: 25000,
  status: "kosong",
};

const mejaTerisi: MejaDenah = { ...mejaKosong, id: 8, status: "terisi" };

const inputValid: DataValidasiReservasi = {
  tanggal: "2026-12-30",
  jam: "18:00",
  tamuValid: true,
  meja: [mejaKosong, mejaTerisi],
  mejaDipilih: true,
  memuatMeja: false,
  galatMeja: null,
  nama: "Rina",
  noWa: "0812-3456-7890",
  setuju: true,
};

describe("bacaJumlahTamu", () => {
  it("hanya menerima bilangan bulat minimal 1", () => {
    expect(bacaJumlahTamu("2")).toEqual({ angka: 2, valid: true });
    expect(bacaJumlahTamu(" 3 ")).toEqual({ angka: 3, valid: true });
    expect(bacaJumlahTamu("0")).toEqual({ angka: 0, valid: false });
    expect(bacaJumlahTamu("-2")).toEqual({ angka: -2, valid: false });
    expect(bacaJumlahTamu("1.5")).toEqual({ angka: 1.5, valid: false });
    expect(bacaJumlahTamu("")).toEqual({ angka: 0, valid: false });
    const tidakValid = bacaJumlahTamu("2a");
    expect(Number.isNaN(tidakValid.angka)).toBe(true);
    expect(tidakValid.valid).toBe(false);
  });
});

describe("buatKunciMeja", () => {
  it("menyusun kunci dari tanggal, jam, tamu valid, dan percobaan ulang", () => {
    const tamu = bacaJumlahTamu("4");
    expect(buatKunciMeja("2026-12-30", "18:00", tamu, 2)).toBe(
      "2026-12-30|18:00|4|2",
    );
    expect(buatKunciMeja("", "18:00", tamu, 0)).toBeNull();
    expect(buatKunciMeja("2026-12-30", "", tamu, 0)).toBeNull();
    expect(
      buatKunciMeja("2026-12-30", "18:00", { angka: 0, valid: false }, 0),
    ).toBeNull();
  });
});

describe("cariMejaDipilih", () => {
  it("hanya mengembalikan meja terpilih yang berstatus kosong", () => {
    expect(cariMejaDipilih([mejaKosong, mejaTerisi], 7)).toEqual(mejaKosong);
    expect(cariMejaDipilih([mejaKosong, mejaTerisi], 8)).toBeNull();
    expect(cariMejaDipilih([mejaKosong], null)).toBeNull();
  });
});

describe("validasiReservasi", () => {
  it("meloloskan input lengkap dan meja kosong terpilih", () => {
    expect(validasiReservasi(inputValid)).toEqual({});
  });

  it("mengisi semua pesan galat dengan urutan kunci yang sama", () => {
    const galat = validasiReservasi({
      tanggal: "",
      jam: "",
      tamuValid: false,
      meja: [],
      mejaDipilih: false,
      memuatMeja: false,
      galatMeja: null,
      nama: "  ",
      noWa: "",
      setuju: false,
    });

    expect(Object.keys(galat)).toEqual([...URUTAN_GALAT]);
    expect(galat).toEqual({
      tanggal: "Pilih tanggal reservasi.",
      jam: "Pilih jam kedatangan.",
      tamu: "Isi jumlah tamu minimal 1 orang.",
      meja: "Pilih salah satu meja yang kosong.",
      nama: "Isi nama pemesan.",
      no_wa: "Isi nomor WhatsApp.",
      setuju: "Centang persetujuan kebijakan DP sebelum melanjutkan.",
    });
  });

  it("memvalidasi nama, nomor WA, dan galat ketersediaan meja", () => {
    expect(
      validasiReservasi({
        ...inputValid,
        nama: "x".repeat(81),
        noWa: "12",
        mejaDipilih: false,
        memuatMeja: true,
      }),
    ).toEqual({
      nama: "Nama pemesan maksimal 80 karakter.",
      no_wa: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.",
      meja: "Tunggu ketersediaan meja selesai dimuat.",
    });

    const semuaKecil: MejaDenah[] = [
      { ...mejaKosong, status: "terlalu_kecil" },
    ];
    expect(
      validasiReservasi({
        ...inputValid,
        meja: semuaKecil,
        mejaDipilih: false,
      }).meja,
    ).toBe("Tidak ada meja yang cukup untuk jumlah tamu ini.");

    expect(
      validasiReservasi({
        ...inputValid,
        mejaDipilih: false,
        galatMeja: "Gagal memuat.",
      }).meja,
    ).toBe("Muat ulang ketersediaan meja sebelum memilih.");
  });
});

describe("susunPayloadReservasi", () => {
  const items = [{ menu_id: 1, jumlah: 2 }];

  it("merapikan teks, menyusun payload, dan mengecualikan setuju dari kunci", () => {
    const { payload, kunciPayload } = susunPayloadReservasi({
      tanggal: "2026-12-30",
      jam: "18:00",
      tamu: 4,
      mejaId: 7,
      nama: " Rina ",
      noWa: " 0812-3456-7890 ",
      catatan: "  dekat pintu  ",
      items,
    });

    expect(payload).toEqual({
      nama: "Rina",
      no_wa: "0812-3456-7890",
      meja_id: 7,
      tanggal: "2026-12-30",
      jam: "18:00",
      tamu: 4,
      catatan: "dekat pintu",
      items,
      setuju: true,
    });
    expect(JSON.parse(kunciPayload)).toEqual({
      tanggal: "2026-12-30",
      jam: "18:00",
      tamu: 4,
      meja_id: 7,
      nama: "Rina",
      no_wa: "0812-3456-7890",
      catatan: "dekat pintu",
      items,
    });
    expect(JSON.parse(kunciPayload)).not.toHaveProperty("setuju");
  });

  it("mengosongkan catatan yang hanya berisi spasi", () => {
    const { payload } = susunPayloadReservasi({
      tanggal: "2026-12-30",
      jam: "18:00",
      tamu: 4,
      mejaId: 7,
      nama: "Rina",
      noWa: "0812",
      catatan: "   ",
      items: [],
    });
    expect(payload.catatan).toBeNull();
    expect(payload.items).toEqual([]);
  });
});

describe("buatKunciIdempotensi", () => {
  it("menghasilkan kunci unik yang memenuhi format server", () => {
    const pertama = buatKunciIdempotensi();
    const kedua = buatKunciIdempotensi();
    expect(pertama).toMatch(/^[A-Za-z0-9._:-]{8,128}$/);
    expect(kedua).not.toBe(pertama);
  });
});

describe("prosesResponsReservasi", () => {
  it("mengembalikan token pada respons 201", () => {
    expect(prosesResponsReservasi(201, { token: "token-abc" })).toEqual({
      jenis: "sukses",
      token: "token-abc",
    });
  });

  it("menangani 409 meja terisi dan meminta muat ulang", () => {
    expect(
      prosesResponsReservasi(409, {
        error: { kode: "MEJA_TERISI", pesan: "Meja terisi." },
      }),
    ).toEqual({
      jenis: "galat",
      pesan:
        "Meja yang dipilih baru saja terisi. Ketersediaan dimuat ulang; silakan pilih meja lain.",
      hapusKunci: true,
      muatUlang: true,
    });
  });

  it("menangani 429 dengan tautan WA dan pesan server", () => {
    expect(
      prosesResponsReservasi(429, {
        error: { kode: "RATE_LIMIT", pesan: "Terlalu banyak permintaan." },
      }),
    ).toEqual({
      jenis: "galat",
      pesan: "Terlalu banyak permintaan.",
      hapusKunci: true,
      tautanWa: true,
    });
  });

  it("menangani 422 idempotensi konflik tanpa muat ulang", () => {
    expect(
      prosesResponsReservasi(422, {
        error: { kode: "IDEMPOTENSI_KONFLIK", pesan: "Konflik." },
      }),
    ).toEqual({
      jenis: "galat",
      pesan:
        "Permintaan sebelumnya tercatat dengan data berbeda. Periksa kembali lalu kirim ulang.",
      hapusKunci: true,
    });
  });

  it("menangani 422 umum dengan muat ulang", () => {
    expect(
      prosesResponsReservasi(422, {
        error: { pesan: "Data tidak valid." },
      }),
    ).toEqual({
      jenis: "galat",
      pesan: "Data tidak valid.",
      hapusKunci: true,
      muatUlang: true,
    });
  });

  it("mempertahankan kunci pada 5xx dan memakai pesan cadangan", () => {
    expect(prosesResponsReservasi(503, null)).toEqual({
      jenis: "galat",
      pesan:
        "Server sedang bermasalah. Data formulir tetap tersimpan; tekan Reservasi untuk mencoba lagi.",
      hapusKunci: false,
    });
    expect(prosesResponsReservasi(400, {})).toEqual({
      jenis: "galat",
      pesan: "Reservasi gagal diproses. Coba lagi.",
      hapusKunci: true,
    });
  });
});

describe("reducerFormReservasi", () => {
  const awal = buatStateAwal({ tanggal: "2026-12-30", jam: "18:00" });

  it("mengubah waktu dan tamu sambil mereset meja serta galat terkait", () => {
    const state = {
      ...awal,
      mejaTerpilih: 7,
      galatUmum: { pesan: "Galat umum" },
      galatForm: {
        tanggal: "Galat tanggal",
        meja: "Galat meja",
        nama: "Galat nama",
      },
    };
    const hasil = reducerFormReservasi(state, {
      type: "UBAH_WAKTU",
      kunci: "tanggal",
      nilai: "2026-12-31",
    });

    expect(hasil.tanggal).toBe("2026-12-31");
    expect(hasil.mejaTerpilih).toBeNull();
    expect(hasil.galatUmum).toEqual({ pesan: "Galat umum" });
    expect(hasil.galatForm).toEqual({
      meja: "Galat meja",
      nama: "Galat nama",
    });
  });

  it("memilih meja dan pre-order sambil membersihkan galat umum", () => {
    const state = {
      ...awal,
      galatUmum: { pesan: "Galat umum" },
      galatForm: { meja: "Galat meja" },
    };
    const pilih = reducerFormReservasi(state, {
      type: "PILIH_MEJA",
      id: 7,
    });
    expect(pilih.mejaTerpilih).toBe(7);
    expect(pilih.galatUmum).toBeNull();
    expect(pilih.galatForm).toEqual({});

    const preorder = reducerFormReservasi(pilih, {
      type: "UBAH_PREORDER",
      pilihan: { 1: 2 },
    });
    expect(preorder.pilihanPreOrder).toEqual({ 1: 2 });
  });

  it("mengubah data diri dan hanya membersihkan galat nama/no_wa", () => {
    const state = {
      ...awal,
      galatForm: { nama: "Galat nama", no_wa: "Galat WA" },
    };
    const nama = reducerFormReservasi(state, {
      type: "UBAH_DATA",
      kunci: "nama",
      nilai: "Rina",
    });
    expect(nama.nama).toBe("Rina");
    expect(nama.galatForm).toEqual({ no_wa: "Galat WA" });

    const catatan = reducerFormReservasi(nama, {
      type: "UBAH_DATA",
      kunci: "catatan",
      nilai: "Dekat pintu",
    });
    expect(catatan.catatan).toBe("Dekat pintu");
    expect(catatan.galatForm).toEqual({ no_wa: "Galat WA" });
  });

  it("mengubah setuju, memuat ulang meja, dan mengatur status kirim", () => {
    const state = {
      ...awal,
      mejaTerpilih: 7,
      galatForm: { setuju: "Galat setuju" },
    };
    const setuju = reducerFormReservasi(state, {
      type: "UBAH_SETUJU",
      nilai: true,
    });
    expect(setuju.setuju).toBe(true);
    expect(setuju.galatForm).toEqual({});

    const ulang = reducerFormReservasi(setuju, {
      type: "MUAT_ULANG_KETERSEDIAAN",
    });
    expect(ulang.mejaTerpilih).toBeNull();
    expect(ulang.cobaUlang).toBe(1);

    const galat = reducerFormReservasi(ulang, {
      type: "SET_GALAT_FORM",
      galat: { nama: "Wajib diisi" },
    });
    expect(galat.galatForm).toEqual({ nama: "Wajib diisi" });
    expect(galat.galatUmum).toBeNull();

    const umum = reducerFormReservasi(galat, {
      type: "SET_GALAT_UMUM",
      galat: { pesan: "Gagal" },
    });
    const mengirim = reducerFormReservasi(umum, {
      type: "SET_MENGIRIM",
      nilai: true,
    });
    expect(mengirim.mengirim).toBe(true);
  });
});
