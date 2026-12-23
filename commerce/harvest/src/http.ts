/**
 * The one way the harvester touches the web: a GET, with the harvester's
 * User-Agent, redirects followed by hand so that the address a resource
 * finally answered from is known, and robots.txt read before any sheet or
 * feed path is fetched. Nothing here sends another method.
 */
import { USER_AGENT } from "./version.js";
import type { FetchLike } from "./types.js";

/** The Fetch Standard's redirect limit. */
const MAX_REDIRECTS = 20;
/** The statuses whose Location is followed. */
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export const ACCEPT_ANY = "*/*";
export const ACCEPT_SHEET = "application/pagefront+json, application/json;q=0.9, */*;q=0.1";

export interface Hop {
  url: string;
  status: number;
}

export interface Got {
  /** The last response: the one that was no redirect, or the last redirect when the limit was hit. */
  response: Response;
  /** The address the last response came from. */
  url: string;
  hops: Hop[];
}

export interface GetOptions {
  accept?: string;
  /** Conditional headers, sent as given. */
  conditional?: { ifNoneMatch?: string | null; ifModifiedSince?: string | null };
  /** Stop at the first redirect and return it, for carriers whose redirect is the answer. */
  noFollow?: boolean;
}

/** GET `url`, following redirects by hand. Throws on a network error only. */
export async function get(fetch: FetchLike, url: string, options: GetOptions = {}): Promise<Got> {
  const headers: Record<string, string> = { "user-agent": USER_AGENT, accept: options.accept ?? ACCEPT_ANY };
  if (options.conditional?.ifNoneMatch) headers["if-none-match"] = options.conditional.ifNoneMatch;
  if (options.conditional?.ifModifiedSince) headers["if-modified-since"] = options.conditional.ifModifiedSince;
  const hops: Hop[] = [];
  let current = url;
  for (;;) {
    const response = await fetch(current, { headers, redirect: "manual" });
    hops.push({ url: current, status: response.status });
    const location = response.headers.get("location");
    const isRedirect = REDIRECT_STATUSES.has(response.status) && location !== null;
    if (!isRedirect || options.noFollow || hops.length > MAX_REDIRECTS) return { response, url: current, hops };
    current = new URL(location, current).toString();
  }
}

/** Parse a response body as JSON; null when it is not JSON. */
export async function jsonOf(response: Response): Promise<unknown | null> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// robots.txt (RFC 9309), read once per origin
// ---------------------------------------------------------------------------

interface Group {
  agents: string[];
  rules: { allow: boolean; path: string }[];
}

export interface Robots {
  /** The value of the first `Pagefront:` line, the entry-point carrier of core/spec/discovery.md; null when none. */
  pagefront: string | null;
  /** Whether `path` may be fetched by a Pagefront consumer: the `pagefront` group when one exists, else `*`, longest match wins ("robots.txt" in core/spec/discovery.md). */
  allows(path: string): boolean;
  /** The HTTP status the robots.txt request answered; null when the request failed. */
  status: number | null;
  /** True when robots.txt could not be read because of a server or network error: RFC 9309 then forbids every path. */
  unreachable: boolean;
}

/** The product token every Pagefront consumer reads robots.txt under ("robots.txt" in core/spec/discovery.md). */
const PRODUCT_TOKEN = "pagefront";

export function parseRobots(text: string, status: number | null, unreachable = false): Robots {
  const groups: Group[] = [];
  let pagefront: string | null = null;
  let open: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (line === "") continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === "pagefront") {
      if (pagefront === null && value !== "") pagefront = value;
      continue;
    }
    if (key === "user-agent") {
      if (!lastWasAgent || open === null) {
        open = { agents: [], rules: [] };
        groups.push(open);
      }
      open.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if ((key === "allow" || key === "disallow") && open !== null) open.rules.push({ allow: key === "allow", path: value });
  }
  const mine = groups.filter((g) => g.agents.some((a) => a === PRODUCT_TOKEN || a.startsWith(`${PRODUCT_TOKEN}/`)));
  const any = groups.filter((g) => g.agents.includes("*"));
  const rules = (mine.length > 0 ? mine : any).flatMap((g) => g.rules);
  return {
    pagefront,
    status,
    unreachable,
    allows(path: string): boolean {
      if (unreachable) return false;
      let best: { allow: boolean; length: number } | null = null;
      for (const rule of rules) {
        if (rule.path === "") continue;
        if (!matchesRule(path, rule.path)) continue;
        if (best === null || rule.path.length > best.length || (rule.path.length === best.length && rule.allow && !best.allow)) {
          best = { allow: rule.allow, length: rule.path.length };
        }
      }
      return best === null ? true : best.allow;
    },
  };
}

/** RFC 9309 path matching: `*` matches any run of characters, a trailing `$` anchors the end. */
function matchesRule(path: string, pattern: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const parts = body.split("*").map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`^${parts.join(".*")}${anchored ? "$" : ""}`);
  return re.test(path);
}

/**
 * Fetch and parse `${origin}/robots.txt`. A robots.txt that is absent (a
 * 4xx) forbids nothing; one that cannot be read because of a server error
 * (5xx) or a network failure forbids everything, as RFC 9309 says.
 */
export async function robotsFor(fetch: FetchLike, origin: string): Promise<Robots> {
  try {
    const got = await get(fetch, `${origin}/robots.txt`, { accept: "text/plain, */*;q=0.1" });
    if (got.response.status >= 500) return parseRobots("", got.response.status, true);
    if (got.response.status !== 200) return parseRobots("", got.response.status);
    return parseRobots(await got.response.text(), got.response.status);
  } catch {
    return parseRobots("", null, true);
  }
}

/** The path, with its query, of an absolute URL, as robots rules see it. */
export function pathOf(url: string): string {
  const u = new URL(url);
  return `${u.pathname}${u.search}`;
}
