/**
 * The live-state feed (commerce/spec/live-state.md) and the field that
 * declares it, `pagefront:liveState` on a seller sheet (organization.md,
 * "Seller block"), both unreleased. The fixtures of ORG-E-005 and
 * ORG-E-006 declare release 0.7.0, whose organization schema (0.7.0) is
 * the editable head and not yet frozen: this file validates them at
 * Layer 1 against that head under the test manifest, checks that the head
 * types the field as the spec says, expands a sheet carrying the field
 * with the vocabulary's JSON-LD context to see the feed terms land in the
 * Pagefront namespace, and validates the feed example of live-state.md
 * against the feed's editable schema head, live-state.json, along with the
 * shapes that head must refuse.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020Module from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";
import jsonld from "jsonld";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const addFormats = addFormatsModule.default ?? addFormatsModule;

const here = dirname(fileURLToPath(import.meta.url));
const specDir = join(here, "..", "..", "spec");
const spec = (name) => JSON.parse(readFileSync(join(specDir, name), "utf8"));
const PRODUCT_HEAD = spec("product.json");
const ORGANIZATION_HEAD = spec("organization.json");
const FEED_HEAD = spec("live-state.json");
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
const PAGEFRONT = "https://themachineweb.org/pagefront/vocabulary/";

function withHeads(fn) {
  installTestManifest({
    manifest: TEST_MANIFEST,
    schemas: { [PRODUCT_HEAD.$id]: PRODUCT_HEAD, [ORGANIZATION_HEAD.$id]: ORGANIZATION_HEAD },
  });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}

const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));

// --- The sheet side: the fixtures validate against the organization head.

let checked = 0;
for (const rule of ["org-e-005", "org-e-006"]) {
  const fixtureDir = join(here, "fixtures", rule);
  for (const file of readdirSync(fixtureDir).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    checked++;
    test(`${rule}/${file} is valid at Layer 1 against the schema its release resolves to`, () => {
      const errors = withHeads(() => schemaErrorsFor(fixture(rule, file)));
      // fires-relative carries a relative path and a number as feed URLs on
      // purpose: the head types the two URLs as `uri` strings, so Layer 1
      // reports both, and ORG-E-006 reports them for callers that lint
      // without validating.
      if (file === "fires-relative.json") {
        assert.deepEqual(
          errors.map((e) => `${e.instancePath} ${e.keyword}`).sort(),
          ["/data/pagefront:liveState/availabilityFeed format", "/data/pagefront:liveState/pricingFeed type"],
          JSON.stringify(errors)
        );
        return;
      }
      assert.deepEqual(errors, [], `${rule}/${file}: ${JSON.stringify(errors)}`);
    });
  }
}
test("the Layer 1 check covered the six fixtures of ORG-E-005 and ORG-E-006", () => {
  assert.equal(checked, 6);
});

test("the organization head is spec 0.7.0 and types pagefront:liveState as a pagefront:LiveState object with at least one feed URL and nothing else", () => {
  assert.equal(ORGANIZATION_HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/organization/v0.7.0.json");
  assert.deepEqual(ORGANIZATION_HEAD.$defs.dataBlock.properties["pagefront:liveState"], { $ref: "#/$defs/liveState" });
  const def = ORGANIZATION_HEAD.$defs.liveState;
  assert.deepEqual(def.required, ["@type"]);
  assert.deepEqual(def.properties["@type"], { const: "pagefront:LiveState" });
  assert.deepEqual(Object.keys(def.properties), ["@type", "availabilityFeed", "pricingFeed"]);
  assert.equal(def.additionalProperties, false);
  for (const name of ["availabilityFeed", "pricingFeed"]) {
    assert.deepEqual(def.properties[name], { type: "string", format: "uri" });
  }
  assert.deepEqual(def.anyOf, [{ required: ["availabilityFeed"] }, { required: ["pricingFeed"] }]);
});

const liveStateVariant = (liveState) => {
  const sheet = fixture("org-e-005", "clean.json");
  sheet.data["pagefront:liveState"] = liveState;
  return withHeads(() => schemaErrorsFor(sheet));
};

test("the head accepts one feed URL alone and refuses an object with neither, without its type, or with a third member", () => {
  const url = "https://merchant.example/pagefront/commerce/live-state.json";
  assert.deepEqual(liveStateVariant({ "@type": "pagefront:LiveState", pricingFeed: url }), []);
  assert.deepEqual(liveStateVariant({ "@type": "pagefront:LiveState", availabilityFeed: url }), []);
  assert.notEqual(liveStateVariant({ "@type": "pagefront:LiveState" }).length, 0);
  assert.notEqual(liveStateVariant({ availabilityFeed: url, pricingFeed: url }).length, 0);
  assert.notEqual(liveStateVariant({ "@type": "LiveState", availabilityFeed: url }).length, 0);
  const third = liveStateVariant({ "@type": "pagefront:LiveState", availabilityFeed: url, stock: url });
  assert.equal(third.length, 1, JSON.stringify(third));
  assert.equal(third[0].keyword, "additionalProperties");
});

// --- The context: the feed terms expand in the Pagefront namespace.

/** The JSON-LD context block published in vocabulary.md, read from the document so the two cannot drift. */
function vocabularyContext() {
  const doc = readFileSync(join(specDir, "vocabulary.md"), "utf8");
  const section = doc.slice(doc.indexOf("\n## JSON-LD Context"));
  const block = /```json\n([\s\S]*?)```/.exec(section);
  assert.ok(block, "vocabulary.md carries the context block as a JSON block");
  return JSON.parse(block[1])["@context"];
}

// Schema.org's context declares a vocabulary, so an unmapped bare key would
// expand under it. The stub stands in for the remote document, which the
// test never fetches.
const SCHEMA_ORG = { "@context": { "@vocab": "http://schema.org/" } };
const documentLoader = async (url) => {
  if (url === "https://schema.org" || url === "https://schema.org/") {
    return { contextUrl: null, document: SCHEMA_ORG, documentUrl: url };
  }
  throw new Error(`the test fetches no remote context: ${url}`);
};

test("an organization sheet carrying pagefront:liveState expands its feed terms into the Pagefront namespace, under the vocabulary's context", async () => {
  const data = fixture("org-e-005", "clean.json").data;
  data["@context"] = ["https://schema.org", vocabularyContext()];
  const [org] = await jsonld.expand(data, { documentLoader });
  const [liveState] = org[`${PAGEFRONT}liveState`];
  assert.deepEqual(liveState["@type"], [`${PAGEFRONT}LiveState`]);
  for (const term of ["availabilityFeed", "pricingFeed"]) {
    assert.deepEqual(liveState[`${PAGEFRONT}${term}`], [{ "@id": "https://merchant.example/pagefront/commerce/live-state.json" }], term);
    assert.equal(liveState[`http://schema.org/${term}`], undefined, `${term} must not expand under schema.org`);
  }
  for (const key of Object.keys(liveState)) {
    assert.ok(!key.startsWith("http://schema.org/"), `${key} landed in schema.org`);
  }
});

test("the vocabulary's context maps the live-state terms as the spec says: the property an embedded object, the two feeds IRI references, the type aliased", () => {
  const ctx = vocabularyContext();
  assert.deepEqual(ctx.liveState, { "@id": "pagefront:liveState" });
  assert.deepEqual(ctx.availabilityFeed, { "@id": "pagefront:availabilityFeed", "@type": "@id" });
  assert.deepEqual(ctx.pricingFeed, { "@id": "pagefront:pricingFeed", "@type": "@id" });
  assert.equal(ctx.LiveState, "pagefront:LiveState");
  assert.equal(ctx.Gemstone, "pagefront:Gemstone");
  assert.deepEqual(ctx.gemstone, { "@id": "pagefront:gemstone" });
});

// --- The feed side: the example of live-state.md and the shapes the head refuses.

// The options compile-validators.mjs uses for the sheet schemas.
const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
addFormats(ajv);
const validateFeed = ajv.compile(FEED_HEAD);

/** The feed example of live-state.md, read from the document so that the two cannot drift. */
function exampleFeed() {
  const doc = readFileSync(join(specDir, "live-state.md"), "utf8");
  const blocks = [...doc.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
  const feed = blocks.find((b) => b.trimStart().startsWith("{") && b.includes('"records"'));
  assert.ok(feed, "live-state.md carries the feed example as a JSON block");
  return JSON.parse(feed);
}

/** The declaration example of live-state.md: it validates against the organization head's definition. */
function exampleDeclaration() {
  const doc = readFileSync(join(specDir, "live-state.md"), "utf8");
  const block = [...doc.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]).find((b) => b.trimStart().startsWith('"pagefront:liveState"'));
  assert.ok(block, "live-state.md carries the declaration example as a JSON block");
  return JSON.parse(`{${block}}`)["pagefront:liveState"];
}

test("the feed head's $id follows the schema URL template for live-state 0.1.0, and the feed carries its own version field", () => {
  assert.equal(FEED_HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json");
  assert.deepEqual(FEED_HEAD.required, ["live_state_version", "generated_at", "records"]);
  assert.equal(FEED_HEAD.properties.live_state_version.const, "0.1.0");
  assert.equal(FEED_HEAD.properties.format_version, undefined);
});

test("the feed example of live-state.md validates against the feed head, and its declaration example against the organization head", () => {
  const feed = exampleFeed();
  assert.equal(feed.records.length, 3);
  assert.ok(validateFeed(feed), JSON.stringify(validateFeed.errors));
  const declaration = exampleDeclaration();
  assert.equal(declaration["@type"], "pagefront:LiveState");
  const sheet = fixture("org-e-005", "clean.json");
  sheet.canonical_url = "https://merchant.com/pages/about";
  sheet.data["pagefront:liveState"] = declaration;
  assert.deepEqual(withHeads(() => schemaErrorsFor(sheet)), []);
});

const record = (overrides) => ({ "@id": "https://merchant.com/products/aurora-jumper#offer-s", areaServed: "FR", ...overrides });
const feedWith = (...records) => ({ live_state_version: "0.1.0", generated_at: "2026-12-04T09:30:00Z", records });

const REFUSED = [
  ["a record with two identifiers", record({ sku: "AUR-JMP-M", availability: "https://schema.org/InStock", price: "1.00", priceCurrency: "EUR" })],
  ["a record with no identifier", { areaServed: "FR", availability: "https://schema.org/SoldOut" }],
  ["a record without areaServed", { "@id": "x", availability: "https://schema.org/SoldOut" }],
  ["a record with nothing current", record({})],
  ["a buyable availability without a price", record({ availability: "https://schema.org/InStock" })],
  ["a price without its currency", record({ price: "10.00" })],
  ["a currency without its price", record({ priceCurrency: "EUR" })],
  ["a negative price", record({ price: -1, priceCurrency: "EUR" })],
  ["a tax basis carrying more than the flag", record({ priceSpecification: { valueAddedTaxIncluded: true, price: "10.00" } })],
  ["a record describing the product", record({ availability: "https://schema.org/SoldOut", name: "Aurora jumper" })],
  ["an availability outside Schema.org's values", record({ availability: "in stock" })],
  ["a gtin of the wrong length", { gtin: "12345", areaServed: "FR", availability: "https://schema.org/SoldOut" }],
];
for (const [label, rec] of REFUSED) {
  test(`the feed head refuses ${label}`, () => {
    assert.equal(validateFeed(feedWith(rec)), false);
  });
}

const ACCEPTED = [
  ["an unavailable record without a price", record({ availability: "https://schema.org/OutOfStock" })],
  ["a price alone", record({ price: 10, priceCurrency: "EUR" })],
  ["a tax basis alone", record({ priceSpecification: { "@type": "PriceSpecification", valueAddedTaxIncluded: false } })],
  ["the http form of the availability URI", record({ availability: "http://schema.org/SoldOut" })],
  ["a 13-digit gtin", { gtin: "4006381333931", areaServed: "GB", availability: "https://schema.org/Discontinued" }],
];
for (const [label, rec] of ACCEPTED) {
  test(`the feed head accepts ${label}`, () => {
    assert.ok(validateFeed(feedWith(rec)), JSON.stringify(validateFeed.errors));
  });
}

test("the feed head refuses an empty feed object, a wrong version, the sheet envelope's version field and a property beside the three", () => {
  assert.equal(validateFeed({}), false);
  assert.equal(validateFeed({ ...feedWith(), live_state_version: "0.2.0" }), false);
  assert.equal(validateFeed({ format_version: "0.1.0", generated_at: "2026-12-04T09:30:00Z", records: [] }), false);
  assert.equal(validateFeed({ ...feedWith(), seller: "Maison Example" }), false);
  assert.ok(validateFeed(feedWith()), "an empty records array is a valid feed");
});
