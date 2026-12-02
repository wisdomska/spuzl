import { describe, expect, it } from "vitest";
import { todayStaleMs } from "@/lib/client/api";
import { ONLINE_WINDOW_MS, PRESENCE_BEAT_MS, presenceFor } from "@/lib/social";

/** Owner, 2 Dec 2026: fewer server calls per player, so the free Vercel CPU allowance lasts. */
describe("fewer server calls", () => {
  it("heartbeats every 2 minutes and stays online through a missed beat", () => {
    expect(PRESENCE_BEAT_MS).toBe(2 * 60_000);
    expect(ONLINE_WINDOW_MS).toBeGreaterThanOrEqual(2 * PRESENCE_BEAT_MS);
    const now = Date.parse("2026-12-02T12:00:00Z");
    const seen = new Date(now - 2 * PRESENCE_BEAT_MS - 30_000).toISOString();
    expect(presenceFor(seen, null, now).online).toBe(true);
    const gone = new Date(now - ONLINE_WINDOW_MS - 1_000).toISOString();
    expect(presenceFor(gone, null, now).online).toBe(false);
  });

  it("keeps today's puzzles for up to 5 minutes, never past GMT midnight", () => {
    expect(todayStaleMs(Date.parse("2026-12-02T12:00:00Z"))).toBe(5 * 60_000);
    expect(todayStaleMs(Date.parse("2026-12-02T23:58:00Z"))).toBe(2 * 60_000);
    expect(todayStaleMs(Date.parse("2026-12-02T23:59:59.500Z"))).toBe(500);
  });
});
