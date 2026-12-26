import { randomUUID } from "node:crypto";

export class GalatApi extends Error {
  constructor(
    public status: number,
    public kode: string,
    pesan: string,
  ) {
    super(pesan);
  }
}

export function responsJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function responsGalat(
  status: number,
  kode: string,
  pesan: string,
): Response {
  return responsJson({ error: { kode, pesan } }, status);
}

export function responsDariGalat(aksi: string, galat: unknown): Response {
  if (galat instanceof GalatApi) {
    return responsGalat(galat.status, galat.kode, galat.message);
  }

  catatGalat(aksi, galat);
  return responsGalat(500, "KESALAHAN_SERVER", "Terjadi kesalahan pada server");
}

export function catatGalat(aksi: string, galat: unknown): void {
  const pesan =
    galat instanceof Error
      ? galat.message
      : typeof galat === "object" &&
          galat !== null &&
          "message" in galat &&
          typeof galat.message === "string"
        ? galat.message
        : String(galat);
  console.error(
    JSON.stringify({
      waktu: new Date().toISOString(),
      level: "error",
      request_id: randomUUID(),
      aksi,
      pesan: pesan.slice(0, 500),
    }),
  );
}
