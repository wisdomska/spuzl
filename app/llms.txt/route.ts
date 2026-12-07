import { cacheLife } from "next/cache";
import { llmsTxt } from "@/lib/seo/llms";
import { servedCopy } from "@/lib/games-meta/server";
import { servedGameSwitch } from "@/lib/game-settings/server";

/** GET /llms.txt (llmstxt.org): SPUZL in brief for AI assistants, with links to every game page. Built at build time. */
/** R4-10: carries the admin's rule and card copy; rebuilt at most daily, and at once after a copy change. */
// Rebuilt at once when an admin changes a game (lib/seo/revalidate); otherwise once a day, which keeps
// server CPU low (owner request 2026-12-07). Was hourly.

export async function GET() {
  return new Response(await text(), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" },
  });
}

/** Built once and kept a day (Cache Components); an admin change to a game rebuilds it at once (lib/seo/revalidate). */
async function text() {
  "use cache";
  cacheLife("days");
  return llmsTxt(await servedCopy(), await servedGameSwitch());
}
