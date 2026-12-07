import { describe, expect, it } from "vitest";
import { HANDOFF_TTL_S, hostOf, movingCookies, openHandoff, safeNext, sealHandoff } from "@/lib/auth/move";
import { MOVED_FROM_HOSTS, PRODUCTION_ORIGIN, SITE_URL } from "@/lib/seo/site";

/** Owner, 1 Dec 2026: SPUZL moves to spuzl.wisdomska.site, and nobody is signed out by the move. */
describe("moving to spuzl.wisdomska.site", () => {
  it("the new address is home; the old one is only moved from", () => {
    expect(PRODUCTION_ORIGIN).toBe("https://spuzl.wisdomska.site");
    expect(MOVED_FROM_HOSTS).toEqual(["spuzl.vercel.app", "spuzl-chi.vercel.app"]);
    if (!process.env.NEXT_PUBLIC_SITE_URL) expect(SITE_URL).toBe(PRODUCTION_ORIGIN);
  });

  it("reads the host without a port", () => {
    expect(hostOf("SPUZL.vercel.app:443")).toBe("spuzl.vercel.app");
    expect(hostOf(null)).toBe("");
  });

  it("moves only the session cookies (player and admin), never anything else", () => {
    const all = [
      { name: "sb-xwpllzwnhrrhybezkbxz-auth-token.0", value: "a" },
      { name: "sb-xwpllzwnhrrhybezkbxz-auth-token.1", value: "b" },
      { name: "sb-spuzl-admin-auth-token", value: "c" },
      { name: "ph_phc_x_posthog", value: "d" },
      { name: "sb-empty", value: "" },
    ];
    expect(movingCookies(all).map((c) => c.name)).toEqual([
      "sb-xwpllzwnhrrhybezkbxz-auth-token.0",
      "sb-xwpllzwnhrrhybezkbxz-auth-token.1",
      "sb-spuzl-admin-auth-token",
    ]);
  });

  it("opens only paths on this site afterwards", () => {
    expect(safeNext("/play/draughts?mode=free")).toBe("/play/draughts?mode=free");
    for (const bad of [null, "", "https://evil.example", "//evil.example/x", "/\\evil.example", "evil"]) expect(safeNext(bad)).toBe("/");
  });

  it("a sealed session opens only with the server's key, unchanged and within the minute", async () => {
    const h = { cookies: [{ name: "sb-x-auth-token", value: "base64-secret-token" }], next: "/settings", at: Date.now() };
    const sealed = await sealHandoff(h, "server-key");
    expect(sealed).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(sealed).not.toContain("secret-token");
    expect(await openHandoff(sealed, "server-key")).toEqual(h);
    expect(await openHandoff(sealed, "another-key")).toBeNull();
    const flipped = sealed.slice(0, 30) + (sealed[30] === "A" ? "B" : "A") + sealed.slice(31);
    expect(await openHandoff(flipped, "server-key")).toBeNull();
    expect(await openHandoff(sealed, "server-key", h.at + HANDOFF_TTL_S * 1000 + 1)).toBeNull();
    for (const junk of [null, 42, "", "not base64 !", "x".repeat(70_000)]) expect(await openHandoff(junk, "server-key")).toBeNull();
  });

  it("whatever was sealed, opening keeps only session cookies and a path on this site", async () => {
    const sealed = await sealHandoff(
      {
        cookies: [
          { name: "sb-a-auth-token", value: "1" },
          { name: "evil", value: "2" },
        ],
        next: "//evil.example",
        at: Date.now(),
      },
      "k",
    );
    expect(await openHandoff(sealed, "k")).toMatchObject({ cookies: [{ name: "sb-a-auth-token", value: "1" }], next: "/" });
  });
});
