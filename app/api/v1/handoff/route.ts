import { NextResponse } from "next/server";
import { openHandoff } from "@/lib/auth/move";

export const dynamic = "force-dynamic";

/** About a year, like Supabase's own session cookie: the session inside still expires and refreshes as usual. */
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

/**
 * The second half of the move to the new address (lib/auth/move.ts): /handoff posts the sealed session it found
 * after the #; a good one (sealed by this server, under a minute old) sets the same session cookies here. Answers
 * the page to open either way: a bad or late one just opens it signed out.
 */
export async function POST(req: Request) {
  // Only /handoff itself may post here: no other site can sign a visitor into an account of its choosing.
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  const sameSite = site ? site === "same-origin" : !!origin && origin === new URL(req.url).origin;
  if (!sameSite || !req.headers.get("content-type")?.startsWith("application/json"))
    return NextResponse.json({ ok: false, next: "/" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { sealed?: unknown } | null;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const h = secret ? await openHandoff(body?.sealed, secret) : null;
  const res = NextResponse.json({ ok: !!h, next: h?.next ?? "/" });
  res.headers.set("cache-control", "no-store");
  const secure = new URL(req.url).protocol === "https:";
  for (const c of h?.cookies ?? []) res.cookies.set(c.name, c.value, { path: "/", sameSite: "lax", secure, maxAge: COOKIE_MAX_AGE });
  return res;
}
