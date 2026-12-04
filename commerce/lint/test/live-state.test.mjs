/**
 * The live-state feed (commerce/spec/live-state.md) and the field that
 * declares it, `pagefront:liveState` on a seller sheet (organization.md,
 * "Seller block"), both unreleased. The fixtures of ORG-E-005 and
 * ORG-E-006 declare release 0.7.0, whose organization schema (0.7.0) is
 * the editable head and not yet frozen: this file validates them at
 * Layer 1 against that head under the test manifest, checks that the head
 * types the field as the spec says, and validates the feed example of
 * live-state.md against the feed's editable schema head, live-state.json,
 * along with the shapes that head must refuse.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020Module from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";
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

// --- The sheet side: the fixtures validate against the organization head.

let checked = 0;
for (const rule of ["org-e-005", "org-e-006"]) {
  const fixtureDir = join(here, "fixtures", rule);
  for (const file of readdirSync(fixtureDir).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    checked++;
    test(`${rule}/${file} is valid at Layer 1 against the schema its release resolves to`, () => {
      const sheet = JSON.parse(readFileSync(join(fixtureDir, file), "utf8"));
      const errors = withHeads(() => schemaErrorsFor(sheet));
      // fires-relative carries a relative path and a number as feed URLs on
      // purpose: the head types the two URLs as `uri` strings, so Layer 1
      // reports both, and ORG-E-006 reports them for callers that lint
      // without validating.
      if (file === "fires-relative.json") {
        assert.deepEqual(
          errors.map((e) => `${e.instancePath} ${e.keyword}`).sort(),
          ["/data/pagefront:liveState/availability format", "/data/pagefront:liveState/pricing type"],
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

test("the organization head is spec 0.7.0 and types pagefront:liveState as two required URLs and nothing else", () => {
  assert.equal(ORGANIZATION_HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/organization/v0.7.0.json");
  const field = ORGANIZATION_HEAD.$defs.dataBlock.properties["pagefront:liveState"];
  assert.deepEqual(field.required, ["availability", "pricing"]);
  assert.deepEqual(Object.keys(field.properties), ["availability", "pricing"]);
  assert.equal(field.additionalProperties, false);
  for (const name of ["availability", "pricing"]) {
    assert.deepEqual(field.properties[name], { type: "string", format: "uri" });
  }
  // A sheet declaring the field with a third member fails Layer 1.
  const sheet = JSON.parse(readFileSync(join(here, "fixtures", "org-e-005", "clean.json"), "utf8"));
  sheet.data["pagefront:liveState"].stock = "https://merchant.example/stock.json";
  const errors = withHeads(() => schemaErrorsFor(sheet));
  assert.equal(errors.length, 1, JSON.stringify(errors));
  assert.equal(errors[0].keyword, "additionalProperties");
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

test("the feed head's $id follows the schema URL template for live-state 0.1.0", () => {
  assert.equal(FEED_HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json");
  assert.equal(FEED_HEAD.properties.format_version.const, "0.1.0");
});

test("the feed example of live-state.md validates against the feed head", () => {
  const feed = exampleFeed();
  assert.equal(feed.records.length, 3);
  assert.ok(validateFeed(feed), JSON.stringify(validateFeed.errors));
});

const record = (overrides) => ({ "@id": "https://merchant.com/products/aurora-jumper#offer-s", areaServed: "FR", ...overrides });
const feedWith = (...records) => ({ format_version: "0.1.0", generated_at: "2026-12-04T09:30:00Z", records });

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

test("the feed head refuses an empty feed object, a wrong format_version and a property beside the three", () => {
  assert.equal(validateFeed({}), false);
  assert.equal(validateFeed({ ...feedWith(), format_version: "0.2.0" }), false);
  assert.equal(validateFeed({ ...feedWith(), seller: "Maison Example" }), false);
  assert.ok(validateFeed(feedWith()), "an empty records array is a valid feed");
});
