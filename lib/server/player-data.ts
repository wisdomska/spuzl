import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { levelFromXp, flameTier } from "@/lib/rewards";
import { rankFor } from "@/lib/rating/glicko2";
import { LAUNCH_IDS, isLiveWorld, openGame, playableGame, playerGames } from "@/lib/catalog";
import { COSMETICS } from "@/lib/gamification/cosmetics";
import { hasLogic } from "@/games/logic-registry";
import { dailyNumber, msToReset } from "@/lib/format";
import { todayGmt } from "@/lib/api/server";
import { getGameSettings } from "@/lib/game-settings/server";
import type { Me, Today } from "@/lib/client/api";
import { effectiveBand } from "@/lib/age";

/** The columns `loadMe` needs from the player row (the API's requirePlayer selects a superset). */
export interface PlayerRow {
  id: string;
  xp: number;
  sparks: number;
  is_guest: boolean;
}

const PROFILE_COLS = "nickname, avatar_color, skin, hat:owned_hat, title, age_band, country, city, settings, hide_activity, created_at";

/** The profile row with birth month and year; without them while migration 20261119000001 is not applied yet. */
async function profileRow(admin: SupabaseClient, id: string) {
  type Row = Record<string, unknown> & { age_band?: string; birth_year?: number | null; birth_month?: number | null };
  const r = await admin.from("players").select(`${PROFILE_COLS}, birth_year, birth_month`).eq("id", id).single();
  if (r.error?.code !== "42703") return { data: r.data as Row | null };
  return { data: (await admin.from("players").select(PROFILE_COLS).eq("id", id).single()).data as Row | null };
}

/**
 * The signed-in player's profile, progress and today's clears: the body of GET /api/v1/me. Shared by
 * the route and by server pages that hydrate React Query, so the first paint already has the data.
 */
export async function loadMe(user: User, player: PlayerRow, admin: SupabaseClient = supabaseAdmin()): Promise<Me> {
  const today = todayGmt();
  const guest = player.is_guest || !!user.is_anonymous;
  const [
    { data: profile },
    { data: streak },
    { data: ratings },
    { data: cleared },
    { data: equipped },
    clears,
    { data: played },
    { data: learned },
    { data: recentRows },
    settings,
  ] = await Promise.all([
    profileRow(admin, player.id),
    admin
      .from("streaks")
      .select("current, best, last_clear_date, freezes_held, lost_value, lost_on")
      .eq("player_id", player.id)
      .maybeSingle(),
    admin.from("ratings").select("track, rating").eq("player_id", player.id),
    admin.from("daily_results").select("game_id, time_ms").eq("player_id", player.id).eq("date", today),
    admin.from("inventory").select("cosmetic_id").eq("player_id", player.id).eq("equipped", true),
    // Lifetime clears, guests only: drives the "Save your streak" prompt (SPZ-20). Members skip the count.
    guest
      ? admin
          .from("attempts")
          .select("id", { count: "exact", head: true })
          .eq("player_id", player.id)
          .eq("status", "cleared")
          .neq("mode", "tutorial")
          .then((r) => r.count ?? 0)
      : Promise.resolve(undefined),
    // Games this player has ever cleared (any mode): the guided first play is skipped for these.
    admin.from("attempts").select("game_id").eq("player_id", player.id).eq("status", "cleared").limit(2000),
    // Games this player learned in a guided first play (any device): skipped too.
    admin.from("learned_games").select("game_id").eq("player_id", player.id).limit(500),
    // The latest games started (any mode but the tutorial): Home's Continue and Next follow what the player plays.
    admin
      .from("attempts")
      .select("game_id")
      .eq("player_id", player.id)
      .neq("mode", "tutorial")
      .order("started_at", { ascending: false })
      .limit(40),
    getGameSettings(),
  ]);
  // The request identity comes from JWT claims, which can lack the email (e.g. a token minted before an
  // email was linked). Signed-in players see who they are, so read it from the auth record when missing.
  let email = user.email ?? null;
  if (!email && !user.is_anonymous) {
    const { data: au } = await admin.auth.admin.getUserById(player.id);
    email = au.user?.email ?? null;
  }
  const theme = COSMETICS.find((c) => c.type === "board_theme" && (equipped ?? []).some((e) => e.cosmetic_id === c.id));
  const lv = levelFromXp(player.xp);
  // Overall rank: the live worlds only. Tracks of worlds folded in the regroup (line, rage...) stay in the table
  // as history, but their ratings were carried into the world that took their games (migration 20261121000001).
  const worldRatings = (ratings ?? []).filter((r) => isLiveWorld(r.track));
  // The band comes from birth month and year (never sent to the client); birthSet asks players from before once.
  const { birth_year, birth_month, ...shown } = profile ?? {};
  const overall = worldRatings.length ? worldRatings.reduce((s, r) => s + Number(r.rating), 0) / worldRatings.length : 1000;
  return {
    id: player.id,
    guest,
    email,
    clears,
    ...shown,
    age_band: effectiveBand(profile ?? {}),
    // Unknown (left out) until the migration lands, so nobody is asked before it can be saved.
    birthSet: birth_year === undefined ? undefined : birth_year != null && birth_month != null,
    level: lv.level,
    xp: player.xp,
    xpInto: lv.into,
    xpNeed: lv.need,
    sparks: player.sparks,
    streak: { current: 0, best: 0, freezes_held: 0, last_clear_date: null, ...streak, flame: flameTier(streak?.current ?? 0) },
    rank: { rating: overall, ...rankFor(overall) },
    boardTheme: theme ? String(theme.payload.theme) : null,
    // Retired games drop out: "Games tried x of N" and the guided first play only know games players can reach.
    played: [...new Set((played ?? []).map((r) => r.game_id as string))].filter((id) => !!playableGame(id)),
    learned: (learned ?? []).map((r) => r.game_id as string),
    // Most recent first, one entry per game, games the player can open now (On, Games page state), so Continue never
    // leads to a game switched Off or put In testing since.
    recent: [...new Set((recentRows ?? []).map((r) => r.game_id as string))].filter((id) => !!openGame(id, settings)).slice(0, 8),
    ratings: Object.fromEntries((ratings ?? []).map((r) => [r.track, Number(r.rating)])),
    today: {
      date: today,
      cleared: Object.fromEntries((cleared ?? []).map((c) => [c.game_id, c.time_ms])),
      featured: LAUNCH_IDS.length,
      featuredCleared: (cleared ?? []).filter((c) => LAUNCH_IDS.includes(c.game_id)).length,
      // Today's clears as the player sees them: the onboarding lesson lights the streak and counts as the
      // first clear of the day (SPZ-05), without marking any Daily as done.
      counted: Math.max((cleared ?? []).filter((c) => LAUNCH_IDS.includes(c.game_id)).length, streak?.last_clear_date === today ? 1 : 0),
    },
  } as Me;
}

/** Today's Dailies for every game plus this player's status per game: the body of GET /api/v1/today. */
export async function loadToday(user: User | null, admin: SupabaseClient = supabaseAdmin()): Promise<Today> {
  const date = todayGmt();
  const status: Record<string, { state: "new" | "in_progress" | "cleared"; timeMs?: number }> = {};
  const settings = await getGameSettings();
  // While Dailies are off (owner, 1 Dec 2026) no Daily can be started, so there is nothing to look up: one query
  // fewer on every Home load and /today call.
  if (user && settings["features.dailies"]) {
    const { data } = await admin
      .from("attempts")
      .select("game_id, status, time_ms, first_move_at")
      .eq("player_id", user.id)
      .eq("daily_date", date)
      .eq("mode", "daily");
    // Prefetched (offline-ready) Dailies have an attempt but no move yet: they are still "new".
    for (const a of data ?? [])
      status[a.game_id] =
        a.status === "cleared" ? { state: "cleared", timeMs: a.time_ms } : a.first_move_at ? { state: "in_progress" } : { state: "new" };
  }
  return {
    signedIn: !!user,
    dailies: settings["features.dailies"],
    date,
    number: dailyNumber(date),
    resetsInMs: msToReset(),
    // Only games that are On (Games page state): one In testing or Off has no Daily for players.
    games: playerGames(settings).map((g) => ({
      id: g.id,
      world: g.world,
      ready: hasLogic(g.id),
      ...(status[g.id] ?? { state: "new" as const }),
    })),
  };
}
