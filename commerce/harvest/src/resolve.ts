/**
 * Shop to organization sheet. The input is a shop's homepage address. The
 * shop's own redirects for `/` give the origin ("Entry point" in
 * core/spec/discovery.md); the three carriers are tried in the spec's
 * order, `/.well-known/pagefront`, the `Pagefront:` line of `/robots.txt`,
 * the `_pagefront.<host>` TXT record, and the one that answered is
 * recorded. The root the carrier names is fetched, confirmed to be a
 * Commerce Organization Sheet that passes Layer 1 for the release it
 * declares, and its `pagefront:catalogFeed` entries are read. No URL is
 * ever built from a pattern.
 */
import { validateAndLint, detectSheetType } from "@pagefront/lint-commerce";
import { get, jsonOf, pathOf, robotsFor, ACCEPT_SHEET, type Robots } from "./http.js";
import { isPagefrontFile } from "./validate.js";
import type { Carrier, FeedEntry, FetchLike, ResolveTxt, ShopOutcome } from "./types.js";

export interface Resolved {
  shop: string;
  origin: string | null;
  carrier: Carrier | null;
  entryPointStatus: number | null;
  organizationSheetUrl: string | null;
  organizationId: string | null;
  organizationRelease: string | null;
  /** The address the entry point listed for the organization sheet, before any redirect: the one a Feed's provider names ("Linking contract" in feed.md). */
  organizationSheetUrlListed: string | null;
  entries: FeedEntry[];
  outcome: ShopOutcome;
  error: string | null;
  /** Observations worth the report that change no outcome. */
  notes: string[];
  /** The robots of the shop's origin, for the feed fetches that follow. */
  robots: Robots | null;
}

export interface ResolveContext {
  fetch: FetchLike;
  resolveTxt: ResolveTxt;
}

/** A shop line as typed: a bare host gets `https://`. */
export function normalizeShop(line: string): string {
  const trimmed = line.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function failed(shop: string, outcome: ShopOutcome, error: string, partial: Partial<Resolved> = {}): Resolved {
  return {
    shop,
    origin: null,
    carrier: null,
    entryPointStatus: null,
    organizationSheetUrl: null,
    organizationId: null,
    organizationRelease: null,
    organizationSheetUrlListed: null,
    entries: [],
    outcome,
    error,
    notes: [],
    robots: null,
    ...partial,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The well-formed feed entries of a `pagefront:catalogFeed` or `pagefront:availableFeeds` value; a malformed entry is skipped and named. */
export function feedEntriesOf(value: unknown, notes: string[], where: string): FeedEntry[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    notes.push(`${where} is no array`);
    return [];
  }
  const entries: FeedEntry[] = [];
  value.forEach((entry, i) => {
    const market = isObj(entry) ? entry["pagefront:market"] : undefined;
    if (
      isObj(entry) &&
      typeof entry.url === "string" &&
      typeof entry.inLanguage === "string" &&
      isObj(market) &&
      typeof market.addressCountry === "string" &&
      typeof market.priceCurrency === "string"
    ) {
      const e: FeedEntry = { url: entry.url, inLanguage: entry.inLanguage, market: { addressCountry: market.addressCountry, priceCurrency: market.priceCurrency } };
      if (typeof entry.numberOfItems === "number") e.numberOfItems = entry.numberOfItems;
      entries.push(e);
    } else notes.push(`${where}[${i}] is malformed and was skipped`);
  });
  return entries;
}

export async function resolveShop(shopLine: string, ctx: ResolveContext): Promise<Resolved> {
  const shop = normalizeShop(shopLine);
  const notes: string[] = [];

  // The origin: the host reached after the shop's own redirects for `/`.
  let origin: string;
  try {
    const home = await get(ctx.fetch, new URL("/", shop).toString());
    origin = new URL(home.url).origin;
    if (home.response.status >= 400) notes.push(`homepage answered ${home.response.status}`);
  } catch (e) {
    return failed(shop, "unreachable", `homepage: ${(e as Error).message}`);
  }
  const robots = await robotsFor(ctx.fetch, origin);

  if (robots.unreachable) {
    return failed(shop, "robots_disallowed", "robots.txt could not be read (a server or network error), which forbids every path", { origin, notes, robots });
  }

  // The carriers, in the spec's order. A carrier that names a root is
  // tried; a root that robots.txt disallows is undeclared, a root that turns
  // out to be no Pagefront file has failed, and either is noted and the next
  // carrier is tried. The well-known resource and the robots line
  // resolve on the origin that serves them; DNS alone may point elsewhere.
  type Candidate = { carrier: Carrier; status: number | null; url: string; doc?: unknown };
  const candidates: Candidate[] = [];
  try {
    const wk = await get(ctx.fetch, `${origin}/.well-known/pagefront`, { accept: ACCEPT_SHEET, noFollow: true });
    const status = wk.response.status;
    const location = wk.response.headers.get("location");
    if (status >= 300 && status < 400 && location !== null) {
      const target = new URL(location, wk.url).toString();
      if (new URL(target).origin !== origin) notes.push(`/.well-known/pagefront points off the origin, to ${target}; the carrier is ignored`);
      else {
        candidates.push({ carrier: "well-known", status, url: target });
        if (status !== 303) notes.push(`/.well-known/pagefront answered ${status}; the spec recommends 303`);
      }
    } else if (status === 200) {
      const doc = await jsonOf(wk.response);
      if (isPagefrontFile(doc)) {
        candidates.push({ carrier: "well-known", status, url: wk.url, doc });
        notes.push("/.well-known/pagefront serves the root sheet directly");
      }
    }
  } catch (e) {
    notes.push(`/.well-known/pagefront: ${(e as Error).message}`);
  }
  if (robots.pagefront !== null) {
    try {
      const target = new URL(robots.pagefront, origin).toString();
      if (new URL(target).origin !== origin) notes.push(`the robots.txt Pagefront line points off the origin, to ${target}; the carrier is ignored`);
      else candidates.push({ carrier: "robots", status: robots.status, url: target });
    } catch {
      notes.push(`robots.txt Pagefront line is no URL: ${robots.pagefront}`);
    }
  }
  try {
    const host = new URL(origin).host;
    const records = await ctx.resolveTxt(`_pagefront.${host}`);
    const value = records.map((chunks) => chunks.join("")).find((v) => /^https:\/\//i.test(v));
    if (value !== undefined) candidates.push({ carrier: "dns", status: null, url: value });
  } catch {
    // No record: the carrier is absent.
  }
  if (candidates.length === 0) {
    return failed(shop, "no_entry_point", "no carrier names a root sheet", { origin, notes, robots });
  }

  // The root sheet: the first candidate that is a Pagefront file.
  let carrier: Carrier | null = null;
  let entryPointStatus: number | null = null;
  let sheetUrl: string | null = null;
  let listedUrl: string | null = null;
  let rootDoc: unknown = undefined;
  let lastFailure: Resolved | null = null;
  for (const candidate of candidates) {
    const partial = { origin, carrier: candidate.carrier, entryPointStatus: candidate.status, organizationSheetUrl: candidate.url, notes, robots };
    const rootRobots = new URL(candidate.url).origin === origin ? robots : await robotsFor(ctx.fetch, new URL(candidate.url).origin);
    if (!rootRobots.allows(pathOf(candidate.url))) {
      const reason = `robots.txt on ${new URL(candidate.url).origin} disallows ${pathOf(candidate.url)}`;
      lastFailure = failed(shop, "robots_disallowed", reason, partial);
      notes.push(`${candidate.carrier}: ${reason}`);
      continue;
    }
    let doc = candidate.doc;
    let url = candidate.url;
    if (doc === undefined) {
      try {
        const got = await get(ctx.fetch, candidate.url, { accept: ACCEPT_SHEET });
        url = got.url;
        if (got.response.status !== 200) {
          lastFailure = failed(shop, "unreachable", `root sheet answered ${got.response.status}`, { ...partial, organizationSheetUrl: url });
          notes.push(`${candidate.carrier}: ${candidate.url} answered ${got.response.status}`);
          continue;
        }
        doc = await jsonOf(got.response);
      } catch (e) {
        lastFailure = failed(shop, "unreachable", `root sheet: ${(e as Error).message}`, partial);
        notes.push(`${candidate.carrier}: ${candidate.url}: ${(e as Error).message}`);
        continue;
      }
    }
    if (!isPagefrontFile(doc)) {
      lastFailure = failed(shop, "organization_invalid", "the root is no Pagefront file", { ...partial, organizationSheetUrl: url });
      notes.push(`${candidate.carrier}: ${url} is no Pagefront file`);
      continue;
    }
    carrier = candidate.carrier;
    entryPointStatus = candidate.status;
    sheetUrl = url;
    listedUrl = candidate.url;
    rootDoc = doc;
    break;
  }
  if (rootDoc === undefined || sheetUrl === null) return lastFailure as Resolved;
  if (!isPagefrontFile(rootDoc)) return lastFailure as Resolved;
  const type = detectSheetType(rootDoc as Parameters<typeof detectSheetType>[0]);
  if (type !== "organization") {
    return failed(shop, "organization_invalid", `the root is a ${type} document`, { origin, carrier, entryPointStatus, organizationSheetUrl: sheetUrl, notes, robots });
  }
  const result = validateAndLint(rootDoc);
  const release = typeof rootDoc.release === "string" ? rootDoc.release : null;
  if (result.layer === 1) {
    const reasons = result.schemaErrors.map((e) => `${e.instancePath === "" ? "(root)" : e.instancePath}: ${e.message}`).join("; ");
    return failed(shop, "organization_invalid", `Layer 1: ${reasons}`, { origin, carrier, entryPointStatus, organizationSheetUrl: sheetUrl, organizationRelease: release, notes, robots });
  }
  const data = rootDoc.data as Record<string, unknown>;
  const organizationId = typeof data["@id"] === "string" ? data["@id"] : null;
  const entries = feedEntriesOf(data["pagefront:catalogFeed"], notes, "pagefront:catalogFeed");
  return {
    shop,
    origin,
    carrier,
    entryPointStatus,
    organizationSheetUrl: sheetUrl,
    organizationId,
    organizationRelease: release,
    organizationSheetUrlListed: listedUrl,
    entries,
    outcome: entries.length === 0 ? "no_feed" : "harvested",
    error: null,
    notes,
    robots,
  };
}
