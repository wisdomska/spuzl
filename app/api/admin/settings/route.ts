import { refreshShellSeed } from "@/lib/game-settings/shell";
import { z } from "zod";
import { ApiError, body, handle, ok } from "@/lib/api/server";
import { audit, requireAdmin } from "@/lib/admin/auth";
import { DEFAULTS, SETTINGS, SETTING_LIST_MAX, mergeSettings, sameSetting, validateSetting } from "@/lib/game-settings/schema";
import { invalidateGameSettings } from "@/lib/game-settings/server";
import { revalidatePublicCopy } from "@/lib/seo/revalidate";
import { PUBLIC_FLAG_KEYS } from "@/lib/seo/facts";

/**
 * GET /api/admin/settings: every tunable with its definition, current value and last change. Settings edited on the
 * Games page (`editedOn: "games"`, e.g. which games skip the practice round) are left out: that page owns them.
 */
export const GET = handle(async () => {
  const ctx = await requireAdmin("settings.read");
  const { data, error } = await ctx.db.from("game_settings").select("key, value, updated_at");
  if (error) throw error;
  const current = mergeSettings(data ?? []);
  const changed = Object.fromEntries((data ?? []).map((r) => [r.key, r.updated_at]));
  return ok({
    rows: Object.entries(SETTINGS)
      .filter(([, def]) => !("editedOn" in def))
      .map(([key, def]) => ({
        key,
        def,
        value: current[key as keyof typeof current],
        isDefault: sameSetting(current[key as keyof typeof current], DEFAULTS[key as keyof typeof DEFAULTS]),
        updatedAt: changed[key] ?? null,
      })),
  });
});

const Put = z.object({
  key: z.string().min(3).max(80),
  value: z.union([z.number(), z.boolean(), z.string().max(40), z.array(z.string().max(32)).max(SETTING_LIST_MAX)]),
});

/** PUT /api/admin/settings: sets one tunable after validating it against its range (or its options). */
export const PUT = handle(async (req: Request) => {
  const ctx = await requireAdmin("settings.write");
  const { key, value } = await body(req, Put);
  const problem = validateSetting(key, value);
  if (problem) throw new ApiError(422, "invalid_setting", problem);
  const { data: before } = await ctx.db.from("game_settings").select("value").eq("key", key).maybeSingle();
  const { error } = await ctx.db
    .from("game_settings")
    .upsert({ key, value, updated_by: ctx.user.id, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
  invalidateGameSettings();
  // A switch the public pages describe (Daily Five, score races, Party TV, challenges, Draw It) rebuilds them now.
  if ((PUBLIC_FLAG_KEYS as readonly string[]).includes(key)) revalidatePublicCopy();
  // The prerendered page shells carry settings and game meta: rebuild them with the change (lib/game-settings/shell).
  refreshShellSeed();
  await audit(ctx, "setting.update", `setting:${key}`, { before: before?.value ?? null, after: value });
  return ok({ key, value });
});
