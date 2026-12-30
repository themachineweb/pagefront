/**
 * Conformance fixture harness — the test suite the spec's Status section
 * refers to. See test/README.md for the fixture conventions.
 *
 * Rule directories under test/fixtures/ are discovered automatically:
 * adding a new rule's fixtures requires no registration here.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { lintSheet } from "../dist/index.js";
import { installTestManifest, clearTestManifest } from "../dist/test-hooks.js";

/** Fixed options making expected reports byte-stable. */
const FIXED_OPTIONS = {
  checkedAt: "2026-01-01T00:00:00Z",
  linterVersion: "0.0.0-test",
};

const here = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(here, "fixtures");

// The collection fixtures (and ORG-W-007's and the "Where to buy" rules') declare release 0.5.0, the
// release that bundles Collection Sheet spec 0.1.0 and has not landed:
// they run against the test manifest (test/manifest/releases.json),
// which adds that row to the bundled manifest. Every other fixture runs
// against the bundled manifest, as production does. See test/README.md.
const TEST_MANIFEST = JSON.parse(readFileSync(join(here, "manifest", "releases.json"), "utf8"));
// The "Where to buy" rules (product.md), all applying from release 0.5.0.
const WHERE_TO_BUY = new Set(["pdp-e-019", "pdp-e-020", "pdp-e-021", "pdp-w-040"]);
// The rules with fixtures for an unavailable offer without a price
// (product.md, "Unavailable offers without a price"): those fixtures
// declare release 0.6.0, which the test manifest adds ahead of its
// release. The directories' other fixtures declare earlier releases,
// which the test manifest lists identically.
const UNAVAILABLE_OFFERS = new Set(["pdp-e-022", "pdp-w-016", "pdp-w-028", "pdp-w-029"]);
// The purchase-host rules ("Purchase host" in product.md, the seller block
// in organization.md): their fixtures declare release 0.6.0, whose row in
// the test manifest resolves both sheet specs to the editable heads.
const PURCHASE_HOST = new Set(["pdp-w-041", "org-w-008"]);
// The product Q&A rules ("Product Q&A" in product.md, Product Sheet spec
// 0.13.0) and the store Q&A rule (organization.md, Organization Sheet spec
// 0.7.0): their fixtures declare release 0.7.0, which the test manifest adds
// ahead of its release, resolving both specs to the editable heads.
const PRODUCT_QA = new Set(["pdp-w-045", "pdp-w-046", "pdp-w-047", "org-w-010"]);
// The live-state rules (organization.md, Organization Sheet spec 0.7.0): their
// fixtures declare release 0.7.0 too, resolved by the test manifest as above.
const LIVE_STATE = new Set(["org-e-005", "org-e-006"]);
// The context-document warnings (vocabulary.md, "How to use this vocabulary"):
// their fixtures declare release 0.7.0, resolved by the test manifest as above.
const CONTEXT_DOCUMENT = new Set(["pdp-w-048", "org-w-011"]);
// The declared-absence rules (vocabulary.md, "Declared absence"): their fixtures
// declare release 0.7.0, whose row in the test manifest resolves the product,
// organization and collection heads.
const DECLARED_ABSENCE = new Set(["pdp-e-023", "pdp-e-024", "pdp-e-025", "pdp-w-049", "pdp-w-050", "org-e-007", "org-e-008", "org-e-009", "org-w-012", "org-w-013"]);
// The feed-field rules ("Offers", "Pack quantity" and "Adult content" in product.md,
// Product Sheet spec 0.13.0): their fixtures declare release 0.7.0, resolved by the test manifest as above.
const FEED_FIELDS = new Set(["pdp-e-026", "pdp-w-051", "pdp-w-052"]);
// The Commerce Catalog Feed rules (feed.md) and ORG-W-014: their fixtures declare release 0.7.0,
// whose row in the test manifest resolves Catalog Feed spec 0.1.0 to the editable head.
const CATALOG_FEED = new Set(["org-w-014"]);
// The suitability rules ("Who it's for" in product.md, Product Sheet spec 0.14.0): their fixtures
// declare release 0.8.0, which the test manifest adds ahead of its release, resolving the editable head.
const SUITABILITY = new Set(["pdp-e-027", "pdp-e-028", "pdp-e-029", "pdp-w-053", "pdp-w-054", "pdp-w-055"]);
// "From prices" (product.md, Product Sheet spec 0.15.0): PDP-W-056's fixtures and the open-band fixtures of
// PDP-E-011 and PDP-W-016 declare release 0.9.0, which the test manifest adds ahead of its release.
const FROM_PRICES = new Set(["pdp-e-011", "pdp-w-056"]);
// PDP-E-003's fires-nested fixture carries the pagefront:absent entry for price at release 0.7.0;
// the directory's other fixtures declare 0.4.0, which the test manifest lists identically.
const NESTED_TERM = new Set(["pdp-e-003"]);
// The review rules (review.md): their fixtures declare release 0.6.0, whose
// row in the test manifest bundles Review Sheet spec 0.1.0 ahead of its release.
const runsAgainstTestManifest = (ruleDir) =>
  ruleDir.startsWith("col-") || ruleDir.startsWith("rev-") || ruleDir.startsWith("feed-") || CATALOG_FEED.has(ruleDir) || ruleDir === "org-w-007" || WHERE_TO_BUY.has(ruleDir) || UNAVAILABLE_OFFERS.has(ruleDir) || PURCHASE_HOST.has(ruleDir) || PRODUCT_QA.has(ruleDir) || LIVE_STATE.has(ruleDir) || CONTEXT_DOCUMENT.has(ruleDir) || DECLARED_ABSENCE.has(ruleDir) || FEED_FIELDS.has(ruleDir) || SUITABILITY.has(ruleDir) || FROM_PRICES.has(ruleDir) || NESTED_TERM.has(ruleDir);

const ruleDirs = readdirSync(fixturesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const ruleDir of ruleDirs) {
  const dir = join(fixturesDir, ruleDir);
  // Input files are every *.json that isn't an expected report — the
  // fires/clean pair, plus per-behavior variants like fires-past.json
  // for rules with more than one distinct firing behavior.
  const inputFiles = readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".expected.json"))
    .sort();
  for (const inputFile of inputFiles) {
    const expectedFile = inputFile.replace(/\.json$/, ".expected.json");
    test(`${ruleDir}: ${inputFile} matches ${expectedFile}`, () => {
      const input = JSON.parse(readFileSync(join(dir, inputFile), "utf8"));
      const expected = readFileSync(join(dir, expectedFile), "utf8");
      if (runsAgainstTestManifest(ruleDir)) installTestManifest({ manifest: TEST_MANIFEST });
      let actual;
      try {
        actual = lintSheet(input, FIXED_OPTIONS);
      } finally {
        clearTestManifest();
      }
      // Compare pretty-printed JSON strings: on mismatch, the assertion
      // error renders a readable line-by-line diff of the two reports.
      assert.equal(
        JSON.stringify(actual, null, 2) + "\n",
        expected,
        `${ruleDir}/${inputFile}: actual report differs from expected`
      );
    });
  }
}
