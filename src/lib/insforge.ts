import { createClient, type InsForgeClient } from "@insforge/sdk";

export function isInsforgeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_INSFORGE_URL &&
      process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY,
  );
}

let client: InsForgeClient | null = null;

export function getInsforgeClient(): InsForgeClient | null {
  if (!isInsforgeConfigured()) return null;
  if (!client) {
    client = createClient({
      baseUrl: process.env.NEXT_PUBLIC_INSFORGE_URL!,
      anonKey: process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY!,
    });
  }
  return client;
}
