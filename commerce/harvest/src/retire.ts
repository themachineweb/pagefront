/**
 * Retirement, by "Completeness" in commerce/spec/feed.md. An offer the
 * state holds is retired when a later Feed set, by `dateModified`, from
 * the same shop, market and language, declared `complete`, omits it.
 * Nothing is retired on the strength of a `partial` set, of a set with a
 * file the run could not read, of a set with lint errors, or of an empty
 * set; nothing is retired when the offer was seen this run in any file of
 * that market and language. Where the spec is silent the harvester
 * retires nothing and says so in QUESTIONS.md.
 */
import type { FeedSet } from "./feeds.js";
import type { FeedState, Market, RetiredRow, ShopState } from "./types.js";
import { instant, isAfter } from "./time.js";

export interface RetireResult {
  retired: RetiredRow[];
  /** Why a set proved no absence, for the report. */
  notes: string[];
}

const key = (m: Market, lang: string): string => `${m.addressCountry}-${m.priceCurrency}/${lang}`;

/** The newest `dateModified` among the files of a set; null when none states one. */
function newest(set: FeedSet): string | null {
  let best: string | null = null;
  for (const f of set.files) if (instant(f.dateModified) !== null && (best === null || isAfter(f.dateModified, best))) best = f.dateModified;
  return best;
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

  // What this run saw, per market and language, across every set.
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

  for (const set of sets) {
    const label = set.entry.url;
    // A file answered 304 is read: the server says its content is the one on file. A file skipped as fresh, or
    // kept out by robots.txt, is not: its content may have moved since, and the set proves nothing.
    const readable = set.files.every((f) => f.read && f.elementIds !== null);
    const complete = set.files.length > 0 && set.files.every((f) => f.coverage === "complete");
    if (!readable) {
      if (set.files.some((f) => f.coverage === "complete")) notes.push(`${label}: a file of the set was not read this run; the set proves no absence`);
      continue;
    }
    if (!complete) continue;
    if (set.files.some((f) => f.lintVerdict === "errors")) {
      notes.push(`${label}: a file of the set has lint errors; the set proves no absence`);
      continue;
    }
    const ids = new Set(set.files.flatMap((f) => f.elementIds ?? []));
    if (ids.size === 0) {
      notes.push(`${label}: the complete set is empty; the set proves no absence (QUESTIONS.md)`);
      continue;
    }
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
          last_seen_feed_url: lastUrl,
          last_seen_run_id: lastRun,
          last_seen_date_modified: lastFeed.dateModified,
          retired_by_feed_fetch_id: proving.row.feed_fetch_id,
          retired_by_feed_url: proving.row.feed_url,
          retired_by_date_modified: provingDate,
          harvested_at: now,
        });
        delete seenIn[lastUrl];
      }
      if (Object.keys(seenIn).length === 0) delete state.offers[id];
    }
  }
  return { retired, notes };
}

/** Record every offer seen in a fetched file as last seen there, this run. */
export function recordSeen(state: ShopState, sets: FeedSet[], runId: string): void {
  for (const set of sets) {
    for (const f of set.files) {
      if (f.row.outcome !== "fetched") continue;
      for (const o of f.offers) {
        if (o.id === null) continue;
        const seenIn = state.offers[o.id] ?? {};
        seenIn[f.row.feed_url] = runId;
        state.offers[o.id] = seenIn;
      }
    }
  }
}
