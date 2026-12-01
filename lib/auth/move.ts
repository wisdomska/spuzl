/**
 * Moving SPUZL to its own address (owner, 1 Dec 2026: spuzl.wisdomska.site). A browser keeps a separate session per
 * address, so a plain redirect would sign every player out, and a guest would lose their account with it. So a page
 * load at an old address (lib/seo/site.ts MOVED_FROM_HOSTS) goes one of two ways (proxy.ts):
 *
 * - No session cookie (a first visit, a search or AI crawler): a permanent redirect (308) to the same path on the
 *   new address, so search results move over.
 * - A session cookie: the session cookies are sealed (AES-256-GCM, a key only the server holds, valid 60 seconds)
 *   and the browser goes to /handoff#<sealed> on the new address. The part after # never reaches a server or its
 *   logs; the page takes it out of the address bar and history at once, posts it to /api/v1/handoff, which opens
 *   it and sets the same cookies there, then opens the page the player asked for.
 *
 * In-app requests from a tab left open at the old address (data fetches, the player API) are not moved: they keep
 * working there until the next page load moves the tab.
 */

/** How long a sealed session works, in seconds. */
export const HANDOFF_TTL_S = 60;

/** The host a request came to, without a port, lower case. */
export const hostOf = (host: string | null | undefined) => (host ?? "").split(":")[0].toLowerCase();

/** Session cookies worth moving: Supabase's (sb-<ref>-auth-token and its chunks) and the admin console's (sb-spuzl-admin…). */
export function movingCookies(all: { name: string; value: string }[]): { name: string; value: string }[] {
  return all.filter((c) => c.name.startsWith("sb-") && c.value.length > 0 && c.value.length < 8192).slice(0, 12);
}

/** A path on this site to open after the move: same-site paths only ("/x?y"), never "//host" or a full URL. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next.slice(0, 2000);
}

export interface Handoff {
  cookies: { name: string; value: string }[];
  /** the page to open: safeNext */
  next: string;
  /** when it was sealed, ms */
  at: number;
}

const enc = new TextEncoder();
const b64url = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** The sealing key, derived from a server-only secret (never sent to a browser). */
async function keyFrom(secret: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(`spuzl-handoff-v1:${secret}`));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** Seals a handoff: 12-byte IV then the AES-GCM ciphertext, URL-safe base64. */
export async function sealHandoff(h: Handoff, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(secret), enc.encode(JSON.stringify(h))));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return b64url(out);
}

/** Opens a sealed handoff; null when it was tampered with, sealed with another key, malformed or older than the TTL. */
export async function openHandoff(sealed: unknown, secret: string, now = Date.now()): Promise<Handoff | null> {
  if (typeof sealed !== "string" || sealed.length < 40 || sealed.length > 60_000 || !/^[A-Za-z0-9_-]+$/.test(sealed)) return null;
  try {
    const all = unb64url(sealed);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await keyFrom(secret), all.slice(12));
    const h = JSON.parse(new TextDecoder().decode(pt)) as Handoff;
    if (typeof h.at !== "number" || now - h.at > HANDOFF_TTL_S * 1000 || h.at - now > 5000) return null;
    return { cookies: movingCookies(Array.isArray(h.cookies) ? h.cookies : []), next: safeNext(h.next), at: h.at };
  } catch {
    return null;
  }
}
