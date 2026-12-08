/**
 * The installed app (owner, 8 Dec 2026: "the game shouldn't start from the create account page"). The server can't
 * see display-mode, so the app says so with a cookie on every launch (`markInstalledApp`). A page that needs a
 * player then sends a signed-out visitor in the app to the sign-in screen (lib/auth/gate.ts), never to the age step.
 */
export const APP_COOKIE = "spuzl-app";

/** Sets the installed-app cookie (a year; renewed on every launch). Call only when `isStandalone()`. */
export function markInstalledApp() {
  try {
    const secure = location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${APP_COOKIE}=1; path=/; max-age=31536000; samesite=lax${secure}`;
  } catch {
    // Cookies blocked: the app still opens on the sign-in screen at launch (proxy, ?source=pwa).
  }
}

/** The sign-in screen ("Ready to play?": guest, Google, email), keeping a deep link to come back to. */
export function signInHref(back?: string | null): string {
  return back ? `/welcome?return=${encodeURIComponent(back)}` : "/welcome";
}
