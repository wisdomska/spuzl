import { Suspense } from "react";
import { BottomNav, BottomNavView, DesktopRail, DesktopRailView } from "@/components/shell/BottomNav";
import { LowDataSuggest } from "@/components/shell/LowDataSuggest";
import { OpenSplash } from "@/components/shell/OpenSplash";
import { SeedQueries } from "@/components/shell/SeedQueries";
import TabsLoading from "./loading";

/**
 * Tabbed screens: bottom nav on phones, 88 px rail + content + 360 px side panel on desktop. Live game settings and
 * meta are seeded from the server (SeedQueries) so the first render matches the server's.
 *
 * Cache Components (owner, 7 Dec 2026): the rail, the bar and the opening splash are part of the prerendered page
 * shell, so a link prefetch gets them (and the content loader) without a server render, the same first frame as
 * before. The seeded screen renders per request inside its own boundary, whose fallback is this group's loader. On a
 * screen whose address isn't known at build time the bars wait for it, showing the same bar with no tab lit.
 */
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:pl-[88px]">
      <Suspense fallback={<DesktopRailView pathname="" />}>
        <DesktopRail />
      </Suspense>
      <Suspense fallback={<TabsLoading />}>
        <SeedQueries>{children}</SeedQueries>
      </Suspense>
      <Suspense fallback={<BottomNavView pathname="" />}>
        <BottomNav />
      </Suspense>
      <Suspense fallback={null}>
        <SeedQueries>
          <LowDataSuggest />
        </SeedQueries>
      </Suspense>
      <OpenSplash />
    </div>
  );
}
