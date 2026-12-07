import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { dehydrate, QueryClient, type DehydratedState } from "@tanstack/react-query";
import { readSettingsUncached } from "./server";
import { loadGamesMeta } from "@/lib/games-meta/server";

/** Cache tag of the settings and game meta baked into prerendered page shells. */
export const SHELL_SEED_TAG = "shell-seed";

/**
 * Game settings and game meta for the prerendered page shell (Cache Components, owner 7 Dec 2026): the tabbed screens'
 * layout seeds them into the client (components/shell/SeedQueries). Rebuilt on the server every 30 s (like the old 30 s
 * per-instance cache) and at once whenever an admin changes either (refreshShellSeed). A browser may keep a shell up
 * to 5 minutes (the least for a cache to be part of a static App Shell), and the client still asks for the live
 * settings when the seed is older than its 30 s staleTime, as before.
 */
export async function shellSeed(): Promise<DehydratedState> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 30, expire: 3600 });
  cacheTag(SHELL_SEED_TAG);
  const [settings, meta] = await Promise.all([readSettingsUncached(), loadGamesMeta({ fresh: true })]);
  // Dehydrated here, inside the cache: the queries' "updated at" is when this seed was built, so the client knows
  // how fresh it is (and asks for the live settings once it is older than its staleTime).
  const qc = new QueryClient();
  qc.setQueryData(["game-settings"], settings);
  qc.setQueryData(["games-meta"], meta);
  return dehydrate(qc);
}

/** After an admin change to settings, a game's state or its meta: the next page shell is rebuilt with it. */
export function refreshShellSeed() {
  try {
    revalidateTag(SHELL_SEED_TAG, { expire: 0 });
  } catch {
    // Outside a request (scripts, tests): nothing is cached there.
  }
}
