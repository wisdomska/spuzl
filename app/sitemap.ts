import { cacheLife } from "next/cache";
import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo/sitemap";
import { servedGameSwitch } from "@/lib/game-settings/server";

/**
 * The sitemap (lib/seo/sitemap.ts), with the games that are On. Rebuilt hourly and at once after the admin changes a
 * game's state on the Games page (lib/seo/revalidate).
 */
// Rebuilt at once when an admin changes a game (lib/seo/revalidate); otherwise once a day, which keeps
// server CPU low (owner request 2026-12-07). Was hourly.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  return sitemapEntries(await servedGameSwitch());
}
