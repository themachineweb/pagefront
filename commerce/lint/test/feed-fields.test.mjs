/**
 * The feed fields (product.md: "Offers", "Pack quantity", "Adult content"),
 * Product Sheet spec 0.13.0, unreleased: `itemCondition` required on every
 * Offer, `pagefront:packQuantity` and `pagefront:adultContent` admitted. The
 * fixtures of PDP-E-026, PDP-W-051 and PDP-W-052 declare release 0.7.0,
 * whose product schema is the editable head: this file validates them at
 * Layer 1 against that head under the test manifest (the `fires` fixtures
 * of PDP-E-026 failing it on purpose, since the head requires the field),
 * and checks the head's shape for the three fields.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

const here = dirname(fileURLToPath(import.meta.url));
const PRODUCT_HEAD = JSON.parse(readFileSync(join(here, "..", "..", "spec", "product.json"), "utf8"));
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));

function withHead(fn) {
  installTestManifest({ manifest: TEST_MANIFEST, schemas: { [PRODUCT_HEAD.$id]: PRODUCT_HEAD } });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));

const RULES = ["pdp-e-026", "pdp-w-051", "pdp-w-052"];
// The head requires itemCondition on every Offer: an Offer without it, or with a blank one, fails Layer 1.
const SCHEMA_REFUSES = new Set(["pdp-e-026/fires.json", "pdp-e-026/fires-blank.json"]);

let checked = 0;
for (const rule of RULES) {
  for (const file of readdirSync(join(here, "fixtures", rule)).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    checked++;
    test(`${rule}/${file} at Layer 1 against the schema its release resolves to`, () => {
      const sheet = fixture(rule, file);
      const errors = withHead(() => schemaErrorsFor(sheet));
      if (SCHEMA_REFUSES.has(`${rule}/${file}`)) {
        assert.equal(sheet.release, "0.7.0");
        assert.ok(errors.some((e) => e.instancePath.startsWith("/data/offers/0") && /itemCondition/.test(JSON.stringify(e))), JSON.stringify(errors));
      } else {
        assert.deepEqual(errors, [], `${rule}/${file}: ${JSON.stringify(errors)}`);
      }
    });
  }
}
test("the Layer 1 check covered every fixture of the three rules", () => {
  assert.ok(checked >= 10, `${checked} fixtures`);
});

test("the head requires itemCondition on an Offer and admits the two new terms", () => {
  assert.deepEqual(PRODUCT_HEAD.$defs.offer.required, ["@type", "itemCondition"]);
  assert.deepEqual(PRODUCT_HEAD.$defs.aggregateOffer.required, ["@type", "lowPrice", "highPrice", "priceCurrency"]);
  const pack = { type: "integer", minimum: 2 };
  assert.deepEqual(PRODUCT_HEAD.$defs.dataBlock.properties["pagefront:packQuantity"], pack);
  assert.deepEqual(PRODUCT_HEAD.$defs.variantEntry.properties["pagefront:packQuantity"], pack);
  assert.deepEqual(PRODUCT_HEAD.$defs.dataBlock.properties["pagefront:adultContent"], { type: "boolean" });
  assert.equal(PRODUCT_HEAD.$defs.variantEntry.properties["pagefront:adultContent"], undefined);
});

test("the head refuses a pack of one, a non-integer pack and a non-boolean flag", () => {
  const base = fixture("pdp-w-052", "clean-no-flag.json");
  const withData = (patch) => {
    const sheet = JSON.parse(JSON.stringify(base));
    Object.assign(sheet.data, patch);
    return withHead(() => schemaErrorsFor(sheet));
  };
  assert.notEqual(withData({ "pagefront:packQuantity": 1 }).length, 0);
  assert.notEqual(withData({ "pagefront:packQuantity": 2.5 }).length, 0);
  assert.notEqual(withData({ "pagefront:adultContent": "yes" }).length, 0);
  assert.deepEqual(withData({ "pagefront:packQuantity": 2 }), []);
  assert.deepEqual(withData({ "pagefront:adultContent": false }), []);
});

test("at release 0.6.0 an Offer without itemCondition still validates: the requirement is 0.13.0's", () => {
  const sheet = fixture("pdp-e-026", "clean-earlier-release.json");
  assert.equal(sheet.release, "0.6.0");
  assert.equal(sheet.data.offers[0].itemCondition, undefined);
  assert.deepEqual(withHead(() => schemaErrorsFor(sheet)), []);
});
