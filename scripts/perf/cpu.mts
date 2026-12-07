/**
 * Server CPU per request (owner, 7 Dec 2026: "optimize every single aspect so we don't go through this again", after
 * the free Vercel plan's 4 CPU hours ran out). Measures a running production server (`next start`) on this machine:
 * reads the server process's CPU time before and after N requests to each route, as a signed-out visitor and as a
 * signed-in guest, and prints milliseconds of CPU per request. The guest is deleted at the end.
 *
 *   set -a; . ./.env.local; set +a; API_BASE=http://localhost:3200 npx tsx scripts/perf/cpu.mts [rounds]
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.API_BASE ?? "http://localhost:3200";
const N = Number(process.argv[2] ?? 30);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const pid = execSync("pgrep -f next-server | head -1").toString().trim();
const ticks = Number(execSync("getconf CLK_TCK").toString().trim());
const cpuMs = () => {
  const f = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" ");
  return ((+f[11] + +f[12]) * 1000) / ticks;
};

const sb = createClient(url, anon, { auth: { persistSession: false } });
const { data, error } = await sb.auth.signInAnonymously();
if (error) throw error;
const token = data.session!.access_token;
const userId = data.user!.id;
const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}`;
const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
await fetch(`${BASE}/api/v1/profile`, {
  method: "POST",
  headers,
  body: JSON.stringify({ nickname: `cpu${Math.floor(Math.random() * 1e6)}`, birthYear: 1995, birthMonth: 5, color: "#2FD3E0" }),
});

type Req = () => Promise<Response>;
const page =
  (p: string, signedIn = true): Req =>
  () =>
    fetch(BASE + p, { headers: { ...(signedIn ? { cookie } : {}), "sec-fetch-dest": "document" } });
const api =
  (p: string, body?: unknown): Req =>
  () =>
    fetch(BASE + p, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined });

const routes: [string, Req, number?][] = [
  ["visitor: landing /", page("/", false)],
  ["visitor: /games", page("/games", false)],
  ["visitor: /games/crownfall", page("/games/crownfall", false)],
  ["page: Home", page("/")],
  ["page: All games (/library)", page("/library")],
  ["page: play Crownfall", page("/play/crownfall?mode=free")],
  ["page: Settings", page("/settings")],
  ["page: Friends", page("/friends")],
  ["page: Leagues", page("/leagues")],
  ["page: Me", page("/me")],
  ["api: GET /me", api("/api/v1/me")],
  ["api: GET /today", api("/api/v1/today")],
  ["api: GET /friends", api("/api/v1/friends")],
  ["api: GET /feed", api("/api/v1/feed")],
  ["api: GET /quests", api("/api/v1/quests")],
  ["api: GET /settings", api("/api/v1/settings")],
  ["api: POST attempts (free)", api("/api/v1/attempts", { game: "crownfall", mode: "free" }), 10],
];

console.log(`CPU per request on ${BASE}, ${N} rounds (pid ${pid})`);
for (const [label, f, n = N] of routes) {
  for (let i = 0; i < 3; i++) await (await f()).arrayBuffer();
  const a = cpuMs();
  let status = 0;
  for (let i = 0; i < n; i++) {
    const r = await f();
    status = r.status;
    await r.arrayBuffer();
  }
  console.log(`${label.padEnd(32)} ${String(status).padEnd(4)} ${((cpuMs() - a) / n).toFixed(1).padStart(6)} ms`);
}

await fetch(`${url}/auth/v1/admin/users/${userId}`, { method: "DELETE", headers: { apikey: service, authorization: `Bearer ${service}` } });
