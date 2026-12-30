# Conformance fixture suite

This is the conformance test suite the spec's Status section refers to
(`core/spec/linter.md`, pending-work item 2): input sheets with known
expected outputs, covering every implemented rule with at least one
positive and one negative case. Independent linter implementations verify
conformance by producing structurally identical reports for these inputs.

## Conventions

- One directory per rule ID: `fixtures/<rule-id>/` (lowercase, e.g.
  `fixtures/pdp-w-001/`).
- Each directory holds two input/expected pairs:
  - `fires.json` — a minimal, schema-plausible sheet on which the rule
    fires; `fires.expected.json` — the complete expected `Report`.
  - `clean.json` — the same sheet with the triggering condition resolved;
    `clean.expected.json` — the complete expected `Report` (zero
    findings).
- Rules with more than one distinct firing behavior (severity overrides,
  multi-condition checks) carry one firing fixture per behavior, named
  `fires-<variant>.json` (e.g. `fires-past.json` / `fires-close.json`),
  each with its own `.expected.json`. The runner discovers every input
  file that isn't an expected report.
- Expected reports are byte-stable via fixed lint options:
  `checkedAt: "2026-01-01T00:00:00Z"`, `linterVersion: "0.0.0-test"`.
- Fixture sheets use fictional merchant domains (`merchant.example`).
- The runner (`conformance.test.mjs`) discovers rule directories by
  scanning `fixtures/` — adding a rule's fixtures requires no
  registration.
- Organization-sheet fixtures (`fixtures/org-*/`) and collection-sheet
  fixtures (`fixtures/col-*/`) are ordinary inputs: the runner calls the
  same `lintSheet`, whose sheet-type dispatch routes them to the
  organization or the collection catalogue instead of the product one.
- The collection fixtures (`fixtures/col-*/`), ORG-W-007's and the "Where
  to buy" rules' (PDP-E-019, PDP-E-020, PDP-E-021, PDP-W-040) declare
  release 0.5.0. They were written before that release landed and ran
  against the test manifest, `manifest/releases.json`, installed through
  `dist/test-hooks.js` (`installTestManifest` / `clearTestManifest`) for
  those directories only. Since release 0.5.0 landed on 2026-10-18 the test
  manifest equalled the bundled `commerce/spec/releases.json`. Before
  release 0.6.0 landed on 2026-11-17 it added
  the 0.6.0 row (Product Sheet spec 0.12.0, the editable head
  `commerce/spec/product.json`) for the fixtures of PDP-E-022 and the
  sold-out fixtures of PDP-W-016, PDP-W-028 and PDP-W-029, which
  `unavailable-offers.test.mjs` validates at Layer 1 against that head; the
  hook and the manifest let fixtures for an unreleased release declare it
  ahead of time, and `collection.test.mjs` keeps validating the
  collection fixtures at Layer 1 against the editable head
  `commerce/spec/collection.json`, which equals the frozen
  `commerce/schemas/collection/v0.1.0.json`. Production never reads the
  hook: it keeps the bundled manifest and the compiled validators.
- The review fixtures (`fixtures/rev-*/`) declare release 0.6.0 and run
  against the test manifest, whose 0.6.0 row resolves Review Sheet spec
  0.1.0 to the editable head `commerce/spec/review.json`;
  `review.test.mjs` validates the worked example of `review.md` at Layer 1
  against that head. The sheet-type dispatch routes them to the review
  catalogue. Their sheets are the worked example on `merchant.example`,
  with a fictional review platform at `reviews.example`.
- The purchase-host fixtures (PDP-W-041 and ORG-W-008) declare release
  0.6.0 too; the test manifest's 0.6.0 row also resolves Organization
  Sheet spec 0.6.0 to the editable head `commerce/spec/organization.json`,
  and `purchase-host.test.mjs` validates both directories at Layer 1
  against the two heads.
- The "Where to buy" fixtures are validated at Layer 1 against
  the editable product head `commerce/spec/product.json` (spec 0.11.0) by
  `where-to-buy.test.mjs`, through the same hook. Their
  `clean-earlier-release` fixtures declare release 0.4.0 and run against the
  bundled manifest: the rule under test is silent there, and PDP-E-020's
  carries the PDP-W-029 warning its region-less offer earns on every
  release.
- The live-state fixtures (ORG-E-005 and ORG-E-006) declare release 0.7.0
  and run against the test manifest, whose 0.7.0 row resolves Organization
  Sheet spec 0.7.0 to the editable head, which types `pagefront:liveState`;
  `live-state.test.mjs` validates them at Layer 1 against that head and the
  feed example of `commerce/spec/live-state.md` against the feed's editable
  schema head, `commerce/spec/live-state.json`.
- Every fixture that uses `pagefront:` terms carries the recommended
  `@context`, `["https://schema.org", {"pagefront":
  "https://themachineweb.org/pagefront/vocabulary/"},
  "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`, as the
  case-study sheets do; the fixtures of PDP-E-003 and ORG-E-001 keep the
  forms they test (the bare string, the inline prefix alone, the context
  document alone), and PDP-W-048 and ORG-W-011 carry `fires` (the inline
  prefix alone) beside `clean` (the recommended form) and
  `clean-document-only`. The recommended form is also what the published
  `@pagefront/lint-commerce`, which the site's tests run, accepts: its
  PDP-E-003 and ORG-E-001 know the prefix object alone. The fixtures of PDP-W-048 and ORG-W-011, the inline prefix
  without the context document, declare release 0.7.0 and run against the
  test manifest, with a `clean-earlier-release` fixture at 0.6.0 where the
  rule is gated off. `context.test.mjs` checks that
  `commerce/spec/context.jsonld` and the block in `vocabulary.md` are what
  `scripts/build-context.mjs` generates; `context-expansion.test.mjs`
  expands the case-study sheets under that document with a JSON-LD 1.1
  processor and checks where every member inside a pagefront object lands.
- The declared-absence fixtures (PDP-E-023 to PDP-E-025, PDP-W-049,
  PDP-W-050, ORG-E-007 to ORG-E-009, ORG-W-012, ORG-W-013, COL-E-006 to
  COL-E-008, COL-W-008) declare release 0.7.0 and run against the test
  manifest, whose 0.7.0 row resolves the product, organization and
  collection heads (0.13.0, 0.7.0, 0.3.0); `declared-absence.test.mjs`
  validates them at Layer 1 against those heads, the `fires` fixtures of
  the route and enum errors failing it on purpose, and checks the node
  property sets of `absent-nodes.ts` against the heads. The former
  price-on-request fixtures (`clean-price-on-request` of
  PDP-W-028 and PDP-W-029, `fires-nested` of PDP-E-003) carry the
  `pagefront:absent` entry for `price` at release 0.7.0; PDP-W-015's
  directory is gone with the retired rule.
- The feed-field fixtures (PDP-E-026, PDP-W-051, PDP-W-052) declare release
  0.7.0 and run against the test manifest; `feed-fields.test.mjs` validates
  them at Layer 1 against the product head, which requires `itemCondition`
  on every Offer, so the `fires` fixtures of PDP-E-026 fail it on purpose.
  Every other fixture declaring release 0.7.0 carries
  `https://schema.org/NewCondition` on its Offers for the same reason.
- The catalog feed fixtures (`fixtures/feed-*/`) and ORG-W-014's declare
  release 0.7.0 and run against the test manifest, which since release
  0.7.0 landed on 2026-12-04 equals the bundled one and resolves Catalog
  Feed spec 0.1.0 to `commerce/spec/feed.json`, frozen as
  `commerce/schemas/feed/v0.1.0.json`; `feed.test.mjs` validates them at Layer 1
  against that head (the three `fires` fixtures of FEED-E-004 failing it
  on purpose) and the organization head, and validates and lints the
  worked example, the Nitto Feed of the case study
  (`commerce/case-studies/nitto/nitto-feed-fr-eur.fr.json`), which lints
  clean. The sheet-type dispatch routes a Feed to the feed catalogue. A
  Feed carries no `canonical_url`; its fixtures are minted on
  `merchant.example` through the data block's `@id`.
- A blank (empty or whitespace-only) `pagefront:sheetUrl` on a member
  entry is treated as absent: COL-W-002 reports it on a member, COL-W-007
  on a parent, and COL-E-005 skips a hint with no host
  (`fixtures/col-w-002/fires-whitespace.json`,
  `fixtures/col-w-007/fires-whitespace.json`).

- The `@context` constraint of the editable schema heads (`context-prefix.test.mjs`):
  the test manifest's 0.9.0 row resolves each type to
  its head (Product Sheet 0.15.0, Organization Sheet 0.9.0, Collection
  Sheet 0.5.0, Review Sheet 0.2.0, Catalog Feed 0.3.0, Live State 0.1.0,
  the last and the review sheet unchanged), and the test validates the clean fixtures of PDP-E-003,
  ORG-E-001, COL-E-001, REV-E-001 and FEED-E-001 at Layer 1 under that row
  with every form of `@context`, and under the 0.7.0 row for the frozen
  schemas' judgement. The row also lengthens the known-release list in the
  unknown-release fixtures that run under the test manifest (COL-E-004,
  REV-E-017).
- The suitability fixtures (PDP-E-027 to PDP-E-029, PDP-W-053 to PDP-W-055)
  declare release 0.8.0 and run against the test manifest, whose 0.8.0 row
  resolves Product Sheet spec 0.14.0 to the head, frozen with that release;
  `suitability.test.mjs` validates them at Layer 1 against that head, the
  `fires` fixtures of the three errors failing it on purpose. PDP-E-027's
  `clean-earlier-release` declares 0.7.0, where the rule is gated off.
- The from-price fixtures (PDP-W-056, PDP-W-016's `clean-aggregate`, and
  PDP-E-011's `fires-declared-absent` and `clean-declared-absent-partial`)
  declare release 0.9.0 and run against the test manifest, whose 0.9.0 row,
  dated `unreleased`, resolves Product Sheet spec 0.15.0, Organization Sheet
  spec 0.9.0, Collection Sheet spec 0.5.0 and Catalog Feed spec 0.3.0 to the
  editable heads. `from-prices.test.mjs` validates them at Layer 1 against
  the product head, with the half bands the head refuses.
  `context-prefix.test.mjs` runs under the same row.

## Regenerating expected reports

Expected reports are regenerated **deliberately, never auto-blessed**.
When the engine or a rule legitimately changes, regenerate the affected
`*.expected.json`, review the diff against the normative catalogue
(`commerce/spec/rules.md`) and output format (`core/spec/linter.md`),
and commit the regeneration with the change that motivated it. A failing
fixture is a conformance signal first and a stale fixture second.
