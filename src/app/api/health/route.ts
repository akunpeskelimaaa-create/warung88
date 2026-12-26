import { catatGalat, responsJson } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { error } = await getSupabaseAdmin()
      .from("pengaturan")
      .select("id")
      .limit(1);

    if (error) {
      catatGalat("health", error);
      return responsJson({ ok: false }, 503);
    }

    return responsJson({ ok: true });
  } catch (galat) {
    catatGalat("health", galat);
    return responsJson({ ok: false }, 503);
  }
}
