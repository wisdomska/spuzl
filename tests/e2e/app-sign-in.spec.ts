import { expect, test, type Page } from "@playwright/test";

/**
 * Owner, 8 Dec 2026: "On the installed PWA version, the game shouldn't start from the create account page (selecting
 * an age). I already have an account but I'm being forced to create one." Signed out, the installed app and a
 * returning player (a session that ended) open on the sign-in screen ("Ready to play?": guest, Google, email), never
 * on the age step, and still come back where they were going (lib/auth/gate.ts, proxy.ts, lib/pwa/app-cookie.ts).
 */

const signInScreen = async (page: Page) => {
  await expect(page.getByRole("button", { name: "Sign in with email" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /When were you born\?/ })).toHaveCount(0);
};
const base = () => process.env.PW_BASE_URL ?? "http://localhost:3000";

test("the installed app, signed out, opens on sign-in, not the website or the age step", async ({ page }) => {
  await page.goto("/?source=pwa");
  await page.waitForURL((u) => u.pathname === "/welcome", { timeout: 20_000 });
  await signInScreen(page);
});

test("a returning player whose session ended gets sign-in, and comes back to the game after", async ({ page, context }) => {
  // What an ended session leaves behind: the session cookie, no longer valid.
  await context.addCookies([{ name: "sb-127-auth-token", value: "base64-ended", url: base() }]);
  await page.goto("/");
  await page.waitForURL((u) => u.pathname === "/welcome");
  await signInScreen(page);

  await page.goto("/play/sixer?mode=free");
  await page.waitForURL((u) => u.pathname === "/welcome" && u.searchParams.get("return") === "game:sixer");
  await signInScreen(page);
});

test("in the installed app, a deep link with no session opens sign-in with the way back kept", async ({ page, context }) => {
  await context.addCookies([{ name: "spuzl-app", value: "1", url: base() }]);
  await page.goto("/daily");
  await page.waitForURL((u) => u.pathname === "/welcome" && u.searchParams.get("return") === "daily");
  await signInScreen(page);
  await page.screenshot({ path: "docs/qa/screens/r4/app-sign-in-375.png" });
});

test("the app marks itself installed on launch (the server can't see display-mode)", async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
  await page.goto("/welcome");
  await expect.poll(async () => (await context.cookies()).find((c) => c.name === "spuzl-app")?.value).toBe("1");
});
