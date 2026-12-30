/**
 * "From prices" in product.md, Product Sheet spec 0.15.0: an AggregateOffer
 * with `lowPrice` and no `highPrice` is admitted only through one
 * `pagefront:absent` entry naming `highPrice`, with reason `varies` or
 * `onRequest`. Runs at Layer 1 against the editable heads under the test
 * manifest's 0.9.0 row, and at Layer 2 for the rules that read the shape.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { lintSheet } from "../dist/index.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";
import { ABSENCE_REASONS } from "../dist/rules/absent.js";

const here = dirname(fileURLToPath(import.meta.url));
const spec = join(here, "..", "..", "spec");
const head = (name) => JSON.parse(readFileSync(join(spec, `${name}.json`), "utf8"));
const HEADS = ["product", "organization", "collection", "feed"].map(head);
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, file), "utf8"));

function withHeads(fn) {
  installTestManifest({ manifest: TEST_MANIFEST, schemas: Object.fromEntries(HEADS.map((h) => [h.$id, h])) });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
const errors = (sheet) => withHeads(() => schemaErrorsFor(sheet));
const rulesFired = (sheet) => withHeads(() => lintSheet(sheet, { checkedAt: "2026-01-01T00:00:00Z", linterVersion: "0.0.0-test" })).findings.map((f) => f.rule);
/** The clean open band, its one offer changed by `change`. */
const band = (change = () => {}) => {
  const sheet = fixture("pdp-w-056", "clean.json");
  change(sheet.data.offers[0]);
  return sheet;
};
const valid = (sheet, why) => assert.deepEqual(errors(sheet), [], why);
const invalid = (sheet, why) => assert.ok(errors(sheet).some((e) => e.instancePath.startsWith("/data/offers/0")), why);
const ON_REQUEST = { property: "highPrice", reason: "onRequest", method: "quote_form", contact: { url: "https://merchant.example/quote" } };

for (const [rule, files] of [
  ["pdp-w-056", readdirSync(join(here, "fixtures", "pdp-w-056")).filter((f) => !f.endsWith(".expected.json"))],
  ["pdp-w-016", ["clean-aggregate.json"]],
  ["pdp-e-011", ["fires-declared-absent.json", "clean-declared-absent-partial.json"]],
]) {
  for (const file of files) test(`${rule}/${file} validates at Layer 1 against the 0.9.0 head`, () => valid(fixture(rule, file)));
}

test("lowPrice with highPrice declared varies or onRequest is valid", () => {
  valid(band());
  valid(band((o) => (o["pagefront:absent"] = [ON_REQUEST])));
  valid(band((o) => o["pagefront:absent"].push({ property: "availability", reason: "undisclosed" })), "entries for other properties are free");
});
test("half a band without the declaration is invalid", () => {
  invalid(band((o) => delete o["pagefront:absent"]), "lowPrice alone");
  invalid(band((o) => (o["pagefront:absent"][0].property = "availability")), "a declaration for another property");
  invalid(band((o) => { delete o["pagefront:absent"]; delete o.lowPrice; o.highPrice = "2000.00"; }), "highPrice alone");
  invalid(band((o) => { delete o.lowPrice; o.highPrice = "2000.00"; o["pagefront:absent"] = [{ property: "lowPrice", reason: "varies", note: "x" }]; }), "highPrice with lowPrice declared absent");
});
test("the declaration takes one entry, with one of the two reasons", () => {
  for (const reason of ["none", "notApplicable", "undisclosed"]) invalid(band((o) => (o["pagefront:absent"][0].reason = reason)), reason);
  invalid(band((o) => o["pagefront:absent"].push(ON_REQUEST)), "two entries for highPrice");
});
test("both bounds with the declaration pass Layer 1 and draw PDP-E-023", () => {
  const sheet = band((o) => (o.highPrice = "9000.00"));
  valid(sheet);
  assert.deepEqual(rulesFired(sheet), ["PDP-E-023"]);
});
test("both bounds with no declaration stay valid", () => {
  valid(band((o) => { delete o["pagefront:absent"]; o.highPrice = "9000.00"; }));
});
test("a complete block beside an onRequest declaration draws PDP-E-011 as well", () => {
  const sheet = fixture("pdp-e-011", "fires-declared-absent.json");
  sheet.data.offers[0]["pagefront:absent"] = [ON_REQUEST];
  valid(sheet);
  assert.ok(rulesFired(sheet).includes("PDP-E-011"));
});
test("release 0.8.0 refuses the open band and the reason varies", () => {
  const sheet = band();
  sheet.release = "0.8.0";
  sheet.$schema = "https://themachineweb.org/pagefront/spec/commerce/product/v0.14.0.json";
  invalid(sheet);
  const priced = band((o) => { o.highPrice = "9000.00"; o["pagefront:absent"][0].property = "availability"; });
  valid(priced);
  priced.release = "0.8.0";
  priced.$schema = sheet.$schema;
  invalid(priced);
});
test("every head that defines the absent entry lists the five reasons", () => {
  for (const h of HEADS) assert.deepEqual(h.$defs.absentEntry.properties.reason.enum, [...ABSENCE_REASONS], h.$id);
  assert.equal(ABSENCE_REASONS.length, 5);
});
test("the example of product.md validates and draws no error", () => {
  const text = readFileSync(join(spec, "product.md"), "utf8");
  const section = text.slice(text.indexOf("#### From prices"), text.indexOf("#### Common pricing patterns"));
  const example = JSON.parse(section.match(/```json\n([\s\S]*?)```/)[1]);
  const sheet = band();
  sheet.data.offers = [example];
  valid(sheet);
  assert.deepEqual(rulesFired(sheet).filter((r) => r.startsWith("PDP-E-")), []);
});
