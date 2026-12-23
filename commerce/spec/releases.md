# Pagefront Commerce Releases

Status: normative.
Current commerce release: 0.8.0 (2026-12-23)
Machine-readable manifest: [`releases.json`](releases.json)

This document states how the commerce vertical is versioned, lists every commerce release with the member versions it bundles, and carries the release notes. The sheet specs, the vocabulary, the rule catalogue and the linter design each point here for the scheme and keep their own changelogs for their content.

## The scheme

**Each sheet spec has its own semver.** The Product Sheet spec ([`product.md`](product.md)), the Organization Sheet spec ([`organization.md`](organization.md)), the Collection Sheet spec ([`collection.md`](collection.md)) and the Review Sheet spec ([`review.md`](review.md)) carry a version of their own and evolve independently. No catalog sheet is planned: the catalogue entry point is `hasOfferCatalog` on the Organization Sheet. Standard semver applies, including before 1.0: in 0.x, a breaking change bumps the minor, an additive change bumps the minor, and a fix or clarification bumps the patch. The minor of the Product Sheet spec after 0.9.0 is 0.10.0.

**A commerce release is a named, versioned bundle of member versions.** Its members are each sheet spec, the two feed specs (the Live State feed, [`live-state.md`](live-state.md), and the Catalog Feed, [`feed.md`](feed.md), each versioned on its own and released with the bundle like a sheet spec) and the vocabulary. The release's bump follows its members: major if any member bumps major, else minor if any member bumps minor, else patch. A new sheet type joining the release is a minor bump. 1.0.0 is a release like any other: it is reached by the same rule and carries no completeness requirement on the set of sheet types.

**A sheet spec may depend on a Discovery version.** Pagefront Discovery ([`../../core/spec/discovery.md`](../../core/spec/discovery.md)) is format-level and versions on its own ("Format documents" below). A sheet spec that needs a Discovery feature names that feature in its own text, in one sentence, and the release notes of the release that bundles the spec name the Discovery version in force. The Review Sheet spec is the first to state such a dependency.

**The vocabulary has no version of its own.** It carries the release version: the vocabulary of release 0.5.0 is vocabulary 0.5.0.

**The rule catalogue and the linter implementations version separately.** The rule catalogue ([`rules.md`](rules.md)) has its own semver, independent of the release and of the sheet specs, and states which releases it supports. Each linter implementation has its own semver again. See "Versioning" in the linter design ([`../../core/spec/linter.md`](../../core/spec/linter.md)).

**Breaking changes follow semver.** A change that makes a conforming sheet non-conforming ships in a new minor of its sheet spec before 1.0.0, and in a new major from 1.0.0; the release that bundles it bumps accordingly. Each sheet spec lists the breaking changes it plans under "Planned breaking changes."

**Stability from release 1.0.0.** From release 1.0.0 a term never changes meaning, and a removal is deprecated first, stays valid for at least twelve months and is announced before it happens. The policy is in "Versioning and stability" in [`vocabulary.md`](vocabulary.md).

## What a sheet carries

A sheet's envelope carries two version statements:

- `release`: the commerce release the sheet is written against, a full semver (`"release": "0.5.0"`). The field name is generic because the envelope is shared across verticals; the vertical is identified by `$schema`.
- `$schema`: the URL of the JSON Schema for the sheet's own sheet-spec version, with the full semver in its last segment. It is required on every sheet carrying `release`:
  - `https://themachineweb.org/pagefront/spec/commerce/product/v0.14.0.json`
  - `https://themachineweb.org/pagefront/spec/commerce/organization/v0.8.0.json`
  - `https://themachineweb.org/pagefront/spec/commerce/collection/v0.4.0.json`
  - `https://themachineweb.org/pagefront/spec/commerce/review/v0.2.0.json`
  - `https://themachineweb.org/pagefront/spec/commerce/feed/v0.2.0.json` (a Catalog Feed, which carries the same two statements)
  - `https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json` (a live-state feed, whose version field is `live_state_version`)

A release and a sheet type resolve to exactly one sheet-spec version, through the release table below. `$schema` MUST name that version: a Product Sheet declaring release 0.8.0 points `$schema` at `product/v0.14.0.json`, one declaring release 0.7.0 at `product/v0.13.0.json`, one declaring release 0.6.0 at `product/v0.12.0.json`, one declaring release 0.5.0 at `product/v0.11.0.json`, one declaring release 0.4.0 at `product/v0.10.0.json`, and one declaring release 0.3.0 at `product/v0.9.0.json`. The linter checks it (PDP-E-002 for Product Sheets, ORG-E-003 for Organization Sheets, COL-E-003 for Collection Sheets, REV-E-016 for Review Sheets).

```json
{
  "$schema": "https://themachineweb.org/pagefront/spec/commerce/product/v0.14.0.json",
  "release": "0.8.0",
  "schema_org_version": "30.0",
  "canonical_url": "https://merchant.com/product/widget-123",
  "sheet_url": "https://merchant.com/api/sheets/widget-123.json",
  "generated_at": "2026-10-18T14:32:00Z",
  "data": { "...": "..." }
}
```

A sheet carrying both `format_version` and `release` is invalid.

A sheet is judged by the release it declares. It is validated against the schema of the sheet-spec version that release bundles for its type, and by the linter rules that apply from that release. A requirement that a later release introduces does not reach back: a sheet that conformed to release 0.3.0 conforms to it still. A `release` this table does not list resolves to nothing and is an error (PDP-E-018, ORG-E-004).

## Release table

| Release | Date | Product Sheet spec | Organization Sheet spec | Collection Sheet spec | Review Sheet spec | Live State feed spec | Catalog Feed spec | Vocabulary |
|---|---|---|---|---|---|---|---|---|
| 0.8.0 | 2026-12-23 | 0.14.0 | 0.8.0 | 0.4.0 | 0.2.0 | 0.1.0 | 0.2.0 | 0.8.0 |
| 0.7.0 | 2026-12-04 | 0.13.0 | 0.7.0 | 0.3.0 | 0.1.1 | 0.1.0 | 0.1.0 | 0.7.0 |
| 0.6.0 | 2026-11-17 | 0.12.0 | 0.6.0 | 0.2.0 | 0.1.0 | none | none | 0.6.0 |
| 0.5.0 | 2026-10-18 | 0.11.0 | 0.5.0 | 0.1.0 | none | none | none | 0.5.0 |
| 0.4.0 | 2026-10-02 | 0.10.0 | 0.4.0 | none | none | none | none | 0.4.0 |
| 0.3.0 | 2026-10-01 | 0.9.0 | 0.3.0 | none | none | none | none | 0.3.0 |

The same table, for machines, is [`releases.json`](releases.json), where a sheet type a release does not bundle is absent from its `sheets`. The linter reads it to resolve a sheet's `release` and type to the sheet-spec version its `$schema` must name.

## Sheet spec versions

**Product Sheet spec.**

| Version | Date | What it is |
|---|---|---|
| 0.9.0 | 2026-10-01 | The Product Sheet spec as it stood at legacy format version 0.9 on 2026-10-01, with the envelope carrying `release` in place of `format_version`. |
| 0.10.0 | 2026-10-02 | `$schema` required on sheets carrying `release`. Released in commerce release 0.4.0. |
| 0.14.0 | 2026-12-23 | `pagefront:suitability`, the merchant's statement of whom the product is for ("Who it's for"); the schema requires the `pagefront` entries in `@context` beside a top-level `pagefront:` key; `expires_at` is the time by which the publisher will have regenerated the sheet. Released in commerce release 0.8.0. |
| 0.13.0 | 2026-12-04 | `itemCondition` required on every Offer; `pagefront:packQuantity` and `pagefront:adultContent`; declared absence (`pagefront:absent`) replacing `pagefront:priceOnRequest`; the live-state and brand-description reads beside the seller-terms read; Q&A provenance; `countryOfOrigin`; the recommended `@context` with the served context document. Released in commerce release 0.7.0. |
| 0.12.0 | 2026-11-17 | `subjectOf` references the product's Commerce Review Sheet; unavailable offers without a price (`OutOfStock`, `SoldOut`, `Discontinued`); the purchase-host rule under "Where to buy"; merchant statements named as the two sources; the document a field reference with design notes beside it. Released in commerce release 0.6.0. |
| 0.11.0 | 2026-10-18 | `sheet_url` optional; `isPartOf` collection references; "Where to buy" (`Offer.url`, `checkoutPageURLTemplate`); the discovery link is `rel="alternate"` with the media type `application/pagefront+json`, and Discovery moves to the format-level document; price and VAT basis are read from the page and never inferred. Released in commerce release 0.5.0. |

**Organization Sheet spec.** The spec was ratified on 2026-08-14 and revised twice before releases existed. Each of those three steps counts as a minor, which places the spec at 0.3.0. Versions 0.1.0 and 0.2.0 were never carried on the wire: sheets of that period carried `format_version: "0.9"` and belong to the legacy draft line.

| Version | Date | What it is |
|---|---|---|
| 0.1.0 | 2026-08-14 | First ratified text. |
| 0.2.0 | 2026-08-31 | `pagefront:authorizedResellers` added. |
| 0.3.0 | 2026-09-30 | `pagefront:sheetUrl` on organization references added. Released on 2026-10-01 in commerce release 0.3.0, with the envelope carrying `release` in place of `format_version`. |
| 0.4.0 | 2026-10-02 | `$schema` required on sheets carrying `release`. Released in commerce release 0.4.0. |
| 0.8.0 | 2026-12-23 | The schema requires the array form of `@context` with the `pagefront` entries; a Catalog Feed entry agrees with the Feed it names, and an unlisted Feed is withdrawn; a sheet that fails Layer 1 is no root; the paths a sheet declares are open to the product token `pagefront` in `robots.txt`. Released in commerce release 0.8.0. |
| 0.7.0 | 2026-12-04 | `pagefront:catalogFeed`, the fourth outbound edge; `pagefront:liveState` on the seller block; declared absence on the data block and the locations; store Q&A; the recommended `@context` with the served context document. Released in commerce release 0.7.0. |
| 0.6.0 | 2026-11-17 | `subjectOf` references the Organization review sheet, the sheet's third outbound edge; `pagefront:checkoutHosts` on a seller sheet. Released in commerce release 0.6.0. |
| 0.5.0 | 2026-10-18 | `hasOfferCatalog` admitted as the catalogue entry point; `sheet_url` optional; the sheet is the root an origin's entry point reaches, including by DNS delegation. Released in commerce release 0.5.0. |

**Collection Sheet spec.** Ratified 2026-10-18, [`collection.md`](collection.md); it joined the release line with commerce release 0.5.0 and has no legacy draft line.

| Version | Date | What it is |
|---|---|---|
| 0.4.0 | 2026-12-23 | The schema accepts the context document in place of the prefix object; `expires_at` follows the definition in the Product Sheet spec. Released in commerce release 0.8.0. |
| 0.3.0 | 2026-12-04 | Declared absence (`pagefront:absent`) on the data block and on member entries; the recommended `@context` with the served context document. Released in commerce release 0.7.0. |
| 0.2.0 | 2026-11-17 | A collection filled by a rule has no sheet; producers read the rule from the platform's model. The schema is unchanged in content and frozen again as `collection/v0.2.0.json`. Released in commerce release 0.6.0. |
| 0.1.0 | 2026-10-18 | First text: a `Collection`-rooted sheet for category, collection and brand listing pages, with direct exhaustive membership in `hasPart`, parents in `isPartOf`, the `pagefront:collectionKind` discriminator and the tree's roots on the Organization Sheet in `hasOfferCatalog`. Released in commerce release 0.5.0. |

**Review Sheet spec.** Ratified 2026-11-17, [`review.md`](review.md); it joined the release line with commerce release 0.6.0 and has no legacy draft line.

| Version | Date | What it is |
|---|---|---|
| 0.2.0 | 2026-12-23 | The schema accepts the context document in place of the prefix object; `expires_at` follows the definition in the Product Sheet spec. Released in commerce release 0.8.0. |
| 0.1.1 | 2026-12-04 | Three clarifications: `undisclosed` and `unclassified` named as this sheet's value-level form of declared absence, the section pointing at the vocabulary's provenance principle, the resolved open questions removed. The schema is unchanged in content and frozen again as `review/v0.1.1.json`. Released in commerce release 0.7.0. |
| 0.1.0 | 2026-11-17 | First text: an `ItemList`-rooted sheet carrying the consumer reviews shown for one subject, each review with four declarations (`pagefront:reviewSubject`, `pagefront:reviewSource`, `pagefront:purchaseVerification`, `pagefront:reviewIncentive`), a sheet-level `pagefront:reviewPolicy`, and optional aspects; reached from the subject's sheet through `subjectOf`. Requires Pagefront Discovery 0.2.0. Released in commerce release 0.6.0. |

**Live State feed spec.** A feed, which is no Sheet: the live-state feed ([`live-state.md`](live-state.md)) is the document a seller's Organization Sheet declares in `pagefront:liveState`, carrying current availability and price for its offers; its version field is `live_state_version`. It joined the release line with commerce release 0.7.0 and has no legacy draft line.

| Version | Date | What it is |
|---|---|---|
| 0.1.0 | 2026-12-04 | First text: a dated list of records, one per offer and market, each carrying `availability`, `price` with its currency and VAT basis, or both; a consumer reads it in place of a sheet's dated values when it answers for the offer ("Live state" in [`product.md`](product.md)). Released in commerce release 0.7.0. |

**Catalog Feed spec.** A Feed, which is no Sheet: the Commerce Catalog Feed ([`feed.md`](feed.md)) describes no page, carries no `canonical_url`, is discovered by no `alternate` link, and is reached only through `pagefront:catalogFeed` on the Commerce Organization Sheet. It is a member of the commerce release like a sheet spec, versioned on its own, and has no legacy draft line; it joined the release line with commerce release 0.7.0.

| Version | Date | What it is |
|---|---|---|
| 0.2.0 | 2026-12-23 | `expires_at`, `license`, `pagefront:coverage` and `numberOfItems` required; "Completeness", "License" and "Consumers"; an element is its `@id` and a repeat is an error; one generation and one coverage across a split set; the address the organization sheet lists identifies the Feed; the schema accepts the context document in place of the prefix object. Released in commerce release 0.8.0. |
| 0.1.0 | 2026-12-04 | First text: a `DataFeed`-rooted bulk listing of a storefront's sellable offers for one market and one language, one `Product` element per variant per offer, derived from the Product Sheets, with the four minted terms `pagefront:market`, `pagefront:catalogFeed`, `pagefront:availableFeeds` and `pagefront:isBundle`, and the mapping tables to the Google Merchant Center, Meta Catalog and OpenAI product feeds. Released in commerce release 0.7.0. |

## Format documents

Pagefront Discovery ([`../../core/spec/discovery.md`](../../core/spec/discovery.md)) is format-level: it governs how a consumer locates a Sheet of any type in any vertical, and how a consumer holding only an origin reaches that origin's Sheets. It is not a member of the commerce release and carries its own semver. It is listed here so that one page shows what a release relies on; a release's notes name the Discovery version in force.

| Version | Date | What it is |
|---|---|---|
| 0.1.0 | 2026-10-18 | First text: the discovery principle, the page-based carriers, the traversal-hint rule and the filename convention, moved from the Product Sheet spec, and the entry point (`/.well-known/pagefront`, the `Pagefront:` line in `/robots.txt`). |
| 0.2.0 | 2026-11-17 | "Several Sheets for one page": a page declares at most one sheet link per sheet type, the type read from the `Link` header's `profile`, links in a stable order with the page's primary subject first; the traversal-hint confirmation step selects by type. Motivated by the Review Sheet spec, which requires it. |
| 0.3.0 | 2026-12-04 | The body link carrier: a visible `<a rel="alternate" type="application/pagefront+json">` in the page body is an optional third page-level carrier, placed in running text inside the main content; publishers SHOULD serve sheets as `application/json`, the media type `application/pagefront+json` identifying the sheet in the page's declaration. Dated with commerce release 0.7.0. |
| 0.4.0 | 2026-12-23 | "robots.txt": a consumer reads the file under the product token `pagefront`, then `*`; a `Disallow` matching a declared path withdraws the declaration for that path, and a publisher's declarations and its `robots.txt` agree. Any redirect from `/.well-known/pagefront` conforms, 303 recommended, and a carrier that leads to no Sheet yields to the next. Dated with commerce release 0.8.0. |

## The legacy draft line

Sheets carrying `format_version` belong to the legacy draft line, format versions 0.9 and earlier. Their rules:

- The legacy schema URLs stay served, unchanged: `https://themachineweb.org/pagefront/spec/commerce/product/v0.9.json` and `https://themachineweb.org/pagefront/spec/commerce/organization/v0.9.json`. Their files are in the frozen schema store, [`../schemas/product/v0.9.json`](../schemas/product/v0.9.json) and [`../schemas/organization/v0.9.json`](../schemas/organization/v0.9.json).
- The linter keeps validating legacy sheets against those schemas, and reports their `format_version` value as the release they declare.
- The legacy line receives no further versions. A publisher moves a sheet to the release line by replacing `format_version` with `release` and pointing `$schema` at the sheet-spec version that release bundles.

The "added in v0.7", "new in v0.9" and similar annotations throughout the sheet specs and the vocabulary name legacy format versions. They are kept as history. Annotations written from now on name the release ("added in release 0.3.0").

## Release notes

### 0.8.0 — 2026-12-23

It bundles Product Sheet spec 0.14.0, Organization Sheet spec 0.8.0, Collection Sheet spec 0.4.0, Review Sheet spec 0.2.0, Live State feed spec 0.1.0 (unchanged), Catalog Feed spec 0.2.0 and vocabulary 0.8.0. A minor: the members add, and the requirements that are new in the schemas are breaking changes that stay a minor before 1.0. A sheet valid at 0.7.0 stays valid at 0.8.0 unless it uses the bare `"https://schema.org"` string as `@context` beside a top-level `pagefront:` key; a Catalog Feed needs the four fields named below. "Moving a sheet from 0.7.0" says what to change. Pagefront Discovery 0.4.0, dated the same day, is the Discovery version in force.

- **Whom a product is for** (Product Sheet spec 0.14.0; "Who it's for" in [`product.md`](product.md)). `pagefront:suitability` carries the merchant's statement of fit: `experienceLevel` (`beginner`, `intermediate`, `advanced`), `engagementLevel` (`casual`, `enthusiast`, `professional`), `intendedUse`, `benefit` and `audienceType`, at least one present. A table states which words of the page give which level. In the Property Registry, now 0.2.0, the rows `intended_use` and `benefit` are deprecated in its favour and stay valid.
- **A Catalog Feed states its completeness** (Catalog Feed spec 0.2.0; "Completeness" in [`feed.md`](feed.md)). `pagefront:coverage` (`complete` or `partial`) and `numberOfItems` are required. On a `complete` Feed an offer that is not an element is not offered in that market, and a consumer may retire it; on a `partial` Feed it retires nothing. A publisher declares `complete` only after enumerating every sellable offer from the platform's catalogue.
- **A Catalog Feed states its license** (Catalog Feed spec 0.2.0; "License" and "Consumers" in [`feed.md`](feed.md)). `license` is required, an SPDX identifier or an absolute `https` URL. `CDLA-Permissive-2.0` is recommended; it, `CC0-1.0`, `CC-BY-4.0` and `ODC-By-1.0` permit indexing and redistribution, and any other value leaves the Feed readable and not redistributable.
- **`expires_at` is a promise about regeneration** (Product Sheet spec 0.14.0, followed by every other spec). It is the time by which the publisher will have regenerated the file, set from the rebuild schedule, and states nothing about how long the values hold. It is required on a Catalog Feed and stays optional on a sheet.
- **The organization sheet governs its Feeds** (Organization Sheet spec 0.8.0, Catalog Feed spec 0.2.0). An entry of `pagefront:catalogFeed` agrees with the Feed it names on market and language; the address it lists identifies the Feed; a Feed no longer listed is withdrawn. A sheet that fails Layer 1 is no root.
- **The schemas read `@context`** (every member with a changed schema). Where a sheet uses `pagefront:` terms, `@context` is an array carrying the prefix object or the context document `https://themachineweb.org/pagefront/vocabulary/context.jsonld`; either is enough.
- **Schemas.** `product/v0.14.0.json`, `organization/v0.8.0.json`, `collection/v0.4.0.json`, `review/v0.2.0.json` and `feed/v0.2.0.json` are published; `live-state/v0.1.0.json` is unchanged. The earlier schemas stay published, unchanged: a sheet declaring an earlier release keeps validating against them.
- **Discovery 0.4.0.** A publisher's declarations and its `robots.txt` agree: a consumer reads the file under the product token `pagefront`, then `*`, and a path it disallows is a declaration withdrawn. Any redirect from `/.well-known/pagefront` conforms, 303 recommended; a carrier that leads to no Sheet yields to the next.
- **Vocabulary 0.8.0.** Added: `pagefront:suitability`, `pagefront:Suitability` and its properties, `pagefront:coverage`, and the enumerations "Experience levels" and "Engagement levels". Every term IRI resolves: to a JSON-LD description for a client that asks for one, to the term's entry on the published page for any other.
- **Moving a sheet from 0.7.0.** Set `release` to `"0.8.0"` and point `$schema` at the new sheet-spec version. Where `@context` is the bare `"https://schema.org"` string beside `pagefront:` terms, use the array form the Product Sheet spec recommends. On a Catalog Feed, add `expires_at` to the envelope, and `license`, `pagefront:coverage` and `numberOfItems` to the data block. On a Product Sheet, move `intended_use` and `benefit` rows to `pagefront:suitability`; this one is optional.
- **Linter.** Rule catalogue 0.31.0 supports releases 0.8.0, 0.7.0, 0.6.0, 0.5.0, 0.4.0 and 0.3.0 and the legacy line. The suitability rules (PDP-E-027 to PDP-E-029, PDP-W-053 to PDP-W-055) apply from 0.8.0. FEED-E-006, FEED-E-008, FEED-W-003, FEED-W-004 and FEED-W-005 are new since catalogue 0.27.0 and apply from 0.7.0, so a Catalog Feed declaring 0.7.0 can draw them; FEED-W-002 is retired. The package that bundles this release's schemas and manifest, `@pagefront/lint-commerce` 0.19.0, follows it.

### 0.7.0 — 2026-12-04

It bundles Product Sheet spec 0.13.0, Organization Sheet spec 0.7.0, Collection Sheet spec 0.3.0, Review Sheet spec 0.1.1, Live State feed spec 0.1.0, Catalog Feed spec 0.1.0 and vocabulary 0.7.0. A minor: two feed specs join, the existing members add, and the one removal, `pagefront:priceOnRequest`, is a breaking change that stays a minor before 1.0. A sheet valid at 0.6.0 stays valid at 0.7.0 unless it carried `pagefront:priceOnRequest` or an Offer without `itemCondition`; "Moving a sheet from 0.6.0" says what to change. Pagefront Discovery 0.3.0, dated the same day, is the Discovery version in force.

- **The Live State feed joins the release line** (Live State feed spec 0.1.0, [`live-state.md`](live-state.md)): a dated list of records a seller publishes beside its sheets, one per offer and market, carrying current `availability`, `price` with its currency and VAT basis, or both; the seller's Organization Sheet declares it in `pagefront:liveState`, a `pagefront:LiveState` object naming an `availabilityFeed`, a `pricingFeed` or both; a consumer reads it in place of a sheet's dated values when it answers for the offer ("Live state" in [`product.md`](product.md)).
- **The Commerce Catalog Feed joins the release line** (Catalog Feed spec 0.1.0, [`feed.md`](feed.md)): a `DataFeed`-rooted bulk listing of a storefront's sellable offers for one market and one language, one `Product` element per variant per offer, derived from the Product Sheets so that the platforms' product feeds are produced from one file by a mapping table; a Feed and no Sheet, reached only through `pagefront:catalogFeed` on the Organization Sheet. Terms `pagefront:market`, `pagefront:catalogFeed`, `pagefront:availableFeeds`, `pagefront:isBundle`.
- **Schemas.** `product/v0.13.0.json`, `organization/v0.7.0.json`, `collection/v0.3.0.json`, `review/v0.1.1.json`, `live-state/v0.1.0.json` and `feed/v0.1.0.json` are published. The earlier schemas stay published, unchanged: a sheet declaring an earlier release keeps validating against them.
- **Declared absence** (Product Sheet spec 0.13.0, Organization Sheet spec 0.7.0, Collection Sheet spec 0.3.0; "Declared absence" in [`vocabulary.md`](vocabulary.md)). A node states which of its properties are deliberately absent and why, in `pagefront:absent`, with a reason from `none`, `notApplicable`, `undisclosed`, `onRequest`; silence stays conformant and means the publisher said nothing. Each sheet spec lists the properties a producer answers.
- **`pagefront:priceOnRequest` and `pagefront:PriceOnRequest` are removed** (Product Sheet spec 0.13.0, vocabulary 0.7.0). A price on request is now a `pagefront:absent` entry on the Offer: `{ "property": "price", "reason": "onRequest", "method": <the former method>, "contact": { "url" | "email" | "telephone" <the former contactUrl, contactEmail, contactPhone> }, "note": <the former note> }`. The format is pre-1.0; there is no deprecation alias. An unavailable offer without a price is read as `price` `notApplicable`, its availability being the declaration.
- **`itemCondition` is required on every `Offer`** (Product Sheet spec 0.13.0). A page silent on condition is selling new, and the producer emits `https://schema.org/NewCondition`; the other three values only where the page states them. **`pagefront:packQuantity`** and **`pagefront:adultContent`** are minted on `Product`, the fields the platform product feeds require that the sheet lacked.
- **Three cross-sheet reads** (Product Sheet spec 0.13.0, Organization Sheet spec 0.7.0): the seller-terms read, the live-state read, and the brand-description read, under which the brand's own Product Sheet's descriptive fields take precedence over a reseller's for the same product ("Brand description precedence"). None generalizes to other fields.
- **Q&A provenance and store Q&A** (Product Sheet spec 0.13.0, Organization Sheet spec 0.7.0). `acceptedAnswer` is publisher-authored; community answers are `suggestedAnswer` entries with `author`; an Organization Sheet may carry store-wide `question` entries, structure first.
- **The served context document** (vocabulary 0.7.0). The `pagefront` context is served at `https://themachineweb.org/pagefront/vocabulary/context.jsonld`, and the recommended `@context` is `["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`; the inline prefix alone stays accepted.
- **Discovery 0.3.0.** The body link carrier: a visible `<a rel="alternate" type="application/pagefront+json">` in the page body is an optional third page-level carrier, in running text inside the main content; publishers SHOULD serve sheets as `application/json`.
- **Vocabulary 0.7.0.** Added: `pagefront:absent`, `pagefront:liveState`, `pagefront:LiveState`, `pagefront:availabilityFeed`, `pagefront:pricingFeed`, `pagefront:packQuantity`, `pagefront:adultContent`, `pagefront:market`, `pagefront:catalogFeed`, `pagefront:availableFeeds`, `pagefront:isBundle`, and the enumerations "Absence reasons" and "Absence request methods". Removed: `pagefront:priceOnRequest`, `pagefront:PriceOnRequest`.
- **Moving a sheet from 0.6.0.** Set `release` to `"0.7.0"` and point `$schema` at the new sheet-spec version. On a Product Sheet, give every `Offer` an `itemCondition`, and replace a `pagefront:priceOnRequest` object with the `pagefront:absent` entry above. Nothing else changes.
- **Linter.** Rule catalogue 0.27.0 supports releases 0.7.0, 0.6.0, 0.5.0, 0.4.0 and 0.3.0 and the legacy line. Rules new with 0.7.0 apply from it only: the `FEED-` catalogue for Catalog Feeds; the declared-absence rules (PDP-E-023 to PDP-E-025, PDP-W-049, PDP-W-050, ORG-E-007 to ORG-E-009, ORG-W-012, ORG-W-013, COL-E-006 to COL-E-008, COL-W-008); PDP-E-026 (an Offer without `itemCondition`), PDP-W-051, PDP-W-052; PDP-W-045 to PDP-W-048, ORG-W-010, ORG-W-011, ORG-W-014; ORG-E-005, ORG-E-006. PDP-W-015 is retired. Sheets declaring 0.6.0 or earlier are judged as before. The catalogue ships in `@pagefront/lint-commerce` 0.17.0; the package that bundles this release's schemas and manifest follows it.

### 0.6.0 — 2026-11-17

It bundles Product Sheet spec 0.12.0, Organization Sheet spec 0.6.0, Collection Sheet spec 0.2.0, Review Sheet spec 0.1.0 and vocabulary 0.6.0. A minor: a new sheet type joins, and every change to the existing members is additive or a relaxation. A sheet valid at 0.5.0 stays valid at 0.6.0. Pagefront Discovery 0.2.0, dated the same day, is the Discovery version in force.

- **The Commerce Review Sheet joins the release line** (Review Sheet spec 0.1.0, ratified 2026-11-17): an `ItemList`-rooted sheet carrying the consumer reviews a publisher shows for one subject, a product, a variant family or the seller, each review a Schema.org `Review` with three provenance declarations (`pagefront:reviewSource`, `pagefront:purchaseVerification`, `pagefront:reviewIncentive`, each with `undisclosed`) and a subject declaration (`pagefront:reviewSubject`, with `unclassified`), optionally its aspects; a sheet-level `pagefront:reviewPolicy`; an exhaustive list, originals only, attached to the `ProductGroup` where one exists. The subject's sheet points at it through `subjectOf`. It has no legacy draft line.
- **Schemas.** `product/v0.12.0.json`, `organization/v0.6.0.json`, `collection/v0.2.0.json` and `review/v0.1.0.json` are published. The earlier schemas stay published, unchanged: a sheet declaring an earlier release keeps validating against them.
- **Review sheet references** (Product Sheet spec 0.12.0, Organization Sheet spec 0.6.0). `subjectOf`, in the member entry shape, points a Product, ProductGroup or Organization Sheet at its review sheet; `aggregateRating` is computed over that sheet's `product`-subject reviews on a product, over the seller reviews on an organization; a Product Sheet SHOULD NOT carry inline `review[]`.
- **Unavailable offers without a price** (Product Sheet spec 0.12.0). An offer the page shows as `OutOfStock`, `SoldOut` or `Discontinued`, with no price shown, is published without a price and carries no checkout template.
- **Purchase host** (Product Sheet spec 0.12.0, Organization Sheet spec 0.6.0). A purchase URL is on-host when its host is the canonical host or appears in `pagefront:checkoutHosts` on the seller sheet; a consumer shows the shopper an off-host destination and asks before handing them to it.
- **Merchant statements** (Product Sheet spec 0.12.0). The two sources a value may come from, authored and platform-served, are named, and the entries that depend on a source refer to them.
- **Collections filled by a rule have no sheet** (Collection Sheet spec 0.2.0). Producers read the rule from the platform's model and never infer it; categories keep their sheets however they are filled.
- **Discovery 0.2.0.** "Several Sheets for one page": a page declares at most one sheet link per sheet type, the type read from the `Link` header's `profile`, links in a stable order with the page's primary subject first; the traversal-hint confirmation step selects by type. A sheet spec that needs a Discovery feature names it in its own text, and these notes name the version in force.
- **Vocabulary 0.6.0.** `pagefront:checkoutHosts`, and with the Review Sheet `pagefront:ReviewPolicy`, `pagefront:ReviewSource`, `pagefront:ReviewAspect`, `pagefront:reviewPolicy`, `pagefront:reviewSubject`, `pagefront:reviewSource`, `pagefront:purchaseVerification`, `pagefront:reviewIncentive`, `pagefront:aspect` and `pagefront:aspectSource` are added; nothing is renamed or removed.
- **Moving a sheet from 0.5.0.** Set `release` to `"0.6.0"` and point `$schema` at the new sheet-spec version. Nothing else changes.
- **Linter.** Rule catalogue 0.21.0 supports releases 0.6.0, 0.5.0, 0.4.0 and 0.3.0 and the legacy line. Rules new with 0.6.0 apply from it only: the `REV-` catalogue for Review Sheets; PDP-E-022 (a checkout template on an unavailable offer), PDP-W-041 (a purchase URL off the canonical host), ORG-W-008 (`pagefront:checkoutHosts` without the seller role or not a bare host); COL-W-007 applies from 0.5.0. Sheets declaring 0.5.0 or earlier are judged as before. The catalogue ships in `@pagefront/lint-commerce` 0.15.0.

### 0.5.0 — 2026-10-18

It bundles Product Sheet spec 0.11.0, Organization Sheet spec 0.5.0, Collection Sheet spec 0.1.0 and vocabulary 0.5.0. A minor: a new sheet type joins, and every change to the existing members is additive or a relaxation. A sheet valid at 0.4.0 stays valid at 0.5.0.

- **The Commerce Collection Sheet joins the release line** (Collection Sheet spec 0.1.0, ratified 2026-10-18): a `Collection`-rooted sheet for category, collection and brand listing pages, with direct exhaustive membership in `hasPart`, parents in `isPartOf`, the `pagefront:collectionKind` discriminator, and the tree's roots on the Organization Sheet in `hasOfferCatalog`. It has no legacy draft line.
- **Schemas.** `product/v0.11.0.json`, `organization/v0.5.0.json` and `collection/v0.1.0.json` are published. The 0.4.0 and 0.3.0 schemas stay published, unchanged: a sheet declaring an earlier release keeps validating against them.
- **`sheet_url` is optional** (Product Sheet spec 0.11.0, Organization Sheet spec 0.5.0). It is an address the sheet is served from as known at generation time, and it is informational: the page's `alternate` declaration locates a sheet.
- **Where to buy** (Product Sheet spec 0.11.0). `Offer.url` is the page where the offer is bought; `checkoutPageURLTemplate` (Schema.org) may carry a merchant-stated direct-to-checkout link, with `quantity` as the only template variable, one link per region-scoped offer, none on an offer without a region, and an expansion that is an absolute `https` URL. Consumers do not complete a purchase without the shopper's confirmation. Programmatic purchase is out of scope.
- **Collection references** (Product Sheet spec 0.11.0). `isPartOf` is a recommended core field: the collections whose direct members include the product, in the member entry shape of the Collection Sheet spec.
- **Catalogue entry point** (Organization Sheet spec 0.5.0). `hasOfferCatalog` is admitted for any commerce role: one flat `OfferCatalog` whose entries are the storefront's root collections, on the sheet's own host. The Commerce Organization Sheet is the root Sheet an origin's entry point reaches, and a root reached by DNS delegation is authoritative for the domain that published the record.
- **Discovery.** The discovery link is `rel="alternate"` with the media type `application/pagefront+json`; `hreflang` is removed from it and `pagefront:availableLanguages` is the language-variant mechanism. The page-based carriers, the traversal-hint rule and the filename convention move to the format-level document Pagefront Discovery 0.1.0, dated the same day, which also defines the page-less entry point. No sheet changes shape.
- **Price and VAT basis are read, never inferred** (Product Sheet spec 0.11.0). `price` is the price the page renders; `valueAddedTaxIncluded` comes only from a merchant statement.
- **Vocabulary 0.5.0.** `pagefront:collectionKind` is added; nothing is renamed or removed.
- **Moving a sheet from 0.4.0.** Set `release` to `"0.5.0"` and point `$schema` at the new sheet-spec version. Nothing else changes; `sheet_url` may now be omitted.
- **Linter.** Rule catalogue 0.17.0 supports releases 0.5.0, 0.4.0 and 0.3.0 and the legacy line. Rules new with 0.5.0 apply from it only: the `COL-` catalogue for Collection Sheets; ORG-W-007 (a catalogue entry on another host); PDP-E-019, PDP-E-020 and PDP-E-021 (the checkout template and the offer `url`) and PDP-W-040 (an offer without `url` among several). Sheets declaring 0.4.0 or 0.3.0 are judged as before. The catalogue ships in the next `@pagefront/lint-commerce` release.

### 0.4.0 — 2026-10-02

It bundles Product Sheet spec 0.10.0, Organization Sheet spec 0.4.0 and vocabulary 0.4.0.

- **`$schema` is required on sheets carrying `release`.** Breaking, which before 1.0 is a minor of each sheet spec and of the release. `$schema` identifies the vertical and the sheet type, and the declared release is checked against it, so a release-line sheet that omits it no longer validates. It stays optional on the legacy draft line.
- **Schemas.** `product/v0.10.0.json` and `organization/v0.4.0.json` are published. The 0.3.0 schemas (`product/v0.9.0.json`, `organization/v0.3.0.json`) stay published, unchanged: a sheet declaring release 0.3.0 keeps validating against them.
- **Moving a sheet from 0.3.0.** Set `release` to `"0.4.0"` and point `$schema` at the new sheet-spec version. Nothing else changes in a sheet that already declared `$schema`.
- **Vocabulary.** No term changes; it takes the release version.
- **Configurator references must resolve** (Product Sheet spec 0.10.0). Breaking: every pair in an exclusion and in an adjustment's `when` names a dimension the configurator declares and, where the dimension lists options, one of its option values, written exactly.
- **Sheets declaring release 0.3.0 are unaffected.** Neither requirement applies to them: they are validated against the 0.3.0 schemas, and rules introduced with 0.4.0 do not run on them.
- **Linter.** Rule catalogue 0.16.0 supports releases 0.4.0 and 0.3.0 and the legacy line. Layer 1 resolves the schema from the declared release, and rules are gated by release ("Applies from"). PDP-E-002 and ORG-E-003 compare a present `$schema` with the schema the release bundles and are quiet when it is absent. PDP-E-017 is new and applies from release 0.4.0: an unresolved reference in a configurator exclusion or adjustment. PDP-E-018 and ORG-E-004 are new: a `release` the manifest does not list.

### 0.3.0 — 2026-10-01

The first commerce release. It bundles Product Sheet spec 0.9.0, Organization Sheet spec 0.3.0 and vocabulary 0.3.0.

- **`release` replaces `format_version` in the envelope.** Breaking. A sheet declares the commerce release it is written against, as a full semver. `format_version` is not accepted on the release line, and a sheet carrying both fields is invalid.
- **`$schema` names the sheet-spec version.** The schema URLs keep their paths and take the full semver: `product/v0.9.0.json` and `organization/v0.3.0.json`. The release and the sheet type resolve to that version through the release table, and `$schema` must match it.
- **The legacy draft line stays valid.** Sheets carrying `format_version` keep validating against the legacy schemas, which stay served at their existing URLs. See "The legacy draft line."
- **Content.** The two sheet specs and the vocabulary are otherwise as they stood on 2026-10-01; their own changelogs carry the detail.
- **Linter.** Rule catalogue 0.15.0 supports release 0.3.0 and the legacy line. PDP-E-002 becomes "Release / schema mismatch" and keeps its legacy behaviour on legacy sheets; ORG-E-003 is its counterpart for Organization Sheets; PDP-E-016 and ORG-E-002 flag a sheet carrying both fields. The linter report carries `release` and `sheet_spec_version` in place of `spec_version`.

## Repository and release management

Normative for this repository:

- `main` holds one living copy of each spec: always the next release in progress. There are no version folders for spec prose.
- Git tags mark releases: `commerce-v<release>` on `main`. The spec as it stood at a release is the repository at that tag. Sheet specs are not tagged; a release tag pins them through [`releases.json`](releases.json).
- Published JSON Schemas are the only per-version copies. They live in [`../schemas/`](../schemas/) as `<type>/v<version>.json`, frozen and append-only, and are served verbatim, so every schema URL ever published stays resolvable. [`product.json`](product.json) and [`organization.json`](organization.json) in this folder are the editable heads: each `$id` names the version the head will next be released as, and until a change lands the head equals the latest published file.
- Drafts before release 0.3.0 are in the tree of tag `commerce-v0.3.0`. The repository keeps no archive folder.
- Each spec document's changelog opens with an "Unreleased" section, where changes land. A document's version line changes only at release time, so a header never shows an unreleased version.

The steps to cut a release, the tag names and the branch rules are in "Releasing" and "Branches" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).
