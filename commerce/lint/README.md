# @pagefront/lint-commerce

The Pagefront commerce linter: the commerce rule catalogue
([`commerce/spec/rules.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/rules.md), normative) and the
`pagefront-lint-commerce` CLI, on the
[`@pagefront/lint-core`](https://www.npmjs.com/package/@pagefront/lint-core) engine. This is the
reference implementation of Layer 2 of the validation stack defined in
[`core/spec/linter.md`](https://github.com/themachineweb/pagefront/blob/main/core/spec/linter.md).

## CLI

```
pagefront-lint-commerce <sheet-url-or-path> [options]

  --format <json|text|html|github>   output format (default: json)
  --fail-on <error|warning>          lowest severity that fails the exit code
  --checked-at <iso8601>             inject the report timestamp (reproducible output)
```

The CLI validates Layer 1 (JSON Schema) first; a failing Sheet gets its
schema errors on stderr and no report. Exit codes: `0` nothing
blocking, `1` Layer 1 failure or blocking findings, `2` operational
failure. The four commerce page types are handled: product sheets,
Commerce Organization Sheets, Commerce Collection Sheets and Commerce
Review Sheets each validate
against their own schema and lint with their own catalogue, dispatched by
sheet type.

## Catalogue

Catalogue 0.32.0, supporting commerce releases 0.8.0 (Product Sheet spec
0.14.0, Organization Sheet spec 0.8.0, Collection Sheet spec 0.4.0, Review
Sheet spec 0.2.0, Live State feed spec 0.1.0, Catalog Feed spec 0.2.0), 0.7.0 (Product Sheet spec
0.13.0, Organization Sheet spec 0.7.0, Collection Sheet spec 0.3.0, Review
Sheet spec 0.1.1, Live State feed spec 0.1.0, Catalog Feed spec 0.1.0), 0.6.0 (Product Sheet spec
0.12.0, Organization Sheet spec 0.6.0, Collection Sheet spec 0.2.0, Review
Sheet spec 0.1.0), 0.5.0 (Product Sheet spec 0.11.0, Organization Sheet spec
0.5.0, Collection Sheet spec 0.1.0), 0.4.0
(Product Sheet spec 0.10.0, Organization Sheet spec 0.4.0) and 0.3.0, and the
legacy draft line (format 0.9): 82 product rules (`PDP-E-001` to `PDP-E-029`, `PDP-W-001` to
`PDP-W-041`, `PDP-W-045` to `PDP-W-056`, `PDP-I-001`; `PDP-W-015` is retired), 22 organization rules (`ORG-E-001` to
`ORG-E-009`, `ORG-W-001` to `ORG-W-008`, `ORG-W-010` to `ORG-W-014`; `ORG-W-009`, `ORG-W-015` and `ORG-E-010` are reserved), 15 collection rules
(`COL-E-001` to `COL-E-008`, `COL-W-001`, `COL-W-002`, `COL-W-004` to
`COL-W-008`; `COL-W-003` is reserved), 29 review rules (`REV-E-001` to
`REV-E-017`, `REV-W-001` to `REV-W-012`) and 11 catalog feed rules (`FEED-E-001` to
`FEED-E-006`, `FEED-E-008`, `FEED-W-001`, `FEED-W-003` to `FEED-W-005`; `FEED-E-007`, `FEED-E-009`, `FEED-E-010` and `FEED-W-006` are reserved and
`FEED-W-002` retired), each defined in
[`rules.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/rules.md)
with its target, check, message and remediation. Every report carries the
`catalogue_version` it was produced with.

Added in 0.5.0 (catalogue 0.8.0), from the product spec's
["Tax inclusion"](https://themachineweb.org/pagefront/spec/commerce/product#tax-inclusion)
section:

- `PDP-W-028` — an Offer states a price but no `priceSpecification` entry
  carries a boolean `valueAddedTaxIncluded`
- `PDP-W-029` — an Offer states a price but declares neither `areaServed`
  nor `eligibleRegion`
- `PDP-E-004` — a `priceSpecification` entry mirroring the Offer's price
  states a different amount in the same currency

The two warnings exempt offers that declare `price` absent in `pagefront:absent` (a price on request).

Added in 0.6.0 (catalogue 0.9.0), from the product spec's
["Warranty"](https://themachineweb.org/pagefront/spec/commerce/product#warranty)
section:

- `PDP-W-030` — a `warranty` on an Offer, or a `pagefront:manufacturerWarranty`
  on the Product, carries neither `durationOfWarranty` nor `description`

Added in 0.7.0 (catalogue 0.10.0), from the organization spec's
["Linking contract"](https://themachineweb.org/pagefront/spec/commerce/organization#linking-contract-identity-only)
section:

- `PDP-E-005` — `pagefront:sheetUrl` on an Offer's `seller` is on a host
  other than the product sheet's
- `PDP-E-006` — `pagefront:sheetUrl` on `brand` is on a host other than
  that of the brand's `@id`
- `PDP-W-031` — an Offer's `seller` has an `@id` but no
  `pagefront:sheetUrl`, and the Offer states no return or shipping terms
  of its own

Added in 0.8.0 (catalogue 0.11.0), from the product spec's
["Configurator pricing and price bands"](https://themachineweb.org/pagefront/spec/commerce/product#configurator-pricing-and-price-bands)
section. Configurator pricing moved from `pagefront:configurator` into the
offer's `pagefront:configuratorPricing`; a sheet carrying prices inside the
configurator now fails Layer 1.

- `PDP-E-001` now also covers the pricing block's `configurator`
  reference, which must equal the `@id` of the Sheet's
  `pagefront:configurator`
- `PDP-E-007` — `baseConfiguration` omits a priced dimension, or names a
  dimension or option the configurator does not declare
- `PDP-E-008` — the modifier of a base option is not zero
- `PDP-E-009` — a modifier names an unknown dimension or option, or a
  dimension declared `affectsPrice: false`
- `PDP-E-010` — an Offer's `price` differs from its pricing block's
  `basePrice`
- `PDP-E-011` — an AggregateOffer's `lowPrice` or `highPrice` differs
  from the band computed from a complete pricing block
- `PDP-E-012` — more than one offer prices the same configurator
- `PDP-W-032` — a priced option has no modifier and `pricing` is not
  `partial`
- `PDP-W-033` — a configurator has priced dimensions and no offer prices it
- `PDP-W-034` — an offer states a price beside a configurator and no
  offer carries a pricing block
- `PDP-W-035` — `basePrice` looks like a component price (heuristic)

Amounts are summed and compared as exact decimals.

Added in 0.9.0 (catalogue 0.14.0), from the same section and from
["Size guidance"](https://themachineweb.org/pagefront/spec/commerce/product#size-guidance-pagefrontsizechart-and-pagefrontsizerecommendation):
option values are identifiers, free-text dimensions, order-time services
kept out of `options`, notes as facts, and size advice in the sizing
dimension's system. From 0.9.0 every amount is a JSON number or a plain
decimal string, one carrier per Sheet, and amounts are compared numerically
whatever the carrier; 0.8.0 validated pricing-block amounts as decimal
strings only. An Offer's `price`, a variant's `price` and a promotion's
`discountAmount` no longer accept a string that is not a plain decimal, and
prices, bounds and base prices no longer accept a negative amount.

- `PDP-E-013` — a dimension declares `inputType: "text"` and enumerates
  options
- `PDP-W-036` — an option value looks like a display label (whitespace,
  an uppercase letter, or a unit suffix); sizing dimensions are exempt
- `PDP-W-037` — an option in a sizing dimension (`system` of `UK`, `EU`,
  `US` or `JP`) is not written as a size in that system
- `PDP-W-032`, `PDP-E-009` and the computed band of `PDP-E-011` now cover
  the `"*"` modifier of a priced text dimension
- `PDP-E-014` — a size adjustment's `sizeSystem` is another system than
  the configurator's sizing dimension
- `PDP-E-015` — the Sheet's amounts mix JSON numbers and strings
- `PDP-W-038` — a configurator dimension's `note` reads as page copy
  (English Sheets: `you`, `your`, `select`, `order`, `contact`)
- `PDP-W-039` — size advice carries a `description` and no
  `sizeAdjustment` beside a sizing dimension

Added in 0.10.0 (catalogue 0.15.0), with commerce release 0.3.0 and the
[versioning scheme](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/releases.md)
that replaces format versions:

- Sheets carry `release` in place of `format_version`, and `$schema` names
  the sheet-spec version (`product/v0.9.0.json`, `organization/v0.3.0.json`).
  Sheets carrying `format_version` are the legacy draft line and keep
  validating against the bundled legacy schemas.
- `PDP-E-002` becomes "Release / schema mismatch": `$schema` must name the
  sheet-spec version the release manifest maps the declared `release` to.
  On legacy sheets it compares `format_version` with `$schema`, as before.
  `ORG-E-003` is the same check for Organization Sheets.
- `PDP-E-016` and `ORG-E-002` — a sheet carries both `format_version` and
  `release`
- **Breaking:** the report carries `release` (the value the sheet declares;
  a legacy sheet's `format_version` value) and `sheet_spec_version` (parsed
  from `$schema`) in place of `spec_version`. Requires
  `@pagefront/lint-core` 0.2.0.
- New exports: `detectSheetLine`, `RELEASE_MANIFEST`, `KNOWN_RELEASES`,
  `sheetSpecVersionFor`.

Changed in 0.11.0 (catalogue 0.15.0, unchanged):

- Layer 1 validates a sheet against the published schema its `$schema`
  names. The package bundles every file in the repository's frozen schema
  store (`commerce/schemas/`) at build time, with the release manifest;
  nothing is embedded by hand.
- A `$schema` naming no bundled schema fails Layer 1 with one error. In
  0.10.0 the schema was chosen from the envelope field, so a release
  sheet pointing at another version passed Layer 1 and fired `PDP-E-002`;
  it now fails Layer 1 against the schema it names.
- New exports: `CURRENT_RELEASE`, `schemaUrlFor`, `BUNDLED_SCHEMA_IDS`.

Added in 0.12.0 (catalogue 0.16.0), with commerce release 0.4.0. Requires
`@pagefront/lint-core` 0.3.0.

- **A sheet is judged by the release it declares.** Layer 1 validates it
  against the schema its `release` bundles for its type (release 0.4.0:
  `product/v0.10.0.json`, `organization/v0.4.0.json`, which require
  `$schema`; release 0.3.0: the 0.3.0 schemas). Legacy sheets keep
  resolving through `$schema`.
- **Rules are gated by release.** Every rule has an `appliesFrom` release
  and the engine skips it on a sheet declaring a lower one. All earlier
  rules apply from 0.3.0 and to legacy sheets.
- `PDP-E-002` and `ORG-E-003` compare a present `$schema` with the URL of
  the schema the release bundles, and are quiet when `$schema` is absent.
- `PDP-E-017` (applies from release 0.4.0) — an exclusion, or an
  adjustment's `when`, names a dimension the configurator does not declare
  or an option the dimension does not list. Values are compared strictly:
  `1` is not `"1"`.
- `PDP-E-018` and `ORG-E-004` — the sheet declares a `release` the release
  manifest does not list. At Layer 1 this is a single error at `/release`.
- `PDP-E-019`, `PDP-E-020`, `PDP-E-021` and `PDP-W-040` (apply from release
  0.5.0) — "Where to buy" in the Product Sheet spec: an Offer's
  `checkoutPageURLTemplate` that is not a string, is not a valid RFC 6570
  template, names a variable other than `quantity`, or does not expand
  (with `quantity` set to 1) to an absolute https URL; a template on an
  Offer with neither `areaServed` nor `eligibleRegion`; an Offer `url` that
  is not an absolute http or https URL; and an Offer without `url` on a
  sheet carrying several offers.

Added in 0.13.0 (catalogue 0.17.0), released with commerce release 0.5.0,
with the Commerce Collection Sheet spec
([`collection.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/collection.md)):

- A third page type. A sheet whose `$schema` path contains
  `/spec/commerce/collection/`, or whose data block is a `Collection`
  carrying `pagefront:collectionKind`, lints with the collection catalogue:
  `COL-E-001` (member entry without `@id`), `COL-E-002` (kind absent or
  outside the enum), `COL-E-003` and `COL-E-004` (the envelope's version
  fields), `COL-E-005` (a `hasPart`, `isPartOf` or `brand` sheet URL off its
  edge's host), `COL-W-001` (empty `hasPart`), `COL-W-002` (member without
  `pagefront:sheetUrl`), `COL-W-004` (brand reference and brand kind
  disagree), `COL-W-005` (parent of another kind), `COL-W-006` (duplicate
  member).
- `ORG-W-007` — a `hasOfferCatalog` entry whose `pagefront:sheetUrl` is on
  another host than the canonical host.
- Until a release bundles the Collection Sheet spec, Layer 1 reports that
  the declared release bundles no Collection Sheet schema (one error at
  `/release`), and a legacy-line sheet of that type that the legacy line has
  no such schema (at `/format_version`).
- New export: `collectionCatalogue`. `SheetType` gains `"collection"`.

Catalogue 0.32.0, unpublished. "From prices" in the Product Sheet spec admits
an `AggregateOffer` with `lowPrice` and no `highPrice`, where one
`pagefront:absent` entry names `highPrice` with reason `varies` or
`onRequest`.

- `PDP-W-056` — `highPrice` declared `varies` with no `note` naming what the
  price depends on. Applies from release 0.9.0.
- `PDP-E-011` also reports `highPrice` declared absent beside a complete
  pricing block, which computes the ceiling.
- `PDP-E-025`, `ORG-E-009` and `COL-E-008` accept the fifth reason, `varies`.
- `PDP-W-016` no longer fires on an `AggregateOffer`, which states its price
  in its bounds; the rule's text always named the `Offer` alone.
- `PDP-W-050` no longer asks an `AggregateOffer` for a delivery estimate, a
  warranty, returns and shipping, which the spec defines on an `Offer` only.

Changed in 0.19.0 (catalogue 0.31.0; catalogues 0.28.0 to 0.30.0 were never
published on their own). Requires `@pagefront/lint-core` 0.4.0, unchanged.
The package bundles commerce release 0.8.0, cut on 2026-12-23:

- The release manifest gains the 0.8.0 row, and the store the five schemas
  new with it: `product/v0.14.0.json`, `organization/v0.8.0.json`,
  `collection/v0.4.0.json`, `review/v0.2.0.json` and `feed/v0.2.0.json`;
  `live-state/v0.1.0.json` is unchanged. 0.18.0 reported 0.8.0 as a release
  it did not know.
- `PDP-I-001` reads its property inventory from Product Sheet spec 0.14.0,
  so `pagefront:suitability` is a modelled property and no longer reported.
- A Catalog Feed declaring release 0.7.0 can draw findings 0.18.0 did not
  report: the Feed rules below apply from that release.

Catalogue 0.31.0. "Who it's for" in the Product Sheet spec
adds `pagefront:suitability`, the merchant's statement of whom the product
is for. Six rules check it, all from release 0.8.0 and never on the legacy
line:

- `PDP-E-027` — an `experienceLevel` value outside `beginner`,
  `intermediate`, `advanced`.
- `PDP-E-028` — an `engagementLevel` value outside `casual`, `enthusiast`,
  `professional`.
- `PDP-E-029` — an object carrying none of its five fields.
- `PDP-W-053` — a blank `intendedUse`, `benefit` or `audienceType` entry,
  or one longer than 80 characters.
- `PDP-W-054` — `casual` and `professional` without `enthusiast`.
- `PDP-W-055` — the object beside a row whose `propertyID` is
  `intended_use` or `benefit`, the registry entries it supersedes.

Catalogue 0.30.0. "License" in the Commerce Catalog Feed spec
makes `license` a required statement on the data block, an SPDX identifier
or an absolute `https` URL, and names the four identifiers under which a
consumer may index and redistribute the Feed's data and text.

- `FEED-W-004` — `license` is outside the recognized set, or absent under a
  release whose schema leaves it optional; the finding names the value, and
  consumers treat the Feed as read-only. Applies from release 0.7.0.
- `FEED-W-005` — `license` has the form of an SPDX identifier that the SPDX
  License List does not register, checked against the list vendored in this
  package (version 3.29.0, `scripts/update-spdx-license-ids.mjs`). Applies
  from release 0.7.0.
- New exports: `RECOGNIZED_FEED_LICENSES`, `RECOMMENDED_FEED_LICENSE`,
  `isRecognizedFeedLicense`, `isSpdxIdentifierForm`, `isLicenseUrl`, the one
  copy of the set that the harvester reads too.

Catalogue 0.29.0. "Element" in the Commerce Catalog Feed spec
makes a repeated element `@id` an error: a consumer writes no row for the
repeat, as it writes none for an entry without `@id`, which the schema
refuses at Layer 1.

- `FEED-E-008` — the same element `@id` twice, one finding per repeat
  naming the first. It supersedes `FEED-W-002`, retired in catalogue 0.29.0,
  which reported the condition as a warning. Applies from release 0.7.0 and
  never to the legacy line.

Catalogue 0.28.1. `PDP-W-008` reads `expires_at` as the
time by which the publisher will have regenerated the Sheet ("The envelope"
in the Product Sheet spec): its description and remediation name the rebuild
interval as the source of the value. The check is unchanged.

Catalogue 0.28.0. With the completeness rule of the Commerce
Catalog Feed spec ("Completeness" in
[`feed.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/feed.md),
Catalog Feed spec 0.2.0): a Feed declares `pagefront:coverage`
(`complete` or `partial`) and counts its elements in `numberOfItems`. Both
apply from release 0.7.0, whose Feed schema admits the two fields, and never
to the legacy line; the schema of 0.2.0 requires them.

- `FEED-E-006` — `numberOfItems` differs from the length of
  `dataFeedElement`. Silent when either is absent or of another type.
- `FEED-W-003` — `pagefront:coverage` is `partial` and `description` is
  absent or empty.
- `FEED-E-007` is reserved: an entry of `pagefront:availableFeeds` whose
  `numberOfItems` differs from the Feed it names needs a linter that reads
  that Feed, and this one reads one document.

Changed in 0.18.0 (catalogue 0.27.0, unchanged). Requires
`@pagefront/lint-core` 0.4.0, unchanged. The package bundles commerce
release 0.7.0, cut on 2026-12-04:

- The release manifest gains the 0.7.0 row, and the store the six schemas
  it bundles: `product/v0.13.0.json`, `organization/v0.7.0.json`,
  `collection/v0.3.0.json`, `review/v0.1.1.json`, `live-state/v0.1.0.json`
  and `feed/v0.1.0.json`. A sheet declaring 0.7.0 validates at Layer 1
  against them, and a Catalog Feed declaring 0.7.0 is validated and linted;
  0.17.0 reported 0.7.0 as a release it did not know.
- Every rule gated to release 0.7.0 now runs on a sheet that declares it:
  the declared-absence rules, the feed fields, the Q&A rules, the
  live-state and context-document rules, and the `FEED-` catalogue.
- `PDP-I-001` reads its property inventory from Product Sheet spec 0.13.0,
  so `pagefront:absent`, `pagefront:packQuantity` and `pagefront:adultContent`
  are modelled properties and no longer reported.

Added in 0.17.0 (catalogue 0.27.0; catalogue 0.26.0 was never published on
its own). Requires `@pagefront/lint-core` 0.4.0, unchanged. With the
Commerce Catalog Feed spec
([`feed.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/feed.md),
Catalog Feed spec 0.1.0, released with commerce release 0.7.0 on
2026-12-04). All the rules below apply from release 0.7.0 and never to the
legacy line; the package built from a manifest without the 0.7.0 row keeps
them silent until it bundles that release:

- A fifth page type. A document whose `$schema` path contains
  `/spec/commerce/feed/`, or whose data block is a `DataFeed` carrying
  `pagefront:market`, lints with the feed catalogue: `FEED-E-001` (the
  provider's sheet URL off the Feed's host), `FEED-E-002` (an element's
  sheet URL off the Feed's host), `FEED-E-003` (an offer priced outside the
  Feed's market currency), `FEED-E-004` (an element without exactly one
  `Offer`), `FEED-E-005` (an element declaring another language than the
  Feed's), `FEED-W-001` (an element description with markup), `FEED-W-002`
  (a duplicate element `@id`, since retired for `FEED-E-008`). A Feed has no `canonical_url`: its host is
  the host of the data block's `@id`.
- `ORG-W-014` — a `pagefront:catalogFeed` entry whose `url` is on another
  host than the canonical host, the counterpart of `ORG-W-007` for Feeds.
- A document declaring a release before 0.7.0 names one that bundles no
  Catalog Feed schema: Layer 1 reports it (one error at `/release`), and a
  legacy-line document of that type that the legacy line has no such
  schema (at `/format_version`).
- New export: `feedCatalogue`. `SheetType` gains `"feed"`.

Also in 0.17.0, from catalogue 0.26.0: from the product spec's "Offers",
"Pack quantity" and "Adult content" (Product Sheet spec 0.13.0, unreleased), the fields the platform
product feeds require. All three apply from release 0.7.0 and never to the
legacy line:

- `PDP-E-026` — an `Offer` without `itemCondition`, which the spec now
  requires on every Offer: a page silent on condition is selling new, and
  the producer emits `https://schema.org/NewCondition`. An `AggregateOffer`
  is outside the rule.
- `PDP-W-051` — `pagefront:packQuantity` on a `ProductGroup`; the pack is
  a property of the sellable unit and belongs on each variant.
- `PDP-W-052` — `pagefront:adultContent` set to `true` beside an `audience`
  whose `suggestedMaxAge` is under 18.

Added in 0.16.0 (catalogue 0.25.0; catalogues 0.22.0 to 0.24.0 were never
published on their own). Requires `@pagefront/lint-core` 0.4.0, unchanged.
Every rule below applies from release 0.7.0 and never to the legacy line, so
each waits for that release: the bundled release manifest has no 0.7.0 row
yet, and a sheet declaring 0.7.0 fails Layer 1 (`PDP-E-018`, `ORG-E-004`,
`COL-E-004`) until it lands. `PDP-I-001` keeps reporting `pagefront:absent`
on a data block until the release bundles a Product Sheet schema that
defines it.

From the vocabulary's "Declared absence" (`pagefront:absent`, which
replaces `pagefront:priceOnRequest`; Product Sheet spec 0.13.0,
Organization Sheet spec 0.7.0 and Collection Sheet spec 0.3.0, unreleased):

- Three errors per sheet type, read by one shared helper: a property both
  present on a node and declared absent on it (`PDP-E-023`, `ORG-E-007`,
  `COL-E-006`); a reason `onRequest` without `method` or `contact`
  (`PDP-E-024`, `ORG-E-008`, `COL-E-007`); a reason outside the four
  values (`PDP-E-025`, `ORG-E-009`, `COL-E-008`).
- `PDP-W-049`, `ORG-W-012`, `COL-W-008` — an entry naming a property the
  sheet spec does not define for that node.
- `PDP-W-050`, `ORG-W-013` — silence on an answerable property: no value
  and no declaration. The properties checked per node are listed in
  `rules.md`; `price` stays `PDP-W-016`'s.
- `PDP-W-016` keeps its condition, with the `pagefront:absent` entry for
  `price` standing where the removed term stood; `PDP-W-028`, `PDP-W-029`
  and `PDP-W-033` exempt an Offer that declares `price` absent.
- `PDP-W-015` is retired, superseded by `PDP-E-024`; its number is not
  reused.

From the vocabulary's "How to use this vocabulary" (the served context
document, catalogue 0.24.0):

- `PDP-E-003` and `ORG-E-001` accept either form of `@context` that
  resolves the `pagefront` namespace: the context document's URL
  (`https://themachineweb.org/pagefront/vocabulary/context.jsonld`) or the
  inline prefix object. Their remediation gives the recommended form, both
  together.
- `PDP-W-048`, `ORG-W-011` — the inline prefix without the context
  document, once per sheet at `@context`, when the block uses a
  `pagefront:` term.

From the organization spec's "Seller block" (`pagefront:liveState`,
catalogue 0.23.0):

- `ORG-E-006` — a feed URL (`availabilityFeed`, `pricingFeed`) that is not
  an absolute `https` URL, one finding per field.
- `ORG-E-005` — a feed URL whose host differs from the canonical host.

From the product spec's "Product Q&A" and the organization spec's "Store
Q&A" (catalogue 0.22.0):

- `PDP-W-045` (applies from release 0.7.0) — a `suggestedAnswer` entry
  without `author`: absent, an empty or whitespace-only string, or an
  object with neither `name` nor `@id`.
- `PDP-W-046` (applies from release 0.7.0) — a `Question` with neither
  `acceptedAnswer` nor a non-empty `suggestedAnswer` array; an empty
  `acceptedAnswer` stays `PDP-W-027`'s.
- `PDP-W-047` (applies from release 0.7.0) — an `acceptedAnswer` stating a
  number with a unit for a feature the question names, where no such
  number equals the feature's `value`; the unit is matched by its
  spellings, so a rating in another unit does not fire.
- `ORG-W-010` (applies from release 0.7.0) — a `question` on a Commerce
  Organization Sheet about returns, shipping, payment or hours while the
  field that carries that topic is absent or empty; the keyword sets
  (English, with French equivalents) live in the rule's source.

Added in 0.15.0 (catalogue 0.21.0), with the Commerce Review Sheet spec
draft ([`review.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/review.md)).
Requires `@pagefront/lint-core` 0.4.0, unchanged.

- A fourth page type. A sheet whose `$schema` path contains
  `/spec/commerce/review/`, or whose data block is an `ItemList` carrying
  `pagefront:reviewPolicy`, lints with the review catalogue: `REV-E-001`
  to `REV-E-013` (the subject, the policy, each entry's `@id` and rating,
  the four declarations, the subject's sheet URL host, an organization
  author, a translation, a product review on an Organization review
  sheet, a policy or source without its `@type`, aspects without their
  source, a rating above 5 without its bounds, the envelope's version
  fields) and `REV-W-001` to `REV-W-011` (the empty list, a curated set
  without its policy page, a duplicate,
  personal data on the author, the declarations' consistency with
  one another, the aspects and their source, text without its language,
  `itemReviewed` and `numberOfItems`, an unclassified review with aspects).
  The rules apply from release 0.6.0 and never to the legacy line.
- A sheet declaring a release before 0.6.0 names one that bundles no Review
  Sheet schema: Layer 1 reports it (one error at `/release`), and a
  legacy-line sheet of that type that the legacy line has no such schema
  (at `/format_version`).
- New export: `reviewCatalogue`. `SheetType` gains `"review"`.
- Every report carries `catalogue_version` 0.21.0; no other rule changes.

Changed in 0.14.1 (catalogue 0.20.1). Requires `@pagefront/lint-core` 0.4.0,
unchanged.

- `PDP-W-011` reads the canonical URL alone. A language label in the
  sheet's filename (`.en.`, `.en-US.`) is no longer a signal, since the
  filename convention `{id}.{lang}.json` puts one on every sheet; the
  signal is a two-letter language path segment, with an optional region
  subtag, in the canonical URL. A warning narrowed: no sheet gains a
  finding.

Added in 0.14.0 (catalogue 0.20.0; catalogues 0.18.0 and 0.19.0 were never
published on their own). Requires `@pagefront/lint-core` 0.4.0, unchanged.

- `PDP-E-022` (applies from release 0.6.0) — "Unavailable offers
  without a price" in the Product Sheet spec: a `checkoutPageURLTemplate` on
  an Offer whose `availability` is `OutOfStock`, `SoldOut` or `Discontinued`.
  From the same change, `PDP-W-016` is silent on such an Offer, which the
  spec publishes without a price.
- `PDP-W-041` (applies from release 0.6.0) — a purchase URL off the
  canonical host: an Offer's `url`, or its `checkoutPageURLTemplate`
  expanded with `quantity` set to 1, on another host than the canonical
  host. The linter cannot see the seller's `pagefront:checkoutHosts`.
- `ORG-W-008` (applies from release 0.6.0) — `pagefront:checkoutHosts`
  without the `seller` role, and one finding per entry that is not a bare
  host (not a string, empty, or carrying a scheme, a path or a port).
- `COL-W-007` (applies from release 0.5.0) — a parent entry in `isPartOf`
  without `pagefront:sheetUrl`, or with a blank one: the counterpart of
  `COL-W-002` for a sheet's parents. A category's parents are category
  sheets, so the producer that emitted the sheet knows their addresses.
- The three rules gated to release 0.6.0 wait for that release: the bundled
  release manifest has no 0.6.0 row yet, and a sheet declaring 0.6.0 fails
  Layer 1 (`PDP-E-018`, `ORG-E-004`) until it lands.

Changed in 0.12.1 (catalogue 0.16.1):

- `PDP-E-017` adds a type hint. When a reference matches no option but a
  declared option has the same text under another JSON type, the message
  names both types, and the finding's `values` carry `reference_type`,
  `declared_option` and `declared_type`. Comparison is unchanged and the
  finding stays an error.

## API

The public surface — everything importable from the package root, and
nothing else (the bundled schemas and the individual rule modules are
internal):

- `validateAndLint(input: unknown, options?: LintOptions)` — the CLI's
  own pipeline as a function: Layer 1 against the published schema the
  document's declared release bundles for its page type, then Layer 2
  against that page type's catalogue (see `detectSheetType`), with the
  rules that apply from that release. Returns
  `{ layer: 1, schemaErrors: SchemaError[] }` or
  `{ layer: 2, report: Report }`. The package bundles every published
  schema, on both lines. A `release` the manifest does not list fails
  Layer 1 with a single error at `/release` (keyword `release`). A
  `$schema` that disagrees with the release is a Layer 2 finding. Legacy
  sheets (`format_version`) are validated against the schema their
  `$schema` names, or the legacy schema when it is absent.
  Layer 1 runs validators compiled ahead of time at
  package build, so the pipeline needs no runtime code generation and
  runs under Cloudflare Workers and strict Content Security Policies.
- `lintSheet(sheet: Sheet, options?: LintOptions): Report` — Layer 2
  only, for input you have already schema-validated. Dispatches to the
  page type's catalogue the same way.
- `validateOrganizationSheet(input: unknown)` — Layer 1 only, against
  the Commerce Organization Sheet schema the document names. Returns
  `{ valid: true }` or `{ valid: false, schemaErrors: SchemaError[] }`.
- `detectSheetType(sheet: Sheet): SheetType` — the page-type dispatch:
  `"organization"` when the envelope `$schema` path contains
  `/spec/commerce/organization/` or `/schemas/organization/` (a
  `/spec/commerce/product/` or `/schemas/product/` path likewise wins
  for `"product"`), falling back to a data block whose `@type` is
  `Organization`/`OnlineStore`/`OnlineBusiness` with
  `pagefront:commerceRole` present, or `"collection"` for a
  `/spec/commerce/collection/` path or a `Collection` data block with
  `pagefront:collectionKind` present, or `"review"` for a
  `/spec/commerce/review/` path or an `ItemList` data block with
  `pagefront:reviewPolicy` present, or `"feed"` for a
  `/spec/commerce/feed/` path or a `DataFeed` data block with
  `pagefront:market` present; `"product"` otherwise.
- `commerceCatalogue`, `organizationCatalogue`, `collectionCatalogue`,
  `reviewCatalogue`, `feedCatalogue` —
  the per-page-type catalogue objects (read-only), for direct engine use
  or introspection. No page type's rules run on another page type's
  sheets.
- Types: `SchemaError`, `ValidateAndLintResult`,
  `ValidateOrganizationResult`, `SheetType`, and the core types the
  signatures mention — `Report`, `Finding`, `Summary`, `Severity`,
  `LintOptions`, `Sheet`.

### CI script

```js
import { readFile } from "node:fs/promises";
import { validateAndLint } from "@pagefront/lint-commerce";

const document = JSON.parse(await readFile(process.argv[2], "utf8"));
const result = validateAndLint(document);
if (result.layer === 1) {
  for (const e of result.schemaErrors) {
    console.error(`${e.instancePath === "" ? "(root)" : e.instancePath}: ${e.message}`);
  }
  process.exit(1);
}
process.exit(result.report.summary.errors > 0 ? 1 : 0);
```

### Pipeline embed

A production pipeline with its own validation layer calls the same
function and folds the union into its own result
shape — the schema compiles once at module load, so per-document calls
are cheap:

```js
import { validateAndLint } from "@pagefront/lint-commerce";

export function validateSheet(document) {
  const result = validateAndLint(document);
  return result.layer === 1
    ? { ok: false, schemaErrors: result.schemaErrors }
    : { ok: result.report.summary.errors === 0, report: result.report };
}
```

### Rendering stored reports

The renderers are pure functions over the canonical Report JSON — they
live in `@pagefront/lint-core` and work on any report, including one
you stored earlier:

```js
import { readFile } from "node:fs/promises";
import { renderHtml } from "@pagefront/lint-core";

const report = JSON.parse(await readFile("report.json", "utf8"));
await writeFile("report.html", renderHtml(report));
```

## Versioning

This package has its own semver, separate from the rule catalogue's
(`catalogue_version` in every report) and from the commerce release and
sheet-spec versions a sheet declares (`release` and `sheet_spec_version`
in every report). The scheme is in
[`releases.md`](https://github.com/themachineweb/pagefront/blob/main/commerce/spec/releases.md).

Pre-1.0: minor versions may break the API. The surface listed above is
what versioning tracks — imports that reach past it (`dist/` paths,
rule modules) are internal and may change without notice in any
release.
