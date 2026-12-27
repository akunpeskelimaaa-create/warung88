import { describe, expect, it } from "vitest";
import { deteksiJenisGambar, pathGambarDiizinkan } from "./gambar";

function bytes(...nilai: number[]): Uint8Array {
  return Uint8Array.from(nilai);
}

describe("deteksi jenis gambar", () => {
  it("mengenali magic bytes JPEG, PNG, dan WEBP", () => {
    expect(deteksiJenisGambar(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    expect(
      deteksiJenisGambar(
        bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00),
      ),
    ).toBe("png");
    expect(
      deteksiJenisGambar(
        bytes(
          0x52,
          0x49,
          0x46,
          0x46,
          0x00,
          0x00,
          0x00,
          0x00,
          0x57,
          0x45,
          0x42,
          0x50,
        ),
      ),
    ).toBe("webp");
  });

  it("menolak data pendek atau bukan gambar", () => {
    expect(deteksiJenisGambar(bytes())).toBeNull();
    expect(deteksiJenisGambar(bytes(0xff, 0xd8))).toBeNull();
    expect(
      deteksiJenisGambar(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a)),
    ).toBeNull();
    expect(
      deteksiJenisGambar(
        bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45),
      ),
    ).toBeNull();
    expect(
      deteksiJenisGambar(
        Uint8Array.from(
          Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'>"),
        ),
      ),
    ).toBeNull();
  });
});

describe("path gambar yang boleh dihapus", () => {
  it("menerima path folder yang dikenal dengan nama file aman", () => {
    expect(pathGambarDiizinkan("menu/abc-123.png")).toBe(true);
    expect(
      pathGambarDiizinkan("qris/550e8400-e29b-41d4-a716-446655440000.webp"),
    ).toBe(true);
    expect(pathGambarDiizinkan("hero/foto_1.jpg")).toBe(true);
  });

  it("menolak traversal, folder lain, dan karakter tidak aman", () => {
    expect(pathGambarDiizinkan("../qris/a.png")).toBe(false);
    expect(pathGambarDiizinkan("menu/../qris/a.png")).toBe(false);
    expect(pathGambarDiizinkan("menu/sub/a.png")).toBe(false);
    expect(pathGambarDiizinkan("lain/a.png")).toBe(false);
    expect(pathGambarDiizinkan("menu/")).toBe(false);
    expect(pathGambarDiizinkan("menu/a b.png")).toBe(false);
    expect(pathGambarDiizinkan("menu/a.png?x=1")).toBe(false);
    expect(pathGambarDiizinkan("menu/..")).toBe(false);
    expect(pathGambarDiizinkan("")).toBe(false);
  });
});
