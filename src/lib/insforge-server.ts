import { createClient } from "@supabase/supabase-js";
import { type CompatClient } from "./insforge";
import { getServerSecret } from "./server-env";

let adminClient: CompatClient | null = null;

/**
 * Server-side Supabase admin client using the service_role key.
 * Bypasses RLS — only use in trusted server routes (API handlers, webhooks).
 */
export function getInsforgeAdminClient(): CompatClient | null {
  const baseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    getServerSecret("SUPABASE_URL" as keyof CloudflareEnv);

  const serviceKey =
    getServerSecret("SUPABASE_SERVICE_ROLE_KEY" as keyof CloudflareEnv) ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!baseUrl || !serviceKey) {
    console.warn("NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set — admin client unavailable.");
    return null;
  }

  if (!adminClient) {
    const sb = createClient(baseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    adminClient = Object.assign(sb, { database: sb }) as CompatClient;
  }

  return adminClient;
}
