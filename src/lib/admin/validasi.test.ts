import { describe, expect, it } from "vitest";
import {
  PESAN_TAUTAN,
  pesanValidasi,
  samarkanWa,
  skemaAktif,
  skemaArea,
  skemaHapusTanggal,
  skemaKategori,
  skemaMeja,
  skemaMenu,
  skemaNomorWa,
  skemaPembayaran,
  skemaPengaturanUmum,
  skemaTanggalTutup,
  skemaTersedia,
} from "./validasi";

const umumValid = {
  nama_warung: "Warung 88",
  alamat: "Binjai",
  jam_buka: "10:00",
  jam_tutup: "22:00",
  durasi_menit: "120",
  jeda_menit: "15",
  hold_menit: "30",
  min_jam_sebelum: "0",
  maks_hari: "30",
  kebijakan_dp: "DP dikembalikan jika batal H-1.",
  ig_url: "",
  gofood_url: "https://gofood.example/warung88",
  maps_url: "",
};

describe("validasi input admin", () => {
  it("menerima ID angka string, kosong untuk tambah, dan menolak ID tidak valid", () => {
    const tambah = skemaKategori.safeParse({
      id: "",
      nama: "  Minuman  ",
      urutan: "12",
    });
    expect(tambah.success).toBe(true);
    if (tambah.success) {
      expect(tambah.data).toEqual({ id: null, nama: "Minuman", urutan: 12 });
    }

    const ubah = skemaKategori.safeParse({
      id: "7",
      nama: "Makanan",
      urutan: "1",
    });
    expect(ubah.success).toBe(true);
    if (ubah.success) expect(ubah.data.id).toBe(7);

    for (const id of ["abc", "0", "-1", "1.5", "1e2"]) {
      expect(skemaAktif.safeParse({ id, aktif: true }).success).toBe(false);
    }
    expect(
      skemaKategori.safeParse({ id: "", nama: "", urutan: "1" }).success,
    ).toBe(false);
    expect(
      skemaKategori.safeParse({ id: "", nama: "A", urutan: "0" }).success,
    ).toBe(false);
    expect(
      skemaKategori.safeParse({ id: "", nama: "A", urutan: "10000" }).success,
    ).toBe(false);
  });

  it("memvalidasi menu: angka, satuan, urutan, dan ketersediaan", () => {
    const valid = skemaMenu.safeParse({
      id: "",
      kategori_id: "3",
      nama: "  Nasi Goreng  ",
      harga: "15000",
      satuan: "porsi",
      urutan: "0",
      tersedia: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data).toMatchObject({
        id: null,
        kategori_id: 3,
        nama: "Nasi Goreng",
        harga: 15000,
        urutan: 0,
        tersedia: true,
      });
    }

    const dasar = {
      id: "",
      kategori_id: "3",
      nama: "Menu",
      harga: "1000",
      satuan: "ons",
      urutan: "1",
      tersedia: false,
    };
    expect(skemaMenu.safeParse({ ...dasar, kategori_id: "" }).success).toBe(
      false,
    );
    expect(skemaMenu.safeParse({ ...dasar, harga: "1000.5" }).success).toBe(
      false,
    );
    expect(skemaMenu.safeParse({ ...dasar, harga: "-1" }).success).toBe(false);
    expect(skemaMenu.safeParse({ ...dasar, harga: "2000000001" }).success).toBe(
      false,
    );
    expect(skemaMenu.safeParse({ ...dasar, satuan: "piring" }).success).toBe(
      false,
    );
    expect(skemaMenu.safeParse({ ...dasar, urutan: "10000" }).success).toBe(
      false,
    );
  });

  it("memvalidasi area dan meja beserta batasnya", () => {
    const area = skemaArea.safeParse({
      id: "",
      nama: "  Teras  ",
      deskripsi: "",
      nominal_dp: "0",
    });
    expect(area.success).toBe(true);
    if (area.success) {
      expect(area.data).toMatchObject({
        nama: "Teras",
        deskripsi: "",
        nominal_dp: 0,
      });
    }
    expect(
      skemaArea.safeParse({
        id: "",
        nama: "Teras",
        deskripsi: "x".repeat(1001),
        nominal_dp: "0",
      }).success,
    ).toBe(false);

    const meja = skemaMeja.safeParse({
      id: "5",
      area_id: "2",
      nomor: " A-01 ",
      kapasitas: "4",
    });
    expect(meja.success).toBe(true);
    if (meja.success)
      expect(meja.data).toMatchObject({ nomor: "A-01", kapasitas: 4 });
    expect(
      skemaMeja.safeParse({
        id: "",
        area_id: "",
        nomor: "A-01",
        kapasitas: "4",
      }).success,
    ).toBe(false);
    expect(
      skemaMeja.safeParse({
        id: "",
        area_id: "2",
        nomor: "A-01",
        kapasitas: "0",
      }).success,
    ).toBe(false);
    expect(
      skemaMeja.safeParse({
        id: "",
        area_id: "2",
        nomor: "A-01",
        kapasitas: "1001",
      }).success,
    ).toBe(false);
  });

  it("memvalidasi tanggal tutup dan hapus tanggal", () => {
    const valid = skemaTanggalTutup.safeParse({
      tanggal: "2027-01-15",
      alasan: "  Libur keluarga  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.alasan).toBe("Libur keluarga");

    expect(
      skemaTanggalTutup.safeParse({ tanggal: "2027-02-30", alasan: "Libur" })
        .success,
    ).toBe(false);
    expect(
      skemaTanggalTutup.safeParse({ tanggal: "2027-01-15", alasan: " x " })
        .success,
    ).toBe(false);
    expect(
      skemaTanggalTutup.safeParse({
        tanggal: "2027-01-15",
        alasan: "x".repeat(201),
      }).success,
    ).toBe(false);
    expect(skemaHapusTanggal.safeParse({ tanggal: "2027-01-15" }).success).toBe(
      true,
    );
    expect(skemaHapusTanggal.safeParse({ tanggal: "15-01-2027" }).success).toBe(
      false,
    );
  });

  it("memvalidasi pengaturan umum, jam buka, durasi, dan tautan", () => {
    const valid = skemaPengaturanUmum.safeParse(umumValid);
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data).toMatchObject({
        durasi_menit: 120,
        jeda_menit: 15,
        hold_menit: 30,
        min_jam_sebelum: 0,
        maks_hari: 30,
        gofood_url: "https://gofood.example/warung88",
        ig_url: "",
      });
    }

    const tutupSebelumBuka = skemaPengaturanUmum.safeParse({
      ...umumValid,
      jam_tutup: "10:00",
    });
    expect(tutupSebelumBuka.success).toBe(false);

    const durasiTidakMuat = skemaPengaturanUmum.safeParse({
      ...umumValid,
      jam_buka: "10:00",
      jam_tutup: "12:00",
      durasi_menit: "121",
    });
    expect(durasiTidakMuat.success).toBe(false);
    if (!durasiTidakMuat.success) {
      expect(pesanValidasi(durasiTidakMuat.error)).toContain(
        "Durasi tidak muat",
      );
    }

    expect(
      skemaPengaturanUmum.safeParse({ ...umumValid, maks_hari: "366" }).success,
    ).toBe(false);
    expect(
      skemaPengaturanUmum.safeParse({ ...umumValid, min_jam_sebelum: "43201" })
        .success,
    ).toBe(false);
    expect(
      skemaPengaturanUmum.safeParse({
        ...umumValid,
        ig_url: "instagram.com/warung",
      }).success,
    ).toBe(false);
    expect(
      skemaPengaturanUmum.safeParse({
        ...umumValid,
        maps_url: "ftp://maps.example",
      }).success,
    ).toBe(false);
    expect(
      skemaPengaturanUmum.safeParse({
        ...umumValid,
        ig_url: `https://instagram.com/${"a".repeat(500)}`,
      }).success,
    ).toBe(false);
    const salahUrl = skemaPengaturanUmum.safeParse({
      ...umumValid,
      ig_url: "bukan tautan",
    });
    if (!salahUrl.success) {
      expect(pesanValidasi(salahUrl.error)).toBe(PESAN_TAUTAN);
    }
  });

  it("menormalkan nomor WA dan mewajibkan konfirmasi boolean", () => {
    const hasil = skemaNomorWa.safeParse({
      wa_admin: "0812-3456-7890",
      konfirmasi: false,
    });
    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data.wa_admin).toBe("6281234567890");
    }
    for (const nomor of ["12345", "62812", "0812", "021234567890"]) {
      expect(
        skemaNomorWa.safeParse({ wa_admin: nomor, konfirmasi: true }).success,
      ).toBe(false);
    }
    expect(
      skemaNomorWa.safeParse({ wa_admin: "081234567890", konfirmasi: "ya" })
        .success,
    ).toBe(false);
    expect(samarkanWa("6281234567890")).toBe("62812****890");
  });

  it("memvalidasi pembayaran, status aktif, dan status tersedia", () => {
    const kosong = skemaPembayaran.safeParse({
      nama_penerima: "   ",
      mode_demo: true,
    });
    expect(kosong.success).toBe(true);
    if (kosong.success) expect(kosong.data.nama_penerima).toBeNull();

    const terisi = skemaPembayaran.safeParse({
      nama_penerima: "  Warung 88  ",
      mode_demo: false,
    });
    expect(terisi.success).toBe(true);
    if (terisi.success) expect(terisi.data.nama_penerima).toBe("Warung 88");
    expect(
      skemaPembayaran.safeParse({
        nama_penerima: "x".repeat(101),
        mode_demo: true,
      }).success,
    ).toBe(false);
    expect(
      skemaPembayaran.safeParse({ nama_penerima: "", mode_demo: "1" }).success,
    ).toBe(false);

    expect(skemaAktif.safeParse({ id: "1", aktif: false }).success).toBe(true);
    expect(skemaTersedia.safeParse({ id: "1", tersedia: false }).success).toBe(
      true,
    );
    expect(skemaTersedia.safeParse({ id: null, tersedia: true }).success).toBe(
      false,
    );
  });
});
