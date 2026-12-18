/**
 * The run report: counts over the rows the run wrote, and the questions
 * the run raised. `report.json` in the run folder; `harvest report <run>`
 * prints it as text.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FeedRow, OfferRow, RetiredRow, RunReport, ShopOutcome, ShopRow } from "./types.js";

const SHOP_OUTCOMES: ShopOutcome[] = ["harvested", "no_feed", "no_entry_point", "unreachable", "organization_invalid", "robots_disallowed"];

const sorted = (o: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

function count<T>(rows: readonly T[], by: (r: T) => string | null): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    const k = by(r) ?? "null";
    out[k] = (out[k] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

export function buildReport(input: {
  runId: string;
  startedAt: string;
  finishedAt: string;
  shops: readonly ShopRow[];
  feeds: readonly FeedRow[];
  /** What this run did to each file, by outcome. */
  checks: Record<string, number>;
  /** Per shop, the files read this run whose `expires_at` did not advance. */
  expiresAtNotAdvanced: Record<string, number>;
  offers: readonly OfferRow[];
  /** The elements that got no row, by reason. */
  dropped: Record<string, number>;
  retired: readonly RetiredRow[];
  questions: readonly string[];
}): RunReport {
  const shops = Object.fromEntries(SHOP_OUTCOMES.map((o) => [o, 0])) as Record<ShopOutcome, number>;
  for (const s of input.shops) shops[s.outcome] += 1;
  const byMarket = count(input.offers, (o) => {
    const feed = input.feeds.find((f) => f.feed_fetch_id === o.feed_fetch_id);
    return feed && feed.market_country && feed.market_currency ? `${feed.market_country.toLowerCase()}-${feed.market_currency.toLowerCase()}` : null;
  });
  return {
    run_id: input.runId,
    started_at: input.startedAt,
    finished_at: input.finishedAt,
    shops: { ...shops, total: input.shops.length },
    feeds: {
      total: input.feeds.length,
      checks: Object.fromEntries(Object.entries(input.checks).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
      by_verdict: count(input.feeds, (f) => f.lint_verdict),
      by_license: count(input.feeds, (f) => f.license),
      expires_at_not_advanced: sorted(input.expiresAtNotAdvanced),
    },
    offers: { total: input.offers.length, by_market: byMarket, dropped: sorted(input.dropped) },
    retired: input.retired.length,
    questions: [...input.questions],
  };
}

export function readReport(runDir: string): RunReport {
  return JSON.parse(readFileSync(join(runDir, "report.json"), "utf8")) as RunReport;
}

export function renderReport(r: RunReport): string {
  const lines: string[] = [];
  lines.push(`Run ${r.run_id}: ${r.started_at} to ${r.finished_at}`);
  lines.push(`Shops: ${r.shops.total}`);
  for (const o of SHOP_OUTCOMES) if (r.shops[o] > 0) lines.push(`  ${o}: ${r.shops[o]}`);
  lines.push(`Feeds: ${r.feeds.total}`);
  lines.push("  this run:");
  for (const [k, v] of Object.entries(r.feeds.checks)) lines.push(`    ${k}: ${v}`);
  lines.push("  lint verdicts:");
  for (const [k, v] of Object.entries(r.feeds.by_verdict)) lines.push(`    ${k}: ${v}`);
  lines.push("  licenses:");
  for (const [k, v] of Object.entries(r.feeds.by_license ?? {})) lines.push(`    ${k}: ${v}`);
  if (Object.keys(r.feeds.expires_at_not_advanced ?? {}).length > 0) {
    lines.push("  expires_at not advanced since the previous run, per shop:");
    for (const [k, v] of Object.entries(r.feeds.expires_at_not_advanced)) lines.push(`    ${k}: ${v}`);
  }
  lines.push(`Offers: ${r.offers.total}`);
  for (const [k, v] of Object.entries(r.offers.by_market)) lines.push(`  ${k}: ${v}`);
  if (Object.keys(r.offers.dropped ?? {}).length > 0) {
    lines.push("  dropped:");
    for (const [k, v] of Object.entries(r.offers.dropped)) lines.push(`    ${k}: ${v}`);
  }
  lines.push(`Retired: ${r.retired}`);
  if (r.questions.length > 0) {
    lines.push("Questions raised:");
    for (const q of r.questions) lines.push(`  ${q}`);
  }
  return `${lines.join("\n")}\n`;
}
