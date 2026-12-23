/**
 * `pagefront:suitability` ("Who it's for" in product.md), Product Sheet spec
 * 0.14.0, unreleased. The fixtures of PDP-E-027 to PDP-E-029 and PDP-W-053
 * to PDP-W-055 declare release 0.8.0, whose product schema is the editable
 * head: this file validates them at Layer 1 against that head under the test
 * manifest (the `fires` fixtures of the three errors failing it on purpose),
 * checks the head's shape, and checks the example of product.md against both
 * layers.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { lintSheet } from "../dist/index.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

const here = dirname(fileURLToPath(import.meta.url));
const spec = join(here, "..", "..", "spec");
const PRODUCT_HEAD = JSON.parse(readFileSync(join(spec, "product.json"), "utf8"));
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
const RULES = ["pdp-e-027", "pdp-e-028", "pdp-e-029", "pdp-w-053", "pdp-w-054", "pdp-w-055"];

function withHead(fn) {
  installTestManifest({ manifest: TEST_MANIFEST, schemas: { [PRODUCT_HEAD.$id]: PRODUCT_HEAD } });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));
const findings = (sheet) =>
  withHead(() => lintSheet(sheet, { checkedAt: "2026-01-01T00:00:00Z", linterVersion: "0.0.0-test" })).findings.filter((f) =>
    RULES.includes(f.rule.toLowerCase())
  );
const withSuitability = (value) => {
  const sheet = fixture("pdp-e-027", "clean.json");
  sheet.data["pagefront:suitability"] = value;
  return sheet;
};

for (const rule of RULES) {
  for (const file of readdirSync(join(here, "fixtures", rule)).filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))) {
    test(`${rule}/${file} at Layer 1 against the schema its release resolves to`, () => {
      const errors = withHead(() => schemaErrorsFor(fixture(rule, file)));
      if (rule.startsWith("pdp-e-") && file.startsWith("fires")) {
        assert.ok(errors.some((e) => e.instancePath.includes("pagefront:suitability")), JSON.stringify(errors));
      } else {
        assert.deepEqual(errors, []);
      }
    });
    test(`${rule}/${file} draws ${file.startsWith("fires") ? "its rule" : "none of the six rules"}`, () => {
      const ids = findings(fixture(rule, file)).map((f) => f.rule.toLowerCase());
      assert.deepEqual(ids, file.startsWith("fires") ? [rule] : []);
    });
  }
}

test("the head admits the object on the data block and on a variant entry, closed, with at least one field", () => {
  const ref = { $ref: "#/$defs/suitability" };
  assert.deepEqual(PRODUCT_HEAD.$defs.dataBlock.properties["pagefront:suitability"], ref);
  assert.deepEqual(PRODUCT_HEAD.$defs.variantEntry.properties["pagefront:suitability"], ref);
  const errors = (value) => withHead(() => schemaErrorsFor(withSuitability(value))).length;
  const type = { "@type": "pagefront:Suitability" };
  assert.equal(errors({ ...type, benefit: ["Neutral support"] }), 0);
  assert.notEqual(errors({ benefit: ["Neutral support"] }), 0, "no @type");
  assert.notEqual(errors({ ...type, benefit: ["a"], note: "x" }), 0, "an unknown member");
  assert.notEqual(errors({ ...type, benefit: ["a", "a"] }), 0, "a repeated entry");
  assert.notEqual(errors({ ...type, benefit: "a" }), 0, "a bare string");
  assert.notEqual(errors({ ...type, audienceType: "" }), 0, "an empty string");
  assert.notEqual(errors([{ ...type, benefit: ["a"] }]), 0, "an array of objects");
});

test("the example of product.md validates and draws none of the six rules", () => {
  const section = readFileSync(join(spec, "product.md"), "utf8").split("#### Who it's for\n")[1].split("\n#### ")[0];
  const json = section.split("```json\n")[1].split("```")[0];
  const sheet = withSuitability(JSON.parse(`{${json}}`)["pagefront:suitability"]);
  assert.deepEqual(withHead(() => schemaErrorsFor(sheet)), []);
  assert.deepEqual(findings(sheet), []);
});

test("a sheet silent on suitability draws no finding naming it", () => {
  const sheet = fixture("pdp-w-055", "clean-rows-alone.json");
  assert.doesNotMatch(JSON.stringify(withHead(() => lintSheet(sheet))), /suitability/);
});

test("the registry deprecates the two superseded entries and keeps them", () => {
  const registry = JSON.parse(readFileSync(join(spec, "registry", "properties.json"), "utf8"));
  const superseded = JSON.stringify(registry).match(/"supersededBy":"pagefront:suitability"/g);
  assert.equal(superseded.length, 2);
  assert.doesNotMatch(JSON.stringify(registry), /"id":"(experience|engagement)_level"/);
});
