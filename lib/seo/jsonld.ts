/**
 * Schema.org structured data (JSON-LD) for search engines and AI answers. Plain objects, so tests can parse and
 * check them; `jsonLdScript` serialises one for a <script type="application/ld+json"> tag with "<" escaped (the
 * XSS guard the Next.js JSON-LD guide asks for).
 */
import { GAME_COUNT, WORLD_BY_ID, type GameMeta } from "@/lib/catalog";
import { WORLD_GENRES, featuresFor, qaText, type QA } from "@/lib/copy/seo";
import { siteFacts, type SiteFacts } from "./facts";
import { siteCopy } from "@/lib/copy/site";
import { aboutCopy } from "@/lib/copy/about";
import { SITE_URL, absoluteUrl } from "./site";
import type { GameFacts } from "./games";

type Thing = Record<string, unknown>;
const CONTEXT = "https://schema.org";

const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;
const MAKER_ID = `${SITE_URL}/#maker`;

/**
 * Other names people search for (owner, 20 Nov 2026: "Spuzl still isn't identifiable when I search"): Google reads
 * `alternateName` for the site name it shows, and a search for "spuzl" should land here, not on look-alikes.
 */
export const ALT_NAMES = ["Spuzl", "SPUZL games", "Spuzl puzzle games"] as const;

/** The maker: Senya, credited on every page and linked to their own site (owner, 9 Nov). */
export const maker = (): Thing => ({ "@type": "Person", "@id": MAKER_ID, name: "Senya", url: aboutCopy.creditUrl });
const MAKER_REF = { "@type": "Person", "@id": MAKER_ID, name: "Senya", url: aboutCopy.creditUrl };

/** The publisher: SPUZL itself, with its app icon as the logo. */
export const organization = (): Thing => ({
  "@type": "Organization",
  "@id": ORG_ID,
  name: "SPUZL",
  alternateName: [...ALT_NAMES],
  url: absoluteUrl("/"),
  logo: { "@type": "ImageObject", url: absoluteUrl("/icon.png"), width: 192, height: 192 },
  // The maker's site and its SPUZL case study (both on wisdomska.site, the parent of SPUZL's own address).
  sameAs: [aboutCopy.creditUrl, `${aboutCopy.creditUrl}/work/spuzl`],
  founder: MAKER_REF,
  // Designed and developed in Ghana (aboutCopy.made, the about page and llms.txt). Played everywhere, so no areaServed.
  foundingLocation: { "@type": "Place", name: "Ghana", address: { "@type": "PostalAddress", addressCountry: "GH" } },
});

export const website = (): Thing => ({
  "@type": "WebSite",
  "@id": SITE_ID,
  name: "SPUZL",
  alternateName: [...ALT_NAMES],
  url: absoluteUrl("/"),
  description: siteCopy.description,
  inLanguage: "en",
  publisher: { "@id": ORG_ID },
});

const FREE_OFFER = { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" };

/** The app: a free browser game app that runs anywhere. */
export const webApplication = (facts: SiteFacts = siteFacts()): Thing => ({
  "@type": "WebApplication",
  "@id": `${SITE_URL}/#app`,
  name: "SPUZL",
  url: absoluteUrl("/"),
  description: `${siteCopy.description} ${GAME_COUNT} free games in your browser.`,
  applicationCategory: "GameApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires a modern web browser with JavaScript.",
  inLanguage: "en",
  isAccessibleForFree: true,
  offers: FREE_OFFER,
  featureList: featuresFor(facts),
  accessibilityFeature: ["keyboardNavigation", "colorPatterns", "reducedMotion", "screenReaderLabels"],
  publisher: { "@id": ORG_ID },
  creator: MAKER_REF,
  author: MAKER_REF,
});

/** One game page: a free web browser game. */
export function videoGame(f: GameFacts): Thing {
  const g: GameMeta = f.game;
  const url = absoluteUrl(`/games/${g.id}`);
  return {
    "@type": "VideoGame",
    "@id": `${url}#game`,
    name: g.name,
    description: f.definition,
    url,
    image: absoluteUrl(`/games/${g.id}/opengraph-image`),
    genre: WORLD_GENRES[g.world],
    gamePlatform: "Web browser",
    applicationCategory: "Game",
    operatingSystem: "Any",
    playMode: f.maxPlayers ? ["SinglePlayer", "MultiPlayer"] : "SinglePlayer",
    // Party races hold up to PARTY_MAX players, a Duel two, a board game its seats (Ludo 4): GameFacts.maxPlayers.
    ...(f.maxPlayers ? { numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: f.maxPlayers } } : {}),
    inLanguage: "en",
    isAccessibleForFree: true,
    offers: { ...FREE_OFFER, url },
    isPartOf: { "@type": "WebSite", "@id": SITE_ID, name: "SPUZL" },
    about: WORLD_BY_ID[g.world].name,
    publisher: { "@type": "Organization", "@id": ORG_ID, name: "SPUZL", url: absoluteUrl("/") },
    creator: MAKER_REF,
    author: MAKER_REF,
  };
}

/** Breadcrumbs from [name, path] pairs, first to last. */
export const breadcrumbs = (items: readonly (readonly [string, string])[]): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) })),
});

export const faqPage = (qas: readonly QA[]): Thing => ({
  "@type": "FAQPage",
  mainEntity: qas.map((qa) => ({ "@type": "Question", name: qa.q, acceptedAnswer: { "@type": "Answer", text: qaText(qa) } })),
});

/** A list of game pages (the /games catalogue and world pages). */
export const gameList = (name: string, games: readonly GameMeta[]): Thing => ({
  "@type": "ItemList",
  name,
  numberOfItems: games.length,
  itemListElement: games.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: absoluteUrl(`/games/${g.id}`) })),
});

/** A guide or list page (/guides/<slug>, /topics/<slug>): an Article for guides, a CollectionPage for lists. */
export function topicPageNode(p: {
  path: string;
  kind: "topic" | "guide";
  title: string;
  h1: string;
  description: string;
  about?: GameMeta;
}): Thing {
  const url = absoluteUrl(p.path);
  const about = p.about
    ? { about: { "@type": "VideoGame", "@id": `${absoluteUrl(`/games/${p.about.id}`)}#game`, name: p.about.name } }
    : {};
  const base = {
    "@id": `${url}#page`,
    url,
    name: p.title,
    description: p.description,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", "@id": SITE_ID, name: "SPUZL" },
    publisher: { "@type": "Organization", "@id": ORG_ID, name: "SPUZL", url: absoluteUrl("/") },
    ...about,
  };
  return p.kind === "guide"
    ? { "@type": "Article", ...base, headline: p.h1, author: MAKER_REF, image: absoluteUrl("/opengraph-image") }
    : { "@type": "CollectionPage", ...base };
}

/** Numbered steps (the oware guide): HowTo with one HowToStep per [name, text]. */
export const howTo = (name: string, steps: readonly (readonly [string, string])[], description?: string): Thing => ({
  "@type": "HowTo",
  name,
  ...(description ? { description } : {}),
  step: steps.map(([n, text], i) => ({ "@type": "HowToStep", position: i + 1, name: n, text })),
});

/** A list of pages by [name, path] (the /guides index). */
export const pageList = (name: string, pages: readonly (readonly [string, string])[]): Thing => ({
  "@type": "ItemList",
  name,
  numberOfItems: pages.length,
  itemListElement: pages.map(([n, path], i) => ({ "@type": "ListItem", position: i + 1, name: n, url: absoluteUrl(path) })),
});

/** One JSON-LD document holding several nodes. */
export const graph = (...nodes: Thing[]): Thing => ({ "@context": CONTEXT, "@graph": nodes });

/** Safe text for a JSON-LD <script>: "<" can never close the tag early. */
export const jsonLdScript = (data: Thing) => JSON.stringify(data).replace(/</g, "\\u003c");
