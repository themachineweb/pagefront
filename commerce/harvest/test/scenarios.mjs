/**
 * The fixture runs the tests replay and the expected outputs are blessed
 * from (`node test/bless-expected.mjs`). Each scenario is a sequence of
 * runs against the fixture shop, each run with its clock and its shop
 * configuration; the last run's tables are what `test/expected/<name>/`
 * holds. Clocks: the feeds expire on 2026-01-08, so a run on the 10th
 * fetches again and a run on the 5th finds them fresh.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../dist/index.js";
import { createShop } from "./fixture-shop.mjs";

export const DAY1 = "2026-01-01T00:00:00Z";
export const DAY5 = "2026-01-05T00:00:00Z";
export const DAY10 = "2026-01-10T00:00:00Z";

const FR = "/pagefront/commerce/feed/fr-eur.fr.json";
const DE = "/pagefront/commerce/feed/de-eur.de.json";
const GB = "/pagefront/commerce/feed/gb-gbp.en.json";
const GB_B = "/pagefront/commerce/feed/gb-gbp.en/b.json";
const ORG = "/pagefront/commerce/organization/shop.en.json";

const first = { now: DAY1, shop: {} };

export const SCENARIOS = {
  /** One shop, every feed kind: complete, partial, a split set, an invalid file, a file with warnings. */
  first: [first],
  /** The same shop again after expiry: every file answers 304, nothing is written for it. */
  unchanged: [first, { now: DAY10, shop: {} }],
  /** Before expiry: nothing is fetched. */
  fresh: [first, { now: DAY5, shop: {} }],
  /** Before expiry, forced: fetched, and unchanged. */
  forced: [first, { now: DAY5, shop: {}, force: true }],
  /** The complete feed drops the vest and the partial one drops it too: one retirement, from the complete feed. */
  retire: [first, { now: DAY10, shop: { versions: { [FR]: "fr-eur.fr.v2.json", [DE]: "de-eur.de.v2.json" } } }],
  /** The complete feed drops the vest and prices the lamp in another currency: a row error marks the row and the set still retires. */
  "row-errors-retire": [first, { now: DAY10, shop: { versions: { [FR]: "fr-eur.fr.v2-errors.json" } } }],
  /** The complete feed drops the vest and miscounts its elements: an extent error voids completeness. */
  "extent-errors-prove-nothing": [first, { now: DAY10, shop: { versions: { [FR]: "fr-eur.fr.v2-count.json" } } }],
  /** The complete feed comes back empty: the shop sells nothing in that market, and every offer of it is retired. */
  "empty-retires": [first, { now: DAY10, shop: { versions: { [FR]: "fr-eur.fr.v2-empty.json" } } }],
  /** The split set's parent expires early and comes back empty, of a later generation, while its splits stay fresh: the generations differ, and the set proves no absence. */
  "fresh-split-proves-nothing": [
    { now: DAY1, shop: { versions: { [GB]: "gb-gbp.en.short-expiry.json" } } },
    { now: DAY5, shop: { versions: { [GB]: "gb-gbp.en.v2.json" } } },
  ],
  /** The same, with the parent rebuilt in the splits' generation: the set proves absence though two files were read from state. */
  "fresh-split-same-generation": [
    { now: DAY1, shop: { versions: { [GB]: "gb-gbp.en.short-expiry.json" } } },
    { now: DAY5, shop: { versions: { [GB]: "gb-gbp.en.v3.json" } } },
  ],
  /** A split file that disagrees with its set on coverage: the set is invalid, no rows, nothing retired. */
  "split-coverage-disagrees": [{ now: DAY1, shop: { versions: { [GB_B]: "gb-gbp.en.b.partial.json" } } }],
  /** The organization sheet no longer lists the CA feed: it is withdrawn and its offer retired on the sheet fetch. */
  withdrawn: [first, { now: DAY10, shop: { versions: { [ORG]: "organization-drop-ca.json" } } }],
  /** The organization sheet lists no feed where it listed eight: every feed is withdrawn. */
  "nofeed-withdraws": [first, { now: DAY10, shop: { versions: { [ORG]: "organization-nofeed.json" } } }],
  /** A same-host redirect is a note; a redirect off the listed host makes the Feed invalid. */
  redirects: [{ now: DAY1, shop: { redirects: { [FR]: "https://shop.example/pagefront/commerce/feed/fr-eur.fr.moved.json", [DE]: "https://cdn.shop.example/pagefront/commerce/feed/de-eur.de.json" } } }],
  /** Three shops in one list: the fixture shop by robots, one with no entry point, one whose sheet lists no feed. */
  "three-shops": [
    {
      now: DAY1,
      shops: [
        { line: "https://shop.example", shop: { carrier: "robots" } },
        { line: "https://www.two.example", shop: { carrier: "none", host: "two.example" } },
        { line: "three.example", shop: { host: "three.example", versions: { [ORG]: "organization-nofeed.json" } } },
      ],
    },
  ],
};

/**
 * Replay a scenario into a fresh temporary folder. Returns the last run's
 * result, the folders and, per run, the fixture shops (for their request
 * logs). Several shops in one run are served by one fetch that picks the
 * shop by host.
 */
export async function replay(name, { parquet = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "pagefront-harvest-"));
  const outDir = join(root, "out");
  const stateDir = join(root, "state");
  const runs = [];
  let last = null;
  for (const step of SCENARIOS[name]) {
    const entries = step.shops ?? [{ line: "https://shop.example", shop: step.shop }];
    const shops = entries.map((e) => createShop(e.shop));
    const byHost = (name) => shops.find((s) => name === s.host || name === `www.${s.host}` || name === `cdn.${s.host}` || name === `_pagefront.${s.host}`);
    const fetch = (url, init) => {
      const shop = byHost(new URL(url).host);
      if (!shop) throw new Error(`no fixture shop for ${url}`);
      return shop.fetch(url, init);
    };
    const resolveTxt = (name) => {
      const shop = byHost(name);
      if (!shop) return Promise.reject(new Error(`queryTxt ENODATA ${name}`));
      return shop.resolveTxt(name);
    };
    last = await run({ shops: entries.map((e) => e.line), outDir, stateDir, now: step.now, force: step.force ?? false, fetch, resolveTxt, parquet });
    runs.push({ result: last, shops });
  }
  return { result: last, runs, outDir, stateDir };
}
