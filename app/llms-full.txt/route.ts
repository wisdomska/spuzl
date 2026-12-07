import { llmsFullTxt } from "@/lib/seo/llms";
import { servedCopy } from "@/lib/games-meta/server";
import { servedGameSwitch } from "@/lib/game-settings/server";

/** GET /llms-full.txt: every game in full, the FAQ and the under-16 safety rules as one plain-text file. Static. */
export const dynamic = "force-static";
/** R4-10: carries the admin's rule and card copy; rebuilt at most daily, and at once after a copy change. */
// Rebuilt at once when an admin changes a game (lib/seo/revalidate); otherwise once a day, which keeps
// server CPU low (owner request 2026-12-07). Was hourly.
export const revalidate = 86400;

export async function GET() {
  return new Response(llmsFullTxt(await servedCopy(), await servedGameSwitch()), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" },
  });
}
