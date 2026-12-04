# Changelog: Live-state feed

The history of [`live-state.md`](live-state.md). Changes land under "Unreleased" and are versioned at the next release, when the heading becomes `### <version> — <date>`; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

### Unreleased

Changes land here and are versioned at the next release; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

### 0.1.0 — 2026-12-04

Released in commerce release 0.7.0, the release that first bundles the Live State feed spec.

- **New document (initial, 0.1.0).** The live-state feed, drafted 2026-12-04: the document a seller's Commerce Organization Sheet declares in `pagefront:liveState` ([`organization.md`](organization.md), "Seller block"), where current availability and price for the seller's offers are published, since a sheet is a dated snapshot. One JSON object carrying `live_state_version` (the Live State feed spec's own semver; the feed is not a sheet and carries neither `release` nor `$schema`), `generated_at` (RFC 3339) and `records`; each record carries exactly one identifier (`@id`, `sku` or `gtin`, matched against the offer by exact string), `areaServed`, and any of `availability` (a Schema.org value in the form the Product Sheet schema accepts), `price` with `priceCurrency`, and `priceSpecification` carrying `valueAddedTaxIncluded`; a record with a buyable availability MUST carry a price; a feed MUST NOT carry anything else about the product. Consumers read the feed with GET and never write to it; how a consumer applies a record to an offer is "Live state" in [`product.md`](product.md). **(schema)** The editable head is [`live-state.json`](live-state.json), `$id` `https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json`; no schema is published until the release that bundles the feed. **(linter)** The feed itself has no linter rules; ORG-E-005 and ORG-E-006 check its two URLs on the sheet that declares it. **(release)** The Live State feed spec is released with the commerce bundle as a member: "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md) names it beside the sheet specs.
