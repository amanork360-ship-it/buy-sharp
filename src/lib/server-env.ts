import { getCloudflareContext } from "@opennextjs/cloudflare";

declare global {
  interface CloudflareEnv {
    PAYSTACK_SECRET_KEY?: string;
    INSFORGE_API_KEY?: string;
    INSFORGE_URL?: string;
    NEXT_PUBLIC_INSFORGE_URL?: string;
    NEXT_PUBLIC_APP_URL?: string;
  }
}

/**
 * Server-only secret lookup.
 * On Cloudflare this reads the Worker secret binding (not the source bundle).
 * Locally it reads process.env at runtime. The key is dynamic so Next.js does
 * not inline the secret into the build.
 */
export function getServerSecret(name: string): string | undefined {
  try {
    const value = (getCloudflareContext().env as Record<string, unknown>)[name];
    if (typeof value === "string" && value.length > 0) return value;
  } catch {
    // `next dev` has no Worker context.
  }

  const fromProcess = process.env[name];
  return fromProcess && fromProcess.length > 0 ? fromProcess : undefined;
}
