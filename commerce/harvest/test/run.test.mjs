/**
 * Whole runs against the fixture shop: the outputs are byte-stable and
 * equal to test/expected/<scenario>/; the report's counts match the files;
 * a 304 leaves state and output unchanged; a complete Feed that drops an
 * offer retires it and a partial one does not; a split set is one feed row
 * per file and the offers of all; lint verdicts land on the rows; the
 * Parquet twins carry the same rows and columns.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync, copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { asyncBufferFromFile, parquetMetadataAsync, parquetSchema, parquetReadObjects } from "hyparquet";
import { TABLES, run } from "../dist/index.js";
import { createShop, ORGANIZATION_URL } from "./fixture-shop.mjs";
import { replay, SCENARIOS, DAY1 } from "./scenarios.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const expectedDir = join(here, "expected");
const lines = (file) => readFileSync(file, "utf8").split("\n").filter((l) => l !== "");
const read = (dir, file) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), "utf8") : null);
const tableOf = (file) => (file.startsWith("offers.") ? "offers" : file.replace(".jsonl", ""));

for (const name of Object.keys(SCENARIOS)) {
  test(`${name}: the last run's tables equal test/expected/${name}/ byte for byte`, async () => {
    const { result } = await replay(name);
    const files = readdirSync(join(expectedDir, name)).filter((f) => f.endsWith(".jsonl") || f === "report.json");
    assert.ok(files.length >= 4, `${name} has expected files`);
    for (const file of files) assert.equal(read(result.dir, file), readFileSync(join(expectedDir, name, file), "utf8"), `${name}/${file}`);
    const written = readdirSync(result.dir).filter((f) => f.endsWith(".jsonl") || f === "report.json").sort();
    assert.deepEqual(written, files.sort(), `${name}: no file beyond the expected ones`);
  });

  test(`${name}: every row carries the table's columns in SCHEMA.md order`, async () => {
    const { result } = await replay(name);
    for (const file of readdirSync(result.dir).filter((f) => f.endsWith(".jsonl"))) {
      const columns = TABLES[tableOf(file)].map((c) => c.name);
      for (const line of lines(join(result.dir, file))) assert.deepEqual(Object.keys(JSON.parse(line)), columns, file);
    }
  });

  test(`${name}: the report's counts match the files`, async () => {
    const { result } = await replay(name);
    const r = result.report;
    assert.equal(r.shops.total, lines(join(result.dir, "shops.jsonl")).length);
    assert.equal(r.feeds.total, lines(join(result.dir, "feeds.jsonl")).length);
    assert.equal(r.retired, lines(join(result.dir, "retired.jsonl")).length);
    let offers = 0;
    for (const [market, n] of Object.entries(r.offers.by_market)) {
      assert.equal(n, lines(join(result.dir, `offers.${market}.jsonl`)).length, market);
      offers += n;
    }
    assert.equal(r.offers.total, offers);
    assert.equal(Object.values(r.feeds.checks).reduce((a, b) => a + b, 0), r.feeds.total, "every feeds row was checked this run");
    const verdicts = {};
    for (const line of lines(join(result.dir, "feeds.jsonl"))) verdicts[JSON.parse(line).lint_verdict ?? "null"] = (verdicts[JSON.parse(line).lint_verdict ?? "null"] ?? 0) + 1;
    assert.deepEqual(r.feeds.by_verdict, verdicts);
  });
}

test("two runs with the same clock and shop write identical bytes", async () => {
  const a = await replay("first");
  const b = await replay("first");
  for (const file of readdirSync(a.result.dir)) assert.equal(read(a.result.dir, file), read(b.result.dir, file), file);
});

test("first: one feed row per file, the split set's three files and their three offers, verdicts on the rows", async () => {
  const { result } = await replay("first");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  assert.equal(feeds.length, 10);
  const gb = feeds.filter((f) => f.market_country === "GB");
  assert.equal(gb.length, 3);
  assert.deepEqual(gb.map((f) => f.listed_in), [
    "https://shop.example/pagefront/commerce/organization/shop.en.json",
    "https://shop.example/pagefront/commerce/feed/gb-gbp.en.json",
    "https://shop.example/pagefront/commerce/feed/gb-gbp.en.json",
  ]);
  const gbOffers = lines(join(result.dir, "offers.gb-gbp.jsonl")).map((l) => JSON.parse(l));
  assert.deepEqual(gbOffers.map((o) => o.id).sort(), [
    "https://shop.example/products/aurora-lamp#product",
    "https://shop.example/products/cedar-chair#product",
    "https://shop.example/products/harbor-vest#product",
  ]);
  assert.deepEqual(new Set(gbOffers.map((o) => o.feed_fetch_id)).size, 3, "each offer points at the feed row of its own file");
  for (const o of gbOffers) assert.ok(feeds.some((f) => f.feed_fetch_id === o.feed_fetch_id), "every feed_fetch_id resolves to a feeds row");
  const ca = feeds.find((f) => f.market_country === "CA");
  assert.equal(ca.lint_verdict, "warnings");
  assert.equal(ca.lint_rules, "FEED-W-001");
  const de = feeds.find((f) => f.market_country === "DE");
  assert.equal(de.lint_rules, "FEED-E-008", "the duplicate element is an error");
  assert.equal(lines(join(result.dir, "offers.de-eur.jsonl")).length, 2, "the repeated element gets no row; the first entry stands");
  assert.deepEqual(result.report.offers.dropped, { duplicate_id: 1 });
  const pt = feeds.find((f) => f.feed_url.endsWith("pt-eur.pt.json"));
  assert.equal(pt.outcome, "discarded", "the entry says pt and the Feed says pt-PT: one shop's statements disagree");
  assert.match(pt.notes, /the entry says PT-EUR pt; the Feed says PT-EUR pt-PT/);
  assert.ok(!existsSync(join(result.dir, "offers.pt-eur.jsonl")));
  assert.equal(lines(join(result.dir, "offers.ca-cad.jsonl")).map((l) => JSON.parse(l).lint_verdict)[0], "warnings");
  const us = feeds.find((f) => f.feed_url.endsWith("us-usd.en.json"));
  assert.equal(us.outcome, "invalid");
  assert.equal(us.lint_verdict, "invalid");
  assert.ok(!existsSync(join(result.dir, "offers.us-usd.jsonl")), "a file that is no Feed produces no rows");
  for (const f of feeds) assert.equal(f.release, "0.7.0");
});

test("first: a Feed whose license is outside the recognized set is read-only: no rows, the reason on its feeds row, the license on every row", async () => {
  const { result } = await replay("first");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  const es = feeds.find((f) => f.feed_url.endsWith("es-eur.es.json"));
  assert.equal(es.outcome, "license_read_only");
  assert.equal(es.license, "CC-BY-NC-4.0");
  assert.equal(es.lint_verdict, "warnings", "FEED-W-004 fired; the file is a valid Feed all the same");
  assert.equal(es.lint_rules, "FEED-W-001 FEED-W-004");
  assert.match(es.notes, /CC-BY-NC-4\.0/);
  const it = feeds.find((f) => f.feed_url.endsWith("it-eur.it.json"));
  assert.equal(it.outcome, "license_read_only");
  assert.equal(it.license, "https://shop.example/pages/conditions");
  assert.ok(!existsSync(join(result.dir, "offers.es-eur.jsonl")), "no offers file for a read-only market");
  assert.ok(!existsSync(join(result.dir, "offers.it-eur.jsonl")));
  const fr = feeds.find((f) => f.feed_url.endsWith("fr-eur.fr.json"));
  assert.equal(fr.license, "CDLA-Permissive-2.0");
  for (const line of lines(join(result.dir, "offers.fr-eur.jsonl"))) assert.equal(JSON.parse(line).feed_license, "CDLA-Permissive-2.0");
  assert.deepEqual(result.report.feeds.checks, { discarded: 1, fetched: 6, invalid: 1, license_read_only: 2 });
  assert.deepEqual(result.report.feeds.by_license, { "CC-BY-NC-4.0": 1, "CDLA-Permissive-2.0": 7, "https://shop.example/pages/conditions": 1, null: 1 });
  assert.equal(result.report.offers.total, 8, "the two read-only Feeds contribute no row");
});

test("unchanged: a 304 leaves that feed's rows byte-identical to the previous run's, and the run is a full snapshot", async () => {
  const { runs, stateDir, result } = await replay("unchanged");
  const first = runs[0].result.dir;
  for (const file of readdirSync(first).filter((f) => f.startsWith("offers."))) {
    assert.equal(read(result.dir, file), read(first, file), `${file} is the same bytes in both runs`);
  }
  assert.equal(result.report.offers.total, runs[0].result.report.offers.total, "the second run's offers are the first run's");
  assert.deepEqual(result.report.feeds.checks, { discarded: 1, invalid: 1, license_read_only: 2, not_modified: 6 });
  assert.deepEqual(result.report.feeds.expires_at_not_advanced, { "https://shop.example": 6 }, "every file answered 304 past its expires_at: the publisher rebuilt none of them");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  const firstFeeds = lines(join(first, "feeds.jsonl")).map((l) => JSON.parse(l));
  // The invalid file, the discarded Feed and the two read-only Feeds cache no row: each run writes its own row for them.
  const readAgain = (url) => url.endsWith("us-usd.en.json") || url.endsWith("pt-eur.pt.json") || url.endsWith("es-eur.es.json") || url.endsWith("it-eur.it.json");
  for (const f of feeds.filter((f) => !readAgain(f.feed_url))) {
    assert.deepEqual(f, firstFeeds.find((g) => g.feed_url === f.feed_url), `${f.feed_url}: the feeds row is the fetch that last read it`);
  }
  const stateFile = join(stateDir, "shop.example.json");
  const afterSecond = JSON.parse(readFileSync(stateFile, "utf8"));
  const only = await replay("first");
  const before = JSON.parse(readFileSync(join(only.stateDir, "shop.example.json"), "utf8"));
  assert.deepEqual(afterSecond.offers, before.offers);
  for (const [url, feed] of Object.entries(before.feeds)) {
    // The invalid file and the discarded Feed have no ETag to send and are fetched again; their failure counts move.
    if (url.endsWith("us-usd.en.json") || url.endsWith("pt-eur.pt.json")) continue;
    assert.deepEqual(afterSecond.feeds[url], feed, `${url}: the state is unchanged`);
  }
  const second = runs[1].shops[0].requests.filter((q) => q.url.includes("/feed/"));
  assert.ok(second.every((q) => q.headers["if-none-match"] !== undefined || q.url.endsWith("us-usd.en.json") || q.url.endsWith("pt-eur.pt.json")), "conditional headers on every feed the state knows, the read-only ones included");
});

test("fresh: before expires_at nothing is fetched and the cached rows are written; forced, the files are fetched", async () => {
  const fresh = await replay("fresh");
  assert.deepEqual(fresh.result.report.feeds.checks, { discarded: 1, fresh: 6, invalid: 1, license_read_only: 2 });
  assert.equal(fresh.result.report.offers.total, 8, "the snapshot carries every offer the shop publishes");
  const readAgain = (url) => url.endsWith("us-usd.en.json") || url.endsWith("pt-eur.pt.json") || url.endsWith("es-eur.es.json") || url.endsWith("it-eur.it.json");
  assert.ok(!fresh.runs[1].shops[0].requests.some((q) => q.url.includes("/feed/") && !readAgain(q.url)), "a read-only Feed, a discarded Feed and an invalid file are asked again; nothing else is");
  const forced = await replay("forced");
  assert.deepEqual(forced.result.report.feeds.checks, { discarded: 1, invalid: 1, license_read_only: 2, not_modified: 6 });
  assert.equal(forced.result.report.offers.total, 8);
});

test("retire: a complete Feed that drops an offer retires it; the partial one that drops it does not", async () => {
  const { result } = await replay("retire");
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.equal(retired.length, 1);
  assert.equal(retired[0].id, "https://shop.example/products/harbor-vest#product");
  assert.equal(retired[0].market_country, "FR");
  assert.equal(retired[0].last_seen_run_id, "20260101T000000Z");
  assert.equal(retired[0].retired_by_date_modified, "2026-01-02T00:00:00Z");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  assert.equal(retired[0].retired_by_feed_fetch_id, feeds.find((f) => f.feed_url.endsWith("fr-eur.fr.json")).feed_fetch_id);
  assert.equal(lines(join(result.dir, "offers.de-eur.jsonl")).length, 1, "the partial feed's rows are written");
  assert.equal(lines(join(result.dir, "offers.gb-gbp.jsonl")).length, 3, "the unchanged feeds' rows are in the snapshot too");
  assert.equal(result.report.offers.total, 6);
});

test("row-errors-retire: a currency error marks its row and the complete set still retires", async () => {
  const { result } = await replay("row-errors-retire");
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.deepEqual(retired.map((r) => [r.id, r.reason]), [["https://shop.example/products/harbor-vest#product", "omitted"]]);
  assert.equal(lines(join(result.dir, "offers.fr-eur.jsonl")).map((l) => JSON.parse(l).lint_verdict)[0], "errors", "the row is kept, marked");
  assert.ok(!result.report.questions.some((q) => /proves no absence/.test(q)));
});

test("extent-errors-prove-nothing: a count that differs from the elements voids completeness", async () => {
  const { result } = await replay("extent-errors-prove-nothing");
  assert.equal(result.report.retired, 0);
  assert.match(result.report.questions.join("\n"), /extent error \(FEED-E-006\); the set proves no absence/);
  assert.equal(lines(join(result.dir, "offers.fr-eur.jsonl")).length, 1, "its rows are written, marked");
});

test("empty-retires: an empty complete Feed states that the shop sells nothing in the market, and every offer of it is retired", async () => {
  const { result } = await replay("empty-retires");
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.deepEqual(retired.map((r) => r.id).sort(), ["https://shop.example/products/aurora-lamp#product", "https://shop.example/products/harbor-vest#product"]);
  assert.ok(retired.every((r) => r.market_country === "FR" && r.reason === "omitted"));
  assert.ok(!existsSync(join(result.dir, "offers.fr-eur.jsonl")));
});

test("fresh-split-proves-nothing: a set whose files differ in generated_at retires nothing", async () => {
  const { result } = await replay("fresh-split-proves-nothing");
  assert.deepEqual(result.report.feeds.checks, { discarded: 1, fetched: 1, fresh: 5, invalid: 1, license_read_only: 2 });
  assert.equal(lines(join(result.dir, "offers.gb-gbp.jsonl")).length, 2, "the two fresh splits contribute their cached rows; the re-read parent is empty");
  assert.equal(result.report.retired, 0);
  assert.match(result.report.questions.join("\n"), /gb-gbp\.en\.json: the files differ in generated_at .*; the set proves no absence/);
});

test("fresh-split-same-generation: files read from state with the same generated_at as the fetched one prove absence", async () => {
  const { result } = await replay("fresh-split-same-generation");
  assert.deepEqual(result.report.feeds.checks, { discarded: 1, fetched: 1, fresh: 5, invalid: 1, license_read_only: 2 });
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.deepEqual(retired.map((r) => [r.id, r.market_country, r.reason]), [["https://shop.example/products/aurora-lamp#product", "GB", "omitted"]]);
  assert.equal(retired[0].retired_by_date_modified, "2026-01-02T00:00:00Z");
});

test("split-coverage-disagrees: files of a set that disagree on coverage are no set; no rows, nothing retired", async () => {
  const { result } = await replay("split-coverage-disagrees");
  assert.ok(!existsSync(join(result.dir, "offers.gb-gbp.jsonl")), "the invalid set produces no row");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l)).filter((f) => f.market_country === "GB");
  assert.equal(feeds.length, 3);
  for (const f of feeds) assert.match(f.notes ?? "", /the set disagrees on coverage \(complete, partial\); no rows/);
  assert.deepEqual(result.report.offers.dropped, { duplicate_id: 1, set_invalid: 3 });
  assert.equal(result.report.offers.total, 5);
  assert.equal(result.report.retired, 0);
});

test("withdrawn: a Feed the organization sheet no longer lists is withdrawn, and its offers are retired on the sheet fetch", async () => {
  const { result, stateDir } = await replay("withdrawn");
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.equal(retired.length, 1);
  const [r] = retired;
  assert.equal(r.id, "https://shop.example/products/aurora-lamp#product");
  assert.equal(r.market_country, "CA");
  assert.equal(r.reason, "withdrawn");
  assert.equal(r.last_seen_feed_url, "https://shop.example/pagefront/commerce/feed/ca-cad.en.json");
  assert.equal(r.retired_by_organization_sheet_url, "https://shop.example/pagefront/commerce/organization/shop.en.json");
  assert.equal(r.retired_by_feed_fetch_id, null);
  assert.equal(r.retired_by_feed_url, null);
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  assert.ok(!feeds.some((f) => f.feed_url.endsWith("ca-cad.en.json")), "the withdrawn Feed has no row");
  const state = JSON.parse(readFileSync(join(stateDir, "shop.example.json"), "utf8"));
  assert.ok(!("https://shop.example/pagefront/commerce/feed/ca-cad.en.json" in state.feeds), "the withdrawn Feed leaves the state");
  assert.ok(!result.report.questions.some((q) => /no longer listed/.test(q)));
});

test("nofeed-withdraws: a sheet that lists no Feed where it listed some withdraws every Feed", async () => {
  const { result, stateDir } = await replay("nofeed-withdraws");
  const shops = lines(join(result.dir, "shops.jsonl")).map((l) => JSON.parse(l));
  assert.equal(shops[0].outcome, "no_feed");
  const retired = lines(join(result.dir, "retired.jsonl")).map((l) => JSON.parse(l));
  assert.equal(retired.length, 8, "two FR, two DE, three GB and one CA offer");
  assert.ok(retired.every((r) => r.reason === "withdrawn" && r.retired_by_organization_sheet_url !== null));
  assert.equal(lines(join(result.dir, "feeds.jsonl")).length, 0);
  const state = JSON.parse(readFileSync(join(stateDir, "shop.example.json"), "utf8"));
  assert.deepEqual(state.feeds, {});
  assert.deepEqual(state.offers, {});
});

test("redirects: a same-host redirect is a note; a redirect off the listed host makes the Feed invalid", async () => {
  const { result } = await replay("redirects");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  const fr = feeds.find((f) => f.feed_url.endsWith("fr-eur.fr.json"));
  assert.equal(fr.outcome, "fetched");
  assert.match(fr.notes, /served from https:\/\/shop\.example\/pagefront\/commerce\/feed\/fr-eur\.fr\.moved\.json/);
  assert.equal(lines(join(result.dir, "offers.fr-eur.jsonl")).length, 2, "the identity is the listed address; the rows are kept under it");
  const de = feeds.find((f) => f.feed_url.endsWith("de-eur.de.json"));
  assert.equal(de.outcome, "invalid");
  assert.match(de.notes, /served from another host, cdn\.shop\.example/);
  assert.ok(!existsSync(join(result.dir, "offers.de-eur.jsonl")));
});

test("the linking contract: a Feed names the organization sheet by its listed address, whatever address answered", async () => {
  const moved = ORGANIZATION_URL.replace("shop.en.json", "shop.moved.json");
  const go = async (options) => {
    const shop = createShop(options);
    const root = mkdtempSync(join(tmpdir(), "pagefront-harvest-"));
    const result = await run({ shops: ["https://shop.example"], outDir: join(root, "out"), stateDir: join(root, "state"), now: DAY1, force: false, fetch: shop.fetch, resolveTxt: shop.resolveTxt, parquet: false });
    const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
    return feeds.find((f) => f.feed_url.endsWith("fr-eur.fr.json"));
  };
  // The entry point lists the address the Feeds name, and the sheet answers from another.
  const named = await go({ redirects: { [new URL(ORGANIZATION_URL).pathname]: moved } });
  assert.equal(named.outcome, "fetched");
  // The entry point lists another address; the final address and the envelope `sheet_url` are the ones the Feeds name.
  const unnamed = await go({ carrier: "robots", robots: `Pagefront: ${moved}\n`, redirects: { [new URL(moved).pathname]: ORGANIZATION_URL } });
  assert.equal(unnamed.outcome, "discarded");
  assert.match(unnamed.notes, /does not name the organization sheet .*shop\.moved\.json/);
});

test("three-shops: one harvested by the robots carrier, one with no entry point, one with no feed", async () => {
  const { result } = await replay("three-shops");
  const shops = lines(join(result.dir, "shops.jsonl")).map((l) => JSON.parse(l));
  assert.deepEqual(shops.map((s) => [s.shop, s.outcome, s.carrier]), [
    ["https://shop.example", "harvested", "robots"],
    ["https://www.two.example", "no_entry_point", null],
    ["https://three.example", "no_feed", "well-known"],
  ]);
  assert.equal(shops[1].resolved_origin, "https://two.example");
});

test("the Parquet twin of each table carries the same rows and the same columns", async () => {
  const { result } = await replay("first", { parquet: true });
  for (const file of readdirSync(result.dir).filter((f) => f.endsWith(".jsonl"))) {
    const pq = join(result.dir, file.replace(".jsonl", ".parquet"));
    assert.ok(existsSync(pq), pq);
    const buffer = await asyncBufferFromFile(pq);
    const metadata = await parquetMetadataAsync(buffer);
    assert.equal(Number(metadata.num_rows), lines(join(result.dir, file)).length, file);
    const columns = parquetSchema(metadata).children.map((c) => c.element.name);
    assert.deepEqual(columns, TABLES[tableOf(file)].map((c) => c.name), file);
    if (lines(join(result.dir, file)).length > 0) {
      const rows = await parquetReadObjects({ file: buffer });
      const first = JSON.parse(lines(join(result.dir, file))[0]);
      for (const [k, v] of Object.entries(first)) {
        const got = rows[0][k];
        if (v === null) assert.equal(got, null, `${file} ${k}`);
        else if (typeof v === "number") assert.equal(Number(got), v, `${file} ${k}`);
        else assert.equal(got, v, `${file} ${k}`);
      }
    }
  }
});
