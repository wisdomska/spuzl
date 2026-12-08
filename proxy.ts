import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { GAMES, MERGED_WORLDS, isLiveWorld, type WorldId } from "@/lib/catalog";
import { GUIDE_SLUGS, TOPIC_SLUGS } from "@/lib/seo/slugs";
import { ADMIN_COOKIE } from "@/lib/admin/session";
import { hasSessionCookie, isDocumentRequest } from "@/lib/auth/session-cookie";
import { SIGN_IN_HREF } from "@/lib/landing-links";
import { indexNowKeyResponse } from "@/lib/seo/indexnow";
import { MOVED_FROM_HOSTS, PRODUCTION_ORIGIN } from "@/lib/seo/site";
import { hostOf, movingCookies, sealHandoff } from "@/lib/auth/move";

/** The slugs each public list page is built for (the pages' generateStaticParams); anything else is a 404. */
const PUBLIC_SLUGS = {
  games: new Set(GAMES.map((g) => g.id)),
  guides: new Set<string>(GUIDE_SLUGS),
  topics: new Set<string>(TOPIC_SLUGS),
};

/** A path no route matches: rewriting to it renders the not-found page with a real 404 status. */
const NOT_FOUND_PATH = "/__not-found";

/** Refreshes the Supabase session cookie on navigation so Server Components see a valid player. Signed-out "/" shows About. */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // SPUZL's old address (lib/auth/move.ts): page loads move to the new one, keeping the player signed in.
  if (MOVED_FROM_HOSTS.includes(hostOf(request.headers.get("host"))) && isDocumentRequest(request)) return moveToNewHome(request);
  // IndexNow ownership file (/<INDEXNOW_KEY>.txt) for Bing and Yandex; a 404 like any unknown file when unset.
  const keyFile = indexNowKeyResponse(path, process.env.INDEXNOW_KEY);
  if (keyFile) return keyFile;
  // Worlds folded into a broader one in the 2026-11 regroup (Line Lane into Puzzles, Rage Ridge into Arcade...):
  // old links get a real 308 to the group that took their games, before the page streams.
  const world = /^\/world\/([^/]+)\/?$/.exec(path)?.[1];
  const to = world && Object.hasOwn(MERGED_WORLDS, world) ? MERGED_WORLDS[world as WorldId] : undefined;
  if (to) return NextResponse.redirect(new URL(`/world/${to}${request.nextUrl.search}`, request.url), 308);
  // Unknown and emptied worlds (/world/puzzles, /world/number) answer a real 404 here: the world page streams (it has
  // a loading screen), so its own notFound() could only send a 200 with a noindex tag, a "soft 404" to crawlers.
  if (world && !isLiveWorld(world)) return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  // Public pages built for a known list (generateStaticParams): an address outside it is a real 404 here. Under Cache
  // Components the page itself would stream the loading screen first and answer 200 with "not found" (a soft 404).
  const listed = /^\/(games|guides|topics)\/([^/]+)\/?$/.exec(path);
  if (listed && !PUBLIC_SLUGS[listed[1] as keyof typeof PUBLIC_SLUGS].has(listed[2]))
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;
  const hasSession = hasSessionCookie(request.cookies);
  // The admin console signs in with its own cookie (lib/admin/session.ts).
  const adminPath = path.startsWith("/admin") || path.startsWith("/api/admin");
  const adminSession = adminPath && request.cookies.getAll().some((c) => c.name.startsWith(ADMIN_COOKIE));
  // No session cookie (a first visit, a search or AI crawler): nothing to refresh, so no call to Supabase Auth.
  if (!hasSession && !adminSession) {
    if (path === "/" && isDocumentRequest(request)) {
      // The installed app's start address (app/manifest.ts): an app opens on the app, so a visitor with no session
      // goes straight to the sign-in screen, without loading the website's landing page first.
      if (request.nextUrl.searchParams.get("source") === "pwa") return NextResponse.redirect(new URL(SIGN_IN_HREF, request.url));
      return landingPage(request);
    }
    return response;
  }
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Link prefetches skip the refresh: their responses (and any rotated token they carry) are often thrown away, and
  // the old refresh token used later would then count as reused, which ends the whole session. Real navigations and
  // the browser client keep the session fresh. getClaims checks the token locally (ES256 keys, cached) and only goes
  // to Supabase Auth when it has expired and needs refreshing, where getUser asked Auth on every navigation.
  const prefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose")?.includes("prefetch");
  if (!prefetch && hasSession) await sb.auth.getClaims();
  // The admin console signs in with its own cookie (lib/admin/session.ts): keep that session fresh the same way on
  // admin pages and admin API calls, so a page render never has to refresh it without being able to save it.
  if (!prefetch && adminSession) {
    const admin = createServerClient(url, key, {
      cookieOptions: { name: ADMIN_COOKIE },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          const cookies = response.cookies.getAll();
          response = NextResponse.next({ request });
          cookies.forEach((c) => response.cookies.set(c));
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await admin.auth.getUser();
  }
  return response;
}

/**
 * A page load at an old address: the same path on PRODUCTION_ORIGIN. Visitors and crawlers get a permanent redirect;
 * a player with a session cookie goes to /handoff with the session sealed after the # (lib/auth/move.ts), so they
 * arrive signed in.
 */
async function moveToNewHome(request: NextRequest) {
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const cookies = movingCookies(request.cookies.getAll());
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (cookies.length && secret) {
    const sealed = await sealHandoff({ cookies, next, at: Date.now() }, secret);
    const res = NextResponse.redirect(new URL(`/handoff#${sealed}`, PRODUCTION_ORIGIN), 302);
    res.headers.set("cache-control", "no-store");
    return res;
  }
  return NextResponse.redirect(new URL(next, PRODUCTION_ORIGIN), 308);
}

/**
 * Visitors with no session cookie at all (first visit, search and AI crawlers, Google's OAuth branding review) get
 * the public landing page at "/", not a redirect into the intro: the homepage must name the app and say what it
 * does without a login. Keyed on the cookie, not on getUser(), so a slow or failed token refresh never hides Home
 * from a player. Every document request counts, whatever its Accept header (crawlers often send "any type" or none).
 * In-app navigations and prefetches (RSC requests) keep the old flow, so a Home prefetched just before a guest
 * account is created is never cached as the landing page.
 */
function landingPage(request: NextRequest) {
  const landing = NextResponse.rewrite(new URL("/about", request.url));
  // The service worker never caches a page marked public (public/sw.js), so the landing page can't stand in for Home.
  landing.headers.set("x-spuzl-public", "1");
  return landing;
}

export const config = {
  matcher: [
    // The player API (api/v1, api/games, api/cron, api/dev) is left out: its routes read the session themselves and
    // write a refreshed cookie back (lib/supabase/server.ts), so the proxy only added a second function call and an
    // Auth round trip to every API request. Admin API calls keep it (the admin session cookie, lib/admin/session.ts).
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|3d/|icons/|api/health|api/og|api/v1/|api/games/|api/cron/|api/dev/|robots.txt|sitemap.xml|llms.txt|llms-full.txt|.*opengraph-image|.*\\.(?:png|webp|svg|ico|riv|woff2)$).*)",
  ],
};
