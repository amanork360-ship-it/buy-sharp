import { createAdminClient, createClient, type InsForgeClient } from "@insforge/sdk";
import { getServerSecret } from "./server-env";
import { isInsforgeConfigured, getInsforgeClient } from "./insforge";

let adminClient: InsForgeClient | null = null;

/**
 * Server-side InsForge client with elevated admin privileges.
 * Bypasses RLS to reliably update orders and payments after Paystack confirmation.
 */
export function getInsforgeAdminClient(): InsForgeClient | null {
  if (!isInsforgeConfigured()) return null;

  const baseUrl =
    getServerSecret("INSFORGE_URL") ||
    process.env.NEXT_PUBLIC_INSFORGE_URL ||
    "https://z8676cm7.us-east.insforge.app";
  const apiKey =
    getServerSecret("INSFORGE_API_KEY") ||
    process.env.INSFORGE_API_KEY;

  if (!apiKey) {
    console.warn("INSFORGE_API_KEY is not configured on server. Falling back to anon client.");
    return getInsforgeClient();
  }

  if (!adminClient) {
    adminClient = createAdminClient({
      baseUrl,
      apiKey,
    });
  }
  return adminClient;
}
