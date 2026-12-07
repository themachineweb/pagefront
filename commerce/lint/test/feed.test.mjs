/**
 * Tests for the Commerce Catalog Feed (feed.md): the editable schema head
 * (commerce/spec/feed.json, Catalog Feed spec 0.1.0, unreleased), the
 * sheet-type dispatch, the feed catalogue on the fixtures and on the
 * worked example (the Nitto Feed of the case study, derived from its
 * sheets), which validates at Layer 1 against the head and lints clean.
 * The catalogue applies from release 0.7.0, which landed on 2026-12-04 and
 * froze the head as feed/v0.1.0.json: the Layer 1, Layer 2 and end-to-end
 * tests run against the test manifest (test/manifest/releases.json), which
 * equals the bundled one, through the test-only hook; one test keeps the
 * production path, where 0.7.0 bundles the Feed and earlier releases do
 * not. ORG-W-014's fixtures are checked at
 * Layer 1 against the organization head here too. See test/README.md.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { validateAndLint, lintSheet, detectSheetType, feedCatalogue, organizationCatalogue, commerceCatalogue } from "../dist/index.js";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

const here = dirname(fileURLToPath(import.meta.url));
const specDir = join(here, "..", "..", "spec");
const HEAD = JSON.parse(readFileSync(join(specDir, "feed.json"), "utf8"));
const ORGANIZATION_HEAD = JSON.parse(readFileSync(join(specDir, "organization.json"), "utf8"));
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
const OPTS = { checkedAt: "2026-01-01T00:00:00Z", linterVersion: "0.0.0-test" };

function underTestManifest(fn) {
  installTestManifest({ manifest: TEST_MANIFEST, schemas: { [HEAD.$id]: HEAD, [ORGANIZATION_HEAD.$id]: ORGANIZATION_HEAD } });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));
const example = () => JSON.parse(readFileSync(join(here, "..", "..", "case-studies", "nitto", "nitto-feed-fr-eur.fr.json"), "utf8"));
const errorsFor = (doc) => underTestManifest(() => schemaErrorsFor(doc)).map((e) => [e.instancePath, e.keyword]);

const FEED_RULES = ["feed-e-001", "feed-e-002", "feed-e-003", "feed-e-004", "feed-e-005", "feed-w-001", "feed-w-002"];
// The head rejects what FEED-E-004 reports: no offer, several, an AggregateOffer.
const SCHEMA_REFUSES = new Set(["feed-e-004/fires-none.json", "feed-e-004/fires-several.json", "feed-e-004/fires-aggregate.json"]);

let checked = 0;
for (const rule of [...FEED_RULES, "org-w-014"]) {
  for (const file of readdirSync(join(here, "fixtures", rule)).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    checked++;
    test(`${rule}/${file} at Layer 1 against the head its release resolves to`, () => {
      const doc = fixture(rule, file);
      const errors = errorsFor(doc);
      if (doc.release !== "0.7.0") {
        // An earlier release bundles no Feed schema: Layer 1 says so, and nothing else.
        assert.deepEqual(errors, [["/release", "release"]]);
      } else if (SCHEMA_REFUSES.has(`${rule}/${file}`)) assert.ok(errors.some(([p]) => p.startsWith("/data/dataFeedElement/0/offers")), JSON.stringify(errors));
      else assert.deepEqual(errors, [], `${rule}/${file}`);
    });
  }
}
test("the Layer 1 check covered every fixture of the eight rules", () => {
  assert.ok(checked >= 20, `${checked} fixtures`);
});

test("the schema head names Catalog Feed spec 0.2.0, unreleased, and validates the worked example, which lints clean", () => {
  assert.equal(HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/feed/v0.2.0.json");
  assert.equal(TEST_MANIFEST.releases.find((r) => r.release === "0.7.0").sheets.feed, "0.1.0");
  assert.equal(TEST_MANIFEST.releases.find((r) => r.release === "0.8.0").sheets.feed, "0.2.0");
  const feed = example();
  assert.deepEqual(errorsFor(feed), []);
  assert.equal(feed.data.dataFeedElement.length, 5, "one element per variant offer of the Nitto jumper");
  const result = underTestManifest(() => validateAndLint(feed, OPTS));
  assert.equal(result.layer, 2);
  assert.deepEqual(result.report.summary, { errors: 0, warnings: 0, info: 0, rules_fired: [] });
  assert.equal(result.report.release, "0.7.0");
  assert.equal(result.report.sheet_spec_version, "0.1.0");
  assert.equal(result.report.catalogue_version, "0.27.0");
});

test("schema head: a Feed is no Sheet; the envelope has no page", () => {
  for (const field of ["canonical_url", "sheet_url", "format_version"]) {
    const doc = example();
    doc[field] = field === "format_version" ? "0.9" : "https://www.nittoknitwear.com/";
    assert.ok(errorsFor(doc).some(([p, k]) => p === "" && k === "additionalProperties"), `${field} is rejected`);
  }
  for (const field of ["$schema", "release", "schema_org_version", "generated_at", "data"]) {
    const doc = example();
    delete doc[field];
    assert.ok(errorsFor(doc).some(([p, k]) => p === "" && k === "required"), `${field} is required`);
  }
  const optional = example();
  delete optional.expires_at;
  delete optional.feed_url;
  assert.deepEqual(errorsFor(optional), []);
});

test("schema head: the data block requires the Feed's identity, market, language, provider and elements", () => {
  for (const field of ["@context", "@type", "@id", "name", "inLanguage", "provider", "dateModified", "pagefront:market", "dataFeedElement"]) {
    const doc = example();
    delete doc.data[field];
    assert.ok(errorsFor(doc).some(([p, k]) => p === "/data" && k === "required"), `${field} is required`);
  }
  const type = example();
  type.data["@type"] = "Dataset";
  assert.ok(errorsFor(type).some(([p, k]) => p === "/data/@type" && k === "const"));
  const market = example();
  market.data["pagefront:market"] = { addressCountry: "FR" };
  assert.ok(errorsFor(market).some(([p, k]) => p === "/data/pagefront:market" && k === "required"));
  market.data["pagefront:market"] = { addressCountry: "fr", priceCurrency: "EUR" };
  assert.ok(errorsFor(market).some(([p, k]) => p === "/data/pagefront:market/addressCountry" && k === "pattern"));
  const provider = example();
  delete provider.data.provider["pagefront:sheetUrl"];
  assert.ok(errorsFor(provider).some(([p, k]) => p === "/data/provider" && k === "required"));
  const entry = example();
  entry.data["pagefront:availableFeeds"] = [{ "@type": "DataFeed", url: "https://www.nittoknitwear.com/pagefront/commerce/feed/us-usd.en.json", inLanguage: "en" }];
  assert.ok(errorsFor(entry).some(([p, k]) => p === "/data/pagefront:availableFeeds/0" && k === "required"), "a feed entry carries its market");
  entry.data["pagefront:availableFeeds"][0]["pagefront:market"] = { addressCountry: "US", priceCurrency: "USD" };
  assert.deepEqual(errorsFor(entry), []);
});

test("schema head: an element is one Product with exactly one Offer and an identifier", () => {
  for (const field of ["@type", "@id", "pagefront:sheetUrl", "name", "description", "url", "image", "brand", "offers"]) {
    const doc = example();
    delete doc.data.dataFeedElement[0][field];
    assert.ok(errorsFor(doc).some(([p, k]) => p === "/data/dataFeedElement/0" && k === "required"), `${field} is required`);
  }
  const group = example();
  group.data.dataFeedElement[0]["@type"] = "ProductGroup";
  assert.ok(errorsFor(group).some(([p]) => p === "/data/dataFeedElement/0/@type"));
  const noId = example();
  delete noId.data.dataFeedElement[0].sku;
  assert.ok(errorsFor(noId).some(([p, k]) => p === "/data/dataFeedElement/0" && k === "anyOf"), "one identifier");
  const two = example();
  two.data.dataFeedElement[0].offers.push({ ...two.data.dataFeedElement[0].offers[0] });
  assert.ok(errorsFor(two).some(([p, k]) => p === "/data/dataFeedElement/0/offers" && k === "maxItems"));
  const condition = example();
  delete condition.data.dataFeedElement[0].offers[0].itemCondition;
  assert.ok(errorsFor(condition).some(([p, k]) => p === "/data/dataFeedElement/0/offers/0" && k === "required"), "the copied Offer requires itemCondition");
  const bundle = example();
  bundle.data.dataFeedElement[0]["pagefront:isBundle"] = "yes";
  assert.ok(errorsFor(bundle).some(([p, k]) => p === "/data/dataFeedElement/0/pagefront:isBundle" && k === "type"));
  bundle.data.dataFeedElement[0]["pagefront:isBundle"] = true;
  bundle.data.dataFeedElement[0]["pagefront:packQuantity"] = 3;
  assert.deepEqual(errorsFor(bundle), []);
});

test("the organization head admits pagefront:catalogFeed as feed entries", () => {
  const def = ORGANIZATION_HEAD.$defs.dataBlock.properties["pagefront:catalogFeed"];
  assert.deepEqual(def, { type: "array", items: { $ref: "#/$defs/feedEntry" } });
  assert.deepEqual(ORGANIZATION_HEAD.$defs.feedEntry.required, ["@type", "url", "inLanguage", "pagefront:market"]);
  assert.deepEqual(ORGANIZATION_HEAD.$defs.market, HEAD.$defs.market);
  assert.deepEqual(ORGANIZATION_HEAD.$defs.feedEntry, HEAD.$defs.feedEntry);
});

test("end to end under the test manifest: the release gate skips a lower declared release", () => {
  const earlier = fixture("feed-e-001", "clean-earlier-release.json");
  assert.equal(earlier.release, "0.6.0");
  // At 0.6.0 the test manifest bundles no Feed schema: Layer 1 says so, and Layer 2 is silent.
  assert.deepEqual(underTestManifest(() => validateAndLint(earlier, OPTS)), {
    layer: 1,
    schemaErrors: [{ instancePath: "/release", message: "release 0.6.0 bundles no Catalog Feed schema", keyword: "release" }],
  });
  assert.deepEqual(underTestManifest(() => lintSheet(earlier, OPTS)).summary.rules_fired, []);
});

test("sheet-type dispatch: $schema wins, the data block is the fallback, and no other catalogue runs", () => {
  const feed = example();
  assert.equal(detectSheetType(feed), "feed");
  const bare = example();
  delete bare.$schema;
  assert.equal(detectSheetType(bare), "feed");
  const noMarket = example();
  delete noMarket.$schema;
  delete noMarket.data["pagefront:market"];
  assert.equal(detectSheetType(noMarket), "product");
  const declared = example();
  declared.$schema = "https://themachineweb.org/pagefront/spec/commerce/product/v0.13.0.json";
  assert.equal(detectSheetType(declared), "product");
  const prefixes = (c) => new Set(c.rules.map((r) => r.id.split("-")[0]));
  assert.deepEqual([...prefixes(feedCatalogue)], ["FEED"]);
  assert.deepEqual([...prefixes(organizationCatalogue)], ["ORG"]);
  assert.deepEqual([...prefixes(commerceCatalogue)], ["PDP"]);
  assert.ok(underTestManifest(() => lintSheet(feed, OPTS)).findings.every((f) => f.rule.startsWith("FEED-")));
});

test("production path: release 0.7.0 bundles the Catalog Feed, earlier releases do not, and the legacy line never does", () => {
  const feed = example();
  const result = validateAndLint(feed, OPTS);
  assert.equal(result.layer, 2, JSON.stringify(result));
  assert.equal(result.report.release, "0.7.0");
  assert.equal(result.report.sheet_spec_version, "0.1.0");
  assert.deepEqual(result.report.summary.rules_fired, []);
  const earlier = example();
  earlier.release = "0.6.0";
  assert.deepEqual(validateAndLint(earlier, OPTS), {
    layer: 1,
    schemaErrors: [{ instancePath: "/release", message: "release 0.6.0 bundles no Catalog Feed schema", keyword: "release" }],
  });
  const legacy = example();
  delete legacy.release;
  delete legacy.$schema;
  legacy.format_version = "0.9";
  assert.equal(detectSheetType(legacy), "feed");
  assert.deepEqual(validateAndLint(legacy, OPTS).schemaErrors, [
    { instancePath: "/format_version", message: "the legacy draft line has no Catalog Feed schema", keyword: "format_version" },
  ]);
  assert.deepEqual(lintSheet(legacy, OPTS).summary.rules_fired, []);
});
