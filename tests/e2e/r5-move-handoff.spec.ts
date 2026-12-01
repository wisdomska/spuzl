import { request as httpRequest } from "node:http";
import { expect, test } from "@playwright/test";
import { onboardGuest } from "./harness";

/**
 * Moving to spuzl.wisdomska.site (owner, 1 Dec 2026; lib/auth/move.ts): a guest who opens SPUZL at the old address
 * arrives at the new one still signed in, on the page they opened. The old address is played by this server with
 * the old Host header; the new one by this server too (the handoff is opened where it was sealed).
 */
function oldAddress(base: string, path: string, cookie: string) {
  const u = new URL(path, base);
  return new Promise<string>((done, fail) => {
    const req = httpRequest(
      { host: u.hostname, port: u.port, path: u.pathname, headers: { host: "spuzl.vercel.app", "sec-fetch-dest": "document", cookie } },
      (res) => {
        res.resume();
        done(String(res.headers.location ?? ""));
      },
    );
    req.on("error", fail);
    req.end();
  });
}

test("a guest at the old address arrives at the new one signed in, on the same page", async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000);
  const nickname = await onboardGuest(page);
  const cookie = (await page.context().cookies())
    .filter((c) => c.name.startsWith("sb-"))
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  expect(cookie).not.toBe("");

  const to = new URL(await oldAddress(baseURL!, "/settings", cookie));
  expect(`${to.origin}${to.pathname}`).toBe("https://spuzl.wisdomska.site/handoff");

  // A browser that has never seen this guest opens the handoff.
  const fresh = await browser.newContext();
  const p = await fresh.newPage();
  await p.goto(`/handoff${to.hash}`);
  await p.waitForURL((u) => u.pathname === "/settings", { timeout: 30_000 });
  // the seal is gone from the address and the history
  expect(new URL(p.url()).hash).toBe("");
  await expect(p.getByText(nickname).first()).toBeVisible({ timeout: 30_000 });
  await fresh.close();
});
