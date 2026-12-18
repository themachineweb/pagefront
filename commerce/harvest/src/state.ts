/**
 * State between runs: one JSON file per shop under the state folder, named
 * by the shop's host. It holds, per feed URL, what a conditional GET and
 * the expiry rule need and what the last successful fetch said, and, per
 * offer `@id`, the feed it was last seen in and the run that saw it.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { FeedState, ShopState } from "./types.js";

export function emptyFeedState(): FeedState {
  return {
    etag: null,
    lastModified: null,
    generatedAt: null,
    expiresAt: null,
    dateModified: null,
    numberOfItems: null,
    coverage: null,
    license: null,
    inLanguage: null,
    market: null,
    lintVerdict: null,
    lintRules: null,
    lastSuccess: null,
    consecutiveFailures: 0,
    elementIds: [],
    splits: [],
    row: null,
    rows: [],
  };
}

/** The state file's name for a shop: its host, which is unique per shop. */
export function stateFileFor(stateDir: string, shop: string): string {
  return join(stateDir, `${new URL(shop).host}.json`);
}

export function loadState(stateDir: string, shop: string): ShopState {
  const file = stateFileFor(stateDir, shop);
  if (!existsSync(file)) return { shop, feeds: {}, offers: {} };
  const parsed = JSON.parse(readFileSync(file, "utf8")) as ShopState;
  return { shop, feeds: parsed.feeds ?? {}, offers: parsed.offers ?? {} };
}

export function saveState(stateDir: string, state: ShopState): void {
  mkdirSync(stateDir, { recursive: true });
  writeFileSync(stateFileFor(stateDir, state.shop), `${JSON.stringify(state, null, 2)}\n`);
}
