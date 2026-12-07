import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

let admin: SupabaseClient | null = null;

/**
 * Service-role client. Server only: bypasses RLS, so every caller must authorise the request first.
 * The `server-only` import makes a client-side import a build error, which keeps the key out of bundles.
 */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  admin ??= createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Never through Next's fetch cache. Under Cache Components a fetch inside a `use cache` scope is cached on its own
    // (15 minutes, untagged), so an admin change that rebuilds a cached page (lib/seo/revalidate) could rebuild it
    // from the old rows and keep that for a day. The cached scope around the read is the one cache.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return admin;
}
