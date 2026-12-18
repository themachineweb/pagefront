/**
 * One run: every shop in the list, one after the other, one request at a
 * time; then the four tables and the report under `<out>/<run id>/`, and
 * the state files under the state folder. The run id is the clock at the
 * start, compact ISO 8601 in UTC.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolveTxt as dnsResolveTxt } from "node:dns/promises";
import { join } from "node:path";
import { resolveShop } from "./resolve.js";
import { harvestFeeds, type FeedSet } from "./feeds.js";
import { retire, withdraw, recordSeen } from "./retire.js";
import { loadState, saveState } from "./state.js";
import { writeTable, type WrittenFile } from "./write.js";
import { buildReport } from "./report.js";
import type { FeedRow, OfferRow, RetiredRow, RunOptions, RunReport, ShopRow } from "./types.js";

export interface RunResult {
  runId: string;
  dir: string;
  report: RunReport;
  files: WrittenFile[];
}

/** The shop lines of a shops file: one address per line, `#` starts a comment, blank lines skipped. */
export function parseShops(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, "").trim())
    .filter((line) => line !== "");
}

export function runIdFor(now: string): string {
  return now.replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
}

const marketFile = (country: string, currency: string): string => `${country.toLowerCase()}-${currency.toLowerCase()}`;

export async function run(options: RunOptions): Promise<RunResult> {
  const now = options.now ?? new Date().toISOString();
  const runId = runIdFor(now);
  const fetchLike = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
  const resolveTxt = options.resolveTxt ?? ((name: string) => dnsResolveTxt(name));
  const shops = options.shops ?? parseShops(readFileSync(options.shopsFile ?? "shops.txt", "utf8"));

  const shopRows: ShopRow[] = [];
  const feedRows: FeedRow[] = [];
  const offerRows: OfferRow[] = [];
  const retiredRows: RetiredRow[] = [];
  const questions: string[] = [];
  const checks: Record<string, number> = {};
  const dropped: Record<string, number> = {};
  const expiresAtNotAdvanced: Record<string, number> = {};
  const drop = (k: string, n: number): void => {
    if (n > 0) dropped[k] = (dropped[k] ?? 0) + n;
  };

  for (const line of shops) {
    const resolved = await resolveShop(line, { fetch: fetchLike, resolveTxt });
    const state = loadState(options.stateDir, resolved.shop);
    const previousFeeds = structuredClone(state.feeds);
    let sets: FeedSet[] = [];
    if (resolved.outcome === "harvested") {
      const robots = new Map();
      if (resolved.origin && resolved.robots) robots.set(resolved.origin, resolved.robots);
      sets = await harvestFeeds({ fetch: fetchLike, runId, now, force: options.force ?? false, pauseMs: options.pauseMs ?? 0, robots }, resolved, state);
      for (const set of sets) {
        // The files of a split set agree on coverage, since the field describes the set; files that disagree are no
        // set, and a consumer writes no row from them and retires nothing on them ("Splits" in feed.md).
        const coverages = [...new Set(set.files.map((f) => f.coverage).filter((c): c is string => c !== null))].sort();
        if (coverages.length > 1) {
          const note = `the set disagrees on coverage (${coverages.join(", ")}); no rows`;
          for (const f of set.files) {
            drop("set_invalid", f.offers.length);
            f.offers = [];
            f.elementIds = null;
            f.row.notes = f.row.notes === null ? note : `${f.row.notes}; ${note}`;
            const s = state.feeds[f.row.feed_url];
            if (s !== undefined) {
              s.rows = [];
              s.row = s.row === null ? null : f.row;
            }
          }
          questions.push(`${resolved.shop}: ${set.entry.url}: ${note}`);
        }
        for (const f of set.files) {
          feedRows.push(f.row);
          offerRows.push(...f.offers);
          checks[f.check] = (checks[f.check] ?? 0) + 1;
          for (const [k, n] of Object.entries(f.dropped)) drop(k, n);
          if (f.expiresAtNotAdvanced) expiresAtNotAdvanced[resolved.shop] = (expiresAtNotAdvanced[resolved.shop] ?? 0) + 1;
        }
      }
      const listed = new Set(sets.flatMap((s) => s.files.map((f) => f.row.feed_url)));
      const result = retire(state, previousFeeds, sets, runId, now);
      retiredRows.push(...result.retired);
      questions.push(...result.notes.map((n) => `${resolved.shop}: ${n}`));
      retiredRows.push(...withdraw(state, previousFeeds, sets, listed, resolved.organizationSheetUrl ?? "", runId, now));
      recordSeen(state, sets, runId);
      saveState(options.stateDir, state);
    } else if (resolved.outcome === "no_feed" && Object.keys(state.feeds).length > 0) {
      // The sheet lists no Feed where it listed some: every Feed is withdrawn ("Catalog feeds" in organization.md).
      retiredRows.push(...withdraw(state, previousFeeds, [], new Set(), resolved.organizationSheetUrl ?? "", runId, now));
      saveState(options.stateDir, state);
    }
    for (const note of resolved.notes) questions.push(`${resolved.shop}: ${note}`);
    shopRows.push({
      run_id: runId,
      shop: resolved.shop,
      resolved_origin: resolved.origin,
      carrier: resolved.carrier,
      entry_point_status: resolved.entryPointStatus,
      organization_sheet_url: resolved.organizationSheetUrl,
      organization_id: resolved.organizationId,
      organization_release: resolved.organizationRelease,
      feeds_listed: resolved.entries.length,
      outcome: resolved.outcome,
      harvested_at: now,
      error: resolved.error,
    });
  }

  // Files: offers per market, the other tables per run.
  const dir = join(options.outDir, runId);
  mkdirSync(dir, { recursive: true });
  const parquet = options.parquet ?? true;
  const files: WrittenFile[] = [];
  const byMarket = new Map<string, OfferRow[]>();
  const feedById = new Map(feedRows.map((f) => [f.feed_fetch_id, f]));
  for (const o of offerRows) {
    const f = feedById.get(o.feed_fetch_id);
    const m = f && f.market_country && f.market_currency ? marketFile(f.market_country, f.market_currency) : "unknown";
    const bucket = byMarket.get(m) ?? [];
    bucket.push(o);
    byMarket.set(m, bucket);
  }
  for (const [m, rows] of [...byMarket.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) files.push(...writeTable(dir, `offers.${m}`, "offers", rows, parquet));
  files.push(...writeTable(dir, "shops", "shops", shopRows, parquet));
  files.push(...writeTable(dir, "feeds", "feeds", feedRows, parquet));
  files.push(...writeTable(dir, "retired", "retired", retiredRows, parquet));

  const finishedAt = options.now ?? new Date().toISOString();
  const report = buildReport({ runId, startedAt: now, finishedAt, shops: shopRows, feeds: feedRows, checks, expiresAtNotAdvanced, offers: offerRows, dropped, retired: retiredRows, questions });
  writeFileSync(join(dir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  return { runId, dir, report, files };
}
