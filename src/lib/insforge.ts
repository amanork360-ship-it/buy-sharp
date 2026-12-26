import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type CompatClient = SupabaseClient & {
  database: SupabaseClient;
};

export function isInsforgeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

let client: CompatClient | null = null;

export function getInsforgeClient(): CompatClient | null {
  if (!isInsforgeConfigured()) return null;
  if (!client) {
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    client = Object.assign(sb, { database: sb }) as CompatClient;
  }
  return client;
}
