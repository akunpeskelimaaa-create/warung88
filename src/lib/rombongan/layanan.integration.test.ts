import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it } from "vitest";
import { ambilPengaturan } from "@/lib/katalog/layanan";
import { daftarSlotRombongan, rentangTanggalRombongan } from "./aturan";
import { kirimPermintaanRombongan } from "./layanan";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const adaEnv = Boolean(supabaseUrl && publishableKey && secretKey);
const admin = adaEnv
  ? createClient(supabaseUrl!, secretKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const idDibuat: number[] = [];
const tanggalTutupDibuat: string[] = [];
const authDibuat: string[] = [];

function db() {
  if (!admin) throw new Error("Environment database dev belum lengkap");
  return admin;
}

function tambahHari(tanggal: string, jumlah: number): string {
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  waktu.setUTCDate(waktu.getUTCDate() + jumlah);
  return waktu.toISOString().slice(0, 10);
}

afterEach(async () => {
  if (!admin) return;
  if (idDibuat.length > 0) {
    await db()
      .from("permintaan_rombongan")
      .delete()
      .in("id", idDibuat.splice(0));
  }
  if (tanggalTutupDibuat.length > 0) {
    await db()
      .from("tanggal_tutup")
      .delete()
      .in("tanggal", tanggalTutupDibuat.splice(0));
  }
  for (const id of authDibuat.splice(0)) {
    await db().auth.admin.deleteUser(id);
  }
});

describe.skipIf(!adaEnv)("permintaan rombongan (database dev)", () => {
  it("menyimpan permintaan valid dan menolak tanggal tutup", async () => {
    const pengaturan = await ambilPengaturan();
    const slot = daftarSlotRombongan(pengaturan);
    expect(slot.length).toBeGreaterThan(1);

    const { min, maks } = rentangTanggalRombongan(pengaturan, new Date());
    const { data: tutup } = await db()
      .from("tanggal_tutup")
      .select("tanggal")
      .gte("tanggal", min)
      .lte("tanggal", maks);
    const sudahTutup = new Set(
      ((tutup ?? []) as { tanggal: string }[]).map((baris) => baris.tanggal),
    );

    const kandidat: string[] = [];
    for (let i = 0; i <= pengaturan.maksHari; i += 1) {
      const tanggal = tambahHari(min, i);
      if (!sudahTutup.has(tanggal)) kandidat.push(tanggal);
    }
    expect(kandidat.length).toBeGreaterThan(1);

    const [tanggalValid, tanggalDitutup] = kandidat;
    const nama = `Uji Rombongan ${randomUUID().slice(0, 8)}`;

    const hasil = await kirimPermintaanRombongan({
      nama,
      no_wa: "0812-3456-7890",
      tanggal: tanggalValid,
      jam: slot[0],
      jumlah_tamu: "20",
      catatan: "Uji integrasi",
    });
    expect(hasil.ok).toBe(true);

    const { data: baris, error } = await db()
      .from("permintaan_rombongan")
      .select("id, nama, no_wa, tanggal, jam, jumlah_tamu, catatan, status")
      .eq("nama", nama)
      .single();
    expect(error).toBeNull();
    idDibuat.push(Number(baris!.id));
    expect(baris).toMatchObject({
      nama,
      no_wa: "6281234567890",
      tanggal: tanggalValid,
      jam: `${slot[0]}:00`,
      jumlah_tamu: 20,
      catatan: "Uji integrasi",
      status: "baru",
    });

    const { error: galatTutup } = await db()
      .from("tanggal_tutup")
      .insert({ tanggal: tanggalDitutup, alasan: "Uji integrasi" });
    expect(galatTutup).toBeNull();
    tanggalTutupDibuat.push(tanggalDitutup);

    const ditutup = await kirimPermintaanRombongan({
      nama: `${nama} tutup`,
      no_wa: "081234567890",
      tanggal: tanggalDitutup,
      jam: slot[0],
      jumlah_tamu: 10,
      catatan: "",
    });
    expect(ditutup.ok).toBe(false);

    const jamSalah = await kirimPermintaanRombongan({
      nama: `${nama} jam salah`,
      no_wa: "081234567890",
      tanggal: tanggalValid,
      jam: "11:15",
      jumlah_tamu: 10,
      catatan: "",
    });
    expect(jamSalah.ok).toBe(false);

    const { count } = await db()
      .from("permintaan_rombongan")
      .select("id", { count: "exact", head: true })
      .eq("nama", nama);
    expect(count).toBe(1);
  });

  it("membatasi lima permintaan rombongan per IP dalam satu jam", async () => {
    const pengaturan = await ambilPengaturan();
    const slot = daftarSlotRombongan(pengaturan);
    const { min, maks } = rentangTanggalRombongan(pengaturan, new Date());
    const { data: tutup } = await db()
      .from("tanggal_tutup")
      .select("tanggal")
      .gte("tanggal", min)
      .lte("tanggal", maks);
    const sudahTutup = new Set(
      ((tutup ?? []) as { tanggal: string }[]).map((baris) => baris.tanggal),
    );
    let tanggalBebas: string | null = null;
    for (let i = 0; i <= pengaturan.maksHari; i += 1) {
      const tanggal = tambahHari(min, i);
      if (!sudahTutup.has(tanggal)) {
        tanggalBebas = tanggal;
        break;
      }
    }
    expect(tanggalBebas).not.toBeNull();

    const hashIp = `uji-${randomUUID()}`;
    const namaDasar = `Uji Rate ${randomUUID().slice(0, 8)}`;
    for (let i = 1; i <= 5; i += 1) {
      const hasil = await kirimPermintaanRombongan(
        {
          nama: `${namaDasar} ${i}`,
          no_wa: "081234567890",
          tanggal: tanggalBebas!,
          jam: slot[0],
          jumlah_tamu: 10,
          catatan: "",
        },
        hashIp,
      );
      expect(hasil.ok).toBe(true);
    }

    const keenam = await kirimPermintaanRombongan(
      {
        nama: `${namaDasar} 6`,
        no_wa: "081234567890",
        tanggal: tanggalBebas!,
        jam: slot[0],
        jumlah_tamu: 10,
        catatan: "",
      },
      hashIp,
    );
    expect(keenam.ok).toBe(false);
    expect(keenam.pesan).toContain("Terlalu banyak");

    const { data: baris, error } = await db()
      .from("permintaan_rombongan")
      .select("id")
      .eq("ip_hash", hashIp);
    expect(error).toBeNull();
    expect(baris?.length).toBe(5);
    for (const item of baris ?? []) idDibuat.push(Number(item.id));
  });

  it("publishable key dan user tanpa profil tidak bisa membaca atau menulis permintaan rombongan", async () => {
    const publik = createClient(supabaseUrl!, publishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error: galatBacaAnon } = await publik
      .from("permintaan_rombongan")
      .select("id")
      .limit(1);
    expect(galatBacaAnon).not.toBeNull();

    const { error: galatTulisAnon } = await publik
      .from("permintaan_rombongan")
      .insert({
        nama: "Anon",
        no_wa: "6281234567890",
        tanggal: "2026-12-28",
        jam: "11:00",
        jumlah_tamu: 2,
      });
    expect(galatTulisAnon).not.toBeNull();

    const id = randomUUID();
    const email = `fase7-rombongan-${id.slice(0, 8)}@warung88.test`;
    const password = `Uji-${id}`;
    const { data: authData, error: galatAuth } =
      await db().auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    expect(galatAuth).toBeNull();
    authDibuat.push(authData!.user!.id);

    const { error: galatMasuk } = await publik.auth.signInWithPassword({
      email,
      password,
    });
    expect(galatMasuk).toBeNull();

    const { data: baris, error: galatBacaUser } = await publik
      .from("permintaan_rombongan")
      .select("id")
      .limit(1);
    expect(galatBacaUser).toBeNull();
    expect(baris).toEqual([]);

    const { error: galatTulisUser } = await publik
      .from("permintaan_rombongan")
      .insert({
        nama: "Tanpa profil",
        no_wa: "6281234567890",
        tanggal: "2026-12-28",
        jam: "11:00",
        jumlah_tamu: 2,
      });
    expect(galatTulisUser).not.toBeNull();

    await publik.auth.signOut();
  });
});
