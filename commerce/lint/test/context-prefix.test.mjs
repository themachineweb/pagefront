/**
 * The @context constraint of the editable schema heads (product.json
 * 0.14.0, organization.json 0.8.0, collection.json 0.4.0, review.json
 * 0.2.0, feed.json 0.2.0; release 0.8.0). A data block that uses a
 * `pagefront:` term at its top level carries, in the array form of
 * `@context`, the pagefront prefix object or the vocabulary's context
 * document ("How to use this vocabulary" in vocabulary.md). The product
 * schema applies it when a top-level key begins with `pagefront:`; the
 * other four always, since their required fields are `pagefront:` terms.
 * The tests run under the test manifest (test/manifest/releases.json),
 * whose 0.8.0 row resolves each type to its head, through the test-only
 * hook; the same documents at release 0.7.0 show the frozen schemas'
 * judgement. Terms nested below the top level stay PDP-E-003's. See
 * test/README.md.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { schemaErrorsFor } from "../dist/validate-and-lint.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

const here = dirname(fileURLToPath(import.meta.url));
const specDir = join(here, "..", "..", "spec");
const head = (name) => JSON.parse(readFileSync(join(specDir, `${name}.json`), "utf8"));
const HEADS = Object.fromEntries(["product", "organization", "collection", "review", "feed"].map((n) => [n, head(n)]));
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
const fixture = (rule, file) => JSON.parse(readFileSync(join(here, "fixtures", rule, `${file}.json`), "utf8"));

const PREFIX = { pagefront: "https://themachineweb.org/pagefront/vocabulary/" };
const DOCUMENT = "https://themachineweb.org/pagefront/vocabulary/context.jsonld";

function underTestManifest(fn) {
  installTestManifest({ manifest: TEST_MANIFEST, schemas: Object.fromEntries(Object.values(HEADS).map((h) => [h.$id, h])) });
  try {
    return fn();
  } finally {
    clearTestManifest();
  }
}
/** The Layer 1 errors at `/data/@context` for the document declared at `release`. */
function contextErrors(doc, release) {
  const at = structuredClone(doc);
  at.release = release;
  return underTestManifest(() => schemaErrorsFor(at)).filter((e) => e.instancePath === "/data/@context").map((e) => e.keyword);
}
const withContext = (doc, context) => {
  const d = structuredClone(doc);
  d.data["@context"] = context;
  return d;
};

test("the 0.8.0 row of the test manifest resolves every type to its head", () => {
  const row = TEST_MANIFEST.releases.find((r) => r.release === "0.8.0");
  assert.ok(row, "test manifest has no 0.8.0 row");
  for (const [type, h] of Object.entries(HEADS)) {
    assert.equal(h.$id, TEST_MANIFEST.schema_url_template.replace("{sheet}", type).replace("{version}", row.sheets[type]), type);
  }
  assert.equal(row.sheets["live-state"], "0.1.0", "live-state is unchanged by this bump");
});

test("product head: a top-level pagefront: term needs the prefix object or the context document", () => {
  const withTerm = fixture("pdp-e-003", "clean"); // carries pagefront:document
  assert.deepEqual(contextErrors(withContext(withTerm, ["https://schema.org", PREFIX]), "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(withTerm, ["https://schema.org", DOCUMENT]), "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(withTerm, ["https://schema.org", PREFIX, DOCUMENT]), "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(withTerm, "https://schema.org"), "0.8.0"), ["type"]);
  assert.deepEqual(contextErrors(withContext(withTerm, ["https://schema.org"]), "0.8.0"), ["contains"]);
  assert.deepEqual(contextErrors(withContext(withTerm, ["https://schema.org", { pagefront: "https://elsewhere.example/" }]), "0.8.0"), ["contains"]);
});

test("product head: no pagefront: term at the top level, any form of @context", () => {
  const noTerms = fixture("pdp-e-003", "clean-no-terms");
  assert.deepEqual(Object.keys(noTerms.data).filter((k) => k.startsWith("pagefront:")), []);
  assert.deepEqual(contextErrors(noTerms, "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(noTerms, ["https://schema.org"]), "0.8.0"), []);
  // A term nested below the top level is outside the schema's reach, and PDP-E-003's.
  const nested = fixture("pdp-e-003", "fires-nested");
  assert.equal(nested.data["@context"], "https://schema.org");
  assert.deepEqual(contextErrors(nested, "0.8.0"), []);
});

test("product head: the frozen schema of release 0.7.0 still accepts the bare string beside a pagefront: term", () => {
  const withTerm = fixture("pdp-e-003", "clean");
  assert.deepEqual(contextErrors(withContext(withTerm, "https://schema.org"), "0.7.0"), []);
});

test("organization head: the array form with one of the two entries, always", () => {
  const sheet = fixture("org-e-001", "clean");
  assert.deepEqual(contextErrors(sheet, "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org", DOCUMENT]), "0.8.0"), []);
  assert.deepEqual(contextErrors(withContext(sheet, "https://schema.org"), "0.8.0"), ["type"]);
  assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org"]), "0.8.0"), ["contains"]);
  // The frozen 0.7.0 schema accepted the bare string; ORG-E-001 carried the requirement.
  assert.deepEqual(contextErrors(withContext(sheet, "https://schema.org"), "0.7.0"), []);
});

for (const [type, rule] of [["collection", "col-e-001"], ["review", "rev-e-001"], ["feed", "feed-e-001"]]) {
  test(`${type} head: the context document alone is accepted; an array with neither entry is not`, () => {
    const sheet = fixture(rule, "clean");
    assert.deepEqual(contextErrors(sheet, "0.8.0"), []);
    assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org", PREFIX]), "0.8.0"), []);
    assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org", DOCUMENT]), "0.8.0"), []);
    assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org"]), "0.8.0"), ["contains"]);
    assert.deepEqual(contextErrors(withContext(sheet, "https://schema.org"), "0.8.0"), ["type"]);
    // The frozen schema of release 0.7.0 requires the prefix object: the document alone fails there.
    assert.deepEqual(contextErrors(withContext(sheet, ["https://schema.org", DOCUMENT]), "0.7.0"), ["contains"]);
  });
}
