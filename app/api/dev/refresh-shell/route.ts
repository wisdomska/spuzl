import { connection } from "next/server";
import { refreshShellSeed } from "@/lib/game-settings/shell";

/**
 * POST /api/dev/refresh-shell: TEST ONLY. Tests that change game settings straight in the database (not through the
 * admin console, which refreshes the shell itself) call it so the next page shell carries the change at once
 * (lib/game-settings/shell). Answers 404 unless ENABLE_DEV_ROUTES=1, and never on a Vercel production deployment.
 */
export async function POST() {
  await connection();
  if (process.env.ENABLE_DEV_ROUTES !== "1" || process.env.VERCEL_ENV === "production") return new Response(null, { status: 404 });
  refreshShellSeed();
  return Response.json({ ok: true });
}
