# Changelog: Commerce Catalog Feed spec

The history of [`feed.md`](feed.md). Changes land under "Unreleased" and are versioned at the next release, when the heading becomes `### <version> — <date>`; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

### Unreleased

Changes land here and are versioned at the next release; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

- **Editorial: the producer is the write phase.** "Companion changes" named a standalone producer prompt; the Feeds are written in the write phase of the publishing prompts, from the sheets of the run, and the bullet says so.

- **Addition (minor): the schema accepts the context document in place of the prefix object.** `@context` MUST be an array carrying the object mapping `pagefront` to `https://themachineweb.org/pagefront/vocabulary/` or the string `https://themachineweb.org/pagefront/vocabulary/context.jsonld`; the frozen schema 0.1.0 required the object. The head `feed.json` is 0.2.0. The `@context` entry under "Data block" says so.
- **Clarification: `pagefront:isBundle` is carried only where `true`.** "Element" said the flag is derived on every element, while the schema leaves it optional and the Nitto worked example carries none; the text now says the producer omits it otherwise and an absent flag means the element is no bundle. The Google mapping row for `is_bundle` maps an absent flag to `no`; "Decisions and their grounds" records the ground. No schema change.

### 0.1.0 — 2026-12-04

Released in commerce release 0.7.0, the release that first bundles the Catalog Feed spec.

- **First text (Catalog Feed spec 0.1.0).** Ratified from the draft of 2026-12-04: a `DataFeed`-rooted bulk listing of a storefront's sellable offers, one `Product` element per variant per offer, one Feed per market (`pagefront:market`: country and currency) and language, served on the storefront host and reached only through `pagefront:catalogFeed` on the Commerce Organization Sheet. A Feed's `@id` is its own URL on the storefront origin, its address being its identity, and the Feed's host is that URL's host. A Feed and no Sheet: no `canonical_url`, no `alternate` link. Four minted terms (`pagefront:market`, `pagefront:catalogFeed`, `pagefront:availableFeeds`, `pagefront:isBundle`), one shared feed-entry shape, every offer an element (price-on-request and priceless unavailable offers included, `AggregateOffer` never), no delta feeds, no JSON Lines, splits through `pagefront:availableFeeds` above 10,000 elements, the platform id as `@id` with `sku` as the fallback. Mapping tables to Google Merchant Center, Meta Catalog and the OpenAI product feed, re-checked against the platforms' pages on 2026-12-04. Rules FEED-E-001 to FEED-E-005, FEED-W-001, FEED-W-002 and ORG-W-014 (catalogue 0.27.0), the editable schema head `feed.json`, and the Nitto worked example; the companion changes are listed in "Companion changes".
