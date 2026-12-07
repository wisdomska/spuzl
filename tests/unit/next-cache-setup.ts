import { vi } from "vitest";

/**
 * Unit tests call pages and helpers directly, outside Next.js, where `"use cache"` is a plain string and the cache
 * functions refuse to run without the `cacheComponents` config. They only describe caching, so here they do nothing;
 * the real caching is covered by the production build and the E2E suites.
 */
vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/cache")>()),
  cacheLife: () => {},
  cacheTag: () => {},
}));
