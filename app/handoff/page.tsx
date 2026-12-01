import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo/site";
import { Handoff } from "./Handoff";

export const metadata: Metadata = { title: "Moving to the new SPUZL", robots: NOINDEX };

/** /handoff: arriving from SPUZL's old address with a session to carry over (lib/auth/move.ts). */
export default function HandoffPage() {
  return <Handoff />;
}
