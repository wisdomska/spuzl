import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Spuz } from "@/components/brand/Spuz";
import { Wordmark } from "@/components/brand/Wordmark";
import { TryIt } from "@/components/landing/TryIt";
import { NoMusic } from "@/components/landing/NoMusic";
import { InstalledRedirect } from "@/components/pwa/InstalledRedirect";
import { Reveal } from "@/components/landing/Reveal";
import { SmoothAnchors } from "@/components/landing/SmoothAnchors";
import { IntroLinks } from "@/components/landing/IntroLinks";
import { PLAY_HREF, SIGN_IN_HREF } from "@/lib/landing-links";
import { JsonLd } from "@/components/seo/JsonLd";
import { aboutCopy as T } from "@/lib/copy/about";
import { landingSeoCopy as S, seoMeta, siteFaq } from "@/lib/copy/seo";
import { publicMetadata } from "@/lib/seo/site";
import { faqPage, gameList, graph, organization, webApplication, website } from "@/lib/seo/jsonld";
import { servedGameSwitch } from "@/lib/game-settings/server";
import { siteFacts } from "@/lib/seo/facts";
import { publicCounts, publicGames, publicGamesInWorld } from "@/lib/seo/games";
import { playerWorlds } from "@/lib/catalog";
import { TopicPills } from "@/components/seo/TopicPills";
import { topicsCopy } from "@/lib/copy/topics";
import { publicTopics } from "@/lib/seo/topics";

/**
 * Served at "/" to visitors (proxy rewrite) and kept at /about, so both name "/" as the canonical address. The search
 * title and description keep the catalogue count (static text); the page itself counts the games that are On.
 */
export const metadata: Metadata = publicMetadata({ path: "/", ...seoMeta.landing });
/**
 * Games page state: the games, worlds and counts on the page follow the games that are On. Rebuilt at most daily, and
 * at once after an admin changes a game's state (lib/seo/revalidate), so the page stays a fast cached file.
 */
// Rebuilt at once when an admin changes a game (lib/seo/revalidate); otherwise once a day, which keeps
// server CPU low (owner request 2026-12-07). Was hourly.

const PRIMARY =
  "press bg-accent text-on-accent flex h-14 items-center justify-center gap-2 rounded-full px-7 text-[17px] font-bold shadow-[0_5px_0_var(--accent-depth)]";
const SECONDARY = "press border-line text-text flex h-14 items-center justify-center rounded-full border-2 px-7 text-[17px] font-bold";
const EYEBROW = "text-accent font-mono text-[13px] font-semibold tracking-[0.18em] uppercase";
const H2 = "font-display text-[32px] leading-[1.05] font-black tracking-[-0.03em] sm:text-[44px]";

/**
 * Public landing page. Signed-out visitors get it at "/" (proxy rewrite), so the homepage names the app, says what
 * it does and links the privacy policy without a login, as Google's OAuth branding review requires.
 */
export default async function Landing() {
  "use cache";
  cacheLife("days");
  const sw = await servedGameSwitch();
  const counts = publicCounts(sw);
  const C = T.counted(counts.games, counts.worlds);
  const facts = siteFacts(sw);
  const faq = siteFaq(counts.games, counts.worlds, counts.names, facts);
  return (
    // R6: same-page links glide (data-smooth-scroll), the hero rises in once, sections reveal on scroll (Reveal).
    <div data-smooth-scroll className="safe-top min-h-dvh overflow-x-clip">
      <JsonLd
        data={graph(
          organization(),
          website(),
          webApplication(facts),
          gameList(S.catalogueTitleFor(counts.games), publicGames(sw)),
          faqPage(faq),
        )}
      />
      <NoMusic />
      <InstalledRedirect />
      <Reveal />
      <SmoothAnchors />
      <IntroLinks />
      {/* Nav */}
      <header className="sticky top-0 z-20 px-4 pt-3">
        <nav className="bg-surface/85 border-line mx-auto flex h-16 max-w-[1160px] items-center justify-between rounded-full border px-4 backdrop-blur-md sm:px-6">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load: a client navigation to "/" renders Home, which sends visitors to the intro */}
          <a href="/" aria-label="SPUZL home" className="flex h-11 items-center">
            <Wordmark size={26} />
          </a>
          <div className="text-muted hidden items-center gap-7 text-[15px] font-semibold md:flex">
            <a href="#how" className="hover:text-text">
              {T.nav.how}
            </a>
            <a href="#worlds" className="hover:text-text">
              {T.nav.worlds}
            </a>
            <a href="#friends" className="hover:text-text">
              {T.nav.friends}
            </a>
          </div>
          <div className="flex items-center gap-2">
            {/* R2-08: Play goes straight to the birth step as a guest, so Google and email sign-in live here (every width). */}
            <Link href={SIGN_IN_HREF} className="text-text flex h-11 items-center px-2 text-[15px] font-semibold sm:px-3">
              {T.nav.signIn}
            </Link>
            <Link
              href={PLAY_HREF}
              className="press bg-accent text-on-accent flex h-11 items-center rounded-full px-5 text-[15px] font-bold"
            >
              {T.nav.play}
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto flex max-w-[1160px] flex-col px-4 sm:px-6">
        {/* Hero */}
        <section className="grid items-center gap-12 pt-10 pb-16 lg:grid-cols-[1.15fr_1fr] lg:pt-16 lg:pb-24">
          <div className="flex flex-col gap-6">
            <p className="hero-in bg-surface-raised text-muted flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold">
              <span className="text-text font-display font-black">{T.name}</span>
              <span aria-hidden>·</span>
              {C.eyebrow}
            </p>
            <h1
              style={{ "--i": 1 } as CSSProperties}
              className="hero-in font-display text-[46px] leading-[0.98] font-black tracking-[-0.045em] text-balance sm:text-[64px] lg:text-[80px]"
            >
              <span className="sr-only">{T.name}: </span>
              {T.headline[0]} {T.headline[1]} <span className="text-accent">{T.headlineAccent}</span>
            </h1>
            <p
              style={{ "--i": 2 } as CSSProperties}
              className="hero-in text-muted max-w-[540px] text-[17px] leading-relaxed sm:text-[18px]"
            >
              {T.lede}
            </p>
            <div style={{ "--i": 3 } as CSSProperties} className="hero-in flex flex-col gap-3 sm:flex-row">
              <Link href={PLAY_HREF} className={PRIMARY}>
                <Icon name="play" size={20} />
                {T.play}
              </Link>
              <Link href={SIGN_IN_HREF} className={SECONDARY}>
                {T.signIn}
              </Link>
            </div>
            <p style={{ "--i": 4 } as CSSProperties} className="hero-in text-muted flex items-center gap-2 text-[14px]">
              <Icon name="lock-simple" size={16} />
              {T.trust}
            </p>
          </div>
          <div style={{ "--i": 2 } as CSSProperties} className="hero-in">
            <TryIt />
          </div>
        </section>

        {/* Stats */}
        <section aria-label="SPUZL in numbers" data-reveal className="border-line grid grid-cols-3 border-y py-8">
          {C.stats.map(([n, label]) => (
            <div key={label} className="flex flex-col items-center gap-1">
              <span className="font-display text-[34px] leading-none font-black tracking-[-0.03em] sm:text-[48px]">{n}</span>
              <span className="text-muted text-[14px] font-semibold">{label}</span>
            </div>
          ))}
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24 py-16 sm:py-24">
          <div data-reveal>
            <p className={EYEBROW}>{T.howEyebrow}</p>
            <h2 className={`${H2} mt-3`}>{T.howTitle}</h2>
          </div>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {T.steps.map(([title, body], i) => (
              <li
                key={title}
                data-reveal
                style={{ "--i": i } as CSSProperties}
                className={`border-t-2 pt-5 ${i === 2 ? "border-accent" : "border-text"}`}
              >
                <span className="text-muted font-mono text-[13px] font-semibold">0{i + 1}</span>
                <p
                  className={`font-display mt-2 text-[34px] leading-none font-black tracking-[-0.04em] sm:text-[40px] ${i === 2 ? "text-accent" : ""}`}
                >
                  {title}
                </p>
                <p className="text-muted mt-3 text-[16px] leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Worlds */}
        <section id="worlds" className="scroll-mt-24 pb-16 sm:pb-24">
          <div data-reveal>
            <p className={EYEBROW}>{T.worldsEyebrow}</p>
            <h2 className={`${H2} mt-3`}>{C.worldsTitle}</h2>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {playerWorlds(sw).map((w, i) => {
              const games = publicGamesInWorld(w.id, sw);
              return (
                <li
                  key={w.id}
                  data-reveal
                  style={{ "--i": i } as CSSProperties}
                  className="bg-surface border-line flex flex-col gap-3 rounded-[24px] border p-5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-11 items-center justify-center rounded-[14px]"
                      style={{ background: w.color, color: "var(--on-accent)" }}
                    >
                      <Icon name={w.icon} size={22} />
                    </span>
                    <div className="flex flex-col">
                      <p className="font-display text-[18px] leading-tight font-black">{w.name}</p>
                      <p className="text-muted text-[13px] font-semibold">
                        {w.tagline} · {T.gamesCount(games.length)}
                      </p>
                    </div>
                  </div>
                  <ul className="flex flex-wrap gap-x-1 text-[14px] leading-relaxed">
                    {games.map((g) => (
                      <li key={g.id}>
                        <Link
                          href={`/games/${g.id}`}
                          className="text-muted hover:text-text inline-flex min-h-11 items-center px-1 underline underline-offset-4"
                        >
                          {g.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
          <Link href="/games" className={`${SECONDARY} mt-8 w-fit gap-2`}>
            {S.catalogueMore}
            <Icon name="arrow-right" size={18} />
          </Link>
          {/* Guides and game lists (lib/seo/topics.ts), only the ones served now */}
          <nav aria-labelledby="guides-title" data-reveal className="mt-10 flex flex-col gap-3">
            <h3 id="guides-title" className="font-display text-[20px] font-black">
              {topicsCopy.footerTitle}
            </h3>
            <TopicPills pages={publicTopics(sw)} />
          </nav>
        </section>

        {/* Friends */}
        <section id="friends" className="scroll-mt-24 pb-16 sm:pb-24">
          <div data-reveal>
            <p className={EYEBROW}>{T.friendsEyebrow}</p>
            <h2 className={`${H2} mt-3`}>{T.friendsTitle}</h2>
          </div>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {T.friends.map(([icon, title, body], i) => (
              <li
                key={title}
                data-reveal
                style={{ "--i": i } as CSSProperties}
                className="bg-surface-raised flex flex-col gap-3 rounded-[24px] p-6"
              >
                <Icon name={icon} size={28} className="text-accent" />
                <p className="font-display text-[22px] font-black">{title}</p>
                <p className="text-muted text-[15px] leading-relaxed">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Sister app: SPIL, as a compact card (mirrors SPIL's own "From the same studio" card for SPUZL) */}
        <section aria-labelledby="spil" data-reveal className="pb-16 sm:pb-24">
          <div className="bg-surface border-line flex flex-col gap-6 rounded-[28px] border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex max-w-[60ch] flex-col gap-2">
              <p className={EYEBROW}>{T.spil.eyebrow}</p>
              <h2 id="spil" className="font-display text-[28px] leading-[1.05] font-black tracking-[-0.02em]">
                {T.spil.title}
              </h2>
              <p className="text-muted text-[16px] leading-relaxed text-pretty">{T.spil.body}</p>
            </div>
            <a
              href={T.spil.url}
              target="_blank"
              rel="noopener"
              className="press border-line hover:border-text flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full border-[1.5px] px-6 text-[16px] font-semibold sm:self-center"
            >
              {T.spil.cta}
              <Icon name="arrow-square-out" size={18} />
              <span className="sr-only">{T.spil.newTab}</span>
            </a>
          </div>
        </section>

        {/* Questions people (and AI answers) ask, answered from facts in the code (lib/copy/seo.ts) */}
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 pb-16 sm:pb-24">
          <div data-reveal>
            <p className={EYEBROW}>{S.faqEyebrow}</p>
            <h2 id="faq-title" className={`${H2} mt-3`}>
              {S.faqTitle}
            </h2>
          </div>
          <FaqAccordion items={faq} className="mt-10" />
        </section>

        {/* Final call to action */}
        <section
          data-reveal
          className="bg-accent text-on-accent relative mb-16 flex flex-col items-center gap-5 overflow-hidden rounded-[36px] px-6 py-12 text-center sm:py-16"
        >
          <Spuz mood="wave" size={120} color="var(--surface)" decorative />
          <h2 className="font-display max-w-[640px] text-[30px] leading-[1.05] font-black tracking-[-0.03em] text-balance sm:text-[44px]">
            {T.ctaTitle}
          </h2>
          <p className="text-[17px] font-medium opacity-80">{T.ctaBody}</p>
          <Link
            href={PLAY_HREF}
            className="press bg-bg text-text flex h-14 items-center gap-2 rounded-full px-8 text-[17px] font-bold shadow-[0_5px_0_var(--depth)]"
          >
            <Icon name="play" size={20} />
            {T.play}
          </Link>
        </section>
      </main>

      <footer className="border-line border-t px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <Wordmark size={22} />
              <a
                href={T.creditUrl}
                target="_blank"
                rel="noopener"
                className="text-muted hover:text-text inline-flex min-h-11 items-center gap-1 text-[14px] font-medium"
              >
                {T.credit}
                <Icon name="arrow-square-out" size={14} />
              </a>
            </div>
            <Link
              href="/guides/made-in-ghana"
              className="text-muted hover:text-text flex min-h-11 w-fit items-center text-[13px] underline-offset-4 hover:underline"
            >
              {T.made}
            </Link>
            {/* Google's OAuth branding review: the home page says what Google sign-in shares and links the policy. */}
            <span className="text-muted text-[13px]">
              {T.googleData}{" "}
              <Link href="/privacy" className="hover:text-text underline underline-offset-4">
                {T.privacy}
              </Link>
            </span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1">
            {[...T.footer, [topicsCopy.indexPath, topicsCopy.nav] as const].map(([href, label]) => (
              <Link key={href} href={href} className="text-muted hover:text-text flex h-11 items-center text-[14px] font-medium">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
