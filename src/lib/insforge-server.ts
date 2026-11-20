import { createClient, type InsForgeClient } from "@insforge/sdk";

let adminClient: InsForgeClient | null = null;

/**
 * Server-side InsForge admin client using the service-role API key.
 * Bypasses RLS — only use in trusted server routes (API handlers, webhooks).
 */
export function getInsforgeAdminClient(): InsForgeClient | null {
  const baseUrl =
    process.env.INSFORGE_URL ||
    process.env.NEXT_PUBLIC_INSFORGE_URL ||
    "https://z8676cm7.us-east.insforge.app";

  const apiKey = process.env.INSFORGE_API_KEY;

  if (!apiKey || !baseUrl) {
    console.warn("INSFORGE_API_KEY or INSFORGE_URL not set — admin client unavailable.");
    return null;
  }

  if (!adminClient) {
    // Use the anon client with the API key injected as a service key header
    adminClient = createClient({
      baseUrl,
      anonKey: apiKey,
    });
  }

  return adminClient;
}
