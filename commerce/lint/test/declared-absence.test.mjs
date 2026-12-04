/**
 * Declared absence (vocabulary.md, "Declared absence"): `pagefront:absent` on
 * the Product, Organization and Collection Sheets, unreleased, and the
 * removal of `pagefront:priceOnRequest`. The fixtures of the fourteen rules
 * declare release 0.7.0, whose product (0.13.0), organization (0.7.0) and
 * collection (0.3.0) schemas are the editable heads: this file validates
 * them at Layer 1 against those heads under the test manifest, checks the
 * heads' shape for the term, checks that the property sets the unknown-
 * property warnings read are the heads', and checks the price-on-request
 * rewrite: the old object fails the product head, the new entry satisfies
 * the Offer's price requirement.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";
import * as NODES from "../dist/rules/absent-nodes.js";
import { ABSENCE_REASONS, ABSENCE_METHODS } from "../dist/rules/absent.js";

const here = dirname(fileURLToPath(import.meta.url));
const specDir = join(here, "..", "..", "spec");
const spec = (name) => JSON.parse(readFileSync(join(specDir, name), "utf8"));
const PRODUCT_HEAD = spec("product.json");
const ORGANIZATION_HEAD = spec("organization.json");
const COLLECTION_HEAD = spec("collection.json");
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));

function withHeads(fn) {
  installTestManifest({
    manifest: TEST_MANIFEST,
    schemas: { [PRODUCT_HEAD.$id]: PRODUCT_HEAD, [ORGANIZATION_HEAD.$id]: ORGANIZATION_HEAD, [COLLECTION_HEAD.$id]: COLLECTION_HEAD },
  });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));

const RULES = ["pdp-e-023", "pdp-e-024", "pdp-e-025", "pdp-w-049", "pdp-w-050", "org-e-007", "org-e-008", "org-e-009", "org-w-012", "org-w-013", "col-e-006", "col-e-007", "col-e-008", "col-w-008"];
// Fixtures the schema itself refuses, on purpose: the rules report the same conditions for callers that lint without validating.
const SCHEMA_REFUSES = new Set(["pdp-e-024/fires-no-method.json", "pdp-e-024/fires-no-contact.json", "pdp-e-025/fires.json", "org-e-008/fires-no-method.json", "org-e-008/fires-no-contact.json", "org-e-009/fires.json", "col-e-007/fires-no-method.json", "col-e-007/fires-no-contact.json", "col-e-008/fires.json"]);

let checked = 0;
for (const rule of RULES) {
  for (const file of readdirSync(join(here, "fixtures", rule)).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    checked++;
    test(`${rule}/${file} at Layer 1 against the head its release resolves to`, () => {
      const sheet = fixture(rule, file);
      assert.equal(sheet.release, "0.7.0");
      const errors = withHeads(() => schemaErrorsFor(sheet));
      if (SCHEMA_REFUSES.has(`${rule}/${file}`)) {
        assert.notEqual(errors.length, 0, `${rule}/${file} should fail Layer 1`);
        // Ajv reports the entry's own error and, for an Offer, the other branch of the
        // offers oneOf as well; the entry is where the failure is.
        assert.ok(errors.some((e) => e.instancePath.includes("pagefront:absent")), JSON.stringify(errors));
      } else {
        assert.deepEqual(errors, [], `${rule}/${file}: ${JSON.stringify(errors)}`);
      }
    });
  }
}
test("the Layer 1 check covered every fixture of the fourteen rules", () => {
  assert.ok(checked >= 32, `${checked} fixtures`);
});

test("the heads type pagefront:absent on the nodes the specs admit, with the entry shape of the vocabulary", () => {
  const entry = (head) => head.$defs.absentEntry;
  for (const head of [PRODUCT_HEAD, ORGANIZATION_HEAD, COLLECTION_HEAD]) {
    const def = entry(head);
    assert.deepEqual(def.required, ["property", "reason"]);
    assert.deepEqual(def.properties.reason.enum, [...ABSENCE_REASONS]);
    assert.deepEqual(def.properties.method.enum, [...ABSENCE_METHODS]);
    assert.deepEqual(Object.keys(def.properties.contact.properties), ["url", "email", "telephone"]);
    assert.deepEqual(def.then, { required: ["method", "contact"] });
    assert.equal(def.additionalProperties, false);
  }
  const ref = { type: "array", items: { $ref: "#/$defs/absentEntry" } };
  for (const node of ["dataBlock", "variantEntry", "offer", "aggregateOffer"]) assert.deepEqual(PRODUCT_HEAD.$defs[node].properties["pagefront:absent"], ref, node);
  assert.deepEqual(ORGANIZATION_HEAD.$defs.dataBlock.properties["pagefront:absent"], ref);
  for (const node of ["dataBlock", "memberEntry"]) assert.deepEqual(COLLECTION_HEAD.$defs[node].properties["pagefront:absent"], ref, node);
  assert.equal(COLLECTION_HEAD.$id, "https://themachineweb.org/pagefront/spec/commerce/collection/v0.3.0.json");
  assert.equal(TEST_MANIFEST.releases.find((r) => r.release === "0.7.0").sheets.collection, "0.3.0");
});

test("the property sets the unknown-property warnings read are the heads' node properties", () => {
  const keys = (def) => Object.keys(def.properties).sort();
  assert.deepEqual([...NODES.PRODUCT_DATA_BLOCK].sort(), keys(PRODUCT_HEAD.$defs.dataBlock));
  assert.deepEqual([...NODES.PRODUCT_VARIANT_ENTRY].sort(), keys(PRODUCT_HEAD.$defs.variantEntry));
  assert.deepEqual([...NODES.PRODUCT_OFFER].sort(), keys(PRODUCT_HEAD.$defs.offer));
  assert.deepEqual([...NODES.PRODUCT_AGGREGATE_OFFER].sort(), keys(PRODUCT_HEAD.$defs.aggregateOffer));
  assert.deepEqual([...NODES.ORGANIZATION_DATA_BLOCK].sort(), keys(ORGANIZATION_HEAD.$defs.dataBlock));
  assert.deepEqual([...NODES.COLLECTION_DATA_BLOCK].sort(), keys(COLLECTION_HEAD.$defs.dataBlock));
  assert.deepEqual([...NODES.COLLECTION_MEMBER_ENTRY].sort(), keys(COLLECTION_HEAD.$defs.memberEntry));
  assert.ok(NODES.ORGANIZATION_LOCATION.has("openingHoursSpecification"));
});

test("priceOnRequest is gone from the product head, and a price on request is an Offer entry naming price", () => {
  assert.equal(PRODUCT_HEAD.$defs.priceOnRequest, undefined);
  assert.equal(PRODUCT_HEAD.$defs.offer.properties["pagefront:priceOnRequest"], undefined);
  assert.ok(!JSON.stringify(PRODUCT_HEAD).includes("riceOnRequest"));
  const base = fixture("pdp-w-050", "clean.json");
  const offer = base.data.offers[0];
  delete offer.price;
  delete offer.priceSpecification;
  // Silent on the price: the Offer's price requirement is unmet.
  assert.notEqual(withHeads(() => schemaErrorsFor(base)).length, 0);
  // The old object: refused by the head.
  offer["pagefront:priceOnRequest"] = { "@type": "pagefront:PriceOnRequest", method: "quote_form", contactUrl: "https://merchant.example/quote" };
  assert.notEqual(withHeads(() => schemaErrorsFor(base)).length, 0);
  delete offer["pagefront:priceOnRequest"];
  // The entry: satisfies it.
  offer["pagefront:absent"] = [{ property: "price", reason: "onRequest", method: "quote_form", contact: { url: "https://merchant.example/quote" }, note: "Quoted per configuration." }];
  assert.deepEqual(withHeads(() => schemaErrorsFor(base)), []);
  // An entry for another property does not.
  offer["pagefront:absent"] = [{ property: "warranty", reason: "none" }];
  assert.notEqual(withHeads(() => schemaErrorsFor(base)).length, 0);
});

test("the schema refuses a reason outside the enum, a contact with none of its three members, and an onRequest entry without its route", () => {
  const base = fixture("pdp-w-050", "clean.json");
  const absent = (entry) => {
    const sheet = JSON.parse(JSON.stringify(base));
    delete sheet.data.gtin13;
    sheet.data["pagefront:absent"] = [entry];
    return withHeads(() => schemaErrorsFor(sheet));
  };
  assert.notEqual(absent({ property: "gtin", reason: "unknown" }).length, 0);
  assert.notEqual(absent({ property: "gtin", reason: "onRequest", method: "email", contact: {} }).length, 0);
  assert.notEqual(absent({ property: "gtin", reason: "onRequest", method: "email" }).length, 0);
  assert.notEqual(absent({ property: "gtin", reason: "onRequest", contact: { email: "a@merchant.example" } }).length, 0);
  assert.notEqual(absent({ property: "gtin", reason: "undisclosed", extra: true }).length, 0);
  assert.deepEqual(absent({ property: "gtin", reason: "onRequest", method: "email", contact: { email: "a@merchant.example" }, note: "Ask us." }), []);
  assert.deepEqual(absent({ property: "gtin", reason: "none" }), []);
});
