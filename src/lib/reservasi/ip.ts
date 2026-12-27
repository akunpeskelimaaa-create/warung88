import { createHmac } from "node:crypto";

function ipPertama(nilai: string | null): string | null {
  return nilai?.split(",")[0]?.trim() || null;
}

export function ambilIp(headers: Headers): string | null {
  return (
    ipPertama(headers.get("x-vercel-forwarded-for")) ||
    headers.get("x-real-ip")?.trim() ||
    ipPertama(headers.get("x-forwarded-for")) ||
    null
  );
}

export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}
