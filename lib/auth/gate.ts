import "server-only";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/supabase/env";
import type { PlayerRow } from "@/lib/server/player-data";
import { returnPath } from "@/lib/onboarding-return";
import { ADMIN_COOKIE } from "@/lib/admin/session";
import { APP_COOKIE, signInHref } from "@/lib/pwa/app-cookie";

/**
 * Server-side first-run gate for pages that need a player: no session, or a session without a profile, goes
 * straight to the age step of onboarding (/welcome/play; R4-04: the logo intro is not replayed). Redirecting on the server means first-time visitors never
 * download and boot the Home or Play screen just to be bounced. Returns the player for pages that
 * prefetch their data; null when the backend is not configured (local demo mode).
 *
 * `back`: a deep link's name (lib/onboarding-return.ts: "daily", or "game:<id>" for a real game, R4-03); first-run
 * visitors come back to it after onboarding instead of landing on Home. Unknown names are dropped.
 */
const backQuery = (back?: string) => (back && returnPath(back) ? `?return=${encodeURIComponent(back)}` : "");

/** The first-run page a gate sends visitors to: the age step (it offers sign-in when a deep link sent them). */
export const FIRST_RUN = "/welcome/play";

/**
 * Where a visitor with no valid session goes. A returning player (the browser still holds a player session cookie
 * that no longer works: it ended or was signed out elsewhere) and anyone in the installed app get the sign-in screen
 * (owner, 8 Dec 2026: "I already have an account but I'm being forced to create one"). A first-time visitor on the
 * website still goes straight to the age step (R4-04), which offers sign-in too.
 */
async function signedOutTo(back?: string): Promise<string> {
  const jar = await cookies();
  const returning = jar
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && !c.name.startsWith(ADMIN_COOKIE));
  if (returning || jar.get(APP_COOKIE)?.value === "1") return signInHref(back && returnPath(back) ? back : null);
  return `${FIRST_RUN}${backQuery(back)}`;
}

/** Session only (no database): signed-out visitors go to the age step (or sign-in, see `signedOutTo`). */
export async function requireSessionPage(opts: { back?: string } = {}): Promise<void> {
  if (!hasSupabase()) return;
  if (!(await currentUser())) redirect(await signedOutTo(opts.back));
}

export async function requirePlayerPage(opts: { back?: string } = {}): Promise<{ user: User; player: PlayerRow } | null> {
  if (!hasSupabase()) return null;
  const q = backQuery(opts.back);
  const user = await currentUser();
  if (!user) redirect(await signedOutTo(opts.back));
  const { data } = await supabaseAdmin().from("players").select("id, xp, sparks, is_guest").eq("id", user.id).maybeSingle();
  if (!data) redirect(`${FIRST_RUN}${q}`);
  return { user, player: data as PlayerRow };
}
