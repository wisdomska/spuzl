import { HydrateNow } from "./HydrateNow";
import type { ReactNode } from "react";
import { shellSeed } from "@/lib/game-settings/shell";

/**
 * Seeds the client's game settings and game meta (durations, tags, lab switches) from the server, so the server
 * render and the first client render use the same values: no flash of default durations or missing lab games,
 * and no hydration mismatch. Both are public (the same as GET /api/v1/settings/game and /api/v1/games/meta); they
 * come from the page shell's cache (lib/game-settings/shell), refreshed after a second and at once after an admin change. Wraps only pages that already render per request. The seed is applied in
 * the first render even when another component asked for the same query first (`HydrateNow`).
 */
export async function SeedQueries({ children }: { children: ReactNode }) {
  return <HydrateNow state={await shellSeed()}>{children}</HydrateNow>;
}
