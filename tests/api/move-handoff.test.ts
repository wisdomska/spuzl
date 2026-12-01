import { request } from "node:http";
import { describe, expect, it } from "vitest";
import { BASE } from "./helpers";

/**
 * The move to spuzl.wisdomska.site (owner, 1 Dec 2026; lib/auth/move.ts) against a running server. Requests carry
 * the old address as their Host, as Vercel would pass it.
 */
const OLD = { host: "spuzl.vercel.app", "sec-fetch-dest": "document" };
/** A GET that keeps a custom Host header (fetch replaces it) and never follows redirects. */
function get(path: string, headers: Record<string, string> = {}) {
  const u = new URL(path, BASE);
  return new Promise<{ status: number; headers: { get: (k: string) => string | null; getSetCookie: () => string[] } }>((done, fail) => {
    const req = request({ host: u.hostname, port: u.port, path: u.pathname + u.search, headers }, (res) => {
      res.resume();
      const h = res.headers;
      done({
        status: res.statusCode ?? 0,
        headers: {
          get: (k) => (h[k.toLowerCase()] as string | undefined) ?? null,
          getSetCookie: () => (h["set-cookie"] as string[] | undefined) ?? [],
        },
      });
    });
    req.on("error", fail);
    req.end();
  });
}

describe("moving from spuzl.vercel.app", () => {
  it("a visitor or crawler gets a permanent redirect to the same page on the new address", async () => {
    const r = await get("/games/crownfall?ref=x", OLD);
    expect(r.status).toBe(308);
    expect(r.headers.get("location")).toBe("https://spuzl.wisdomska.site/games/crownfall?ref=x");
  });

  it("robots.txt, the sitemap and the AI summaries move too", async () => {
    for (const f of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"]) {
      const r = await get(f, { host: "spuzl.vercel.app" });
      expect(r.status, f).toBe(308);
      expect(r.headers.get("location")).toBe(`https://spuzl.wisdomska.site${f}`);
    }
  });

  it("a signed-in player arrives signed in: the session goes over sealed, after the #, and opens only here", async () => {
    const cookie = "sb-handofftest-auth-token=base64-abc123; sb-spuzl-admin-auth-token=admin456; other=nope";
    const r = await get("/settings", { ...OLD, cookie });
    expect(r.status).toBe(302);
    const to = new URL(r.headers.get("location")!);
    expect(to.origin).toBe("https://spuzl.wisdomska.site");
    expect(to.pathname).toBe("/handoff");
    // the tokens are sealed, and after the # (never sent to a server)
    expect(to.search).toBe("");
    expect(to.href).not.toContain("abc123");
    const sealed = to.hash.slice(1);

    // /handoff on the new address (here: this server) posts it.
    const post = (headers: Record<string, string>) =>
      fetch(`${BASE}/api/v1/handoff`, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify({ sealed }),
      });
    const h = await post({ "sec-fetch-site": "same-origin" });
    expect(h.status).toBe(200);
    expect(await h.json()).toEqual({ ok: true, next: "/settings" });
    const set = h.headers.getSetCookie();
    expect(set.some((c) => c.startsWith("sb-handofftest-auth-token=base64-abc123;"))).toBe(true);
    expect(set.some((c) => c.startsWith("sb-spuzl-admin-auth-token=admin456;"))).toBe(true);
    expect(set.some((c) => c.startsWith("other="))).toBe(false);

    // Another site can't post one (it could sign a visitor into an account of its choosing).
    const cross = await post({ "sec-fetch-site": "cross-site" });
    expect(cross.status).toBe(403);
    expect(cross.headers.getSetCookie()).toEqual([]);
  });

  it("a made-up seal opens Home, signed out", async () => {
    const r = await fetch(`${BASE}/api/v1/handoff`, {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: JSON.stringify({ sealed: "A".repeat(80) }),
    });
    expect(await r.json()).toEqual({ ok: false, next: "/" });
    expect(r.headers.getSetCookie()).toEqual([]);
  });

  it("the new address itself serves pages as before", async () => {
    const r = await get("/games/crownfall", { "sec-fetch-dest": "document" });
    expect(r.status).toBe(200);
  });
});
