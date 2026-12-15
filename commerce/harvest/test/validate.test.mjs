/** Verdicts from validateAndLint, per declared release. */
import test from "node:test";
import assert from "node:assert/strict";
import { verdictFor } from "../dist/index.js";
import { fileText } from "./fixture-shop.mjs";

const doc = (name) => JSON.parse(fileText(name));
const AT = "2026-01-01T00:00:00Z";

test("a Feed with no finding is clean", () => {
  assert.deepEqual(verdictFor(doc("fr-eur.fr.json"), AT), { verdict: "clean", errors: 0, warnings: 0, rules: "", reasons: [] });
});

test("a Feed with warnings names the rules that fired", () => {
  const v = verdictFor(doc("ca-cad.en.json"), AT);
  assert.equal(v.verdict, "warnings");
  assert.equal(v.rules, "FEED-W-001");
});

test("a Feed with errors is errors", () => {
  const v = verdictFor(doc("fr-eur.fr.v2-errors.json"), AT);
  assert.equal(v.verdict, "errors");
  assert.equal(v.errors, 1);
  assert.equal(v.rules, "FEED-E-006");
});

test("a file that fails Layer 1 is invalid with the schema's reasons", () => {
  const v = verdictFor(doc("us-usd.en.json"), AT);
  assert.equal(v.verdict, "invalid");
  assert.ok(v.reasons.some((r) => r.includes("additional properties")));
});

test("a Pagefront file of another type, and a non-Pagefront body, are invalid", () => {
  assert.match(verdictFor(doc("organization.json"), AT).reasons[0], /organization document/);
  assert.match(verdictFor({ hello: 1 }, AT).reasons[0], /no \$schema/);
  assert.equal(verdictFor(null, AT).verdict, "invalid");
});

test("a Feed is judged by the release it declares: an unknown release is invalid", () => {
  const d = doc("fr-eur.fr.json");
  d.release = "9.9.9";
  const v = verdictFor(d, AT);
  assert.equal(v.verdict, "invalid");
  assert.match(v.reasons[0], /^\/release: names no release/);
});
