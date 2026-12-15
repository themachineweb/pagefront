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
import { readFileSync, readdirSync, existsSync, statSync, copyFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { asyncBufferFromFile, parquetMetadataAsync, parquetSchema, parquetReadObjects } from "hyparquet";
import { TABLES } from "../dist/index.js";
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
    const outcomes = {};
    for (const line of lines(join(result.dir, "feeds.jsonl"))) outcomes[JSON.parse(line).outcome] = (outcomes[JSON.parse(line).outcome] ?? 0) + 1;
    assert.deepEqual(r.feeds.by_outcome, outcomes);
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
  assert.equal(feeds.length, 7);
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
  assert.equal(lines(join(result.dir, "offers.ca-cad.jsonl")).map((l) => JSON.parse(l).lint_verdict)[0], "warnings");
  const us = feeds.find((f) => f.feed_url.endsWith("us-usd.en.json"));
  assert.equal(us.outcome, "invalid");
  assert.equal(us.lint_verdict, "invalid");
  assert.ok(!existsSync(join(result.dir, "offers.us-usd.jsonl")), "a file that is no Feed produces no rows");
  for (const f of feeds) assert.equal(f.release, "0.7.0");
});

test("unchanged: a 304 on every file leaves the state and the offers output unchanged", async () => {
  const { runs, stateDir, result } = await replay("unchanged");
  const stateFile = join(stateDir, "shop.example.json");
  const afterFirst = JSON.parse(readFileSync(stateFile, "utf8"));
  // Replay the first run alone to read the state as the first run left it.
  const only = await replay("first");
  const before = JSON.parse(readFileSync(join(only.stateDir, "shop.example.json"), "utf8"));
  assert.deepEqual(afterFirst.offers, before.offers);
  for (const [url, feed] of Object.entries(before.feeds)) {
    // The invalid file has no ETag to send and is fetched again; its failure count moves.
    if (url.endsWith("us-usd.en.json")) continue;
    assert.deepEqual(afterFirst.feeds[url], feed, url);
  }
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  assert.equal(feeds.filter((f) => f.outcome === "not_modified").length, 6);
  assert.ok(!readdirSync(result.dir).some((f) => f.startsWith("offers.")), "no offers file is written for a run that read nothing new");
  const second = runs[1].shops[0].requests.filter((q) => q.url.includes("/feed/"));
  assert.ok(second.every((q) => q.headers["if-none-match"] !== undefined || q.url.endsWith("us-usd.en.json")), "conditional headers on every feed the state knows");
});

test("fresh: before expires_at nothing is fetched; forced, it is", async () => {
  const fresh = await replay("fresh");
  assert.deepEqual(fresh.result.report.feeds.by_outcome, { fresh: 6, invalid: 1 });
  assert.ok(!fresh.runs[1].shops[0].requests.some((q) => q.url.includes("/feed/") && !q.url.endsWith("us-usd.en.json")));
  const forced = await replay("forced");
  assert.deepEqual(forced.result.report.feeds.by_outcome, { invalid: 1, not_modified: 6 });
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
});

test("errors-prove-nothing and empty-proves-nothing retire nothing and say why", async () => {
  const errors = await replay("errors-prove-nothing");
  assert.equal(errors.result.report.retired, 0);
  assert.match(errors.result.report.questions.join("\n"), /lint errors; the set proves no absence/);
  assert.equal(lines(join(errors.result.dir, "offers.fr-eur.jsonl")).map((l) => JSON.parse(l).lint_verdict)[0], "errors", "rows from a feed with errors are kept, marked");
  const empty = await replay("empty-proves-nothing");
  assert.equal(empty.result.report.retired, 0);
  assert.match(empty.result.report.questions.join("\n"), /complete set is empty/);
});

test("fresh-split-proves-nothing: a set with a file not read this run retires nothing", async () => {
  const { result } = await replay("fresh-split-proves-nothing");
  const feeds = lines(join(result.dir, "feeds.jsonl")).map((l) => JSON.parse(l));
  const gb = Object.fromEntries(feeds.filter((f) => f.market_country === "GB").map((f) => [f.feed_url.split("/feed/")[1], f.outcome]));
  assert.deepEqual(gb, { "gb-gbp.en.json": "fetched", "gb-gbp.en/a.json": "fresh", "gb-gbp.en/b.json": "fresh" });
  assert.equal(result.report.retired, 0);
  assert.match(result.report.questions.join("\n"), /gb-gbp\.en\.json: a file of the set was not read this run/);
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
