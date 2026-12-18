/**
 * Retirement, by "Completeness" and "Catalog feeds" in the Catalog Feed and
 * Organization Sheet specs. An offer the state holds is retired, `omitted`,
 * when a later Feed set, by `dateModified`, from the same shop, market and
 * language, declared `complete`, omits it; `complete` is unconditional, so
 * an empty set retires every offer of its market. Nothing is retired on
 * the strength of a `partial` set, of a set with a file whose extent is in
 * doubt (a count that differs from the elements, FEED-E-006; an element
 * without exactly one Offer, FEED-E-004; a file that failed Layer 1), or
 * of a set whose files differ in `generated_at`, two generations being no
 * set; a file read from state counts when its `generated_at` matches the
 * rest. An offer is retired, `withdrawn`, when the organization sheet no
 * longer lists the Feed it alone was in, the sheet fetch being the proof.
 * Nothing is retired when the offer was seen this run in any file of that
 * market and language.
 */
import type { FeedSet } from "./feeds.js";
import type { FeedState, Market, RetiredRow, ShopState } from "./types.js";
import { instant, isAfter } from "./time.js";

export interface RetireResult {
  retired: RetiredRow[];
  /** Why a set proved no absence, for the report. */
  notes: string[];
}

/** The rules whose finding bears on a Feed's extent ("Errors and completeness" in feed.md). */
export const EXTENT_RULES = ["FEED-E-004", "FEED-E-006"];

const key = (m: Market, lang: string): string => `${m.addressCountry}-${m.priceCurrency}/${lang}`;

/** The newest `dateModified` among the files of a set; null when none states one. */
function newest(set: FeedSet): string | null {
  let best: string | null = null;
  for (const f of set.files) if (instant(f.dateModified) !== null && (best === null || isAfter(f.dateModified, best))) best = f.dateModified;
  return best;
}

/** The extent rules that fired on a file, by its sorted rule list. */
function extentErrors(lintRules: string | null): string[] {
  if (lintRules === null) return [];
  const fired = new Set(lintRules.split(" "));
  return EXTENT_RULES.filter((r) => fired.has(r));
}

/** What this run saw, per market and language, across every set: an offer seen anywhere in its market is not retired. */
function seenThisRun(sets: FeedSet[]): Map<string, Set<string>> {
  const seenNow = new Map<string, Set<string>>();
  for (const set of sets) {
    for (const f of set.files) {
      if (f.elementIds === null || f.market === null || f.inLanguage === null) continue;
      const k = key(f.market, f.inLanguage);
      const bucket = seenNow.get(k) ?? new Set<string>();
      for (const id of f.elementIds) bucket.add(id);
      seenNow.set(k, bucket);
    }
  }
  return seenNow;
}

/**
 * `previousFeeds` is the feed state as it stood before this run's fetches:
 * what an offer's last-seen feed said when it was seen, which the run has
 * since overwritten for the feeds it fetched.
 */
export function retire(state: ShopState, previousFeeds: Record<string, FeedState>, sets: FeedSet[], runId: string, now: string): RetireResult {
  const retired: RetiredRow[] = [];
  const notes: string[] = [];
  const shop = state.shop;
  const seenNow = seenThisRun(sets);

  for (const set of sets) {
    const label = set.entry.url;
    const complete = set.files.length > 0 && set.files.every((f) => f.coverage === "complete");
    if (!complete) continue;
    // Every file's elements are known, fetched now or from state, and the files are one generation ("Splits" in feed.md).
    if (set.files.some((f) => f.elementIds === null)) {
      notes.push(`${label}: a file of the set could not be read; the set proves no absence`);
      continue;
    }
    const generations = [...new Set(set.files.map((f) => f.generatedAt ?? "(none)"))];
    if (generations.length > 1) {
      notes.push(`${label}: the files differ in generated_at (${generations.join(", ")}); the set proves no absence`);
      continue;
    }
    const extent = set.files.flatMap((f) => extentErrors(f.lintRules));
    if (extent.length > 0) {
      notes.push(`${label}: a file of the set has an extent error (${[...new Set(extent)].join(", ")}); the set proves no absence`);
      continue;
    }
    const ids = new Set(set.files.flatMap((f) => f.elementIds ?? []));
    const market = set.files[0].market ?? set.entry.market;
    const inLanguage = set.files[0].inLanguage ?? set.entry.inLanguage;
    const k = key(market, inLanguage);
    const provingDate = newest(set);
    if (provingDate === null) {
      notes.push(`${label}: the set states no dateModified; the set proves no absence`);
      continue;
    }
    const proving = set.files.find((f) => f.dateModified === provingDate) ?? set.files[0];
    const seen = seenNow.get(k) ?? new Set<string>();

    for (const [id, seenIn] of Object.entries(state.offers)) {
      if (ids.has(id) || seen.has(id)) continue;
      for (const [lastUrl, lastRun] of Object.entries(seenIn)) {
        const lastFeed = previousFeeds[lastUrl];
        if (!lastFeed || lastFeed.market === null || lastFeed.inLanguage === null) continue;
        if (key(lastFeed.market, lastFeed.inLanguage) !== k) continue;
        if (!isAfter(provingDate, lastFeed.dateModified)) continue;
        retired.push({
          run_id: runId,
          shop,
          id,
          market_country: market.addressCountry,
          market_currency: market.priceCurrency,
          in_language: inLanguage,
          reason: "omitted",
          last_seen_feed_url: lastUrl,
          last_seen_run_id: lastRun,
          last_seen_date_modified: lastFeed.dateModified,
          retired_by_feed_fetch_id: proving.row.feed_fetch_id,
          retired_by_feed_url: proving.row.feed_url,
          retired_by_date_modified: provingDate,
          retired_by_organization_sheet_url: null,
          harvested_at: now,
        });
        delete seenIn[lastUrl];
      }
      if (Object.keys(seenIn).length === 0) delete state.offers[id];
    }
  }
  return { retired, notes };
}

/**
 * Withdrawal, by "Catalog feeds" in organization.md: a Feed the state holds
 * that the organization sheet no longer lists, or every Feed when the sheet
 * lists none where it listed some, is withdrawn. The offers it alone
 * carried, in its market and language, are retired on the strength of the
 * sheet fetch, and the Feed leaves the state. `listed` is every file of
 * this run's sets, splits included; `sheetUrl` the address the sheet was
 * fetched from.
 */
export function withdraw(state: ShopState, previousFeeds: Record<string, FeedState>, sets: FeedSet[], listed: Set<string>, sheetUrl: string, runId: string, now: string): RetiredRow[] {
  const retired: RetiredRow[] = [];
  const seenNow = seenThisRun(sets);
  const gone = Object.keys(state.feeds).filter((url) => !listed.has(url));
  for (const url of gone) {
    const feed = previousFeeds[url] ?? state.feeds[url];
    const k = feed.market !== null && feed.inLanguage !== null ? key(feed.market, feed.inLanguage) : null;
    const seen = k === null ? new Set<string>() : seenNow.get(k) ?? new Set<string>();
    for (const [id, seenIn] of Object.entries(state.offers)) {
      const lastRun = seenIn[url];
      if (lastRun === undefined) continue;
      delete seenIn[url];
      // Another listed Feed of the same market and language still carries it: the offer stays.
      const elsewhere = seen.has(id) || Object.keys(seenIn).some((other) => {
        const o = previousFeeds[other] ?? state.feeds[other];
        return o !== undefined && listed.has(other) && o.market !== null && o.inLanguage !== null && key(o.market, o.inLanguage) === k;
      });
      if (!elsewhere && feed.market !== null && feed.inLanguage !== null) {
        retired.push({
          run_id: runId,
          shop: state.shop,
          id,
          market_country: feed.market.addressCountry,
          market_currency: feed.market.priceCurrency,
          in_language: feed.inLanguage,
          reason: "withdrawn",
          last_seen_feed_url: url,
          last_seen_run_id: lastRun,
          last_seen_date_modified: feed.dateModified,
          retired_by_feed_fetch_id: null,
          retired_by_feed_url: null,
          retired_by_date_modified: null,
          retired_by_organization_sheet_url: sheetUrl,
          harvested_at: now,
        });
      }
      if (Object.keys(seenIn).length === 0) delete state.offers[id];
    }
    delete state.feeds[url];
  }
  return retired;
}

/** Record every offer seen in a fetched file as last seen there, this run. */
export function recordSeen(state: ShopState, sets: FeedSet[], runId: string): void {
  for (const set of sets) {
    for (const f of set.files) {
      if (f.check !== "fetched") continue;
      for (const o of f.offers) {
        if (o.id === null) continue;
        const seenIn = state.offers[o.id] ?? {};
        seenIn[f.row.feed_url] = runId;
        state.offers[o.id] = seenIn;
      }
    }
  }
}
