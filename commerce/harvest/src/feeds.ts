/**
 * The Feeds of one shop: every `pagefront:catalogFeed` entry of its
 * organization sheet, and for each the split files its
 * `pagefront:availableFeeds` lists for the same market and language. One
 * request at a time; a conditional GET whenever the last fetch gave an
 * ETag or a Last-Modified; no fetch of a file before its last `expires_at`
 * unless forced; robots.txt honoured on every path. A Feed whose
 * `license` is outside the recognized set of "License" in feed.md is read
 * and produces no row: the dataset is redistributable row by row, so a
 * row's Feed has to permit it.
 */
import { createHash } from "node:crypto";
import { get, jsonOf, pathOf, robotsFor, ACCEPT_SHEET, type Robots } from "./http.js";
import { isRecognizedFeedLicense } from "@pagefront/lint-commerce";
import { verdictFor } from "./validate.js";
import { flattenElement } from "./flatten.js";
import { feedEntriesOf, type Resolved } from "./resolve.js";
import { emptyFeedState } from "./state.js";
import { isAfter } from "./time.js";
import type { FeedEntry, FeedOutcome, FeedRow, FeedState, FetchLike, Market, OfferRow, ShopState } from "./types.js";

export interface FeedFile {
  /** The `feeds` row the run writes for the file: this run's fetch, or the cached row of the fetch that last read it. */
  row: FeedRow;
  /** What this run did to the file. */
  check: FeedOutcome;
  /** The offers the file carries: read now, or cached from the fetch that last read it. */
  offers: OfferRow[];
  /** The element ids the file carries: fetched now, or from state on 304 and on a fresh skip. */
  elementIds: string[] | null;
  /** True when the file's content is known as of this run: fetched, or answered 304 (the same content, by the server's word). */
  read: boolean;
  /** The file's completeness, market, language, dates and lint result as known: fetched now, or from state. */
  coverage: string | null;
  market: Market | null;
  inLanguage: string | null;
  dateModified: string | null;
  generatedAt: string | null;
  lintVerdict: FeedState["lintVerdict"];
  /** The rule ids that fired, sorted, space-separated; null when none or unknown. */
  lintRules: string | null;
  /** The elements that got no row this fetch, by reason ("Element" in feed.md); empty when the file was not read. */
  dropped: Record<string, number>;
  /** True when this run read the file (200 or 304) and its `expires_at` did not move past the one on file: the publisher rebuilt nothing. */
  expiresAtNotAdvanced: boolean;
}

/**
 * The elements of a `dataFeedElement` value, by "Element" in feed.md: an
 * entry without a string `@id` is no element and gets no row; the same
 * `@id` twice is an error, the first entry stands and the repeat gets no
 * row. Returns the elements kept and the count dropped by reason.
 */
export function partitionElements(value: unknown): { kept: Record<string, unknown>[]; dropped: Record<string, number> } {
  const kept: Record<string, unknown>[] = [];
  const dropped: Record<string, number> = {};
  if (!Array.isArray(value)) return { kept, dropped };
  const seen = new Set<string>();
  const count = (k: string): void => {
    dropped[k] = (dropped[k] ?? 0) + 1;
  };
  for (const entry of value) {
    const id = typeof entry === "object" && entry !== null && !Array.isArray(entry) ? (entry as Record<string, unknown>)["@id"] : undefined;
    if (typeof id !== "string" || id.trim() === "") {
      count("no_id");
      continue;
    }
    if (seen.has(id)) {
      count("duplicate_id");
      continue;
    }
    seen.add(id);
    kept.push(entry as Record<string, unknown>);
  }
  return { kept, dropped };
}

/** One `pagefront:catalogFeed` entry with every file of its split set. */
export interface FeedSet {
  entry: FeedEntry;
  files: FeedFile[];
}

export interface FeedContext {
  fetch: FetchLike;
  runId: string;
  now: string;
  force: boolean;
  pauseMs: number;
  /** Robots per origin, the shop's own first; others are fetched once as met. */
  robots: Map<string, Robots>;
}

export function feedFetchId(runId: string, shop: string, feedUrl: string): string {
  return createHash("sha256").update(`${runId}\n${shop}\n${feedUrl}`).digest("hex").slice(0, 16);
}

const sameMarket = (a: Market, b: Market): boolean => a.addressCountry === b.addressCountry && a.priceCurrency === b.priceCurrency;

function baseRow(ctx: FeedContext, shop: string, url: string, listedIn: string): FeedRow {
  return {
    feed_fetch_id: feedFetchId(ctx.runId, shop, url),
    run_id: ctx.runId,
    shop,
    feed_url: url,
    listed_in: listedIn,
    outcome: "failed",
    http_status: null,
    etag: null,
    last_modified: null,
    harvested_at: ctx.now,
    release: null,
    generated_at: null,
    expires_at: null,
    date_modified: null,
    in_language: null,
    market_country: null,
    market_currency: null,
    coverage: null,
    license: null,
    number_of_items: null,
    lint_verdict: null,
    lint_errors: null,
    lint_warnings: null,
    lint_rules: null,
    notes: null,
  };
}

function fromState(row: FeedRow, s: FeedState): void {
  row.etag = s.etag;
  row.last_modified = s.lastModified;
  row.generated_at = s.generatedAt;
  row.expires_at = s.expiresAt;
  row.date_modified = s.dateModified;
  row.in_language = s.inLanguage;
  row.market_country = s.market?.addressCountry ?? null;
  row.market_currency = s.market?.priceCurrency ?? null;
  row.coverage = s.coverage;
  row.license = s.license;
  row.number_of_items = s.numberOfItems;
  row.lint_verdict = s.lintVerdict;
}

/**
 * A file the run did not read again: the cached `feeds` row and rows of
 * the fetch that last read it, unchanged, so that a run is a snapshot and
 * the provenance of every row stays the fetch that read it. A state from
 * before rows were cached has no cached row: the run's own row stands.
 */
function fileFromState(row: FeedRow, s: FeedState, read: boolean, expiresAtNotAdvanced = false): FeedFile {
  const check = row.outcome;
  const known = { coverage: s.coverage, market: s.market, inLanguage: s.inLanguage, dateModified: s.dateModified, generatedAt: s.generatedAt, lintVerdict: s.lintVerdict, lintRules: s.lintRules, dropped: {}, expiresAtNotAdvanced };
  if (s.row !== null) return { row: s.row, check, offers: s.rows, read, elementIds: s.elementIds, ...known };
  return { row, check, offers: [], read, elementIds: s.elementIds, ...known };
}

const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const unread = (row: FeedRow, lintVerdict: FeedState["lintVerdict"] = null): FeedFile => ({ row, check: row.outcome, offers: [], read: false, elementIds: null, coverage: null, market: null, inLanguage: null, dateModified: null, generatedAt: null, lintVerdict, lintRules: null, dropped: {}, expiresAtNotAdvanced: false });
/** A failed fetch: the failure is counted and the expiry forgotten, so the next run tries again. */
const failedState = (previous: FeedState | undefined): FeedState => ({ ...(previous ?? emptyFeedState()), expiresAt: null, consecutiveFailures: (previous?.consecutiveFailures ?? 0) + 1 });
/** A Feed read and kept out of the dataset: nothing of it is cached for a later run to re-emit, and the next run reads it again. */
const keptOutState = (previous: FeedState | undefined, row: FeedRow): FeedState => ({
  ...failedState(previous),
  consecutiveFailures: previous?.consecutiveFailures ?? 0,
  etag: row.etag,
  lastModified: row.last_modified,
  license: row.license,
  lintVerdict: row.lint_verdict,
  lintRules: row.lint_rules,
  row: null,
  rows: [],
  elementIds: [],
});
const readOnlyNote = (license: string | null): string =>
  license === null ? "the Feed states no license; it is read-only and produces no row" : `license ${license} is outside the recognized set; the Feed is read-only and produces no row`;

async function robotsOf(ctx: FeedContext, url: string): Promise<Robots> {
  const origin = new URL(url).origin;
  let robots = ctx.robots.get(origin);
  if (robots === undefined) {
    robots = await robotsFor(ctx.fetch, origin);
    ctx.robots.set(origin, robots);
  }
  return robots;
}

/**
 * Fetch one Feed file. Returns the file and, when it lists splits for the
 * same market and language, their entries.
 */
async function fetchFile(
  ctx: FeedContext,
  resolved: Resolved,
  state: ShopState,
  url: string,
  listedIn: string,
  expected: { market: Market; inLanguage: string }
): Promise<{ file: FeedFile; splits: FeedEntry[] }> {
  const shop = resolved.shop;
  const row = baseRow(ctx, shop, url, listedIn);
  const notes: string[] = [];
  const previous = state.feeds[url];
  const finish = (file: FeedFile, splits: FeedEntry[] = []): { file: FeedFile; splits: FeedEntry[] } => {
    if (notes.length > 0) file.row.notes = notes.join("; ");
    return { file, splits };
  };
  /** The splits a file listed at its last fetch, as entries for the same market and language. */
  const splitsFromState = (s: FeedState): FeedEntry[] =>
    s.market === null || s.inLanguage === null ? [] : s.splits.map((u) => ({ url: u, inLanguage: s.inLanguage as string, market: s.market as Market }));

  const robots = await robotsOf(ctx, url);
  if (!robots.allows(pathOf(url))) {
    row.outcome = "robots_disallowed";
    if (previous) fromState(row, previous);
    return finish(previous ? fileFromState(row, previous, false) : unread(row), previous ? splitsFromState(previous) : []);
  }
  if (previous?.expiresAt && isAfter(previous.expiresAt, ctx.now) && !ctx.force) {
    row.outcome = "fresh";
    fromState(row, previous);
    return finish(fileFromState(row, previous, false), splitsFromState(previous));
  }

  if (ctx.pauseMs > 0) await new Promise((r) => setTimeout(r, ctx.pauseMs));
  let got;
  try {
    got = await get(ctx.fetch, url, {
      accept: ACCEPT_SHEET,
      conditional: previous ? { ifNoneMatch: previous.etag, ifModifiedSince: previous.lastModified } : undefined,
    });
  } catch (e) {
    row.outcome = "failed";
    notes.push(`fetch: ${(e as Error).message}`);
    state.feeds[url] = failedState(previous);
    return finish(previous ? { ...fileFromState(row, previous, false), elementIds: null } : unread(row), previous ? splitsFromState(previous) : []);
  }
  row.http_status = got.response.status;
  if (got.url !== url) {
    // The listed address is the identity ("Identity and host rules" in feed.md): a same-host redirect is a note, a
    // redirect to another host serves the Feed from a host other than the storefront's, and the Feed is invalid.
    const servedHost = new URL(got.url).host;
    if (servedHost !== new URL(url).host) {
      row.outcome = "invalid";
      row.lint_verdict = "invalid";
      notes.push(`served from another host, ${servedHost} (${got.url}); the Feed's identity is its listed address and a Feed served off its host is invalid`);
      state.feeds[url] = failedState(previous);
      return finish(unread(row, "invalid"));
    }
    notes.push(`served from ${got.url}`);
  }
  /** `expires_at` did not move past the one on file: the publisher rebuilt nothing since the previous fetch. */
  const stale = (expiresAt: string | null): boolean => previous?.expiresAt != null && expiresAt !== null && !isAfter(expiresAt, previous.expiresAt);

  if (got.response.status === 304 && previous) {
    fromState(row, previous);
    // Counted for the report and never written on the row: the row of a 304 is the cached receipt of the fetch that read the file.
    const notAdvanced = stale(previous.expiresAt);
    if (!isRecognizedFeedLicense(previous.license)) {
      // The same content, by the server's word, and the same license: kept out again.
      row.outcome = "license_read_only";
      notes.push(readOnlyNote(previous.license));
      return finish(unread(row, previous.lintVerdict));
    }
    row.outcome = "not_modified";
    return finish(fileFromState(row, previous, true, notAdvanced), splitsFromState(previous));
  }
  if (got.response.status !== 200) {
    row.outcome = "failed";
    state.feeds[url] = failedState(previous);
    return finish(previous ? { ...fileFromState(row, previous, false), elementIds: null } : unread(row), previous ? splitsFromState(previous) : []);
  }

  const doc = await jsonOf(got.response);
  const verdict = verdictFor(doc, ctx.now);
  row.etag = got.response.headers.get("etag");
  row.last_modified = got.response.headers.get("last-modified");
  if (verdict.verdict === "invalid") {
    row.outcome = "invalid";
    row.lint_verdict = "invalid";
    notes.push(...verdict.reasons);
    const d = (doc ?? {}) as Record<string, unknown>;
    row.release = str(d.release);
    state.feeds[url] = failedState(previous);
    return finish(unread(row, "invalid"));
  }

  // A Feed that passed Layer 1: the envelope and data block carry what the schema requires.
  const d = doc as Record<string, unknown>;
  const data = d.data as Record<string, unknown>;
  const provider = (data.provider ?? {}) as Record<string, unknown>;
  const market = data["pagefront:market"] as Market;
  const release = str(d.release) as string;
  row.release = release;
  row.generated_at = str(d.generated_at);
  row.expires_at = str(d.expires_at);
  row.date_modified = str(data.dateModified);
  row.in_language = str(data.inLanguage);
  row.market_country = market.addressCountry;
  row.market_currency = market.priceCurrency;
  row.coverage = str(data["pagefront:coverage"]);
  row.license = str(data.license);
  row.number_of_items = typeof data.numberOfItems === "number" ? data.numberOfItems : null;
  row.lint_verdict = verdict.verdict;
  row.lint_errors = verdict.errors;
  row.lint_warnings = verdict.warnings;
  row.lint_rules = verdict.rules === "" ? null : verdict.rules;

  // The linking contract: the Feed's provider names the organization sheet back.
  const providerId = str(provider["@id"]);
  const providerSheet = str(provider["pagefront:sheetUrl"]);
  const namesSheet = providerSheet !== null && (providerSheet === resolved.organizationSheetUrl || providerSheet === resolved.organizationSheetUrlDeclared);
  if (providerId !== resolved.organizationId || !namesSheet) {
    row.outcome = "discarded";
    notes.push(`provider ${providerId ?? "(none)"} / ${providerSheet ?? "(none)"} does not name the organization sheet ${resolved.organizationId ?? "(none)"} / ${resolved.organizationSheetUrl ?? "(none)"}`);
    state.feeds[url] = failedState(previous);
    return finish(unread(row, verdict.verdict));
  }
  // The license: a Feed outside the recognized set is read and produces no row ("License" in feed.md).
  if (!isRecognizedFeedLicense(row.license)) {
    row.outcome = "license_read_only";
    notes.push(readOnlyNote(row.license));
    state.feeds[url] = keptOutState(previous, row);
    return finish(unread(row, verdict.verdict));
  }
  // The entry and the Feed are one shop's two statements of the same Feed ("Feed entry" in feed.md): where they disagree, the Feed is discarded.
  if (!sameMarket(market, expected.market) || data.inLanguage !== expected.inLanguage) {
    row.outcome = "discarded";
    notes.push(`the entry says ${expected.market.addressCountry}-${expected.market.priceCurrency} ${expected.inLanguage}; the Feed says ${market.addressCountry}-${market.priceCurrency} ${data.inLanguage}; the Feed is discarded`);
    state.feeds[url] = failedState(previous);
    return finish(unread(row, verdict.verdict));
  }
  const expiresAtNotAdvanced = stale(row.expires_at);
  if (expiresAtNotAdvanced) notes.push("expires_at did not advance since the previous fetch");

  const { kept: elements, dropped } = partitionElements(data.dataFeedElement);
  const offers = elements.map((element) =>
    flattenElement(element, {
      shop,
      feed_url: url,
      feed_fetch_id: row.feed_fetch_id,
      feed_generated_at: row.generated_at,
      feed_expires_at: row.expires_at,
      feed_coverage: row.coverage,
      feed_license: row.license,
      harvested_at: ctx.now,
      lint_verdict: verdict.verdict,
      release,
    })
  );
  const elementIds = offers.map((o) => o.id).filter((id): id is string => id !== null);
  const siblings = feedEntriesOf(data["pagefront:availableFeeds"], notes, "pagefront:availableFeeds");
  const splits = siblings.filter((s) => sameMarket(s.market, market) && s.inLanguage === data.inLanguage && s.url !== url);
  row.outcome = "fetched";
  state.feeds[url] = {
    etag: row.etag,
    lastModified: row.last_modified,
    generatedAt: row.generated_at,
    expiresAt: row.expires_at,
    dateModified: row.date_modified,
    numberOfItems: row.number_of_items,
    coverage: row.coverage,
    license: row.license,
    inLanguage: row.in_language,
    market,
    lintVerdict: verdict.verdict,
    lintRules: row.lint_rules,
    lastSuccess: ctx.now,
    consecutiveFailures: 0,
    elementIds,
    splits: splits.map((s) => s.url),
    row,
    rows: offers,
  };
  const file: FeedFile = { row, check: "fetched", offers, read: true, elementIds, coverage: row.coverage, market, inLanguage: row.in_language, dateModified: row.date_modified, generatedAt: row.generated_at, lintVerdict: verdict.verdict, lintRules: row.lint_rules, dropped, expiresAtNotAdvanced };
  if (notes.length > 0) row.notes = notes.join("; ");
  return { file, splits };
}

/** Every Feed set of the shop: each listed entry, then its splits, transitively, each file once. */
export async function harvestFeeds(ctx: FeedContext, resolved: Resolved, state: ShopState): Promise<FeedSet[]> {
  const sets: FeedSet[] = [];
  const seen = new Set<string>();
  for (const entry of resolved.entries) {
    if (seen.has(entry.url)) continue;
    const files: FeedFile[] = [];
    const queue: { url: string; listedIn: string }[] = [{ url: entry.url, listedIn: resolved.organizationSheetUrl ?? "" }];
    while (queue.length > 0) {
      const next = queue.shift() as { url: string; listedIn: string };
      if (seen.has(next.url)) continue;
      seen.add(next.url);
      const { file, splits } = await fetchFile(ctx, resolved, state, next.url, next.listedIn, { market: entry.market, inLanguage: entry.inLanguage });
      files.push(file);
      for (const split of splits) if (!seen.has(split.url)) queue.push({ url: split.url, listedIn: next.url });
    }
    sets.push({ entry, files });
  }
  return sets;
}
