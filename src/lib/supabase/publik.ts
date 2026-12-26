import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let publik: SupabaseClient | undefined;

export function getSupabasePublik(): SupabaseClient {
  if (!publik) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !publishableKey) {
      throw new Error("Konfigurasi Supabase publik belum lengkap");
    }

    publik = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return publik;
}
