"use client";

import { useEffect } from "react";
import { Wordmark } from "@/components/brand/Wordmark";

/**
 * Takes the sealed session after the # (lib/auth/move.ts) out of the address bar and the history at once, hands it to
 * the server, which sets the session cookies on this address, then opens the page the player was going to. Anything
 * wrong (no seal, too old) just opens that page, or Home, signed out.
 */
export function Handoff() {
  useEffect(() => {
    const sealed = window.location.hash.slice(1);
    window.history.replaceState(null, "", "/handoff");
    const go = (next: string) => window.location.replace(next);
    if (!sealed) return go("/");
    fetch("/api/v1/handoff", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sealed }) })
      .then((r) => r.json() as Promise<{ next?: string }>)
      .then((d) => go(typeof d.next === "string" && d.next.startsWith("/") && !d.next.startsWith("//") ? d.next : "/"))
      .catch(() => go("/"));
  }, []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <Wordmark size={32} />
      <p className="text-muted text-[15px]" role="status">
        SPUZL has a new home: spuzl.wisdomska.site. Bringing your account over…
      </p>
    </main>
  );
}
