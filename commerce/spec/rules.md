# Pagefront Commerce Linter — Rule Catalogue

Status: draft / design document, not yet a published normative artifact.
Catalogue version: 0.32.0
Supports: commerce releases 0.8.0 (Product Sheet spec 0.14.0, Organization Sheet spec 0.8.0, Collection Sheet spec 0.4.0, Review Sheet spec 0.2.0, Live State feed spec 0.1.0, Catalog Feed spec 0.2.0), 0.7.0 (Product Sheet spec 0.13.0, Organization Sheet spec 0.7.0, Collection Sheet spec 0.3.0, Review Sheet spec 0.1.1, Live State feed spec 0.1.0, Catalog Feed spec 0.1.0), 0.6.0 (Product Sheet spec 0.12.0, Organization Sheet spec 0.6.0, Collection Sheet spec 0.2.0, Review Sheet spec 0.1.0), 0.5.0 (Product Sheet spec 0.11.0, Organization Sheet spec 0.5.0, Collection Sheet spec 0.1.0), 0.4.0 (Product Sheet spec 0.10.0, Organization Sheet spec 0.4.0) and 0.3.0 (Product Sheet spec 0.9.0, Organization Sheet spec 0.3.0), and the legacy draft line (format 0.9).

This document is the normative linter rule catalogue for Pagefront commerce Sheets. Its version is a semver of its own, independent of the commerce release and of the sheet specs ([`releases.md`](releases.md)); the "Supports" line above states which releases this catalogue version applies to. It implements the rule structure, severity levels, and output format defined in the vertical-agnostic linter design at [`../../core/spec/linter.md`](../../core/spec/linter.md).

Within the commerce vertical, this document carries five page-type rule sets: the **product catalogue** (the `PDP-` rules below), the **Commerce Organization Sheet catalogue** (the `ORG-` rules, in their own section), the **Commerce Collection Sheet catalogue** (the `COL-` rules, in their own section), the **Commerce Review Sheet catalogue** (the `REV-` rules, in their own section) and the **Commerce Catalog Feed catalogue** (the `FEED-` rules, in their own section). Rule IDs follow the namespace convention `{sheet-type prefix}-{severity}-{number}`, so future page types (`article`, …) get their own prefixes without colliding with existing IDs. The product rules originally carried unprefixed `E-`/`W-`/`I-` IDs from the era when this was the only catalogue. They were renamed to `PDP-` in one pre-1.0, pre-publication move (catalogue 0.4.0), taken while no published consumer depended on the old IDs. That rename is the single sanctioned exception to ID permanence; the unprefixed IDs are retired and will not be reassigned. The linter dispatches by sheet type: a sheet is an organization sheet when its envelope `$schema` path contains `/spec/commerce/organization/` (or the `/schemas/organization/` path schemas were identified by before 2026-09-08), a collection sheet when that path contains `/spec/commerce/collection/`, a review sheet when it contains `/spec/commerce/review/`, and a Catalog Feed when it contains `/spec/commerce/feed/`, falling back (when `$schema` names no type) to the data block: `@type` of `Organization` / `OnlineStore` / `OnlineBusiness` with `pagefront:commerceRole` present is an organization sheet, `@type` of `Collection` with `pagefront:collectionKind` present is a collection sheet, `@type` of `ItemList` with `pagefront:reviewPolicy` present is a review sheet, and `@type` of `DataFeed` with `pagefront:market` present is a Catalog Feed. No page type's rules run on another page type's sheets. The linter also places each sheet on a line: a sheet carrying `release` is on the release line and a sheet carrying `format_version` and no `release` is on the legacy draft line. A sheet is judged by the release it declares. On the release line, Layer 1 validates it against the published schema of the sheet-spec version its `release` bundles for its type, from the frozen store [`../schemas/`](../schemas/), whatever `$schema` says; a `release` the release manifest does not list fails Layer 1. On the legacy line, Layer 1 validates against the schema `$schema` names (the legacy schema when `$schema` is absent). Layer 2 then runs the rules that apply to that release; see "Which rules apply to a Sheet" below.

## Rule catalogue

The catalogue began with Pagefront v0.6 and grows as case studies and real-merchant validation surface new well-formedness concerns. Each rule's **Introduced** field records what it was added in: a commerce release for rules added from 2026-10-01 (`release 0.3.0`), and a legacy format version for earlier rules (`v0.6`, `v0.9`), kept as history. The catalogue's own version above is its independent semver. Once added, rule IDs are stable (the `PDP-` rename above is the one exception). A subset of this catalogue, the envelope and generic-content rules, is expected to be re-homed as commerce-common rules shared across page-type catalogues; rule IDs will not change when that happens.

### Which rules apply to a Sheet

Every rule has an **Applies from** release. The linter skips a rule on a Sheet whose declared `release` is lower, and on a Sheet of the legacy draft line unless the rule is marked as applying to it (the structure and the gating are defined in "Release gating" in the linter design).

- Every rule in this catalogue applies from release 0.3.0 and to the legacy line, unless its entry carries an **Applies from** line saying otherwise.
- An error rule added after release 0.3.0 applies only from the release that introduces its requirement: that release's sheet spec states the requirement and its release notes list it. A Sheet declaring an earlier release is not judged by it.
- Warning and info rules may apply to every release, since they never change whether a Sheet conforms.

Rules that do not follow the default:

| Rule | Applies from | Legacy line |
|---|---|---|
| PDP-E-017 | release 0.4.0 | no |
| PDP-E-018, ORG-E-004, COL-E-004, REV-E-017 | every declared release (they judge the declared release itself) | no (a legacy Sheet declares no release) |
| PDP-E-019, PDP-E-020, PDP-E-021, PDP-W-040 | release 0.5.0, whose Product Sheet spec 0.11.0 adds "Where to buy" | no |
| PDP-E-022 | release 0.6.0, whose Product Sheet spec 0.12.0 adds "Unavailable offers without a price" | no |
| PDP-W-041 | release 0.6.0, whose Product Sheet spec 0.12.0 adds "Purchase host" under "Where to buy" | no |
| PDP-W-045, PDP-W-046, PDP-W-047 | release 0.7.0, whose Product Sheet spec 0.13.0 adds "Provenance" and "Q&A and the structured fields" under "Product Q&A" | no |
| COL-E-001, COL-E-002, COL-E-003, COL-E-005, COL-W-001 to COL-W-007 | release 0.5.0, the release that bundles Collection Sheet spec 0.1.0 | no (the Collection Sheet spec has no legacy draft line) |
| ORG-W-007 | release 0.5.0, which admits `hasOfferCatalog` | no |
| ORG-W-008 | release 0.6.0, which admits `pagefront:checkoutHosts` | no |
| ORG-W-010 | release 0.7.0, whose Organization Sheet spec 0.7.0 adds "Store Q&A" | no |
| ORG-E-005, ORG-E-006 | release 0.7.0, whose Organization Sheet spec 0.7.0 admits `pagefront:liveState` | no |
| PDP-W-048, ORG-W-011 | release 0.7.0, from which the vocabulary's context document is the recommended `@context` entry | no |
| PDP-E-023, PDP-E-024, PDP-E-025, PDP-W-049, PDP-W-050, ORG-E-007, ORG-E-008, ORG-E-009, ORG-W-012, ORG-W-013, COL-E-006, COL-E-007, COL-E-008, COL-W-008 | release 0.7.0, whose sheet specs admit `pagefront:absent` ("Declared absence" in `vocabulary.md`) | no |
| PDP-E-026, PDP-W-051, PDP-W-052 | release 0.7.0, whose Product Sheet spec 0.13.0 requires `itemCondition` on every Offer and admits `pagefront:packQuantity` and `pagefront:adultContent` | no |
| PDP-E-027, PDP-E-028, PDP-E-029, PDP-W-053, PDP-W-054, PDP-W-055 | release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability` | no |
| PDP-W-056 | release 0.9.0, whose Product Sheet spec 0.15.0 adds "From prices" | no |
| FEED-E-001 to FEED-E-006, FEED-E-008, FEED-W-001, FEED-W-003 to FEED-W-005, ORG-W-014 | release 0.7.0, the release that bundles Catalog Feed spec 0.1.0 and admits `pagefront:catalogFeed` on the Organization Sheet | no (the Catalog Feed has no legacy draft line) |
| REV-E-001 to REV-E-016, REV-W-001 to REV-W-010 | release 0.6.0 | no (the Review Sheet spec has no legacy draft line) |

### Definitions

Terms shared across rules; where a rule uses one of these phrases, the definition here governs:

- **full absolute URL**: an absolute-URI per RFC 3986: scheme-qualified, e.g. `https://merchant.example/p/anorak`. Fragments, bare tokens, and relative paths are not full absolute URLs.
- **same-document @id**: an `@id` naming an entity in this Sheet: either (a) a bare fragment or token (any `@id` that is not a full absolute URL) or (b) a full absolute URL whose base (the URL with any fragment removed) equals the Sheet's `canonical_url` or the base of the data block's own top-level `@id`. Real producers routinely mint full-URL `@id`s for in-Sheet entities by appending a fragment to the canonical URL (`…#group`, `…#size-58`); these are same-document.
- **reference form**: an `@id` usage that points at an entity declared elsewhere: a bare token or string value, or an object whose only keys are `@id`, or `@id` and `@type` (a typed pointer is still a pointer).
- **inline declaration**: an object carrying `@id` plus at least one substantive property beyond `@id`/`@type` (`name`, `offers`, `url`, …). An inline declaration *declares* its `@id` at the position where it appears, regardless of that position being reference-carrying.
- **empty or whitespace-only**: absent, an empty string, a string containing only whitespace, an empty array, or an object with no members.
- **whole token**: a value appearing in a string delimited on both sides by one of `/`, `-`, `_`, `.`, `?`, `=`, `&`, `#`, or by the start or end of the string (per PDP-W-014).
- **host**: the host component of a full absolute URL as a WHATWG URL parser yields it: lowercased, with its port unless the port is the scheme's default (`https://Merchant.example:443/x` and `https://merchant.example/y` share the host `merchant.example`). A value that is not a full absolute URL, or that parses with an empty host (`urn:…`), has no host. The *canonical host* is the host of the envelope `canonical_url`, the page the Sheet describes; the envelope `sheet_url`, which is optional and informational, plays no part.
- **time of linting**: the report's `checked_at` value, per PDP-W-008. Implementations do not use their own wall clock.
- **resolves**: a same-document `@id` reference resolves when the same `@id` is declared somewhere in the Sheet, by exact string match: a reference and its declaration must agree on the exact string. The candidate set for resolution is every *declaration* of the `@id`: entities in non-reference positions and inline declarations anywhere, including at reference-carrying positions. A reference-form entry never declares and never resolves anything. So an inline declaration at a reference position counts, and a reference-form entry never does (per PDP-E-001 and PDP-W-020).
- **amount**: a currency amount, carried as a JSON number or as a decimal string matching `^-?\d+(\.\d+)?$`. The *amount fields* of a product Sheet are, within `data`: `price`, `lowPrice` and `highPrice` on an `offers` entry; `price`, `minPrice` and `maxPrice` on a `priceSpecification` entry; `value`, `minValue` and `maxValue` on any object whose `@type` is `MonetaryAmount`, wherever it appears; `price` on a `hasVariant` entry; `discountAmount` on a `pagefront:promotions` entry; and `basePrice`, every value in `modifiers` and every `adjustments[].priceModifier` in a pricing block. The linter compares all amounts numerically whatever the carrier: `349`, `349.0` and `"349.00"` are equal.
- **release line** and **legacy line**: a Sheet carrying the envelope field `release` is on the release line. A Sheet carrying `format_version` and no `release` is on the legacy draft line (format versions 0.9 and earlier). The **release manifest** is [`releases.json`](releases.json): it maps a release and a sheet type to the one sheet-spec version that release bundles.
- **schema version segment**: the trailing `v<version>.json` of the `$schema` URL, a full semver on the release line (`v0.10.0.json`) and a two-part version on the legacy line (`v0.9.json`).
- **pricing block**: the value of `pagefront:configuratorPricing` on an `offers` entry (an `Offer` or an `AggregateOffer`). An offer *prices* the configurator its pricing block's `configurator.@id` names.
- **priced dimension**: an entry of `pagefront:configurator.dimensions` whose `affectsPrice` is not `false`.
- **text dimension**: an entry of `pagefront:configurator.dimensions` whose `inputType` is `text`. Every other dimension is a *select dimension*. A text dimension takes part in a configuration as an input that is empty or non-empty; its one modifier is keyed `*` and applies to any non-empty input.
- **sizing dimension**: an entry of `pagefront:configurator.dimensions` that declares a `system`.
- **corresponding size system**: the `sizeSystem` value of a `pagefront:SizeAdjustment` that names the same system as a sizing dimension's `system`: `WearableSizeSystemUK` for `UK`, `WearableSizeSystemEU` for `EU`, `WearableSizeSystemUS` for `US`, `WearableSizeSystemJP` for `JP`, with or without the `https://schema.org/` prefix. Other `system` values have no corresponding size system.
- **option key**: the string form of an option value, used wherever a pricing block or an exclusion names an option: a string value is its own key, and a number or boolean value is keyed by its JSON serialization (`0.5`, `1`, `true`). Two option values are the same option when their option keys are equal, by exact string match.
- **computed total**: for a configuration (one option for each select dimension that enumerates `options`, and an empty or a non-empty input for each priced text dimension), the pricing block's `basePrice`, plus `modifiers[dimension][option key]` for each selected option of a priced dimension, plus `modifiers[dimension]['*']` for each priced text dimension given a non-empty input, plus the `priceModifier` of each `adjustments` entry whose `when` pairs all match the configuration. A configuration that matches every pair of an entry in the configurator's `exclusions` is *excluded* and has no computed total. Amounts are read whatever their carrier (see *amount*): a decimal string as the decimal it writes, a JSON number as the decimal its shortest JSON serialization denotes (`349`, `0.1`). Amounts are summed and compared in exact decimal arithmetic on those values, so `0.1` plus `0.2` is `0.3`. The *computed band* is the minimum and the maximum computed total over all non-excluded configurations. Dimensions named in no modifier, adjustment or exclusion cannot change a total, so an implementation may leave them out of the enumeration.

The Product Sheet JSON Schema of the latest supported release (`../schemas/product/v0.14.0.json`; `product.json` is its editable head) is the normative property inventory for PDP-E-001 and PDP-I-001. The Property Registry is the propertyID vocabulary for variant dimensions and feature rows; it is not a field inventory.

When a placeholder's source field is absent from the matched content, the rendered fallback is a fixed literal specified in the rule's definition.

### Errors

#### PDP-E-001 — Broken @id reference

**Severity:** error
**Target:** `$..['@id']` (every `@id` in the data block; the Check narrows to the reference-carrying fields)
**Description:** When a Sheet uses `itemOffered: { "@id": "..." }` to reference a variant, `configurator: { "@id": "..." }` in a pricing block to name the configurator an offer prices, or any other internal `@id` cross-reference, the referenced `@id` must resolve to an entity defined elsewhere in the same Sheet. Broken references indicate either a typo, a renamed entity that wasn't propagated, or a stale variant that should have been removed.
**Check:** Every *reference-form* `@id` usage (see Definitions) in the reference-carrying fields, `itemOffered` (on `offers` entries), `isVariantOf`, and `configurator` (in a pricing block, see Definitions), resolves to a matching `@id` declaration somewhere in the data block. This list is derived from the JSON Schema of the supported Product Sheet spec version (`itemOffered` at `product.json#/$defs/offer/properties/itemOffered`, `isVariantOf` at `product.json#/$defs/dataBlock/properties/isVariantOf`, `configurator` at `product.json#/$defs/configuratorPricing/properties/configurator`); schema changes that add or remove reference-carrying fields update this rule in the same catalogue change. The five PDP-W-020 relationship fields (`isSimilarTo`, `isRelatedTo`, `isPartOf`, `hasPart`, `pagefront:relatedProduct`) are governed by PDP-W-020's semantics and excluded from PDP-E-001, even though the schema types them as reference-shaped. The rule applies to reference-form entries only. An *inline declaration* at `itemOffered` or `isVariantOf` (an object with substantive properties beyond `@id`/`@type`, e.g. a fully-inlined parent `ProductGroup` under `isVariantOf`) is a declaration, so it cannot fire this rule; its `@id` instead joins the resolution candidate set, per the **resolves** definition. For a reference-form entry, a same-document `@id` (see Definitions), whether a bare fragment or token or a full absolute URL on this Sheet's own base, must resolve within this Sheet; resolution is exact string match, so a full-URL reference resolves only against a full-URL declaration of the same string. Only a full absolute URL that is *not* same-document is a cross-Sheet reference, exempt from internal resolution and checked for URL shape only: an `isVariantOf.@id` pointing at another document's base is a legitimate reference to a separate parent Sheet (the multi-Sheet variant family pattern). `hasVariant` entries are outside this rule's fields: a variant entry's `@id` on another document's base is likewise a legitimate cross-Sheet reference, and the traversal hint that should accompany it is PDP-W-021's concern. This mirrors the carve-out PDP-W-020 applies to relationship fields. A pricing block's `configurator` reference has no such carve-out: an offer prices a configurator declared in its own Sheet, so the reference, whatever its form, resolves only against the `@id` of the data block's `pagefront:configurator`, by exact string match, and fires when that configurator is absent, declares no `@id`, or declares a different one. `format: "uri"` on the `variantEntry` and data-block `@id` is a schema annotation that JSON Schema does not assert, so a non-URL-shaped `@id` still passes Layer 1; this rule performs the URL-shape check the schema cannot.
**Message:** Reference `{value}` at `{path}` does not resolve to any entity in this Sheet.
**Remediation:** Either correct the reference to match an existing `@id`, or add the referenced entity to the Sheet. Same-document references (fragments, bare tokens, or full URLs on this Sheet's own base) must resolve within the Sheet, by exact string match. A pricing block's `configurator.@id` must equal the `@id` declared on the Sheet's `pagefront:configurator`. A full-URL `@id` on another document's base in `isVariantOf` or a `hasVariant` entry is a legitimate cross-Sheet reference (multi-Sheet variant family) and is validated for URL shape only — see PDP-W-021 for the traversal-hint recommendation that accompanies it.
**Introduced:** v0.6
**Spec reference:** `product.md#itemoffered-references`

#### PDP-E-002 — Release / schema mismatch

**Severity:** error
**Target:** `$` (the Sheet; the finding sits at the envelope field it reads)
**Description:** A Sheet states its version twice: `release` names the commerce release it is written against, and `$schema` names the version of its own sheet spec. The release manifest maps a release and a sheet type to exactly one sheet-spec version, so the two statements either agree or contradict each other. A Product Sheet declaring release 0.3.0 while pointing `$schema` at another Product Sheet spec version is internally inconsistent: a consumer routing on `release` and a consumer routing on `$schema` validate it against different schemas. On the legacy line the same check compares `format_version` with the `$schema` version, as this rule did before releases existed. Until catalogue 0.15.0 the rule was titled "Format version / schema mismatch".
**Check:** The rule reads `$schema` and is silent whenever it is absent, on both lines: whether `$schema` is required is stated by the schema of the sheet spec (Product Sheet spec 0.10.0 onward requires it), and enforced at Layer 1. On the release line, fires when `$schema` is not the URL of the Product Sheet schema the release manifest maps the declared `release` to (`…/product/v0.10.0.json` for release `0.4.0`, `…/product/v0.9.0.json` for release `0.3.0`); the finding sits at `$['release']`. On the legacy line, fires when the schema version segment of `$schema` (see Definitions) differs from the value of `format_version`, at `$['format_version']`, and is silent when `$schema` carries no schema version segment. Silent when the declared `release` is not in the release manifest (PDP-E-018 reports that) and when the Sheet carries both `release` and `format_version` (PDP-E-016 reports that).
**Message:** {declared} but {found}.
The placeholders carry: on the release line, `` `release` `{release}` bundles Product Sheet spec `{expected}` `` and, when the `$schema` URL names another version, `` `$schema` URL declares version `{schema_version}` ``, otherwise `` `$schema` is not that schema's URL, `{expected_url}` ``; on the legacy line, `` `format_version` is `{format_version}` `` and `` `$schema` URL declares version `{schema_version}` ``.
**Remediation:** Point `$schema` at the sheet-spec version the declared release bundles (see releases.md), or declare the release that bundles the schema the sheet was written against. On a legacy sheet, align `format_version` and the `$schema` version.
**Introduced:** v0.6
**Spec reference:** `product.md#the-envelope`

#### PDP-E-003 — `pagefront:` term without the vocabulary prefix in `@context`

**Severity:** error
**Target:** `$.data`
**Description:** A `pagefront:` term is a compact IRI. It expands to the Pagefront vocabulary only when the `pagefront` prefix is in the active JSON-LD context, which either form of `@context` in [`vocabulary.md#how-to-use-this-vocabulary`](vocabulary.md#how-to-use-this-vocabulary) provides: the vocabulary's context document, `https://themachineweb.org/pagefront/vocabulary/context.jsonld`, which carries the prefix and maps the properties inside pagefront objects as well, or the inline prefix object. Under the bare `"https://schema.org"` string, or an array that carries neither, a `pagefront:` key is an opaque IRI with scheme `pagefront`: a consumer that processes JSON-LD never reaches the vocabulary, and the context's `@container` declarations never apply. The schema enforces the requirement for a `pagefront:` key at the top level of the data block (Product Sheet schema head after 0.13.0); this rule carries it for the earlier schemas and for terms nested below the top level, which a schema does not see. PDP-W-048 covers the inline prefix without the context document.
**Check:** Any property name, or any `@type` value, anywhere in `data` begins with `pagefront:`, and `data.@context` is not an array containing either the object `{"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}` or the string `"https://themachineweb.org/pagefront/vocabulary/context.jsonld"`. Fires once per Sheet, naming the first such term in document order.
**Message:** The Sheet uses `{term}` but `@context` at `{path}` does not resolve the `pagefront` namespace, so the term does not resolve to the Pagefront vocabulary.
**Remediation:** Use the recommended form, `"@context": ["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`: the inline prefix and the context document; the inline prefix alone is the accepted minimum.
**Introduced:** v0.9 (2026-09-08 revision)
**Fixtures:** `fires` (the bare string), `fires-array-without-prefix`, `fires-nested` (the term inside a nested object), `clean` (the inline prefix alone), `clean-context-url` (the context document alone), `clean-no-terms`.
**Spec reference:** `vocabulary.md#how-to-use-this-vocabulary`

#### PDP-E-004 — Offer price disagrees with its mirroring price specification

**Severity:** error
**Target:** `$.data.offers[*]`
**Description:** "Tax inclusion" in `product.md` has an Offer that carries only `price` add one `UnitPriceSpecification` entry mirroring it, so that `valueAddedTaxIncluded` has a place to live. The Offer's `price` is authoritative. A mirroring entry that states a different amount in the same currency is an authoring error: a consumer reading the entry for its tax basis and a consumer reading `price` see two prices for one offer.
**Check:** A *mirroring entry* is a `priceSpecification` entry (the field is an object or an array; an object is one entry) that carries a numeric `price`, whose `priceCurrency` equals the Offer's `priceCurrency`, and that carries none of `priceType`, `eligibleQuantity`, `validFrom`, `validThrough`. The rule fires when the Offer has a numeric `price` and a mirroring entry's `price` differs from it as a number (`"2299.00"` and `"2299"` are equal). Entries with `priceType` belong to the sale-pricing pattern, entries with `eligibleQuantity` to quantity tiers, and entries with a validity window to scheduled prices; each of these legitimately differs from `price`, and none is a mirroring entry. Entries whose `priceCurrency` is absent or differs from the Offer's are out of scope, as are non-numeric amounts. One finding per disagreeing entry, at the entry's path.
**Message:** Price specification at `{path}` states `{specPrice}` but its Offer's `price` is `{price}`.
**Remediation:** Make the two amounts equal, or remove the duplicated amount from the specification entry and keep `valueAddedTaxIncluded` (and `priceCurrency`) on it.
**Introduced:** v0.9
**Spec reference:** `product.md#tax-inclusion`

#### PDP-E-005 — Seller sheet URL off the product sheet's host

**Severity:** error
**Target:** `$.data.offers[*]`
**Description:** A seller reference locates the seller's Commerce Organization Sheet by `pagefront:sheetUrl`. The seller is the publisher of the offer, so the linking contract in `organization.md` accepts a seller sheet only on the host of the product sheet's canonical page; return and shipping terms are inherited from that sheet alone. A seller sheet URL on another host is rejected by every consumer, so the reference locates nothing and the terms it would supply are unknown.
**Check:** An Offer's `seller` is an object carrying `pagefront:sheetUrl`, and the *host* of that value differs from the *canonical host* (see Definitions). A value that is not a full absolute URL has no host and fires. The seller's `@id` plays no part: it may be minted on another domain the organization controls. One finding per Offer, at the `pagefront:sheetUrl` path.
**Message:** Seller sheet URL at `{path}` is on host `{sheetUrlHost}`; the canonical page is on `{host}`.
The `{sheetUrlHost}` placeholder renders `(none)` when the value has no host; `{host}` renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Publish the seller's organization sheet on the storefront host.
**Introduced:** v0.9
**Spec reference:** `organization.md#linking-contract-identity-only`

#### PDP-E-006 — Brand sheet URL off the brand's host

**Severity:** error
**Target:** `$.data.brand`
**Description:** A brand reference locates the brand's Commerce Organization Sheet by `pagefront:sheetUrl`. The brand may be a third party whose statements, `pagefront:authorizedResellers` among them, count only when served from its own origin, so the linking contract accepts a brand sheet only on the host of the brand's `@id`. A brand sheet URL on another host is rejected by every consumer.
**Check:** The data block's `brand` is an object carrying `pagefront:sheetUrl`, and the *host* of that value differs from the *host* of the brand's `@id` (see Definitions). The rule also fires when the brand carries no `@id` or an `@id` that is not a full absolute URL: there is no host for the URL to match. A `pagefront:sheetUrl` value that is not a full absolute URL has no host and fires.
**Message:** Brand sheet URL at `{path}` is on host `{sheetUrlHost}`; the brand's `@id` is on `{idHost}`.
The `{sheetUrlHost}` and `{idHost}` placeholders render `(none)` when the value has no host.
**Remediation:** Point `pagefront:sheetUrl` at the sheet the brand publishes on its own host, or remove it.
**Introduced:** v0.9
**Spec reference:** `organization.md#linking-contract-identity-only`

#### PDP-E-007 — Base configuration incomplete

**Severity:** error
**Target:** `$.data.offers[*]['pagefront:configuratorPricing']`
**Description:** `basePrice` is the total of the configuration named in `baseConfiguration`, and that configuration has to be one a buyer can order: exactly one option for every priced dimension. A base configuration that leaves a priced dimension open prices no configuration in particular, and one that names a value the dimension does not offer prices a configuration that does not exist. Either way a consumer cannot say what `basePrice` buys, and every total computed from it is unanchored.
**Check:** Applies to a pricing block whose `configurator` reference resolves (see PDP-E-001; an unresolved reference is that rule's finding and this rule is silent). Fires once for each priced dimension that enumerates `options` and has no key in `baseConfiguration`; once for each `baseConfiguration` key that names no dimension of the configurator; and once for each pair whose value is not one of that dimension's options, compared by option key (see Definitions). A priced dimension with no `options`, a text dimension included, has no value to name: a key naming it fires as a value that is not one of its options, and its missing modifier is PDP-W-032's concern. A key naming a dimension declared `affectsPrice: false` does not fire: the pair is redundant and changes no total. Findings sit at the `baseConfiguration` path: omitted dimensions first, in dimension order, then the pairs in document order.
**Message:** Base configuration at `{path}` {problem}.
The `{problem}` placeholder carries one of: `omits priced dimension `{dimension}``; `names `{dimension}`, which is not a dimension of the configurator`; or `names `{value}` for `{dimension}`, which is not one of its options`.
**Remediation:** Name exactly one option for every priced dimension, spelled as the configurator's `options` spell it. If a dimension never changes the price, declare `affectsPrice: false` on it and leave it out.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-008 — Base option modifier is not zero

**Severity:** error
**Target:** `$.data.offers[*]['pagefront:configuratorPricing']`
**Description:** `basePrice` already includes the options named in `baseConfiguration`. A non-zero modifier on one of them makes the base configuration's computed total differ from `basePrice`, so the block states two prices for the same configuration.
**Check:** For each pair in `baseConfiguration`, `modifiers[dimension][option key]` is present and differs from zero as a number (`0`, `0.0`, `"0"` and `"0.00"` are zero). A base option with no modifier at all is PDP-W-032's concern. One finding per pair, at the modifier's path.
**Message:** Modifier for base option `{option}` of `{dimension}` at `{path}` is `{modifier}`; the base option's modifier is `0`.
**Remediation:** Set the base option's modifier to zero and express the other options of the dimension as differences from it. If the modifier is right, `basePrice` is the total of another configuration: correct `baseConfiguration` or `basePrice`.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-009 — Modifier for an unknown dimension or option

**Severity:** error
**Target:** `$.data.offers[*]['pagefront:configuratorPricing']`
**Description:** `modifiers` is keyed by priced dimension name, then by option. A key that names nothing in the configurator prices an option no buyer can select: usually a renamed dimension, a re-spelled option, or a price list copied from another product. A modifier under a dimension declared `affectsPrice: false` contradicts the configurator's own statement that the dimension never changes the price.
**Check:** Applies to a pricing block whose `configurator` reference resolves. Fires once for each `modifiers` key that names no dimension of the configurator; once for each `modifiers` key that names a dimension declared `affectsPrice: false`; and, under a key naming a priced dimension, once for each option key that equals no option key of that dimension's `options` (every option key fires when a select dimension enumerates no `options`). Under a key naming a priced text dimension, `*` is the one valid key and every other key fires. A dimension-level finding sits at the `modifiers` key, an option-level finding at the option's own path.
**Message:** Modifier at `{path}` {problem}.
The `{problem}` placeholder carries one of: `names `{dimension}`, which is not a dimension of the configurator`; `names `{dimension}`, which is declared `affectsPrice: false``; or `names `{option}`, which is not an option of `{dimension}``.
**Remediation:** Spell dimension names and option values as the configurator spells them. Remove modifiers for dimensions that do not change the price, or remove `affectsPrice: false` from a dimension that does.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-010 — Offer price disagrees with base price

**Severity:** error
**Target:** `$.data.offers[*]`
**Description:** An `Offer` carrying a pricing block states its price twice: as `price`, which every Schema.org consumer reads, and as `basePrice`, the total of the named base configuration. "Configurator pricing and price bands" in `product.md` requires the two to be equal, which is what makes the Offer's `price` the price of a stated configuration. A sibling of PDP-E-004, which checks `price` against its mirroring price specification; the two rules read different fields and each keeps one message.
**Check:** An `offers` entry of `@type` `Offer` carries a pricing block, and its `price` differs from the block's `basePrice` as a number (`"349.00"` and `"349"` are equal, as are `349` and `349.0`). Applies whatever the block's `pricing` value: `basePrice` is a configured total in a `partial` block too. Non-numeric amounts are out of scope. The finding sits at the Offer's `price`.
**Message:** Offer `price` at `{path}` is `{price}` but its pricing block's `basePrice` is `{basePrice}`.
**Remediation:** Make the two amounts equal. If `price` is the amount the page shows on load, set `baseConfiguration` to the configuration the page preselects and `basePrice` to its total.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-011 — AggregateOffer band disagrees with computed band

**Severity:** error
**Target:** `$.data.offers[*]`
**Description:** An `AggregateOffer` carrying a complete pricing block states its band twice: as `lowPrice` and `highPrice`, and as the price list the band can be computed from. `product.md` requires the bounds to equal the totals of the cheapest and the dearest configurations that can be ordered. A band that disagrees with its own price list tells a consumer reading the bounds and a consumer computing a total two different things.
**Check:** An `offers` entry of `@type` `AggregateOffer` carries a pricing block whose `pricing` is absent or `complete`, and `lowPrice` differs from the minimum of the computed band, or `highPrice` from its maximum, as numbers (see Definitions: *computed total*). The rule is silent when the band cannot be computed: the `configurator` reference does not resolve, the block fires PDP-E-007 or PDP-W-032, or every configuration is excluded. One finding per disagreeing bound, at the bound. The rule fires as well when the offer carries no `highPrice` and declares it absent in `pagefront:absent` ("From prices" in `product.md`), whatever the reason: a complete block computes a dearest configuration, so the ceiling is stated by the price list. That finding sits at the entry.
**Message:** `{bound}` at `{path}` is `{stated}` but the {extreme} non-excluded configuration computed from the pricing block totals `{computed}`.
The `{bound}` placeholder carries `lowPrice` or `highPrice`; `{extreme}` carries `cheapest` or `dearest` respectively. `{stated}` renders the bound as the Sheet writes it (`859` for a number, `859.00` for the string `"859.00"`); `{computed}` renders with as many decimal places as the most precise amount in the sum (`859`, or `859.5` when an amount has one decimal place). For a `highPrice` declared absent, `{stated}` reads `declared absent`.
**Remediation:** Correct the bound, or correct the price list: a missing adjustment, a missing exclusion and a wrong modifier each move the computed band. If the price list is known to have gaps, declare `pricing: "partial"`. If `highPrice` is declared absent, carry the computed bound and remove the entry.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-012 — Configurator priced by more than one offer

**Severity:** error
**Target:** `$.data.offers[*]`
**Description:** A configurator is priced by at most one offer per Sheet. Two pricing blocks naming the same configurator give one option space two price lists, and nothing tells a consumer which one applies. A merchant with a price list per market publishes one Sheet per market.
**Check:** Two or more `offers` entries carry a pricing block whose `configurator.@id` values are equal by exact string match. Fires on each such entry after the first in document order; `{firstPath}` is the path of the first.
**Message:** Offer at `{path}` prices configurator `{value}`, which the offer at `{firstPath}` already prices.
**Remediation:** Keep one pricing block per configurator. Publish each further market's price list in that market's own Sheet.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-013 — Text dimension with options

**Severity:** error
**Target:** `$.data['pagefront:configurator'].dimensions[*]`
**Description:** A dimension declared `inputType: "text"` takes free input: an engraving, a monogram, an inscription. Enumerated `options` on it contradict that declaration, and a consumer cannot tell whether the buyer types a value or picks one. The pricing block prices a text dimension with the single key `*`, which has no meaning beside enumerated options.
**Check:** A dimension's `inputType` is `text` and its `options` is an array with at least one entry.
**Message:** Dimension `{dimension}` at `{path}` declares `inputType: "text"` and enumerates options.
The `{dimension}` placeholder renders the dimension's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Remove `options` from a free-text dimension, or remove `inputType: "text"` from a dimension the buyer picks a value in.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-014 — Size advice in another system than the sizing dimension

**Severity:** error
**Target:** `$.data['pagefront:sizeRecommendation'].sizeAdjustment`
**Description:** A size adjustment is an offset a consumer applies to the buyer's usual size, and the result is a size the buyer orders from the Sheet's sizing dimension. An adjustment stated in one system beside options in another cannot be applied: half a European size is not half a UK size, and converting between systems is an inference neither the producer nor the consumer may make. `vocabulary.md` requires the two to be the same system; advice the merchant states in another system stays in `description`, with no `sizeAdjustment`.
**Check:** The adjustment carries a `sizeSystem`, the configurator has at least one sizing dimension whose `system` has a corresponding size system (see Definitions), and the adjustment's `sizeSystem` is the corresponding size system of none of them. Silent when the adjustment omits `sizeSystem` (it is then read in the sizing dimension's system), when the Sheet has no configurator, and when no sizing dimension declares `UK`, `EU`, `US` or `JP`. `{dimensionSystem}` is the `system` of the first such sizing dimension.
**Message:** Size adjustment at `{path}` is in `{sizeSystem}` but the Sheet's sizing dimension is in `{dimensionSystem}`.
**Remediation:** State the adjustment in the sizing dimension's system if the merchant states it there. If the merchant's advice is in another system, remove `sizeAdjustment` and keep the merchant's wording in `description`.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#size-guidance-pagefrontsizechart-and-pagefrontsizerecommendation`

#### PDP-E-015 — Amounts mix numbers and strings

**Severity:** error
**Target:** `$.data`
**Description:** An amount is carried as a JSON number or as a decimal string, and a Sheet uses one carrier for all its amounts. A Sheet that mixes the two forces every consumer to handle both in one document, and usually records two code paths in the producer: a price lifted as a string from one source beside a band or a modifier computed as a number. The linter compares amounts numerically whatever the carrier, so the other pricing rules are unaffected by the mix; this rule reports the mix itself.
**Check:** Among the amount fields of the Sheet, at least one value is a JSON number and at least one is a string. Values of any other JSON type are Layer 1's concern and are ignored. Fires once per Sheet. `{numberPath}` and `{stringPath}` are the paths of the first number-carried and the first string-carried amount, in document order. The amount fields are this closed list, all within `data`:

- `price`, `lowPrice` and `highPrice` on an `offers` entry;
- `price`, `minPrice` and `maxPrice` on a `priceSpecification` entry;
- `value`, `minValue` and `maxValue` on any object whose `@type` is `MonetaryAmount`, wherever it appears;
- `price` on a `hasVariant` entry;
- `discountAmount` on a `pagefront:promotions` entry;
- `basePrice`, every value in `modifiers`, and every `adjustments[].priceModifier` in a pricing block.

The schema types the amounts of the first, fourth, fifth and sixth items; `priceSpecification` entries and `MonetaryAmount` objects sit in blocks the schema does not model, so this rule is the only check on their carrier.
**Message:** Amounts mix numbers and strings; use one carrier throughout the Sheet.
The paths of the first field of each type are carried in the finding's values, as `numberPath` and `stringPath`.
**Remediation:** Carry every amount the same way. Decimal strings are recommended when amounts have fractional parts.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#amounts`

#### PDP-E-016 — Sheet carries both format_version and release

**Severity:** error
**Target:** `$`
**Description:** `release` replaces `format_version`: a Sheet on the release line carries `release`, a Sheet on the legacy draft line carries `format_version`, and no Sheet carries both. A Sheet with both fields gives a consumer two answers to which line it is on. The release-line schemas reject `format_version` at Layer 1; this rule reports the same condition for callers that lint without validating.
**Check:** The envelope carries both `format_version` and `release`, whatever their values. The linter places such a Sheet on the release line.
**Message:** Sheet carries both `format_version` and `release`; a sheet declares one.
**Remediation:** Keep `release` and remove `format_version`. A sheet on the legacy draft line keeps `format_version` alone and its legacy `$schema`.
**Introduced:** release 0.3.0
**Spec reference:** `product.md#the-envelope`

#### PDP-E-017 — Configurator reference does not resolve

**Severity:** error
**Target:** `$.data` (the findings sit at each unresolved pair)
**Description:** An exclusion and an adjustment's `when` are partial configurations: each pair names a dimension of the configurator and one of its options. A pair that names a dimension the configurator does not declare, or an option the dimension does not list, refers to nothing a buyer can select. The exclusion then excludes no configuration and the adjustment never applies, silently: the computed band and every computed total come out as if the entry were absent. The usual causes are a renamed dimension, a re-spelled option, an option removed from the product, or a value written with another JSON type than the option's.
**Check:** Reads every pair of every entry of `pagefront:configurator.exclusions`, and every pair of the `when` of every `adjustments` entry of a pricing block whose `configurator.@id` equals the configurator's `@id` (a block naming another `@id` is PDP-E-001's finding, and its references are not checked). A pair fires when its key equals the `name` of no entry of the configurator's `dimensions`. Otherwise, when that dimension enumerates `options`, it fires when its value equals the `value` of none of them. Values are compared by JSON value equality, type included, with no coercion: the number `1` and the string `"1"` are different values, and `1` and `1.0` are the same number. This is stricter than the option-key matching the totals use (see Definitions): a reference is written exactly as the option's `value` is written. When the dimension declares no `options` (continuous, system-defined or free text; an empty array counts), the value is not checked. One finding per unresolved pair, at the pair's path.
**Type hint:** When the pair's value equals no option but a declared option of that dimension has the same text once both are converted to strings (a string `"1"` against a number `1`, or the reverse), the finding names the two types. It remains an error and nothing is coerced. Where several options qualify, the first in document order is named.
**Message:** Configuration reference at `{path}` (dimension `{dimension}`, option `{option}`) does not resolve: {problem}.
The `{option}` placeholder renders the pair's value as JSON, so a string shows its quotes (`"walnut"`) and a number does not (`1`). The `{problem}` placeholder carries ``the configurator declares no dimension `{dimension}` ``, or `` `{dimension}` lists no option `{option}` ``, or, with a type hint, ``it references `{option}` ({reference_type}); dimension `{dimension}` declares `{declared_option}` ({declared_type})``, for example ``it references `"1"` (string); dimension `ring_size` declares `1` (number)``. A finding with a type hint carries three further entries in its `values`, so a tool reads them without parsing the message: `reference_type` and `declared_type` (each `string`, `number` or `boolean`) and `declared_option` (the declared value as JSON). A finding without a hint carries none of the three.
**Remediation:** Name a dimension the configurator declares, and write the option exactly as its `value` is written in that dimension's `options`, including its JSON type. Remove an exclusion or adjustment that refers to an option the product no longer offers.
**Introduced:** release 0.4.0
**Applies from:** release 0.4.0. Product Sheet spec 0.10.0 introduces the requirement ("Configurator pricing and price bands"); a Sheet declaring release 0.3.0, or a legacy Sheet, is not judged by this rule.
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-E-018 — Unknown release

**Severity:** error
**Target:** `$` (the finding sits at `$['release']`)
**Description:** A Sheet is judged by the release it declares: the release selects the schema it is validated against and the rules that apply to it. A `release` that the release manifest does not list selects nothing. The usual causes are a typo, a release number confused with a sheet-spec version (`0.10.0` is a Product Sheet spec version; the release that bundles it is `0.4.0`), or a Sheet written against a release newer than the linter. At Layer 1 the same condition is reported as a single error at `/release`; this rule reports it for callers that lint without validating.
**Check:** The envelope's `release` is a string and equals no release in the release manifest. A `release` of another JSON type is Layer 1's concern. `{known}` lists the manifest's releases.
**Message:** `release` at `{path}` is `{release}`, which is not a release this catalogue knows ({known}).
**Remediation:** Declare a published commerce release (see releases.md). If the release is newer than this linter, update the linter.
**Introduced:** release 0.4.0
**Applies from:** every declared release. The rule judges the declared release itself, so it is not gated by it; it never fires on a Sheet of a published release, and so changes the conformance of none. It does not run on legacy Sheets, which declare no release.
**Spec reference:** `product.md#the-envelope`

#### PDP-E-019 — Invalid checkout template

**Severity:** error
**Target:** `$.data.offers[*]` (the finding sits at the Offer's `checkoutPageURLTemplate`)
**Description:** A checkout template is filled by the consumer before the shopper follows it, so every placeholder it carries has to be one the consumer can fill. The Product Sheet spec defines one template variable, `quantity`; the offer itself identifies the item, so a template takes no product or variant identifier. A template naming any other variable cannot be filled, a string that is not a valid RFC 6570 template cannot be expanded at all, and a template that expands to anything other than an absolute `https` URL gives the shopper no page to land on. In every case the link is dead for every consumer.
**Check:** Reads `checkoutPageURLTemplate` on each Offer. Fires when the value is not a string; when it is not a valid RFC 6570 template (an expression opened with `{` and never closed, a `}` outside an expression, an empty expression, an expression using one of the reserved operators `=`, `,`, `!`, `@` or `|`, a variable specifier outside the RFC's `varspec` grammar, a `%` not followed by two hexadecimal digits, or a literal character the RFC excludes: a control character, a space, `"`, `'`, `<`, `>`, `\`, `^`, `` ` `` or `|`); when any expression names a variable other than `quantity`, compared exactly (`Quantity` is another variable); or when the template, expanded per RFC 6570 with `quantity` set to `1`, does not yield an absolute `https` URL (see Definitions: *full absolute URL*, here with the scheme `https`). An empty template expands to an empty string and fails. The RFC's operators `+`, `#`, `.`, `/`, `;`, `?` and `&` and its prefix and explode modifiers are valid. Silent when the Offer carries no `checkoutPageURLTemplate`. Each Offer with a problem gets one finding, the first of the three checks in that order.
**Message:** Checkout template at `{path}` {problem}.
The `{problem}` placeholder carries `is not a string`, or ``is not a valid RFC 6570 template: {detail}``, or ``names {variables}, which Pagefront does not define; the one defined variable is `quantity` ``, where `{variables}` lists each undefined variable once, in order of appearance, as `the variable `x`` or `the variables `x` and `y``, or ``expands with `quantity` set to 1 to `{expansion}`, which is not an absolute https URL``, or `is empty` for an empty template.
**Remediation:** Use only `quantity` and write the template so that it expands to an absolute `https` URL, or remove the template.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0. Product Sheet spec 0.11.0 introduces the requirement ("Where to buy"); a Sheet declaring release 0.4.0 or 0.3.0, or a legacy Sheet, is not judged by this rule.
**Spec reference:** `product.md#where-to-buy`

#### PDP-E-020 — Checkout template without a region

**Severity:** error
**Target:** `$.data.offers[*]` (the finding sits at the Offer)
**Description:** Checkout depends on the market: a template takes the shopper to one market's checkout. The Product Sheet spec has each region-scoped Offer carry the template for its own market, and forbids a template on an Offer that declares no region, since a consumer cannot tell which shoppers the checkout serves and could send one to another market's checkout.
**Check:** Fires when an Offer carries `checkoutPageURLTemplate` and neither `areaServed` nor `eligibleRegion`. A region property that is present but empty or whitespace-only (see Definitions) counts as absent. The template's own validity is PDP-E-019's concern; this rule fires on a region-less Offer whatever the template contains.
**Message:** Offer at `{path}` carries `checkoutPageURLTemplate` and neither `areaServed` nor `eligibleRegion`.
**Remediation:** Declare the region the checkout serves, or remove the template.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0. Product Sheet spec 0.11.0 introduces the requirement ("Where to buy"); a Sheet declaring release 0.4.0 or 0.3.0, or a legacy Sheet, is not judged by this rule.
**Spec reference:** `product.md#where-to-buy`

#### PDP-E-021 — Offer `url` is not an absolute URL

**Severity:** error
**Target:** `$.data.offers[*]` (the finding sits at the Offer's `url`)
**Description:** An Offer's `url` is the page on which the shopper buys it ("Where to buy"). A consumer hands that address to a shopper or opens it, so it has to stand on its own: a relative path, a bare token or a fragment names no page outside the sheet that carries it.
**Check:** Fires when an Offer carries `url` and the value is not a string, or is not a *full absolute URL* (see Definitions) with the scheme `http` or `https`, compared case-insensitively. Silent when the Offer carries no `url`; PDP-W-040 covers that case on a sheet with several offers.
**Message:** Offer `url` at `{path}` is `{url}`, which is not an absolute `http` or `https` URL.
The `{url}` placeholder renders the value as JSON.
**Remediation:** Give the offer the absolute URL of the page where it is bought.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0. Product Sheet spec 0.11.0 introduces the requirement ("Where to buy"); a Sheet declaring release 0.4.0 or 0.3.0, or a legacy Sheet, is not judged by this rule.
**Spec reference:** `product.md#where-to-buy`

#### PDP-E-022 — Checkout template on an unavailable offer

**Severity:** error
**Target:** `$.data.offers[*]` (the finding sits at the Offer's `checkoutPageURLTemplate`)
**Description:** An Offer whose `availability` is `OutOfStock`, `SoldOut` or `Discontinued` cannot be bought now ("Unavailable offers without a price"). A checkout template is a hand-off that can create a cart, so such an Offer MUST NOT carry one; its `url` stays, since the page is where a shopper asks to be notified. The rule fires whether or not the Offer states a price.
**Check:** Fires when an Offer carries `checkoutPageURLTemplate` and its `availability` is a string matching `https?://schema.org/(OutOfStock|SoldOut|Discontinued)`. Silent on every other availability value and on an Offer without a template; the template's own validity is PDP-E-019's concern and its region PDP-E-020's.
**Message:** Checkout template at `{path}` sits on an Offer whose `availability` is `{availability}`, which cannot be bought now.
**Remediation:** Remove the template; keep `url`, the page where a shopper can ask to be notified.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0. Product Sheet spec 0.12.0 introduces the requirement ("Unavailable offers without a price"); a Sheet declaring an earlier release, or a legacy Sheet, is not judged by this rule.
**Spec reference:** `product.md#tax-inclusion`

### Warnings

#### PDP-W-001 — Recommended field absent: image

**Severity:** warning
**Target:** `$.data`
**Description:** The `image` array is a recommended field. Sheets without any imagery are usable but much less helpful to consumers presenting product information to humans. Even product types where imagery is secondary (technical reference products, services) typically benefit from at least one identifying image.
**Check:** `data.image` is absent, or is an empty array.
**Message:** No images declared at `{path}`.
**Remediation:** Add at least one `ImageObject` to the `data.image` array. The primary image should typically declare role `hero` or `packshot`.
**Introduced:** v0.6
**Spec reference:** `product.md#image-roles`

#### PDP-W-002 — Recommended field absent: description

**Severity:** warning
**Target:** `$.data`
**Description:** The `description` field is a recommended prose description in the Sheet's declared `inLanguage`. Consumers querying the Sheet for product information almost always want a description; its absence forces consumers to fall back on `name` alone.
**Check:** `data.description` is absent, empty, or whitespace-only.
**Message:** No description at `{path}`.
**Remediation:** Add a `description` field with a 1–3 paragraph prose description of the product. The description should match the Sheet's `inLanguage`.
**Introduced:** v0.6
**Spec reference:** `product.md#required-and-recommended-core-fields`

#### PDP-W-003 — Recommended field absent: brand

**Severity:** warning
**Target:** `$.data`
**Description:** The `brand` field identifies the brand offering the product. While not all products carry a distinct brand (white-label goods, generic commodities), most do. The absence of `brand` on a recognizable branded product is typically an omission.
**Check:** `data.brand` is absent.
**Message:** No brand declared at `{path}`.
**Remediation:** Add a `brand` field with a typed `Brand` or `Organization` value, including at minimum `name` and optionally `url`.
**Introduced:** v0.6
**Spec reference:** `product.md#required-and-recommended-core-fields`

#### PDP-W-004 — Offer price without currency

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** An `Offer` carrying `price` should also carry `priceCurrency`. A bare price without currency is ambiguous: consumers reading the Sheet have no way to know whether 1299.00 is euros, dollars, yen, or something else. The schema accepts price-without-currency for compatibility with Sheets that use `priceSpecification` instead, but a plain `price` should be paired with `priceCurrency`.
**Check:** An `Offer` has `price` defined but lacks `priceCurrency`, and does not use `priceSpecification`.
**Message:** Offer at `{path}` has `price` but no `priceCurrency`.
**Remediation:** Add a `priceCurrency` field with the ISO 4217 currency code matching the offer's currency.
**Introduced:** v0.6
**Spec reference:** `product.md#offers`

#### PDP-W-005 — Material composition percentages don't sum to 100

**Severity:** warning
**Target:** `$.data['pagefront:materialComposition','pagefront:fabricComposition']`
**Description:** When `pagefront:materialComposition` (or its textile alias `pagefront:fabricComposition`) declares percentages, the percentages across all entries should sum to approximately 100 (allowing for ±0.5 tolerance due to rounding). A sum well off 100 indicates either missing materials, a transcription error, or use of percentage as something other than a material fraction.
**Check:** All entries in the material composition array declare a `percentage` field, and the sum of those percentages is not in the range [99.5, 100.5]. Rule does not fire if any entry omits `percentage` (mixed-completeness arrays are common and acceptable), and does not fire when the composition array is empty: an empty array has no entries declaring percentages, and absence of composition is not this rule's concern.
**Message:** Material composition percentages at `{path}` sum to `{sum}`, not approximately 100.
The `{sum}` placeholder is rendered with at most two decimal places, rounded half away from zero, so conforming implementations agree on rendered output when floating-point summation produces noise. Because the tolerance check runs on the raw sum and `{sum}` renders the rounded value, a raw sum just outside the acceptable band can render at the band boundary (e.g. raw `100.504` fires and renders `100.5`). The raw sum is what is tested, so the finding is correct.
**Remediation:** Verify the composition data. If a material is missing, add it. If the values are correct but the publisher's source data uses percentages for a different denominator, omit `percentage` rather than use a value that doesn't represent a fraction of total composition.
**Introduced:** v0.6
**Spec reference:** `product.md#materials-material-and-pagefrontmaterialcomposition`

#### PDP-W-006 — Certification missing scope

**Severity:** warning
**Target:** `$.data.hasCertification[*]`
**Description:** Certifications carry different meaning depending on scope: OEKO-TEX on yarn and OEKO-TEX on finished product, for instance, indicate different supply-chain commitments. The `scope` PropertyValue disambiguates. Without it, consumers cannot tell what the certification certifies.
**Check:** A `Certification` entry has no `additionalProperty` with name `scope`.
**Message:** Certification `{name}` at `{path}` has no scope declared.
**Remediation:** Add a `PropertyValue` to `additionalProperty` with name `scope` and a value drawn from the conventional vocabulary (`yarn`, `fabric`, `finished_product`, `diamond`, `gemstone`, etc.).
**Introduced:** v0.6
**Spec reference:** `vocabulary.md#certification-scope`

#### PDP-W-007 — ProductGroup with single variant

**Severity:** warning
**Target:** `$.data`
**Description:** A `ProductGroup` with only one entry in `hasVariant` is structurally suspicious: the parent-child relationship adds no information beyond what a plain `Product` would express. Either the variant family is incomplete (other sizes/colors not yet modeled) or the wrong type was chosen.
**Check:** `data.@type` is `ProductGroup` and `data.hasVariant` has exactly one entry.
**Message:** ProductGroup at `{path}` has only one variant.
**Remediation:** Either add the missing variants to `hasVariant`, or change `@type` to `Product` and model the single variant directly. The `productGroupID` field should be replaced with `productID` or `sku` if switching to Product.
**Introduced:** v0.6
**Spec reference:** `product.md#configurator-vs-productgroup-guidance`

#### PDP-W-008 — Sheet expires_at is past or trivially close to generated_at

**Severity:** warning
**Target:** `$.expires_at`
**Description:** `expires_at` is the time by which the publisher will have regenerated the Sheet ("The envelope" in `product.md`): a promise about the publisher's pipeline, and no statement about how long the values hold. An `expires_at` in the past means a newer Sheet may exist and a consumer should refetch; on a Sheet the publisher did rebuild, it means the rebuild did not advance the field, since `expires_at` is counted from the most recent rebuild whether or not `generated_at` moved, and that is the defect this rule names. An `expires_at` less than a minute after `generated_at` is a window shorter than any rebuild could be: the publisher meant a longer one, or typed the field by hand. Non-normative note: archived or stored Sheets fire this rule permanently once their window lapses; consumers linting archives should expect and discount it.
**Check:** `expires_at` is in the past relative to the time of linting, or `expires_at - generated_at` is less than 60 seconds. `generated_at` is read from the Sheet via the rule context. The time of linting is the report's `checked_at` value (see Definitions), so time-dependent evaluation is deterministic and reproducible from the report itself.
**Message:** Sheet `expires_at` is `{expires_at}`, which is {reason}.
The `{reason}` placeholder carries either `past` or `trivially close to generated_at`; when both conditions hold, `past` wins.
**Remediation:** Set `expires_at` to the time of the most recent rebuild plus the interval at which the job that writes the Sheet runs, on every run: hourly rebuilds, one hour; nightly, one day; rebuilt on deploy alone, the longest interval the publisher stands behind.
**Introduced:** v0.6
**Spec reference:** `product.md#the-envelope`

#### PDP-W-009 — Empty hasVariant

**Severity:** warning
**Target:** `$.data`
**Description:** A `ProductGroup` with no `hasVariant` array, or an empty one, is structurally incomplete. The whole purpose of `ProductGroup` is to express variant relationships.
**Check:** `data.@type` is `ProductGroup` and `data.hasVariant` is absent or an empty array.
**Message:** ProductGroup at `{path}` has no variants.
**Remediation:** Add variant entries to `hasVariant`. If the product genuinely has no variants, change `@type` to `Product`.
**Introduced:** v0.6
**Spec reference:** `product.md#configurator-vs-productgroup-guidance`

#### PDP-W-010 — Configurator and isVariantOf both populated for same dimension

**Severity:** warning
**Target:** `$.data['pagefront:configurator'].dimensions[*]` (per-dimension, matching the message's per-dimension granularity)
**Description:** A product can use either `pagefront:configurator` (combinatorial dimensions) or `isVariantOf.hasVariant` (enumerable SKU variants), but using both for the same dimension creates ambiguity about which model is authoritative. The v0.5 normative guidance recommends configurator for combinatorial spaces and ProductGroup+Offers for discrete SKU families.
**Check:** Both `pagefront:configurator.dimensions` and `isVariantOf.hasVariant` (or `data.hasVariant` if `@type` is `ProductGroup`) are populated, and at least one configurator dimension shares a name with a property declared on a variant. A property is declared on a variant when it is a direct property of the variant entry, or an `additionalProperty` entry whose `propertyID` matches the dimension. When no `propertyID` is present on the entry, a matching `name` counts instead, as a lenient fallback for content predating the convention; this follows the variant-axis convention in product.md's variant section. `{variant_path}` is the path of the first matching variant.
**Message:** Dimension `{dimension}` is declared in both `pagefront:configurator` at `{configurator_path}` and as a variant property at `{variant_path}`.
**Remediation:** Choose one representation. Use the configurator for combinatorial spaces, made-to-order products, or continuous dimensions. Use `ProductGroup` + `hasVariant` for discrete SKU families that ship from inventory.
**Introduced:** v0.6
**Spec reference:** `product.md#configurator-vs-productgroup-guidance`

#### PDP-W-011 — Multi-language reference without availableLanguages

**Severity:** warning
**Target:** `$.data`
**Description:** When a Sheet's canonical URL is part of a multi-language site (typically indicated by language-specific segments in the page's canonical URL, or by the merchant publishing parallel sheets in other languages), the Sheet should declare `pagefront:availableLanguages` listing the sibling sheets. Consumers reading one language variant should be able to discover the others without separate crawling.
**Check:** The canonical URL contains a lowercase two-letter language path segment with an optional region subtag (`/fr/`, `/en-GB/`) and the Sheet does not declare `pagefront:availableLanguages`. "Does not declare" covers both an absent field and an empty array. A language label in the sheet's filename is not a signal: the filename convention puts one on every sheet. This check is heuristic; false positives are acceptable.
**Message:** Sheet at `{canonical_url}` appears to be part of a multi-language site but does not declare `pagefront:availableLanguages`.
**Remediation:** Add a `pagefront:availableLanguages` array listing the URLs of sibling sheets in other languages, with their BCP 47 language tags.
**Introduced:** v0.6
**Spec reference:** `product.md#internationalization`

#### PDP-W-012 — Video missing accessibility metadata

**Severity:** warning for videos with role `overview` or `tutorial`; info for other roles
**Target:** `$.data.video[*]`
**Description:** Videos should carry either `caption` (a short summary) or `transcript` (the full spoken content) for consumers in audio-restricted contexts, consumers using accessibility tools, and consumers parsing the Sheet without rendering the video. Pagefront does not require captions or transcripts, but their absence on overview and tutorial videos limits the Sheet's usefulness.
**Check:** A `VideoObject` has neither `caption` nor `transcript`. The video's role is read from its `additionalProperty` entry with name `role`, per product.md's video-roles convention. A `VideoObject` with no declared role takes the `info` severity (it is not `overview` or `tutorial`), and `{role}` renders as `none` in that case.
**Message:** Video at `{path}` with role `{role}` has no caption or transcript.
**Remediation:** Add a `caption` field with a 1–3 sentence summary of the video's content, or a `transcript` field with the full spoken content. For overview and tutorial videos, at least one is strongly recommended.
**Introduced:** v0.6
**Spec reference:** `product.md#accessibility`

#### PDP-W-013 — Legacy HTTP Schema.org URI

**Severity:** warning
**Target:** any string value in the data block beginning with `http://schema.org/`: a value-defined target covering every Schema.org URI field exactly
**Description:** Schema.org canonicalized on HTTPS URIs years ago. HTTP URIs (`http://schema.org/InStock`) remain semantically valid and Pagefront accepts them, but publishers should migrate to HTTPS form for canonical compliance with modern Schema.org tooling.
**Check:** A field value matches the pattern `http://schema.org/...`.
**Message:** Legacy HTTP Schema.org URI `{value}` at `{path}`.
**Remediation:** Change `http://schema.org/...` to `https://schema.org/...`. The value is otherwise unchanged.
**Introduced:** v0.6
**Spec reference:** `product.md#offers`

#### PDP-W-014 — ProductGroup variant URL absent on distinctly-addressable variants

**Severity:** warning
**Target:** `$.data` (group-level: one finding per sheet, matching the group-level check and message)
**Description:** A variant is individually addressable when it has its own page (case 3) or shares the parent page but carries a variant-selecting query parameter such as `?variant={id}` (case 2). In both cases its `hasVariant` entry SHOULD declare a `url`; only when all variants share the exact same URL with no parameter differentiation (case 1) is omission correct. When *none* of a ProductGroup's variants declare a `url`, that is either correct (case 1) or an extraction gap in which the addressable URLs weren't discovered or were dropped, and the gap reduces the Sheet's usefulness for consumers building direct variant links. Variants may carry same-document full-URL fragment `@id`s (see Definitions), `…#size-58`-style identifiers on the Sheet's own base. These identify the variant but are not declared addresses: the `url` field is the only form that carries the addressability promise, so fragment `@id`s do not suppress this rule.
**Check:** A ProductGroup Sheet has multiple `hasVariant` entries, no variant identifier is contained in the group's top-level `url`, and *none* of the entries declare a `url`. A variant identifier is contained in the `url` when a variant's `sku` or bare `@id` token appears in it as a whole token, delimited on both sides by one of `/`, `-`, `_`, `.`, `?`, `=`, `&`, `#`, or by the start or end of the string; an identifier appearing only as part of a longer alphanumeric run (e.g. sku `12` inside `product-12345`) does not count. The rule does not fire when the ProductGroup has no top-level `url` to inspect, that is, a page-less parent located only by `sheet_url` (see `product.md#multi-sheet-variant-families`); the heuristic needs a group URL to inspect, so it is skipped as a whole, though the per-variant-`url` recommendation still applies to those variant entries. The check is heuristic and false positives are acceptable: it cannot detect case 2 on its own, since a variant-selecting query parameter is not visible from the Sheet. The partial case (some entries carry a `url`, others not) is PDP-W-018's domain.
**Message:** ProductGroup at `{path}` has `{count}` variants with no declared per-variant `url`s. If each variant is genuinely reachable at its own address — its own page or a variant-selecting parameter — declare it in the variant's `url` field; a fragment `@id` identifies the variant but does not promise it is addressable.
One message covers both the variants-carry-`@id`s case and the no-identifiers-at-all case; the final clause is guidance and applies whether or not the matched variants declare `@id`s.
**Remediation:** For each variant entry in `hasVariant`, add a `url` field with the variant's addressable URL — its own page (case 3) or the shared page with its variant-selecting query parameter (case 2). If all variants share the exact same URL with no parameter-based differentiation (case 1), the per-variant `url` field can be omitted.
**Introduced:** v0.6
**Spec reference:** `product.md#per-variant-urls`

#### PDP-W-015 — Price-on-request without contact channel (retired)

**Severity:** warning
**Target:** the price-on-request object an Offer carried before release 0.7.0
**Description:** Retired in catalogue 0.25.0, superseded by PDP-E-024. The rule read the `method` of the price-on-request object release 0.7.0 removed ("Price-on-request offers" in `product.md`) and warned when a method naming a channel came with no `contactUrl`, `contactEmail` or `contactPhone`. A price on request is now a `pagefront:absent` entry on the Offer with reason `onRequest`, whose `method` and `contact` are required and checked by PDP-E-024. The number is permanent and is not reassigned; the linter no longer runs this rule.
**Introduced:** v0.6
**Deprecated in:** catalogue 0.25.0
**Superseded by:** PDP-E-024
**Spec reference:** `product.md#price-on-request-offers`

#### PDP-W-016 — Possibly-missed price

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** An `Offer` that carries commercial structure (`availability` and `priceCurrency`) but no `price`, no `priceSpecification`, and no declaration that `price` is absent is most likely the result of an extraction failure: the merchant's page probably shows a price that the production pipeline did not capture. Intentional omissions should be declared in `pagefront:absent`, an entry with `property` `price` and a reason, `onRequest` for a price on request ("Price-on-request offers" and "Declared absence" in `product.md`), so the linter can distinguish "deliberately unpriced" from "we missed it." This rule alone reports the silence of `price`; PDP-W-050 leaves it out. An Offer whose `availability` is `OutOfStock`, `SoldOut` or `Discontinued` is outside the rule: an offer the page shows as unavailable, with no price shown, is published without a price ("Unavailable offers without a price"), so the missing price is no sign of a missed extraction.
**Check:** An `Offer` has `availability` and `priceCurrency` defined, but no `price`, no `priceSpecification`, and no `pagefront:absent` entry whose `property` is `price`, whatever its reason. An `AggregateOffer` is outside the rule: it states its price in `lowPrice` and `highPrice`. Does not fire when `availability` matches `https?://schema.org/(OutOfStock|SoldOut|Discontinued)`.
**Message:** Offer at `{path}` has commercial structure (availability, priceCurrency) but no price declaration (no `price`, no `priceSpecification`, no `pagefront:absent` entry for `price`).
**Remediation:** Add `price` (and confirm `priceCurrency`) if the price was missed during extraction. If the merchant intentionally publishes no price, declare it absent on the Offer: a `pagefront:absent` entry `{ "property": "price", "reason": "onRequest", "method": …, "contact": { … } }`, with `none`, `notApplicable` or `undisclosed` where the price has no route.
**Introduced:** v0.6
**Spec reference:** `product.md#price-on-request-offers`

#### PDP-W-017 — Non-canonical BCP 47 language tag

**Severity:** warning
**Target:** `$..inLanguage`
**Description:** BCP 47 language tags are case-insensitive for comparison per RFC 5646, but canonical form (lowercase language subtag, title-case four-letter script subtag, uppercase two-letter region subtag, applying only to subtags before the first singleton) is recommended for readability and cross-Sheet consistency. A singleton is a single-character subtag: an extension singleton (e.g. `u`, `t`) or private-use `x`. Every subtag from the first singleton onward, inclusive, is lowercase in canonical form (RFC 5646 §2.1.1). Pagefront accepts non-canonical case but recommends normalization to canonical form.
**Check:** The `inLanguage` value, when compared to its canonical-case form, differs. Examples: `"en-us"` fires (canonical `"en-US"`), `"FR"` fires (canonical `"fr"`), `"en-US"` does not fire, `"fr"` does not fire, `"de-DE-u-co-phonebk"` does not fire (subtags after the singleton `u` are canonically lowercase). This rule checks case conventions only. It does not perform IANA-registry canonicalization (preferred-value substitution such as `iw`→`he`, extlang reduction): a tag can be case-canonical yet not fully canonical per the registry, and this rule does not fire on it.
**Message:** Language tag at `{path}` uses non-canonical case: `"{value}"`. Canonical form is `"{canonical}"`.
**Remediation:** Normalize the tag to canonical BCP 47 case. The semantic meaning is unchanged; only the case differs.
**Introduced:** v0.6
**Spec reference:** `product.md#upstream-equivalent-forms`

#### PDP-W-018 — Inconsistent per-variant URL presence

**Severity:** warning
**Target:** `$.data.hasVariant[*]`
**Description:** Within a single ProductGroup, per-variant `url` presence should be uniform: every variant or none. A mix is almost always an extraction gap: if the variants that carry a `url` have meaningfully distinct addressable URLs, their url-less siblings almost certainly do too and were missed during production. (The complementary all-absent case is PDP-W-014's; this rule targets the partial-population case PDP-W-014 does not catch.)
**Check:** `data.@type` is `ProductGroup` (or `data.hasVariant` is present) with two or more entries, at least one entry declares a non-empty `url`, and at least one other entry does not. The rule fires on each entry lacking a `url`.
**Message:** Variant at `{path}` has no `url`, but other variants in the same ProductGroup declare one.
**Remediation:** Add a `url` to this variant matching its distinct addressable page state, consistent with its siblings. If this variant genuinely shares the exact same URL as the others with no parameter-based differentiation (case 1 in the spec), the per-variant `url` should instead be omitted from *all* entries so presence is uniform.
**Introduced:** v0.7
**Spec reference:** `product.md#per-variant-urls`

#### PDP-W-019 — relatedProduct identifier present but unusable

**Severity:** warning
**Target:** `$.data['pagefront:relatedProduct'][*]`
**Description:** Every `pagefront:relatedProduct` entry must carry at least one structured identifier (`@id`, `sku`, `gtin`, `gtin13`, or `mpn`), which the schema enforces via `anyOf`. But the schema checks only that an identifier *key is present*, and does not check that its *value is usable*: `"sku": ""` or `"@id": ""` satisfies the `anyOf` and passes Layer 1 while giving the consumer nothing to act on. `format: "uri"` on `@id` does not close the gap, because in JSON Schema draft 2020-12 `format` is an annotation that is not asserted, so a non-URL-shaped `@id` also passes. This rule catches the present-but-empty identifier the schema's presence-only check cannot.
**Check:** A `pagefront:relatedProduct` entry's structured identifiers are all unusable: every present value among `sku`, `gtin`, `gtin13`, `mpn` is empty or whitespace-only, and any present `@id` is empty, whitespace-only, or not URL-shaped. (Entries that fail the schema's `anyOf` outright, with no identifier key at all, never reach the linter; this rule targets entries that pass Layer 1 with a present-but-empty identifier.)
**Message:** `pagefront:relatedProduct` entry `{name}` at `{path}` carries an identifier field that is present but empty or non-dereferenceable, so it has no usable structured identifier.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Supply a real, dereferenceable identifier — a URL-shaped `@id`, or a non-empty `sku`, `gtin`, `gtin13`, or `mpn`. If no structured identifier is available for this reference, it does not meet `pagefront:relatedProduct`'s requirement: move it to Schema.org's native `isRelatedTo` (which carries no identifier requirement) and drop the `relationship` typing.
**Introduced:** v0.7
**Spec reference:** `product.md#the-structured-identifier-requirement`

#### PDP-W-020 — Relationship reference lacks any identifying field

**Severity:** warning
**Target:** `$.data['isSimilarTo','isRelatedTo','isPartOf','hasPart','pagefront:relatedProduct']` (one match per present relationship field; each reference entry within a matched field value is checked)
**Description:** A product-relationship entry exists so a consumer can act on the referenced product: dereference, display, or match it. An entry carrying none of the actionable fields is inert. Each entry in `isSimilarTo`, `isRelatedTo`, `isPartOf`, `hasPart`, or `pagefront:relatedProduct` SHOULD therefore carry at least one of `@id`, `url`, `name`, `sku`, `gtin`, `gtin13`, or `mpn`. This is the referential-integrity check shared across all five fields, at a lower bar than PDP-W-019: PDP-W-020 asks only whether *any* usable field is present, while PDP-W-019 enforces `pagefront:relatedProduct`'s stricter structured-identifier requirement and catches present-but-empty identifiers. A `pagefront:relatedProduct` entry with none of the seven fields fails Layer 1 (the schema requires one of `@id`, `sku`, `gtin`, `gtin13`, `mpn`) and never reaches either rule; an entry whose identifier keys are present but empty, and which carries no `name` or `url` either, fires both.

It also extends PDP-E-001's broken-`@id` check to these five fields, with one difference: relationship references routinely point at *other* products, so an entry's `@id` may legitimately be a full URL to an external or cross-Sheet target. The resolution arm applies to *reference-form* entries only (see Definitions). An inline declaration satisfies its own resolvability: it declares what it names, so its `@id` never needs external resolution and joins the candidate set for other references. For a reference-form entry, the exemption is scoped by the same-document test. Only a full-URL `@id` that is *not* same-document is checked for URL shape alone. A same-document `@id` (a fragment such as `#size-58`, a bare token, or a full URL on this Sheet's own base) must resolve against the form-based candidate set per the **resolves** definition (exact string match).
**Check:** The `isPartOf` and `hasPart` fields may appear as a single object or as an array; the shape variance is handled in the Check: a single object is treated as a one-entry list, and each entry is one reference. A reference entry fires this rule when either condition holds. (a) The entry carries none of `@id`, `url`, `name`, `sku`, `gtin`, `gtin13`, `mpn` with a present, non-empty (non-whitespace) value. (b) The entry is in reference form (an inline declaration never triggers this condition, since it declares its own `@id`), and its `@id` is a same-document `@id` (as defined in Definitions: a fragment such as `#size-58`, a bare token, or a full absolute URL on this Sheet's own base) that does not match any declared `@id` in the data block per the **resolves** definition (exact string match, form-based candidate set); only a full-URL `@id` that is not same-document is exempt from this resolution check and is validated only for URL shape.
**Message:** Relationship reference `{name}` at `{path}` in `{field}` {problem}.
The `{problem}` placeholder carries either `has no identifying field (`@id`, `url`, `name`, `sku`, `gtin`, `gtin13`, `mpn`)` (condition a) or `declares internal `@id` `{value}` that does not resolve to any declared `@id` in this Sheet` with `{value}` being the entry's `@id` (condition b); when both conditions hold, condition (a) wins. The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Add at least one identifying field — `@id`, `url`, `name`, `sku`, `gtin`, `gtin13`, or `mpn` — so the reference is dereferenceable, displayable, or matchable. If the `@id` was meant to name an entity in this Sheet, correct it to match a declared `@id` or add that entity; if it was meant to point at another product, use the target's full URL.
**Introduced:** v0.7
**Spec reference:** `product.md#five-patterns-for-product-to-product-relationships`

#### PDP-W-021 — Cross-Sheet variant link missing `sheet_url` traversal hint

**Severity:** warning
**Target:** `$.data['hasVariant','isVariantOf']` (one match per present field, covering both traversal directions: a parent ProductGroup's `hasVariant` entries, forward from parent to variant, and a variant Product Sheet's `isVariantOf` object, backward from variant to parent)
**Description:** In the multi-Sheet variant family pattern, a variant family is split across N+1 Sheets, one parent `ProductGroup` Sheet plus one Product Sheet per variant, and traversal between them runs over `@id` references. The `sheet_url` field is the recommended traversal hint: it carries the *Sheet* URL of the link's target (distinct from `url`, the target's *page*), so a consumer can fetch the target Sheet directly instead of loading the target page and resolving its `Link: rel="alternate"`. A producer that emits both the parent and the variant Sheets knows both Sheet URLs and SHOULD populate `sheet_url`; when it is absent, traversal still works but costs an extra page fetch plus `alternate` resolution. The hint is an optimisation over that page path and MAY be stale ("Traversal hints" in `product.md`); the rule asks for its presence and never checks that it resolves.

The schema types the *shape* of these fields but not the *recommendation* to populate them. The `variantEntry` item definition (`product.json#/$defs/variantEntry`) types `sheet_url`, `url`, and `@id` on each `hasVariant` entry as string URIs, so a non-string value fails Layer 1 before this rule runs (the `format: "uri"` shape check is annotation-only; see PDP-E-001). What the schema cannot express is that a *cross-Sheet* link (recognized by reference form and a non-same-document full-URL `@id`, as described below) SHOULD carry the traversal hint. That conditional recommendation is this rule's job.

This rule fires when a cross-Sheet variant link omits `sheet_url`. A link is recognized as cross-Sheet by *form and base together*: the entry is in reference form (see Definitions), and its `@id` is a full absolute URL that is not a same-document `@id`, the same signal that exempts it from PDP-E-001's internal-resolution check. An inline declaration never fires, whatever its `@id`'s base: a fully-inlined parent `ProductGroup` under `isVariantOf`, or a fully-inlined variant entry, *declares* its entity in this document, even when its `@id` is based on another page's URL (a parent group minting its `@id` from the parent's own page while living inline in a variant's Sheet). A same-document `@id` never fires either: real producers routinely model a variant family inline in one Sheet while minting full-URL `@id`s on the Sheet's own base (`…#group`, `…#size-58`). An entry carrying inline `offers` is an inline declaration by the form test, since `offers` is a substantive property. False positives are acceptable: a consumer can always fall back to `url` + `alternate`, so the cost of a spurious warning is low.
**Check:** The matched `hasVariant` value is an array of entries and the matched `isVariantOf` value is a single object; the shape variance is handled in the Check. Fires on (a) an `isVariantOf` object in reference form whose `@id` is a full absolute URL that is not a same-document `@id`, and whose `sheet_url` is absent, empty, or whitespace-only; or (b) a `hasVariant` entry in reference form whose `@id` is a full absolute URL that is not a same-document `@id`, and whose `sheet_url` is absent, empty, or whitespace-only. An inline declaration (see Definitions) never fires, whatever its `@id`'s base. An entry whose `@id` is a same-document `@id` (a fragment, a bare token, or a full URL on this Sheet's own base) never fires either, since it is not a separate Sheet.
**Message:** Variant link `{name}` at `{path}` appears to reference a separate Sheet by `@id` but omits the recommended `sheet_url`; consumers must reach the target Sheet via `url` + `alternate`.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Add `sheet_url` with the target's Sheet URL — the variant's Sheet URL on a parent `hasVariant` entry, or the parent's Sheet URL on a variant's `isVariantOf`. If you do not emit a separate Sheet for the target (the family is modeled inline in one ProductGroup Sheet), no cross-Sheet link exists and `sheet_url` does not apply.
**Introduced:** v0.7
**Spec reference:** `product.md#multi-sheet-variant-families`

#### PDP-W-022 — Empty product highlight entry

**Severity:** warning
**Target:** `$.data['pagefront:productHighlights'][*]`
**Description:** `pagefront:productHighlights` carries the merchant's ranked selling points as an ordered array of short, publisher-authored strings. The schema (Layer 1) types entries as strings but does not constrain their content, so an empty string or a whitespace-only string passes structural validation while carrying nothing. In practice such entries indicate an extraction failure (a highlight bullet whose text the pipeline failed to capture) or template noise from the merchant's page. An empty entry also corrupts the field's ordering semantics: the array's positions are the merchant's ranking, and a blank position is a rank pointing at nothing.
**Check:** Fires on any `pagefront:productHighlights` entry that is empty or consists only of whitespace characters.
**Message:** `pagefront:productHighlights[{index}]` is empty or whitespace-only; highlights must carry the publisher's selling-point text.
**Remediation:** Populate the entry with the highlight text from the merchant's page, or remove the entry. If the pipeline cannot recover the text, drop the entry rather than emitting a placeholder — a shorter honest list beats a ranked list with blanks.
**Introduced:** v0.8
**Spec reference:** `product.md#product-highlights`

#### PDP-W-023 — Recall notice coexists with InStock offer

**Severity:** warning
**Target:** `$.data['pagefront:safetyNotice'][?@.noticeType == 'recall']` (one match per recall notice; `offers` is read from the Sheet via the rule context)
**Description:** A `pagefront:safetyNotice` entry with `noticeType: "recall"` declares the product subject to a recall: owners should stop using it and pursue the remedy, and consumers SHOULD NOT recommend it for purchase. An Offer simultaneously declaring `availability: InStock` sends the opposite commercial signal. The combination is structurally valid, since the schema checks each field independently, and occasionally genuine for a brief window (a recall published before the merchant's commerce backend catches up). Usually, though, it means the page's offer data has not been updated to reflect the recall, or the recall was extracted from a stale notice page for a product that has since been remedied and relisted. Either way the Sheet is telling consumers two incompatible things, and under the spec's precedence rule (the recall overrides commercial signals) the offer data is misleading.
**Check:** Fires once per recall notice when any entry in `offers` declares `availability` of `InStock` (either scheme variant, per PDP-W-013's equivalence). `{offerPath}` is the path of the first offer declaring `InStock`.
**Message:** Recall safety notice at `{path}` coexists with offer at `{offerPath}` declaring `InStock`; the recall overrides commercial signals and the offer data likely needs updating.
**Remediation:** Update the offer's `availability` to reflect the corrective measure (typically `Discontinued` or `OutOfStock`). If the recall has been resolved and the product legitimately relisted, remove the stale `pagefront:safetyNotice` entry instead.
**Introduced:** v0.8
**Spec reference:** `product.md#safety-notices`

#### PDP-W-024 — Legal entity organization lacks an address

**Severity:** warning
**Target:** `$.data['pagefront:legalEntity'][*]`
**Description:** `pagefront:legalEntity` carries role-typed legal entities behind a product (`brand_owner`, `licensee`, `authorized_representative`, `importer`, `manufacturer`): the EU GPSR responsible-person block and similar. The regulatory value of such a declaration hinges on the entity being reachable: GPSR-style obligations name a postal address as the contact anchor. The schema types the `organization` but cannot require an `address` without rejecting legitimate non-regulated uses, so an entry whose organization omits it passes Layer 1 while being weak as a compliance declaration. From v0.9 an `organization` may instead be a reference to a Commerce Organization Sheet, which carries the address itself; such an entry declares no address and is exempt.
**Check:** Fires on any `pagefront:legalEntity` entry whose `organization` lacks an `address`, or whose `address` is empty or whitespace-only. An `organization` in *reference form* (see Definitions: an `@id` with no members beyond `@id`/`@type`) is exempt: its address lives on the referenced Commerce Organization Sheet, and this catalogue's checks read one Sheet in isolation, so a missing address on an explicit pointer is not a finding. An `organization` carrying `@id` alongside substantive content is an *inline declaration* and fires normally when its address is absent.
**Message:** `pagefront:legalEntity` entry with role `{role}` at `{path}` declares an organization without an `address`.
**Remediation:** Add the entity's postal address to the `organization`. If no address is available, the entry still identifies the organization but should not be relied on as a regulatory responsible-person declaration.
**Introduced:** v0.8
**Spec reference:** `product.md#legal-entities`

#### PDP-W-025 — Feature value embeds a unit in a string

**Severity:** warning
**Target:** `$.data['pagefront:featureGroup'][*].feature[*]`
**Description:** Feature rows split the raw comparable `value` from the merchant's display formatting: numeric `value` plus `unitCode`, with `pagefront:presentationValue` carrying the display form when it differs. A string `value` that parses as a number followed by a unit (e.g. `"220 g"`, `"1.5 m"`) indicates raw-value extraction likely failed: the display string landed in the comparable-value slot, defeating cross-sheet comparison on that row.
**Check:** Fires when a feature entry's `value` is a string matching a number-then-unit pattern (optional sign, digits with optional decimal separator, optional whitespace, then any alphabetic unit token or unit symbol, e.g. `"220 g"`, `"220 grams"`, `"1.5 m"`, `"12″"`), and no `unitCode` is present on the entry.
**Message:** Feature `{name}` at `{path}` carries value `{value}`, which parses as a number plus a unit.
**Remediation:** Move the numeric part into `value`, express the unit as a `unitCode`, and if the merchant's display formatting matters, carry the original string in `pagefront:presentationValue`.
**Introduced:** v0.8
**Spec reference:** `product.md#feature-groups`

#### PDP-W-026 — Safety data sheet without a language declaration

**Severity:** warning
**Target:** `$.data['pagefront:document'][*]`
**Description:** `pagefront:document` entries carry a per-document `inLanguage` that may differ from the sheet's, and safety data sheets are the canonical case: SDS documents are frequently published in a different language than the merchant page, and regulation-driven consumers need the language to route the document. An SDS entry without `inLanguage` forces the consumer to fetch and inspect the PDF to learn what language it is in.
**Check:** Fires on any `pagefront:document` entry with `role: "safety_data_sheet"` that lacks `inLanguage`, or whose `inLanguage` is empty or whitespace-only.
**Message:** Safety data sheet at `{path}` declares no `inLanguage`.
**Remediation:** Add the document's BCP 47 language tag as `inLanguage`. If the document is multilingual, declare the primary language.
**Introduced:** v0.8
**Spec reference:** `product.md#documents`

#### PDP-W-027 — Empty accepted answer

**Severity:** warning
**Target:** `$.data.question[*].acceptedAnswer`
**Description:** Product Q&A uses Schema.org's `Question` linked to an `Answer` via `acceptedAnswer`. An `acceptedAnswer` whose `text` is absent, empty, or whitespace-only passes structural validation while carrying no answer: typically an extraction failure or a question published before its answer. A question with an empty accepted answer misleads consumers into treating the pair as answered.
**Check:** Fires on any `question` entry whose `acceptedAnswer` is present but whose `acceptedAnswer.text` is absent, empty, or whitespace-only.
**Message:** Question `{name}` at `{path}` has an `acceptedAnswer` with no text.
The `{name}` placeholder renders the parent question's `name`; the defensive fallback `(unnamed)` is unreachable on Layer-1-valid input (the schema requires `name`).
**Remediation:** Populate `acceptedAnswer.text` with the answer prose, or remove the `acceptedAnswer` (and consider whether an unanswered question belongs in the sheet at all).
**Introduced:** v0.8
**Spec reference:** `product.md#product-qa`

#### PDP-W-028 — Offer price without a tax-inclusion statement

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** An Offer carries `price` (or `priceSpecification` entries) but no entry states `valueAddedTaxIncluded`. The flag is set only from a merchant statement (see "Tax inclusion"), so its absence reports that the merchant's VAT basis was not stated, or that the producer did not carry the statement over. Consumers then read `price` as the displayed consumer price without confirmation of its basis. The rule detects missing disclosure; an Offer whose stated basis is wrong lints clean.
**Check:** An Offer has `price` or a non-empty `priceSpecification` (an object with members, or an array with at least one entry), and no `priceSpecification` entry has a boolean `valueAddedTaxIncluded`. Offers that declare `price` absent in `pagefront:absent` are exempt.
**Message:** Offer at `{path}` states a price but not whether value-added tax is included.
**Remediation:** Add a `UnitPriceSpecification` entry mirroring `price` with `valueAddedTaxIncluded` set to `true` or `false`; on an Offer that already uses `priceSpecification`, set the flag on each entry.
**Introduced:** v0.9
**Spec reference:** `product.md#tax-inclusion`

#### PDP-W-029 — Offer price without a declared region

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** An Offer carries `price` but declares no `areaServed` or `eligibleRegion`. Both the tax basis and the rate that produced the amount depend on the consumer's jurisdiction, so an unregioned price cannot be confirmed as applicable to any given consumer. Multiple region-scoped Offers are the spec's only mechanism for multi-currency and multi-region pricing, so an unregioned Offer sitting among regioned siblings breaks that pattern.
**Check:** An Offer has `price` or a non-empty `priceSpecification`, and neither `areaServed` nor `eligibleRegion` is present. `ineligibleRegion` alone does not satisfy the check: an exclusion does not state which market the price is for. Offers that declare `price` absent in `pagefront:absent` are exempt.
**Message:** Offer at `{path}` states a price but no region it applies to.
**Remediation:** Declare `areaServed` (or `eligibleRegion`) for the market whose displayed price this is. Where the market cannot be determined from the storefront, stating the tax basis via `valueAddedTaxIncluded` is the higher priority; see "Tax inclusion."
**Introduced:** v0.9
**Spec reference:** `product.md#tax-inclusion`

#### PDP-W-030 — Offer or product warranty with no content

**Severity:** warning
**Target:** `$.data.offers[*].warranty` and `$.data['pagefront:manufacturerWarranty']`
**Description:** A `warranty` on an Offer, or a `pagefront:manufacturerWarranty` on a Product, is a `WarrantyPromise` whose content is the stated length (`durationOfWarranty`) and the statement as written (`description`). An entry carrying neither passes structural validation while telling a consumer nothing beyond "a warranty exists": typically an extraction that captured the strip's label and lost its text. A `name` alone ("Warranty") is a label, not content.
**Check:** Fires on any `warranty` entry on an `offers` element, and on the data block's `pagefront:manufacturerWarranty`, that is an object carrying neither `durationOfWarranty` nor a non-empty `description` (see Definitions: *empty or whitespace-only*). Absent entries never fire; the rule is present-but-empty, in the family of PDP-W-022 and PDP-W-027.
**Message:** Warranty at `{path}` states neither a duration nor a description.
**Remediation:** State the warranty as written in `description`, and add `durationOfWarranty` where a finite length is stated. A lifetime warranty carries `description` (and optionally `name`) with no `durationOfWarranty`.
**Introduced:** v0.9
**Spec reference:** `product.md#warranty`

#### PDP-W-031 — Seller reference not locatable

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** An Offer that states no return or shipping terms of its own inherits them from its seller's Commerce Organization Sheet (product-else-seller resolution, "Return policy" in `product.md`). A consumer reaches that sheet through `pagefront:sheetUrl` on the seller reference, or through the seller's `url` and the link that page declares, and never from the `@id` (the linking contract in `organization.md`). A seller reference carrying neither leaves the return and shipping terms unknown to every consumer, even when the seller publishes a sheet. A seller sheet that declares `pagefront:liveState` ("Live state" in `product.md`) is reached the same way, so such a reference leaves the live-state feed unreachable too, and the offer's availability and price stay those of the sheet's generation; the linter reads one Sheet and cannot see what the seller's sheet declares, so the rule fires on the terms condition below and on no other.
**Check:** An Offer's `seller` is an object carrying `@id` and neither `pagefront:sheetUrl` nor `url`, and the Offer carries neither `hasMerchantReturnPolicy` nor `shippingDetails`. One finding per Offer, at the `seller` path.
**Message:** Seller at `{path}` has an `@id` but neither `pagefront:sheetUrl` nor `url`, and the Offer states no return or shipping terms of its own.
**Remediation:** Add `url` or `pagefront:sheetUrl` to the seller reference, or state the terms on the Offer.
**Introduced:** v0.9
**Spec reference:** `organization.md#linking-contract-identity-only`

#### PDP-W-032 — Priced option without a modifier

**Severity:** warning
**Target:** `$.data.offers[*]['pagefront:configuratorPricing']`
**Description:** Covers the options of select dimensions and the `*` key of text dimensions. A missing modifier and a modifier of zero are different facts: the first says the option's price is not stated, the second says the option costs nothing extra. A block that leaves a priced option without a modifier and does not declare `pricing: "partial"` presents a price list with a gap as complete, and a consumer computing a total across the gap would be treating "not stated" as free.
**Check:** Applies to a pricing block whose `configurator` reference resolves and whose `pricing` is absent or `complete`. Fires once for each option of a priced dimension whose option key has no entry in `modifiers[dimension]` (a priced dimension with no `modifiers` entry fires for each of its options), once for each priced text dimension with no `modifiers[dimension]['*']` entry, and once for each priced select dimension that enumerates no `options` (absent, or an empty array), since no modifier can be stated for it. Findings sit at the pricing block, in dimension order.
**Message:** Pricing block at `{path}` {problem}, and `pricing` is not `partial`.
The `{problem}` placeholder carries one of: `states no modifier for option `{option}` of `{dimension}``; `states no `*` modifier for text dimension `{dimension}``; or `cannot state modifiers for `{dimension}`, a priced dimension that enumerates no options`.
**Remediation:** State the modifier, zero included; for a text dimension, state it under the key `"*"`. If the dimension never changes the price, declare `affectsPrice: false` on it. If the price is not known, declare `pricing: "partial"`.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-033 — Priced configurator with no offer pricing it

**Severity:** warning
**Target:** `$.data['pagefront:configurator']`
**Description:** A configurator with priced dimensions says that the buyer's choices change the price, and the Sheet then states no price for any of them. A configurator-only Sheet is valid, and for a producer who can read only the option space it is the honest output; the warning records that the option space is published without its price list.
**Check:** The configurator has at least one priced dimension, no `offers` entry carries a pricing block, and no `offers` entry states a price (the case PDP-W-034 reports; the two rules never fire on the same Sheet). An `offers` entry states a price when it is an `AggregateOffer`, or an `Offer` with `price` or a non-empty `priceSpecification`.
**Message:** Configurator at `{path}` has priced dimensions but no offer prices it.
**Remediation:** Add an offer carrying `pagefront:configuratorPricing` for this configurator. If no option changes the price, declare `affectsPrice: false` on each dimension.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-034 — Offer beside a configurator with no pricing block

**Severity:** warning
**Target:** `$.data.offers[*]`
**Description:** A Sheet carries a configurator and an offer with a price, and nothing links the two. Sitting on the same Product is not a statement: a consumer can only assume the offer's price is the configurator's starting point, and when it is a component price, or the price of some other configuration, the assumption quotes a wrong amount with no rule able to detect it.
**Check:** The data block carries a `pagefront:configurator` with at least one priced dimension, no `offers` entry carries a pricing block, and at least one `offers` entry states a price (as defined in PDP-W-033). Offers that declare `price` absent in `pagefront:absent` state no price. Fires once per Sheet, at the first `offers` entry that states a price. A pricing block whose reference does not resolve is PDP-E-001's finding and silences this rule.
**Message:** Offer price is not linked to the configurator; state which configuration it prices.
**Remediation:** Add `pagefront:configuratorPricing` to the offer: give the configurator an `@id`, reference it, and name the configuration the price is the total of. When only that one total is known, declare `pricing: "partial"`.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-035 — `basePrice` may be a component price

**Severity:** warning
**Target:** `$.data.offers[*]['pagefront:configuratorPricing']`
**Description:** `basePrice` is the total of a complete configuration. On a product assembled from several priced parts, a producer can lift the price of one part into `basePrice`, and the block still validates: every total computed from it is then short by the other parts. Two patterns in the price list suggest it. The check is heuristic and false positives are acceptable.
**Check:** Fires when either condition holds, with amounts compared as numbers. (a) `basePrice` equals the largest modifier of one dimension's `modifiers` entry. (b) `basePrice` is below every non-zero modifier of one dimension's `modifiers` entry that has at least one non-zero modifier. One finding per pricing block.
**Message:** basePrice may be a component price, not a configured total.
**Remediation:** Confirm that `basePrice` is what a buyer pays for the whole of `baseConfiguration`. If it is the price of one part, replace it with the configured total and recompute the modifiers as differences from that total.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-036 — Option value looks like a display label

**Severity:** warning
**Target:** `$.data['pagefront:configurator'].dimensions[*].options[*]`
**Description:** An option's `value` is a stable identifier, and its label goes in `description`. Values are the keys that `modifiers` and `baseConfiguration` are compared against, literally, and that the Sheets of one product in different languages must share. A display label as a value (`Yellow Gold`, `0.5ct`) ties the price list to one language's wording and one edition's formatting. The check is heuristic and false positives are acceptable.
**Check:** The option's `value` is a string that contains whitespace, or contains an uppercase letter, or is a decimal number followed by one or more letters to the end of the string (a unit suffix: `0.5ct`, `120cm`). Options of a sizing dimension (see Definitions) are exempt: a size is written as its system writes it, which PDP-W-037 checks. Non-string values are out of scope. One finding per option.
**Message:** Option value should be a stable identifier; put the label in description.
**Remediation:** Replace the value with a lowercase identifier without spaces (`yellow_gold`, `0.5`) and move the label to `description`. Put a unit in the dimension's `note`. Update the pricing block's keys, `baseConfiguration`, `when` and `exclusions` to the new value.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-037 — Option in a sizing dimension is not a size

**Severity:** warning
**Target:** `$.data['pagefront:configurator'].dimensions[*].options[*]`
**Description:** A dimension's options are the values a product can be ordered in. A sizing kit, a sample or a consultation offered around the order is a service: it MUST NOT appear in `options` and belongs in the dimension's `note` or in `pagefront:madeToOrderTerms.aftermarketServices`. In a sizing dimension such an entry stands out, because it is not written as the declared system writes a size. The same check catches a size that repeats its system's name or carries a label. The check is heuristic and false positives are acceptable.
**Check:** The option belongs to a sizing dimension whose `system` is `UK`, `EU`, `US` or `JP`, its `value` is a string, and the value is not a size in that system. A `UK` size is one letter `A` to `Z`, optionally followed by `½`, with optional whitespace between the two. An `EU`, `US` or `JP` size is a number: digits, optionally followed by a decimal part or by `½`. Any other `system` value is out of scope, as are non-string values. One finding per option.
**Message:** Option does not look like a size in the declared system.
**Remediation:** Remove the entry if it is a service, and describe the service in the dimension's `note` or in `pagefront:madeToOrderTerms.aftermarketServices`. If it is a size, write it as the system writes it, without the system's name.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-038 — Configurator note reads as page copy

**Severity:** warning
**Target:** `$.data['pagefront:configurator'].dimensions[*]`
**Description:** A dimension's `note` is a factual statement for a machine: third person, no address to the reader, no call to action. Page copy pasted into a note addresses a buyer ("Not sure about your size? Just select…") and leaves a consumer to extract the fact. Legal and safety statements are quoted verbatim in their own fields; a configurator note is restated. The check is a heuristic on English wording and false positives are acceptable.
**Check:** The Sheet's `inLanguage` is `en` or begins with `en-` (compared case-insensitively), the dimension carries a string `note`, and the note contains one of the words `you`, `your`, `select`, `order`, `contact` as a whole word, compared case-insensitively. A whole word is delimited on both sides by a character that is not a letter, or by the start or end of the string: `ordered` and `selection` do not match. Sheets in other languages are out of scope. One finding per dimension; `{word}` is the first matching word in the note.
**Message:** Note reads as page copy; state the fact.
**Remediation:** Restate the note as a fact in the third person: what the merchant offers or recommends, with no "you" and no instruction.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#configurator-pricing-and-price-bands`

#### PDP-W-039 — Size advice carried as prose only

**Severity:** warning
**Target:** `$.data['pagefront:sizeRecommendation']`
**Description:** A `pagefront:sizeRecommendation` with a `description` and no `sizeAdjustment`, on a Sheet whose configurator has a sizing dimension, is the state `vocabulary.md` prescribes when the merchant states its advice in another system than the one the product is ordered in. It is correct, and it is a loss: a consumer cannot apply the advice to the buyer's size and can only show the prose. The warning records that loss, so that a merchant who can state the advice in the Sheet's sizing system knows to do so.
**Check:** The data block's `pagefront:sizeRecommendation` carries a non-empty `description` (see Definitions: *empty or whitespace-only*) and no `sizeAdjustment`, and the configurator has at least one sizing dimension. Silent on Sheets with no sizing dimension, where there is no system the advice could have been stated in. `{system}` is the `system` of the first sizing dimension.
**Message:** Size advice at `{path}` could not be stated in the Sheet's sizing system (`{system}`); it is carried as prose only.
**Remediation:** If the merchant states the advice in the sizing dimension's system, add a `sizeAdjustment` in that system. If it does not, no action: do not convert between systems.
**Introduced:** v0.9 (2026-10-01 revision)
**Spec reference:** `product.md#size-guidance-pagefrontsizechart-and-pagefrontsizerecommendation`

#### PDP-W-040 — Offer without `url` among several offers

**Severity:** warning
**Target:** `$.data` (the finding sits at each Offer without `url`)
**Description:** An Offer without `url` is bought on the product's page, the data block's `url`. That default serves a single offer. A sheet carrying several offers usually carries them for different markets or different variants, and those are often bought on different pages, so "Where to buy" has each offer state its own.
**Check:** `$.data.offers` is an array with more than one entry, and an entry is an object that carries no `url`. One finding per such entry. Silent on a single offer, whether or not it carries `url`; the shape of a `url` that is present is PDP-E-021's concern.
**Message:** Offer at `{path}` has no `url`, and the sheet carries several offers.
**Remediation:** Give each offer the URL of the page where it is bought.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0, with "Where to buy" in Product Sheet spec 0.11.0; not the legacy line.
**Spec reference:** `product.md#where-to-buy`

#### PDP-W-041 — Purchase URL off the canonical host

**Severity:** warning
**Target:** `$.data.offers[*]` (the finding sits at the Offer's `url` or `checkoutPageURLTemplate`)
**Description:** A purchase URL is an Offer's `url`, or its `checkoutPageURLTemplate` expanded with `quantity` set to 1 ("Purchase host" under "Where to buy"). A consumer hands the shopper to it, and a purchase URL off the canonical host sends the shopper's purchase to another host, whether the sheet was compromised, injected through a plugin or copied from injected structured data. The Product Sheet spec lets a seller declare the hosts its checkout uses in `pagefront:checkoutHosts` on its organization sheet, and the consumer rule there, which shows the shopper the destination host and asks for confirmation before any off-host hand-off, is the enforcement. The linter cannot see the seller's list: it reads the product sheet alone and never fetches, as ORG-W-007 states for its own hint, so a declared host still warns here.
**Check:** Fires once for an Offer's `url` when its *host* differs from the *canonical host* (see Definitions), and once for the Offer's `checkoutPageURLTemplate` when the template is a valid one (PDP-E-019 is silent on it) and the host of its expansion with `quantity` set to 1 differs from the canonical host. A `url` with no host is PDP-E-021's concern and a template with no absolute `https` expansion is PDP-E-019's; this rule stays silent on both. Silent on an Offer with neither field.
**Message:** Purchase URL at `{path}` is on host `{purchaseHost}`; the canonical page is on `{host}`.
The `{host}` placeholder renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Move the purchase to the canonical host, or declare the host in `pagefront:checkoutHosts` on the seller's organization sheet.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0, with "Purchase host" in Product Sheet spec 0.12.0; not the legacy line.
**Fixtures:** `fires-url` (an off-host `url`), `fires-template` (an off-host template expansion), `fires-subdomain` (a `url` on a subdomain of the canonical host), `clean` (both on the canonical host), `clean-no-url` (an Offer with neither field); all declare release 0.6.0 and run against the test manifest.
**Spec reference:** `product.md#where-to-buy`

#### PDP-W-042 — Inline reviews on a product sheet (reserved)

**Severity:** warning
**Target:** `$.data.review`
**Description:** Reserved and awaiting implementation. Inline `review[]` on a Product Sheet stays schema-valid and is discouraged ("The product side" in `review.md`): the entries lack the policy statement a Commerce Review Sheet carries, the four declarations double per-review size, and a product sheet is the publisher's statement about the product, which a review is not. The reviews belong in the review sheet the product's `subjectOf` points at. The number is reserved so that the check keeps the ID the spec names when it is implemented.
**Check:** None. The rule has no implementation yet.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with the Review Sheet spec draft 0.1.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `review.md#the-product-side`

#### PDP-W-043 — Review sheet hint off the canonical host (reserved)

**Severity:** warning
**Target:** `$.data.subjectOf` (the Check would walk the entries)
**Description:** Reserved and awaiting implementation. A `subjectOf` entry's `pagefront:sheetUrl` names the product's review sheet, whose `@id` host and sheet URL host equal the subject sheet's canonical host ("Discovery" in `review.md`), as a collection reference's hint does (COL-E-005, ORG-W-007). The number is reserved so that the check keeps the ID the spec names when it is implemented, together with ORG-W-009 on the organization side.
**Check:** None. The rule has no implementation yet.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with the Review Sheet spec draft 0.1.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `review.md#discovery`

#### PDP-W-044 — Aggregate count exceeds the review sheet's (reserved)

**Severity:** warning
**Target:** `$.data.aggregateRating`
**Description:** Reserved and awaiting implementation. A Product Sheet's `aggregateRating.ratingCount` is computed over the review sheet's `product`-subject reviews ("Scoping the aggregate" in `review.md`), while the review sheet's `numberOfItems` counts every review it carries, so a `ratingCount` at or below `numberOfItems` is legitimate and one above it counts ratings the review sheet does not show. Checking it needs both sheets, and this catalogue judges one sheet at a time; the number is reserved so that a two-sheet check, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires when `ratingCount` exceeds the review sheet's `numberOfItems` for the same subject.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with the Review Sheet spec 0.1.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `review.md#the-organization-review-sheet`

#### PDP-W-045 — Suggested answer without an author

**Severity:** warning
**Target:** `$.data.question[*].suggestedAnswer[*]`
**Description:** `acceptedAnswer` is publisher-authored by rule ("Provenance" under "Product Q&A"); `suggestedAnswer` is the slot for answers the publisher displays but did not write. A `suggestedAnswer` without `author` cannot be told apart from a publisher answer placed in the wrong slot, and a consumer has no way to weigh it. Typically an extraction that captured the answer text and dropped the contributor's name.
**Check:** Fires on any `suggestedAnswer` entry that lacks `author`, or whose `author` is an empty or whitespace-only string, or an object with neither a non-empty `name` nor a non-empty `@id`.
**Message:** Suggested answer at `{path}` names no author.
**Remediation:** Add `author` naming the contributor as shown on the page. If the answer is in fact the publisher's, move it to `acceptedAnswer`. If the contributor cannot be recovered, drop the entry.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 adds "Provenance" under "Product Q&A"; never to the legacy line.
**Fixtures:** `fires` (no `author`), `fires-empty-author` (a whitespace-only `author`), `clean` (a `Person` with a `name`)
**Spec reference:** `product.md#provenance`

#### PDP-W-046 — Question with no answer

**Severity:** warning
**Target:** `$.data.question[*]`
**Description:** A `Question` carrying neither `acceptedAnswer` nor a non-empty `suggestedAnswer` array is a question nobody has answered. It tells a consumer only that the question was asked, which is no information about the product. Present-but-empty, in the family of PDP-W-022, PDP-W-027 and PDP-W-030.
**Check:** Fires on any `question` entry with no `acceptedAnswer` and with `suggestedAnswer` absent or an empty array. Does not fire where `acceptedAnswer` is present but empty; PDP-W-027 covers that.
**Message:** Question `{name}` at `{path}` has no answer.
The `{name}` placeholder renders the question's `name`; the defensive fallback `(unnamed)` is unreachable on Layer-1-valid input (the schema requires `name`).
**Remediation:** Add the answer, or remove the question.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 makes `acceptedAnswer` optional on a `Question`; never to the legacy line.
**Fixtures:** `fires` (neither answer), `fires-empty-array` (an empty `suggestedAnswer`), `clean` (one question with `acceptedAnswer`, one with `suggestedAnswer` alone), `clean-empty-accepted` (an empty `acceptedAnswer`, PDP-W-027's)
**Spec reference:** `product.md#product-qa`

#### PDP-W-047 — Answer contradicts a named feature

**Severity:** warning
**Target:** `$.data.question[*].acceptedAnswer`
**Description:** The structured field is authoritative and the answer is commentary ("Q&A and the structured fields" under "Product Q&A"). Where the two state different numbers for the same measure, a consumer reading only the Q&A is misled. The general case is undetectable; this rule covers the narrow case where the mismatch is numeric and the measure is named.
**Check:** For each `acceptedAnswer`, collect every `pagefront:featureGroup` row and every `additionalProperty` entry whose `name`, case-folded, appears as a substring of the parent `Question`'s `name`, case-folded. For each such row with a numeric `value` (a number, or a string that parses as one) and a `unitCode` or `unitText`, take the unit's spellings: the row's `unitText`, and the labels and names the catalogue's unit table gives for the `unitCode` (`MTR`: `m`, `metre`, `metres`, `meter`, `meters`; `CMT`: `cm` and the centimetre spellings; and so on for the UN/CEFACT codes the product spec recommends and the registry uses). Fire if `acceptedAnswer.text` contains a number followed, with or without a space, by one of those spellings as a whole word, case-folded, and no number so matched equals the row's `value`. A number followed by another unit's spelling is not matched: `10 ATM` beside a `100` `MTR` rating does not fire. One finding per question, on the first mismatching row in sheet order; a row with a non-numeric `value` or no unit is skipped.
**Message:** Answer to `{name}` at `{path}` states `{stated}` where the sheet's `{feature}` is `{value} {unit}`.
**Remediation:** Correct whichever is wrong on the page, then re-emit. If the answer is right and the feature is stale, fix the feature; the structured field is what consumers compare on.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 adds "Q&A and the structured fields" under "Product Q&A"; never to the legacy line.
**Fixtures:** `fires` (`50 metres` against a `100` `MTR` rating), `clean` (`100 metres (10 ATM)`), `clean-other-unit` (`10 ATM` alone against the same rating)
**Spec reference:** `product.md#qa-and-the-structured-fields`

#### PDP-W-048 — Inline prefix without the context document

**Severity:** warning
**Target:** `$.data` (the finding sits at `@context`)
**Description:** The inline prefix object resolves the `pagefront:` compact IRIs and nothing else. The properties inside pagefront objects (`colorGrade` in a `pagefront:Gemstone`, `purity` in a `pagefront:Material`, `productionLeadTime` in `pagefront:MadeToOrderTerms`) are bare names, which a JSON-LD processor expands under the active default vocabulary, Schema.org's, unless the vocabulary's context document, which maps them, is loaded ("How to use this vocabulary" in `vocabulary.md`). The recommended form carries both entries, the inline prefix every shipped tool recognises and the context document: a sheet with both is clean, and a sheet with the prefix alone leaves it to the consumer to know about the document. The inline form stays valid, so this is a warning.
**Check:** Any property name, or any `@type` value, anywhere in `data` begins with `pagefront:`, and `data.@context` is an array containing the object `{"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}` and not containing the string `"https://themachineweb.org/pagefront/vocabulary/context.jsonld"`. Fires once per Sheet, at `@context`. Silent when the block uses no `pagefront:` term, and when `@context` carries neither form (PDP-E-003 reports that).
**Message:** `@context` at `{path}` declares the `pagefront` prefix inline and does not reference the context document, so the properties inside pagefront objects expand under Schema.org unless the context document is loaded.
**Remediation:** Add the context document beside the prefix: `"@context": ["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, from which the context document is the recommended `@context` entry; never to the legacy line.
**Fixtures:** `fires` (the inline prefix alone), `clean` (the recommended form, the inline prefix and the context document), `clean-document-only` (the context document alone), `clean-earlier-release` (the inline prefix on a sheet declaring release 0.6.0, where the rule is gated off); the 0.7.0 fixtures run against the test manifest.
**Spec reference:** `vocabulary.md#how-to-use-this-vocabulary`

#### PDP-E-023 — Property both present and declared absent

**Severity:** error
**Target:** `$.data`, `$.data.hasVariant[*]` and `$.data.offers[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** A node declares in `pagefront:absent` which of its properties are deliberately absent and why ("Declared absence" in `vocabulary.md`). An entry naming a property the same node carries with a value states two things at once, that the fact is stated and that it is absent, and a consumer cannot tell which the publisher means. The node MUST NOT both carry a property and declare it absent.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` the node carries with a value that is not *empty or whitespace-only* (see Definitions). One finding per such entry, at the entry's path.
**Message:** `{property}` at `{path}` is declared absent and the node carries it.
**Remediation:** Remove the entry, or remove the value: the node states the fact or declares its absence, never both.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose sheet specs admit `pagefront:absent`; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`
**Note:** The rule compares an entry with the properties of its own node. A `pagefront:absent` entry for a fact the same node carries as a `PropertyValue` row (`additionalProperty`, `pagefront:featureGroup`), a stated "no" with `value: 0` or `value: false` included, is a producer error ("Declared absence" in `product.md`) that no rule catches; it is a candidate for a later rule. A value on another node is no conflict, since declarations are node-scoped.

#### PDP-E-024 — Absence on request without a route

**Severity:** error
**Target:** `$.data`, `$.data.hasVariant[*]` and `$.data.offers[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** An entry whose reason is `onRequest` says the fact exists, is not published and is obtainable through a route ("Declared absence" in `vocabulary.md`); the route is its `method` and its `contact`, both required by the spec and the schema. Without them a consumer is told to ask and not where, which is what the retired PDP-W-015 reported for a price on request. This rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is `onRequest` and whose `method` is absent or not a non-empty string, or whose `contact` is not an object carrying at least one of `url`, `email` and `telephone` as a non-empty string. One finding per such entry.
**Message:** `{property}` at `{path}` is on request but the entry gives no {missing}.
**Remediation:** Give the entry its `method` and its `contact` (`url`, `email` or `telephone`), or change the reason to the one that holds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires-no-method`, `fires-no-contact`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### PDP-E-025 — Absence reason outside the enum

**Severity:** error
**Target:** `$.data`, `$.data.hasVariant[*]` and `$.data.offers[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** The `reason` of a `pagefront:absent` entry is the closed enum "Absence reasons" in `vocabulary.md`: `none`, `notApplicable`, `undisclosed`, `onRequest`, `varies` (since release 0.9.0), each with a consumer rule of its own. Any other value tells a consumer nothing it can act on. The schema rejects such a reason, and the schemas of releases 0.7.0 and 0.8.0 reject `varies` as well; this rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is absent, not a string, or not one of the five values. One finding per such entry.
**Message:** `{property}` at `{path}` has reason {reason}, which is not `none`, `notApplicable`, `undisclosed`, `onRequest` or `varies`.
**Remediation:** Use one of the five reasons.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### PDP-E-026 — Offer without `itemCondition`

**Severity:** error
**Target:** `$.data.offers[*]` (the finding sits at the Offer)
**Description:** From release 0.7.0 every `Offer` states the condition of the item it sells ("Offers" in `product.md`): a page silent on condition is selling new, and the producer emits `https://schema.org/NewCondition`; `UsedCondition`, `RefurbishedCondition` and `DamagedCondition` are emitted only where the page states them. A price-on-request offer and an unavailable offer without a price carry it like any other. An `AggregateOffer` is outside the rule.
**Check:** Fires on each entry of `offers` whose `@type` is `Offer` and that carries no `itemCondition`, or one that is empty or whitespace-only. A value outside the four condition URIs is the schema's concern (Layer 1).
**Message:** Offer at `{path}` carries no `itemCondition`.
**Remediation:** State the condition the page shows; where the page shows none, the item is new: emit `https://schema.org/NewCondition`.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 requires the field; never to the legacy line.
**Fixtures:** `fires` (an Offer without the field), `fires-blank` (an empty string), `clean` (every Offer states it), `clean-aggregate` (an `AggregateOffer` without it), `clean-earlier-release` (release 0.6.0, where the field is recommended).
**Spec reference:** `product.md#offers`

#### PDP-E-027 — Experience level outside the enum

**Severity:** error
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at the entry)
**Description:** `experienceLevel` states what the product assumes the user can already do, from a closed enum of three values. Another value, a synonym such as `expert` or a translated one, names no level a consumer can match. The values are identifiers, the same in every language sheet.
**Check:** For each `pagefront:suitability` object on the data block or on a variant entry, each entry of `experienceLevel` that is not the string `beginner`, `intermediate` or `advanced`; a value carried outside an array is read as one entry. One finding per entry. The schema rejects such a sheet at Layer 1; the rule reports it to callers that lint without validating.
**Message:** Experience level {value} at `{path}` is not `beginner`, `intermediate` or `advanced`.
**Remediation:** Use one of the three values where the merchant's wording settles it, or leave the field out.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires` (`expert`), `fires-variant` (the value on a variant's own object), `clean`, `clean-earlier-release` (release 0.7.0, where the rule is gated off).
**Spec reference:** `product.md#who-its-for`

#### PDP-E-028 — Engagement level outside the enum

**Severity:** error
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at the entry)
**Description:** `engagementLevel` states how the product expects to be used, from a closed enum of three values. Another value, `pro` or a skill level, names no engagement a consumer can match.
**Check:** For each `pagefront:suitability` object on the data block or on a variant entry, each entry of `engagementLevel` that is not the string `casual`, `enthusiast` or `professional`; a value carried outside an array is read as one entry. One finding per entry. The schema rejects such a sheet at Layer 1, as for PDP-E-027.
**Message:** Engagement level {value} at `{path}` is not `casual`, `enthusiast` or `professional`.
**Remediation:** Use one of the three values where the merchant's wording settles it, or leave the field out.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires` (`pro`), `clean`.
**Spec reference:** `product.md#who-its-for`

#### PDP-E-029 — Suitability object without a field

**Severity:** error
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at the object)
**Description:** At least one of the five fields is present on a `pagefront:Suitability` object. An object carrying none states nothing; a merchant that says nothing about whom the product is for has no object.
**Check:** Fires on each `pagefront:suitability` object, on the data block or on a variant entry, that carries none of `experienceLevel`, `engagementLevel`, `intendedUse`, `benefit` and `audienceType`. An empty array counts as absent. The schema rejects such a sheet at Layer 1, as for PDP-E-027.
**Message:** `pagefront:suitability` at `{path}` carries none of `experienceLevel`, `engagementLevel`, `intendedUse`, `benefit` and `audienceType`.
**Remediation:** State what the merchant says about whom the product is for, or remove the object.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires` (`@type` alone), `fires-empty-array` (`intendedUse` as an empty array), `clean` (`audienceType` alone).
**Spec reference:** `product.md#who-its-for`

#### PDP-W-049 — Declared absence of a property the node does not define

**Severity:** warning
**Target:** `$.data`, `$.data.hasVariant[*]` and `$.data.offers[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** Declarations are node-scoped: an entry names a property of the node it sits on, as the sheet spec defines that node, never of a parent, child or sibling node ("Declared absence" in `vocabulary.md`). An entry naming a property the spec does not define for the node, `price` on a Product, a misspelt term, or a property of another node, declares nothing a consumer looks for there.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` is not a string or is not among the properties the sheet spec defines for that node: the `properties` of the data block, the variant entry and the Offer or AggregateOffer in the Product Sheet schema of release 0.7.0 (spec 0.13.0). One finding per such entry.
**Message:** `{property}` at `{path}` is not a property the spec defines for {node}.
**Remediation:** Name the property as the node uses it, and put the entry on the node the property belongs to.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### PDP-W-050 — Silence on an answerable property

**Severity:** warning
**Target:** `$.data`, `$.data.hasVariant[*]` and `$.data.offers[*]` (the finding sits at the node)
**Description:** The answerable properties of a Product Sheet are the ones a shopper asks about, where silence costs a consumer most ("Declared absence" in `product.md`). A node that neither carries such a property nor declares it absent is silent on it: the publisher said nothing, which is conformant and is what this rule reports, so that a producer either states the fact or declares why it is missing. `price` is outside this rule: PDP-W-016 reports its silence.
**Check:** On each `Offer`, an `AggregateOffer` excepted since the Product Sheet spec defines none of these properties on it: `pagefront:estimatedDelivery`; `warranty`, unless the data block carries `pagefront:manufacturerWarranty`; `hasMerchantReturnPolicy` and `shippingDetails`, only where the Offer's `seller` carries no `pagefront:sheetUrl` (otherwise the seller sheet may answer, and the linter cannot see it). On the data block: materials (`material` or `pagefront:materialComposition`); `pagefront:careInstructions`; an identifier (`gtin`, `gtin13` or `mpn`); `countryOfOrigin`; `pagefront:madeToOrderTerms`, where an Offer's `availability` is `MadeToOrder`. On each `hasVariant` entry: an identifier (`gtin`, `gtin13` or `mpn`). A property or group is answered when the node carries one of its names with a value that is not *empty or whitespace-only*, or declares one of them absent in `pagefront:absent`, whatever the reason. One finding per node per unanswered property or group, naming it.
**Message:** {node} at `{path}` is silent on `{property}`: no value and no declaration.
**Remediation:** State the fact, or declare its absence in `pagefront:absent` with the reason that holds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (a Product and an Offer silent on several), `fires-variant` (an identifier missing on a variant entry), `clean` (every property carried or declared), `clean-seller-sheet` (returns and shipping left to a seller reference carrying `pagefront:sheetUrl`), `clean-aggregate` (an `AggregateOffer` carrying none of the four).
**Spec reference:** `product.md#declared-absence`

#### PDP-W-051 — Pack quantity on a ProductGroup

**Severity:** warning
**Target:** `$.data`
**Description:** `pagefront:packQuantity` is a property of the sellable unit ("Pack quantity" in `product.md`): on a `ProductGroup` it belongs on each `hasVariant` entry, or on the variant's own sheet, since the variants of one group may come in different packs.
**Check:** Fires when the data block's `@type` is `ProductGroup` and the data block carries `pagefront:packQuantity`. Silent on a `Product` or a subtype, and on the `hasVariant` entries.
**Message:** `pagefront:packQuantity` at `{path}` sits on a ProductGroup; the pack is a property of the sellable unit.
**Remediation:** Move the value to each `hasVariant` entry, or to the variant's own sheet, and remove it from the group.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 admits the term; never to the legacy line.
**Fixtures:** `fires` (a ProductGroup carrying it), `clean` (the pack on each variant entry).
**Spec reference:** `product.md#pack-quantity`

#### PDP-W-052 — Adult content on a product for children

**Severity:** warning
**Target:** `$.data`
**Description:** `pagefront:adultContent` set to `true` beside an `audience` whose `suggestedMaxAge` is under 18 is a contradiction worth a review ("Adult content" in `product.md`): the flag says the product is for adults, the age recommendation says it is for children. One of the two statements is wrong, or the flag was derived from something other than a merchant statement.
**Check:** Fires when the data block's `pagefront:adultContent` is `true` and `audience` is an object, or an array containing an object, whose `suggestedMaxAge` is a number less than 18. Silent when the flag is absent or `false`, when `audience` is absent, or when `suggestedMaxAge` is absent or 18 or more.
**Message:** `pagefront:adultContent` is `true` at `{path}` while `audience.suggestedMaxAge` is `{maxAge}`.
**Remediation:** Review the two statements: remove the flag unless the page or the platform's model states adult content, or correct the audience.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Product Sheet spec 0.13.0 admits the term; never to the legacy line.
**Fixtures:** `fires` (`true` with `suggestedMaxAge` 12), `clean` (`true` with an adult audience), `clean-no-flag` (a children's product without the flag).
**Spec reference:** `product.md#adult-content`

#### PDP-W-053 — Blank or long suitability text

**Severity:** warning
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at the entry)
**Description:** `intendedUse`, `benefit` and `audienceType` hold short text: an activity, an outcome, a named audience. A blank entry states nothing, and a long one is a sentence of marketing copy where a consumer matches a name.
**Check:** For each `pagefront:suitability` object on the data block or on a variant entry, each string entry of `intendedUse`, `benefit` or `audienceType` that is empty or whitespace-only, or longer than 80 characters, counted as Unicode code points. One finding per entry. An entry of exactly 80 characters is clean. `{problem}` renders `is empty or whitespace-only`, or `is <n> characters long, over 80`.
**Message:** `{field}` entry at `{path}` {problem}.
**Remediation:** Name the activity, the outcome or the audience in a few words as the page does, or remove the entry; a sentence belongs in `description` or `pagefront:productHighlights`.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires-blank` (a whitespace-only `intendedUse` entry), `fires-long` (a `benefit` entry of 81 characters), `clean` (an entry of 80).
**Spec reference:** `product.md#who-its-for`

#### PDP-W-054 — Engagement range with a gap

**Severity:** warning
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at `engagementLevel`)
**Description:** A page stating a range yields every value in it, so an array carrying the two ends without the middle is a range misread, or two claims of which one is the producer's.
**Check:** Fires when `engagementLevel` is an array carrying `casual` and `professional` and not `enthusiast`.
**Message:** `engagementLevel` at `{path}` carries `casual` and `professional` without `enthusiast`.
**Remediation:** Read the page again: a range from casual to professional use includes `enthusiast`; where the page claims one end alone, remove the other.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires`, `clean` (all three values).
**Spec reference:** `product.md#who-its-for`

#### PDP-W-055 — Suitability beside a superseded registry row

**Severity:** warning
**Target:** `$.data` and `$.data.hasVariant[*]` (the finding sits at the row)
**Description:** The Property Registry entries `intended_use` and `benefit` are deprecated from registry version 0.2.0 and superseded by `pagefront:suitability`. A sheet carrying the object and one of the rows states one thing in two places, which can drift apart. A sheet carrying the rows without the object stays conformant and draws no finding.
**Check:** When a `pagefront:suitability` object is present on the data block or on a variant entry: each entry of `additionalProperty`, and each `feature` row of a `pagefront:featureGroup`, on the data block or on a variant entry, whose `propertyID` is `intended_use` or `benefit`. One finding per row. `{field}` renders `intendedUse` or `benefit`.
**Message:** The row at `{path}` carries `propertyID` `{propertyID}` beside `pagefront:suitability`, which supersedes it.
**Remediation:** Move the row's value to `{field}` in `pagefront:suitability` and remove the row.
**Introduced:** release 0.8.0
**Applies from:** release 0.8.0, whose Product Sheet spec 0.14.0 admits `pagefront:suitability`; never to the legacy line.
**Fixtures:** `fires` (an `additionalProperty` row), `fires-feature-group` (a feature-group row), `clean`, `clean-rows-alone` (the rows without the object).
**Spec reference:** `product.md#who-its-for`

#### PDP-W-056 — Open band with no parameters named

**Severity:** warning
**Target:** `$.data.offers[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** An `AggregateOffer` whose `highPrice` is declared absent with reason `varies` says that the price depends on something the sheet does not carry ("From prices" in `product.md`). What it depends on is what a consumer needs to explain the floor or to ask the right question, and `note` is where the entry says it.
**Check:** For each `AggregateOffer`, each entry of `pagefront:absent` whose `property` is `highPrice`, whose `reason` is `varies` and whose `note` is *empty or whitespace-only* (see Definitions). One finding per such entry.
**Message:** `highPrice` at `{path}` is declared `varies` with no `note` naming what the price depends on.
**Remediation:** Name the parameters in `note`, in plain words, as the page does ("Depends on width, height and wood").
**Introduced:** release 0.9.0
**Applies from:** release 0.9.0, whose Product Sheet spec 0.15.0 admits an open band; never to the legacy line.
**Fixtures:** `fires` (no `note`), `fires-blank` (a whitespace-only `note`), `clean` (a `note`), `clean-on-request` (reason `onRequest`, no `note`).
**Spec reference:** `product.md#from-prices`

#### PDP-I-001 — Property outside Pagefront's modeled set

**Severity:** info
**Target:** `$.data.*`
**Description:** The Sheet uses a Schema.org property that Pagefront does not explicitly model. The property is valid Schema.org and consumers will parse it correctly. Pagefront tracks these uses for vocabulary-evolution signal: properties that appear frequently in real Sheets are candidates for explicit modeling in future versions.
**Check:** A property on the data block does not appear among the properties defined in the Pagefront JSON Schema targeted by *this catalogue version* (currently Product Sheet spec 0.10.0, `product.json`), including the `pagefront:` extension properties it defines, regardless of the release or format version the Sheet declares. Unknown means: not present in that schema. The current catalogue's schema is used whatever the Sheet declares because the linter's operating premise is the current catalogue applied to version-drifted input; the shipped implementation does the same.
**Message:** Property `{property}` at `{path}` is valid Schema.org but is not explicitly modeled by Pagefront.
**Remediation:** No action required. This finding is informational. If you find yourself using a Schema.org property frequently and would value formal Pagefront modeling for it, consider opening a spec proposal.
**Introduced:** v0.6
**Spec reference:** `product.md#data--schemaorg-json-ld`

## Commerce Organization Sheet rules

The organization-sheet catalogue, applying to Commerce Organization Sheets ([`organization.md`](organization.md)) only, per the sheet-type dispatch described at the top of this document. Layer 1 for this sheet type is the published organization JSON Schema the sheet names (`../schemas/organization/`); these rules assume a schema-valid sheet. The warning rules implement organization.md's role-scoped-content guidance ("each declared role SHOULD have its corresponding content present … and content SHOULD NOT appear without its role declared": ORG-W-001–004, and ORG-W-006 for the brand-owner-only authorized-resellers statement), a shape check on the registration machine keys (ORG-W-005), the host rule of the catalogue entry point (ORG-W-007), the role and shape rule of the checkout hosts (ORG-W-008), and the structure-first rule of store Q&A (ORG-W-010). Per the registration-identity rules in organization.md, **no rule in this catalogue warns on absent registration identifiers** (`leiCode`, `iso6523Code`, `identifier`, `sameAs`): absence is jurisdiction-dependent and carries no quality signal. Three further error rules, ORG-E-002, ORG-E-003 and ORG-E-004, check the envelope's version fields and are the counterparts of PDP-E-016, PDP-E-002 and PDP-E-018. Two more, ORG-E-005 and ORG-E-006, check the two feed URLs of `pagefront:liveState`: on the sheet's host, and absolute `https`. ORG-W-011 is the counterpart of PDP-W-048: the inline prefix without the context document. ORG-E-007, ORG-E-008, ORG-E-009, ORG-W-012 and ORG-W-013 are the declared-absence rules ("Declared absence" in organization.md), counterparts of PDP-E-023 to PDP-E-025, PDP-W-049 and PDP-W-050. ORG-W-014 checks the host of a Catalog Feed entry; ORG-E-010 is reserved for a linter that reads the Feed an entry names, and ORG-W-015 for one that reads `robots.txt`.

#### ORG-E-001 — `pagefront:` term without the vocabulary prefix in `@context`

**Severity:** error
**Target:** `$.data`
**Description:** The organization-sheet counterpart of PDP-E-003, with the same rationale: a `pagefront:` term resolves to the Pagefront vocabulary only when the `pagefront` prefix is in the active JSON-LD context, which either form of `@context` in [`vocabulary.md#how-to-use-this-vocabulary`](vocabulary.md#how-to-use-this-vocabulary) provides, the context document or the inline prefix object. Every organization sheet carries `pagefront:commerceRole`, so every organization sheet needs one of the two, and the bare `"https://schema.org"` string is never sufficient for this sheet type ([`organization.md#required-core-fields`](organization.md#required-core-fields)). The schema enforces the requirement (Organization Sheet schema head after 0.7.0, the array form with one of the two entries); this rule carries it for the earlier schemas. ORG-W-011 covers the inline prefix without the context document.
**Check:** Any property name, or any `@type` value, anywhere in `data` begins with `pagefront:`, and `data.@context` is not an array containing either the object `{"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}` or the string `"https://themachineweb.org/pagefront/vocabulary/context.jsonld"`. Fires once per Sheet, naming the first such term in document order.
**Message:** The Sheet uses `{term}` but `@context` at `{path}` does not resolve the `pagefront` namespace, so the term does not resolve to the Pagefront vocabulary.
**Remediation:** Use the recommended form, `"@context": ["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`: the inline prefix and the context document; the inline prefix alone is the accepted minimum.
**Introduced:** v0.9 (2026-09-08 revision)
**Fixtures:** `fires` (the bare string), `clean` (the inline prefix alone), `clean-context-url` (the context document alone).
**Spec reference:** `vocabulary.md#how-to-use-this-vocabulary`

#### ORG-E-002 — Sheet carries both format_version and release

**Severity:** error
**Target:** `$`
**Description:** The organization-sheet counterpart of PDP-E-016, with the same rationale: a Sheet carries `release` on the release line or `format_version` on the legacy draft line, and never both. The release-line schema rejects `format_version` at Layer 1; this rule reports the condition for callers that lint without validating.
**Check:** The envelope carries both `format_version` and `release`, whatever their values.
**Message:** Sheet carries both `format_version` and `release`; a sheet declares one.
**Remediation:** Keep `release` and remove `format_version`. A sheet on the legacy draft line keeps `format_version` alone and its legacy `$schema`.
**Introduced:** release 0.3.0
**Spec reference:** `organization.md#the-envelope`

#### ORG-E-003 — Release / schema mismatch

**Severity:** error
**Target:** `$` (the Sheet; the finding sits at the envelope field it reads)
**Description:** The organization-sheet counterpart of PDP-E-002, with the same rationale: the release manifest maps the declared `release` to exactly one Organization Sheet spec version, and `$schema` must name it. An Organization Sheet declaring release 0.3.0 points `$schema` at `organization/v0.3.0.json`; pointing it at the Product Sheet spec's number, `v0.9.0.json`, is the likely slip, since the two sheet specs version independently.
**Check:** As PDP-E-002, with the Organization Sheet schema the release manifest gives (`…/organization/v0.4.0.json` for release `0.4.0`, `…/organization/v0.3.0.json` for release `0.3.0`). Silent whenever `$schema` is absent. On the release line, fires when `$schema` is not that schema's URL, at `$['release']`. On the legacy line, fires when the schema version segment differs from `format_version`, at `$['format_version']`. Silent when the declared `release` is not in the release manifest (ORG-E-004 reports that) and when the Sheet carries both fields (ORG-E-002 reports that).
**Message:** {declared} but {found}.
The placeholders carry the same texts as in PDP-E-002, with `Organization Sheet spec` in place of `Product Sheet spec`.
**Remediation:** Point `$schema` at the sheet-spec version the declared release bundles (see releases.md), or declare the release that bundles the schema the sheet was written against. On a legacy sheet, align `format_version` and the `$schema` version.
**Introduced:** release 0.3.0
**Spec reference:** `organization.md#the-envelope`

#### ORG-E-004 — Unknown release

**Severity:** error
**Target:** `$` (the finding sits at `$['release']`)
**Description:** The organization-sheet counterpart of PDP-E-018, with the same rationale: a `release` the release manifest does not list selects no schema and no rules.
**Check:** The envelope's `release` is a string and equals no release in the release manifest.
**Message:** `release` at `{path}` is `{release}`, which is not a release this catalogue knows ({known}).
**Remediation:** Declare a published commerce release (see releases.md). If the release is newer than this linter, update the linter.
**Introduced:** release 0.4.0
**Applies from:** every declared release, as PDP-E-018.
**Spec reference:** `organization.md#the-envelope`

#### ORG-E-005 — Live-state feed URL off the sheet's host

**Severity:** error
**Target:** `$.data` (the finding sits at `pagefront:liveState`'s `availabilityFeed` or `pricingFeed`)
**Description:** `pagefront:liveState` declares where the seller publishes current availability and price for its offers, as the feed URLs `availabilityFeed` and `pricingFeed` of a `pagefront:LiveState` object ("Seller block" in `organization.md`). The feed is the seller's own statement, so the spec requires each feed's host to equal the sheet's host: a consumer that follows `Offer.seller` to this sheet, on the product sheet's canonical host, reads live values from that host and nowhere else. A feed on another host is one the spec forbids a consumer to read, so the declaration leads nowhere and the sheet's values stand.
**Check:** Fires once per field present, `availabilityFeed` and `pricingFeed`, whose value is a *full absolute URL* with a *host* (see Definitions) that differs from the *canonical host*. A value with no host, or that is not a string, is ORG-E-006's and does not fire here. Silent when `pagefront:liveState` is absent, and on a field it does not carry.
**Message:** Live-state feed URL at `{path}` is on host `{feedHost}`; the canonical page is on `{host}`.
The `{host}` placeholder renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Publish the feed on the storefront host, the host of this sheet's canonical page, and declare that address.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Organization Sheet spec 0.7.0 admits `pagefront:liveState`; not the legacy line.
**Fixtures:** `fires` (both URLs on another host), `fires-one` (`pricingFeed` on another host, `availabilityFeed` on the canonical host), `clean`; all declare release 0.7.0 and run against the test manifest.
**Spec reference:** `organization.md#seller-block-seller`

#### ORG-E-006 — Live-state feed URL is not an absolute `https` URL

**Severity:** error
**Target:** `$.data` (the finding sits at `pagefront:liveState`'s `availabilityFeed` or `pricingFeed`)
**Description:** Each feed URL of `pagefront:liveState` is an address a consumer requests with GET ("Seller block" in `organization.md`), so it has to stand on its own and be fetched over a channel the consumer can trust for a value it will act on: a relative path, a bare token or a fragment names no feed, and an `http` address exposes current prices and stock to tampering on the way. The spec asks for the absolute URL of the feed; this rule holds it to `https`.
**Check:** Fires once per field present, `availabilityFeed` and `pricingFeed`, whose value is not a string, or is not a *full absolute URL* (see Definitions) with the scheme `https`, compared case-insensitively. Silent when `pagefront:liveState` is absent, and on a field it does not carry (the schema asks for at least one of the two). A value that passes here and is on another host is ORG-E-005's.
**Message:** Live-state feed URL at `{path}` is `{url}`, which is not an absolute `https` URL.
The `{url}` placeholder renders the value as JSON.
**Remediation:** Give each feed its absolute `https` address on the storefront host.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Organization Sheet spec 0.7.0 admits `pagefront:liveState`; not the legacy line.
**Fixtures:** `fires-http` (both URLs with the scheme `http`), `fires-relative` (a relative path and a value that is not a string), `clean` (`availabilityFeed` alone, `https`); all declare release 0.7.0 and run against the test manifest.
**Spec reference:** `organization.md#seller-block-seller`

#### ORG-W-001 — brand_owner declared without a brand node

**Severity:** warning
**Target:** `$.data`
**Description:** A sheet declaring the `brand_owner` role promises the `Brand` node, whose `@id` is the identity Product Sheets resolve via `Product.brand`; a brand-owner sheet without one cannot be dereferenced from the product side. A declared role with no backing content usually means the emission pipeline dropped the node or the role array was copied from another sheet.
**Check:** Fires when `pagefront:commerceRole` includes `brand_owner` and `brand` is absent, or empty or whitespace-only per the Definitions section.
**Message:** `pagefront:commerceRole` at `{path}` declares `brand_owner`, but the sheet carries no `brand` node.
**Remediation:** Add the `Brand` node with `@id` and `name` — the `Brand.@id` is the identity Product Sheets resolve via `Product.brand`.
**Introduced:** v0.9
**Spec reference:** `organization.md#role-discriminator--pagefrontcommercerole`

#### ORG-W-002 — seller declared without seller content

**Severity:** warning
**Target:** `$.data`
**Description:** A sheet declaring the `seller` role promises the store-wide terms an agent needs to reason about before it reaches a specific offer. A `seller` declaration with none of them present is a promise with no content: a consumer walking `Offer.seller` for product-else-seller resolution finds the role but nothing to resolve against.
**Check:** Fires when `pagefront:commerceRole` includes `seller` and none of `hasMerchantReturnPolicy`, `pagefront:fulfillmentTerms`, `paymentAccepted`, or `location` is present (each judged by the Definitions section's emptiness).
**Message:** `pagefront:commerceRole` at `{path}` declares `seller`, but none of `hasMerchantReturnPolicy`, `pagefront:fulfillmentTerms`, `paymentAccepted`, or `location` is present.
**Remediation:** Add the store-wide terms the seller role promises: the return policy, fulfillment terms, payment methods, or physical locations.
**Introduced:** v0.9
**Spec reference:** `organization.md#seller-block-seller`

#### ORG-W-003 — Brand node without brand_owner role

**Severity:** warning
**Target:** `$.data`
**Description:** The inverse of ORG-W-001: content without its role. A `brand` node on a sheet not claiming `brand_owner` means either the role declaration is incomplete or the node belongs on the brand's own sheet; under the one-sheet-per-brand cardinality rule, a seller sheet does not carry the brands it merely sells.
**Check:** Fires when `brand` is present (per the Definitions section's emptiness) and `pagefront:commerceRole` does not include `brand_owner`.
**Message:** A `brand` node is present at `{path}`, but `pagefront:commerceRole` does not declare `brand_owner`.
**Remediation:** Declare `brand_owner` in `pagefront:commerceRole`, or remove the `brand` node if this sheet is not the brand's sheet.
**Introduced:** v0.9
**Spec reference:** `organization.md#role-discriminator--pagefrontcommercerole`

#### ORG-W-004 — Seller content without seller role

**Severity:** warning
**Target:** `$.data`
**Description:** The inverse of ORG-W-002: store-wide commercial terms on a sheet not claiming `seller`. Either the role declaration is incomplete, or the terms belong on the seller's own sheet; under the multi-brand shared-storefront rule, brand sheets stay brand-only and store-wide terms live once, on the store's sheet. `location` is outside this rule's trigger set because a manufacturer may declare its facilities without being a seller.
**Check:** Fires when any of `hasMerchantReturnPolicy`, `pagefront:fulfillmentTerms`, or `paymentAccepted` is present (per the Definitions section's emptiness) and `pagefront:commerceRole` does not include `seller`. `{fields}` lists the present fields.
**Message:** Seller content (`{fields}`) is present at `{path}`, but `pagefront:commerceRole` does not declare `seller`.
**Remediation:** Declare `seller` in `pagefront:commerceRole`, or move the store-wide terms to the seller's own sheet.
**Introduced:** v0.9
**Spec reference:** `organization.md#seller-block-seller`

#### ORG-W-005 — Malformed registration machine key

**Severity:** warning
**Target:** `$.data`
**Description:** The registration-identity ladder's machine keys have fixed shapes: `iso6523Code` is an ISO 6523 ICD prefix (four digits), a colon, and the register number; `leiCode` is a 20-character ISO 17442 LEI (18 alphanumerics plus 2 check digits). A present value in neither shape defeats the machine key's purpose, since consumers match on it, and usually means the display form landed in the machine-key slot. This rule checks **present values only**: organization.md's registration-identity rules forbid warning on absent registration identifiers, and no presence rule exists for `leiCode`, `iso6523Code`, `identifier`, or `sameAs`.
**Check:** Fires once per malformed key: when `iso6523Code` is present and does not match `^\d{4}:.+$`, and/or when `leiCode` is present and does not match `^[A-Z0-9]{18}[0-9]{2}$`. `{field}` names the key; `{form}` renders `ISO 6523 shape (four-digit ICD, colon, register number)` for `iso6523Code` and `ISO 17442 shape (18 alphanumerics plus 2 check digits)` for `leiCode`; the finding's path points at the field. Non-string values are Layer 1's concern and are skipped.
**Message:** `{field}` at `{path}` carries `{value}`, which does not match the {form}.
**Remediation:** Correct the machine key: `iso6523Code` is `NNNN:register-number` (e.g. `0002:808641435` for a SIREN), `leiCode` is a 20-character ISO 17442 LEI. If no well-formed machine key exists for this register, drop the field and keep the display-form `identifier` — absence is conformant.
**Introduced:** v0.9
**Spec reference:** `organization.md#company-registration-identity`

#### ORG-W-006 — Authorized resellers without brand_owner role

**Severity:** warning
**Target:** `$.data`
**Description:** Content without its role, in the ORG-W-003/ORG-W-004 family. `pagefront:authorizedResellers` is the brand exercising authority over its own distribution, a statement only the brand can make, so organization.md admits it only on a sheet whose `commerceRole` includes `brand_owner`. On any other sheet it is either an incomplete role declaration or a claim the publisher has no standing to make: under the direction-of-trust rule a reseller's own assertion of authorization carries no weight, and the statement belongs on the brand's sheet or nowhere. No rule warns on the field's absence, since most brands publish no reseller list and absence is no statement. Added 2026-08-31 in catalogue 0.5.0.
**Check:** Fires when `pagefront:authorizedResellers` is present (per the Definitions section's emptiness) and `pagefront:commerceRole` does not include `brand_owner`.
**Message:** `pagefront:authorizedResellers` is present at `{path}`, but `pagefront:commerceRole` does not declare `brand_owner`.
**Remediation:** Declare `brand_owner` in `pagefront:commerceRole` if this is the brand's own sheet; otherwise remove the field — only the brand's sheet can state whom the brand authorizes.
**Introduced:** v0.9
**Spec reference:** `organization.md#authorized-resellers`

#### ORG-W-007 — Catalogue entry off the sheet's host

**Severity:** warning
**Target:** `$.data.hasOfferCatalog` (the Check walks `itemListElement`)
**Description:** `hasOfferCatalog` is the catalogue entry point ("Catalogue entry point" in `organization.md`): a flat `OfferCatalog` whose `itemListElement` lists the storefront's root collections as `Collection` member entries, each referencing a Commerce Collection Sheet by `pagefront:sheetUrl`. The referenced sheets are on the organization sheet's own host, in its `inLanguage`; a root in another language is reached through `pagefront:availableLanguages` on the root sheet. An entry whose `pagefront:sheetUrl` is on another host leads a consumer off the publisher's storefront, where the collection sheets it would find are not this publisher's statement. The rule reads the hint only and never fetches it.
**Check:** `hasOfferCatalog` is an object whose `itemListElement` is an array, and an entry of that array is an object carrying `pagefront:sheetUrl` whose *host* differs from the *canonical host* (see Definitions). A value with no host, an empty or whitespace-only string among them, is treated as absent and skipped. One finding per entry, at the `pagefront:sheetUrl` path.
**Message:** Catalogue entry sheet URL at `{path}` is on host `{sheetUrlHost}`; the canonical page is on `{host}`.
The `{host}` placeholder renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Point `pagefront:sheetUrl` at the collection sheet on this organization sheet's own host. A root in another language is reached through `pagefront:availableLanguages` on the root sheet, never through a second host here.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires` (one entry on another host), `clean`; both declare release 0.5.0 and run against the test manifest, as the collection fixtures do.
**Spec reference:** `organization.md#catalogue-entry-point-any-role`

#### ORG-W-008 — Checkout hosts without seller role, or not a bare host

**Severity:** warning
**Target:** `$.data` (the finding sits at `pagefront:checkoutHosts`, or at the entry)
**Description:** `pagefront:checkoutHosts` lists the hosts outside the sheet's canonical host on which the seller's offers are bought or checked out ("Seller block" in `organization.md`), so that a consumer can tell an on-host purchase URL from an off-host one ("Purchase host" in `product.md`). Only the seller states where its checkout sends the shopper, so the field is admitted only where `pagefront:commerceRole` includes `seller`; on any other sheet it carries no weight. Each entry is a bare host name, the form a consumer compares with a purchase URL's host; an entry carrying a scheme, a path or a port matches no host. The rule reads the entries as written and never fetches.
**Check:** Fires once, at the field, when `pagefront:checkoutHosts` is present and the data block's `pagefront:commerceRole` does not include `seller`. Fires once per entry that is not a bare host: a value that is not a string, one that is *empty or whitespace-only* (see Definitions), or one that carries a scheme (a scheme name followed by `://`), a path (a `/`) or a port (a `:`). The two conditions are independent: a sheet can earn both. Silent when the field is absent.
**Message:** `pagefront:checkoutHosts` at `{path}`: {problem}.
The `{problem}` placeholder renders "the sheet does not declare the `seller` role", "an entry is empty or whitespace-only", or "entry `<value>` carries a scheme" / "a path" / "a port", or "entry <value as JSON> is not a string".
**Remediation:** List bare host names only (`checkout.merchant.example`), and only on the seller's own sheet, one whose `pagefront:commerceRole` includes `seller`; otherwise remove the field.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-no-seller` (the field on a brand-owner sheet), `fires-malformed` (one entry each with a scheme, a path, a port, and an empty one, on a seller sheet), `clean`; all declare release 0.6.0 and run against the test manifest.
**Spec reference:** `organization.md#seller-block-seller`

#### ORG-W-009 — Review sheet hint off the canonical host (reserved)

**Severity:** warning
**Target:** `$.data.subjectOf` (the Check would walk the entries)
**Description:** Reserved and awaiting implementation. The organization-side counterpart of PDP-W-043: a `subjectOf` entry on a Commerce Organization Sheet names its Organization review sheet ("The Organization review sheet" in `review.md`), whose `pagefront:sheetUrl` is on the sheet's own host, as a `hasOfferCatalog` entry's is (ORG-W-007).
**Check:** None. The rule has no implementation yet.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with the Review Sheet spec draft 0.1.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `review.md#discovery`

#### ORG-W-010 — Store question with a structured home

**Severity:** warning
**Target:** `$.data.question[*]` (organization sheets only, by the sheet-type dispatch)
**Description:** A store-wide FAQ answer about returns, shipping, payment or hours belongs in the structured field that carries it: `hasMerchantReturnPolicy`, `pagefront:fulfillmentTerms`, `paymentAccepted`, `location[*].openingHoursSpecification` ("Structure first" under "Store Q&A" in `organization.md`). A `question` on one of those topics, on a sheet where the corresponding field is absent, is prose standing in for structure: typically a producer that carried the FAQ page over and skipped the extraction.
**Check:** Case-fold the `Question`'s `name` and test it against four keyword sets, one per structured field, each keyword matching at the start of a word: returns (`return`, `refund`, `exchange`, `send back`; `retour`, `rembourse`, `échange`, `echange`), shipping (`ship`, `deliver`, `postage`, `duties`, `customs`; `livraison`, `livrer`, `livré`, `expédition`, `expedition`, `douane`), payment (`pay`, `payment`, `card`, `instalment`, `installment`, `klarna`, `paypal`; `paiement`, `carte`), hours (`open`, `hours`, `closing`; `horaires`, `ouvert`). Fire when a set matches and its structured field is absent or *empty or whitespace-only* (see Definitions) on the sheet; for hours, when no `location` entry carries `openingHoursSpecification` or `openingHours`. One finding per question, naming the first matching field in that order. Does not fire when the field is present: a redundant question beside a present field is a style matter. The keyword sets live in one place in the rule's source so that they can be extended per language; the English set is the baseline, and the French equivalents are included because the corpus has French sheets.
**Message:** Question `{name}` at `{path}` concerns {topic} but the sheet carries no `{field}`.
**Remediation:** Extract the answer into the field the message names. Keep the question only if it carries a nuance the field cannot.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose Organization Sheet spec 0.7.0 adds "Store Q&A"; never to the legacy line.
**Fixtures:** `fires-returns` (an English returns question, no `hasMerchantReturnPolicy`), `fires-shipping-fr` (a French shipping question, no `pagefront:fulfillmentTerms`), `fires-hours` (an hours question, no `location`), `clean` (the four topics beside their four fields), `clean-no-topic` (a sourcing question on a sheet with none of the four fields but `paymentAccepted`)
**Spec reference:** `organization.md#store-qa`

#### ORG-W-011 — Inline prefix without the context document

**Severity:** warning
**Target:** `$.data` (the finding sits at `@context`)
**Description:** The organization-sheet counterpart of PDP-W-048, with the same rationale: the inline prefix object resolves the compact IRIs alone, and the properties inside pagefront objects (`platform` in a `pagefront:SocialAccount`, `exhaustive` in `pagefront:AuthorizedResellers`, `availabilityFeed` in `pagefront:LiveState`) expand under Schema.org unless the vocabulary's context document is loaded ("How to use this vocabulary" in `vocabulary.md`).
**Check:** As PDP-W-048: `data` uses a `pagefront:` term, and `data.@context` is an array containing the object `{"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}` and not containing the string `"https://themachineweb.org/pagefront/vocabulary/context.jsonld"`. Fires once per Sheet, at `@context`. Silent when `@context` carries neither form (ORG-E-001 reports that).
**Message:** `@context` at `{path}` declares the `pagefront` prefix inline and does not reference the context document, so the properties inside pagefront objects expand under Schema.org unless the context document is loaded.
**Remediation:** Add the context document beside the prefix: `"@context": ["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (the inline prefix alone), `clean` (the recommended form, the inline prefix and the context document), `clean-document-only` (the context document alone), `clean-earlier-release` (the inline prefix on a sheet declaring release 0.6.0, where the rule is gated off); the 0.7.0 fixtures run against the test manifest.
**Spec reference:** `vocabulary.md#how-to-use-this-vocabulary`

#### ORG-E-007 — Property both present and declared absent

**Severity:** error
**Target:** `$.data` and `$.data.location[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** A node declares in `pagefront:absent` which of its properties are deliberately absent and why ("Declared absence" in `vocabulary.md`). An entry naming a property the same node carries with a value states two things at once, that the fact is stated and that it is absent, and a consumer cannot tell which the publisher means. The node MUST NOT both carry a property and declare it absent.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` the node carries with a value that is not *empty or whitespace-only* (see Definitions). One finding per such entry, at the entry's path.
**Message:** `{property}` at `{path}` is declared absent and the node carries it.
**Remediation:** Remove the entry, or remove the value: the node states the fact or declares its absence, never both.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose sheet specs admit `pagefront:absent`; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### ORG-E-008 — Absence on request without a route

**Severity:** error
**Target:** `$.data` and `$.data.location[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** An entry whose reason is `onRequest` says the fact exists, is not published and is obtainable through a route ("Declared absence" in `vocabulary.md`); the route is its `method` and its `contact`, both required by the spec and the schema. Without them a consumer is told to ask and not where, which is what the retired PDP-W-015 reported for a price on request. This rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is `onRequest` and whose `method` is absent or not a non-empty string, or whose `contact` is not an object carrying at least one of `url`, `email` and `telephone` as a non-empty string. One finding per such entry.
**Message:** `{property}` at `{path}` is on request but the entry gives no {missing}.
**Remediation:** Give the entry its `method` and its `contact` (`url`, `email` or `telephone`), or change the reason to the one that holds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires-no-method`, `fires-no-contact`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### ORG-E-009 — Absence reason outside the enum

**Severity:** error
**Target:** `$.data` and `$.data.location[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** The `reason` of a `pagefront:absent` entry is the closed enum "Absence reasons" in `vocabulary.md`: `none`, `notApplicable`, `undisclosed`, `onRequest`, `varies` (since release 0.9.0), each with a consumer rule of its own. Any other value tells a consumer nothing it can act on. The schema rejects such a reason, and the schemas of releases 0.7.0 and 0.8.0 reject `varies` as well; this rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is absent, not a string, or not one of the five values. One finding per such entry.
**Message:** `{property}` at `{path}` has reason {reason}, which is not `none`, `notApplicable`, `undisclosed`, `onRequest` or `varies`.
**Remediation:** Use one of the five reasons.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### ORG-W-012 — Declared absence of a property the node does not define

**Severity:** warning
**Target:** `$.data` and `$.data.location[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** Declarations are node-scoped: an entry names a property of the node it sits on, as the sheet spec defines that node, never of a parent, child or sibling node ("Declared absence" in `vocabulary.md`). An entry naming a property the spec does not define for the node, `price` on a Product, a misspelt term, or a property of another node, declares nothing a consumer looks for there.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` is not a string or is not among the properties the sheet spec defines for that node: the `properties` of the data block in the Organization Sheet schema of release 0.7.0 (spec 0.7.0), and for a `location` entry the `Place` properties "Store locations" in `organization.md` names (`name`, `address`, `openingHoursSpecification`, `telephone`, `email`, `url`, `geo`, `image`). One finding per such entry.
**Message:** `{property}` at `{path}` is not a property the spec defines for {node}.
**Remediation:** Name the property as the node uses it, and put the entry on the node the property belongs to.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### ORG-W-013 — Silence on an answerable property

**Severity:** warning
**Target:** `$.data` and `$.data.location[*]` (the finding sits at the node)
**Description:** The answerable properties of a Commerce Organization Sheet are the ones a shopper asks about, where silence costs a consumer most ("Declared absence" in `organization.md`). A node that neither carries such a property nor declares it absent is silent on it, which is conformant and is what this rule reports.
**Check:** On the data block, where `pagefront:commerceRole` includes `seller`: `hasMerchantReturnPolicy`, `pagefront:fulfillmentTerms`, `paymentAccepted`. On the data block, under any role: a contact channel (`contactPoint`, `email` or `telephone`) and `address`. On each `location` entry: `openingHoursSpecification`. A property or group is answered when the node carries one of its names with a value that is not *empty or whitespace-only*, or declares one of them absent in `pagefront:absent`, whatever the reason. One finding per node per unanswered property or group, naming it. Registration identifiers and `pagefront:liveState` are outside this rule.
**Message:** {node} at `{path}` is silent on `{property}`: no value and no declaration.
**Remediation:** State the fact, or declare its absence in `pagefront:absent` with the reason that holds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (a seller sheet silent on payment and hours), `fires-no-contact` (a brand-owner sheet silent on a contact channel), `clean` (every property carried or declared).
**Spec reference:** `organization.md#declared-absence`

#### ORG-W-014 — Catalog Feed entry off the sheet's host

**Severity:** warning
**Target:** `$.data['pagefront:catalogFeed']` (the Check walks the entries)
**Description:** `pagefront:catalogFeed` lists the storefront's Commerce Catalog Feeds ("Catalog feeds" in `organization.md`; [`feed.md`](feed.md)): one feed entry per market and language, each a `DataFeed` with `url`, `inLanguage` and `pagefront:market`. A Feed is served by the storefront it lists, so each entry's `url` is on the organization sheet's own host, as the collection sheets `hasOfferCatalog` leads to are (ORG-W-007). An entry on another host points a consumer at a listing the storefront's host does not vouch for.
**Check:** `pagefront:catalogFeed` is an array, and an entry of it is an object carrying `url` whose *host* differs from the *canonical host* (see Definitions). A value with no host, an empty or whitespace-only string among them, is treated as absent and skipped. One finding per entry, at the `url` path.
**Message:** Catalog Feed entry URL at `{path}` is on host `{urlHost}`; the canonical page is on `{host}`.
The `{host}` placeholder renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Point the entry's `url` at the Feed on this organization sheet's own host. A storefront serves its own Feeds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (one entry on another host), `clean`; both declare release 0.7.0 and run against the test manifest.
**Spec reference:** `organization.md#catalog-feeds`

#### ORG-E-010 — Catalog Feed entry disagrees with the Feed it names (reserved)

**Severity:** error
**Target:** `$.data['pagefront:catalogFeed'][*]`
**Description:** Reserved and awaiting implementation. A `pagefront:catalogFeed` entry names a Feed and states its `inLanguage` and `pagefront:market`; the Feed states its own ("Feed entry" in `feed.md`). The two are one storefront's statements of the same Feed, and where they disagree a consumer discards the Feed ("Linking contract" in `feed.md`). Checking it needs the named Feed, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires when an entry's `inLanguage` differs from the `inLanguage` of the Feed fetched at the entry's `url`, or its `pagefront:market` differs from the Feed's in `addressCountry` or `priceCurrency`, by exact string, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with Catalog Feed spec 0.2.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `organization.md#catalog-feeds`

#### ORG-W-015 — Declared path disallowed by robots.txt (reserved)

**Severity:** warning
**Target:** the address the sheet was fetched from, and `$.data['pagefront:catalogFeed'][*].url`
**Description:** Reserved and awaiting implementation. A `Disallow` that matches a declared path withdraws the declaration for that path, and a publisher's declarations and its `robots.txt` agree ("robots.txt" in Pagefront Discovery). A storefront that declares its organization sheet or a Catalog Feed and disallows its path has published a file no consumer fetches. Checking it needs the `robots.txt` of the host, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires when the `robots.txt` of the host that serves the address, read under the product token `pagefront` with the matching rules of RFC 9309, disallows its path, one finding per address, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with the "robots.txt" section of Pagefront Discovery, 2026-12-23
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `../../core/spec/discovery.md#robotstxt-normative`

## Commerce Collection Sheet rules

The collection-sheet catalogue, applying to Commerce Collection Sheets ([`collection.md`](collection.md)) only, per the sheet-type dispatch described at the top of this document. Layer 1 for this sheet type is the published collection JSON Schema the release bundles (`../schemas/collection/`; [`collection.json`](collection.json) is its editable head); these rules assume a schema-valid sheet. The schema enforces the array form of `@context` with the `pagefront` prefix, so this catalogue has no counterpart of PDP-E-003 and ORG-E-001. The error rules check the identity of member entries (COL-E-001), the kind discriminator (COL-E-002), the envelope's version fields (COL-E-003 and COL-E-004, the counterparts of ORG-E-003 and ORG-E-004) and the host of every sheet URL the sheet carries (COL-E-005). The warning rules cover membership (COL-W-001, COL-W-002, COL-W-006), the kind rules (COL-W-004, COL-W-005) and the hierarchy (COL-W-007). COL-W-003 is reserved and awaiting implementation. The rules apply from release 0.5.0, the release that bundles Collection Sheet spec 0.1.0, and never to the legacy draft line, which has no Collection Sheet; COL-E-004 judges the declared release itself and applies to every one. The collection fixtures declare release 0.5.0, which bundles Collection Sheet spec 0.1.0, frozen as `commerce/schemas/collection/v0.1.0.json`, and run under the test manifest, [`../lint/test/manifest/releases.json`](../lint/test/manifest/releases.json): the release manifest plus any row for a release still to come.

#### COL-E-001 — Member entry without `@id`

**Severity:** error
**Target:** `$.data['hasPart','isPartOf']` (one match per present field; the Check walks the entries)
**Description:** `@id` is the identity every reference to a set or a product carries, matched by exact string ("Identity" in `collection.md`): a producer emits the identical `@id` for a set in its own sheet, in every `isPartOf` and `hasPart` entry that references it, in `hasOfferCatalog` and in every product sheet's `isPartOf`. An entry without `@id` names nothing a consumer can recognise, so the member or the parent it stands for is lost to every consumer, whatever else the entry carries. The schema requires `@id` on an entry and this rule reports the condition for callers that lint without validating, and for a present `@id` that is empty or whitespace-only.
**Check:** An entry of `hasPart` or of `isPartOf` is an object whose `@id` is absent, or a string that is empty or whitespace-only. A non-object entry is skipped, since the schema types entries as objects. One finding per entry, at the entry's path.
**Message:** Entry `{name}` at `{path}` in `{field}` carries no `@id`.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`. `{field}` is `hasPart` or `isPartOf`.
**Remediation:** Add `@id`, the exact `@id` string the member or parent declares in its own sheet. An entry that cannot name its target's identity does not belong in the array.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires` (a `hasPart` entry and an `isPartOf` entry without `@id`), `clean`.
**Spec reference:** `collection.md#members`

#### COL-E-002 — Collection kind absent or outside the enum

**Severity:** error
**Target:** `$.data`
**Description:** `pagefront:collectionKind` is the required, single-valued kind discriminator ("Kind discriminator" in `collection.md`): `category` for a node of the storefront's navigation tree, `collection` for a set outside the tree, `brand` for the products sold under one label. It is what tells a consumer whether it is walking a tree or reading a list, and the kind rules (COL-W-004, COL-W-005) read it. Additional values require a spec amendment. The schema requires the field and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** The data block carries no `pagefront:collectionKind`, or carries one whose value is not one of `category`, `collection`, `brand`. The finding sits at `$['data']` when the field is absent and at the field when it is present.
**Message:** `pagefront:collectionKind` at `{path}` is {problem}.
The `{problem}` placeholder carries `absent`, or `` `{value}`, which is not one of `category`, `collection`, `brand` ``; a non-string value renders as its JSON serialization.
**Remediation:** Declare `pagefront:collectionKind` as `category` (a node of the storefront's navigation tree), `collection` (a set outside the tree) or `brand` (the products sold under one label). Additional values require a spec amendment.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `collection.md#kind-discriminator-pagefrontcollectionkind`

#### COL-E-003 — Release / schema mismatch

**Severity:** error
**Target:** `$` (the Sheet; the finding sits at the envelope field it reads)
**Description:** The collection-sheet counterpart of PDP-E-002 and ORG-E-003, with the same rationale: the release manifest maps the declared `release` to exactly one Collection Sheet spec version, and `$schema` must name it. A Collection Sheet declaring the release that bundles Collection Sheet spec 0.1.0 points `$schema` at `collection/v0.1.0.json`.
**Check:** As PDP-E-002, with the Collection Sheet schema the release manifest gives. Silent whenever `$schema` is absent. On the release line, fires when `$schema` is not that schema's URL, at `$['release']`. Silent when the declared `release` is not in the release manifest (COL-E-004 reports that), when the release is listed but bundles no Collection Sheet spec (Layer 1 reports that), and when the Sheet carries both `release` and `format_version`. The rule does not run on the legacy line, which has no Collection Sheet.
**Message:** {declared} but {found}.
The placeholders carry the same texts as in PDP-E-002, with `Collection Sheet spec` in place of `Product Sheet spec`.
**Remediation:** Point `$schema` at the sheet-spec version the declared release bundles (see releases.md), or declare the release that bundles the schema the sheet was written against. On a legacy sheet, align `format_version` and the `$schema` version.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires` (a release 0.5.0 sheet whose `$schema` names `collection/v0.2.0.json`), `clean`, `clean-no-schema`; under the test manifest, which bundles Collection Sheet spec 0.1.0 in release 0.5.0.
**Spec reference:** `collection.md#the-envelope`

#### COL-E-004 — Unknown release

**Severity:** error
**Target:** `$` (the finding sits at `$['release']`)
**Description:** The collection-sheet counterpart of PDP-E-018 and ORG-E-004, with the same rationale: a `release` the release manifest does not list selects no schema and no rules.
**Check:** The envelope's `release` is a string and equals no release in the release manifest.
**Message:** `release` at `{path}` is `{release}`, which is not a release this catalogue knows ({known}).
**Remediation:** Declare a published commerce release (see releases.md). If the release is newer than this linter, update the linter.
**Introduced:** release 0.5.0
**Applies from:** every declared release, as PDP-E-018; not the legacy line.
**Fixtures:** `fires` (release `9.9.9`), `clean`.
**Spec reference:** `collection.md#the-envelope`

#### COL-E-005 — Referenced sheet URL off its edge's host

**Severity:** error
**Target:** `$.data['hasPart','isPartOf','brand']` (one match per present field; the Check walks the entries of the two arrays)
**Description:** A collection sheet and the sheets it references in `isPartOf` and `hasPart` share a host ("Identity" in `collection.md`): the members of a storefront's listing are the storefront's own products and sets, so a member's or a parent's `pagefront:sheetUrl` is on the *canonical host*, and a consumer rejects a hint on another host and falls back to the entry's `url`. The `brand` reference of a brand collection resolves under the brand edge of the linking contract in `organization.md`, as PDP-E-006 checks it on a product sheet: the brand may be a third party whose statements count only when served from its own origin, so its sheet URL is on the host of the brand's `@id`. A hint that fails its edge's check locates nothing.
**Check:** An entry of `hasPart` or of `isPartOf` carries `pagefront:sheetUrl` whose *host* differs from the *canonical host* (see Definitions); or the data block's `brand` carries `pagefront:sheetUrl` whose *host* differs from the *host* of the brand's `@id`, including when the brand carries no `@id` or an `@id` that is not a full absolute URL. A `pagefront:sheetUrl` value with no host, an empty or whitespace-only string among them, is treated as absent ("Members" in `collection.md`) and skipped: a blank member hint is COL-W-002's finding alone. One finding per hint, at the `pagefront:sheetUrl` path.
**Message:** Sheet URL at `{path}` is on host `{sheetUrlHost}`; {expected}.
The `{expected}` placeholder carries `` the canonical page is on `{host}` `` for a member or parent entry and `` the brand's `@id` is on `{idHost}` `` for the brand reference. `{host}` and `{idHost}` render `(none)` when the value has no host.
**Remediation:** Point `pagefront:sheetUrl` at the sheet on the host the edge requires: a member or parent sheet on the storefront host, a brand sheet on the host of the brand's `@id`. A consumer rejects a hint off that host and falls back to the entry's `url`.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires-member` (a `hasPart` entry and an `isPartOf` entry on other hosts), `fires-brand` (a brand sheet URL on the storefront host while the brand's `@id` is on its own host), `clean`, `clean-brand` (a brand collection whose brand sheet URL is on the brand's host).
**Spec reference:** `collection.md#identity`

#### COL-W-001 — Empty `hasPart`

**Severity:** warning
**Target:** `$.data.hasPart`
**Description:** `hasPart` is the set's direct membership, exhaustive at emission ("Members" in `collection.md`). An empty array is valid: a node whose assignments all live in its subcategories, or a node that holds nothing, has one. An emission pipeline that lost the members produces the same shape, so the warning asks for review and is no failure. An absent `hasPart` is Layer 1's concern.
**Check:** `hasPart` is an array with no entries.
**Message:** `hasPart` at `{path}` is empty: the set declares no direct members.
**Remediation:** Confirm the set has no direct members (its products all live in subcategories, or it holds nothing). If the storefront assigns products or subcategories to this node, list them.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `collection.md#members`

#### COL-W-002 — Member entry without `pagefront:sheetUrl`

**Severity:** warning
**Target:** `$.data.hasPart` (the Check walks the entries)
**Description:** `pagefront:sheetUrl` is recommended on every member entry ("Members" in `collection.md`): a producer that emits both sheets knows the member sheet's URL and SHOULD populate it, so a consumer can fetch the member sheet directly. When it is absent, traversal still works through the member's page: the consumer fetches `url` and follows the `alternate` link that page declares. The hint is a traversal hint that MAY be stale ("Traversal hints" in `product.md`); the rule asks for its presence and never checks that it resolves. A member that has no sheet legitimately carries none, which is why this is a warning.
**Check:** An entry of `hasPart` is an object whose `pagefront:sheetUrl` is absent, or a string that is empty or whitespace-only, which "Members" in `collection.md` treats as absent. One finding per entry, at the entry's path. A blank value is this rule's finding alone: COL-E-005 skips a hint with no host.
**Message:** Member `{name}` at `{path}` carries no `pagefront:sheetUrl`; consumers must reach its sheet via `url` + `alternate`.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Add `pagefront:sheetUrl` with the member's sheet URL when you emit that sheet. If the member has no sheet, the entry is complete as it stands.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires` (two entries without the hint), `fires-whitespace` (one entry whose hint is whitespace-only, and no other finding), `clean`.
**Spec reference:** `collection.md#members`

#### COL-W-003 — Root category absent from the catalogue entry point (reserved)

**Severity:** warning
**Target:** `$.data`
**Description:** Reserved and awaiting implementation. A `category` sheet with no `isPartOf` is a root, and every root category appears in the organization sheet's `hasOfferCatalog` ("Entry point" in `collection.md`). Checking it needs both sheets, the collection sheet and the organization sheet it belongs to, and this catalogue judges one sheet at a time. The number is reserved so that a two-sheet check, when one exists, keeps the ID the spec names; until then no implementation fires it and no fixture exists.
**Check:** None. The rule has no implementation yet.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with release 0.5.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `collection.md#entry-point`

#### COL-W-004 — Brand reference and brand kind disagree

**Severity:** warning
**Target:** `$.data`
**Description:** A `brand` collection is keyed on a `Brand` node and carries `brand`, a reference to it (`@type`, `@id`, `pagefront:sheetUrl`); a `category` or a `collection` is not keyed on a brand and carries none ("Kind discriminator" in `collection.md`). Either half missing is the kind-without-content or content-without-kind pattern the organization catalogue checks for roles (ORG-W-001 to ORG-W-004): a brand kind without the reference leaves a consumer unable to resolve the label, and a reference on another kind means either the kind is wrong or the reference belongs elsewhere.
**Check:** Fires once when `pagefront:collectionKind` is `brand` and `brand` is absent or null; and once when `brand` is present and `pagefront:collectionKind` is a string other than `brand`. Silent when the kind is absent or not a string (COL-E-002 reports that). The finding sits at the data block.
**Message:** Collection at `{path}` {problem}.
The `{problem}` placeholder carries `` declares `pagefront:collectionKind` `brand` but carries no `brand` `` or `` carries `brand` but declares `pagefront:collectionKind` `{kind}` ``.
**Remediation:** On a brand collection, add `brand`, the reference to the `Brand` node the set is keyed on (`@type`, `@id` and `pagefront:sheetUrl`). On a category or a collection, remove `brand`, or declare the kind `brand` if the set is the products sold under one label.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires-missing` (kind `brand`, no `brand`), `fires-other-kind` (`brand` on a `category`), `clean` (a brand collection with its reference).
**Spec reference:** `collection.md#kind-discriminator-pagefrontcollectionkind`

#### COL-W-005 — Parent of another kind

**Severity:** warning
**Target:** `$.data` (the Check walks `isPartOf`)
**Description:** The tree is made of categories: every `isPartOf` entry of a `category` resolves to another `category` sheet. A `collection` stands outside the tree: it MAY nest in another `collection` and MUST NOT point at a `category` ("Kind discriminator" in `collection.md`). The rule reads the kind each `isPartOf` entry declares in its own `pagefront:collectionKind`, which collection.md recommends on `Collection` entries so a consumer can tell a subcategory from a nested collection before fetching it; it never fetches the parent sheet, so an entry declaring no kind is not judged.
**Check:** The data block's `pagefront:collectionKind` is `category` and an `isPartOf` entry declares a `pagefront:collectionKind` other than `category`; or the data block's kind is `collection` and an `isPartOf` entry declares `category`. Entries declaring no kind, and sheets of kind `brand` (which carry no `isPartOf`), never fire. One finding per entry, at the entry's path.
**Message:** This `{kind}` sheet names parent `{name}` at `{path}`, whose entry declares kind `{parentKind}`.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** A category's `isPartOf` entries are categories: the tree is made of categories only. A collection nests in a collection and never in a category. Correct the parent's declared kind, or move the set to the kind its parent implies.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires-category` (a category whose parent entry declares `collection`), `fires-collection` (a collection whose parent entry declares `category`), `clean`, `clean-collection` (a collection nested in a collection).
**Spec reference:** `collection.md#kind-discriminator-pagefrontcollectionkind`

#### COL-W-006 — Duplicate member

**Severity:** warning
**Target:** `$.data.hasPart` (the Check walks the entries)
**Description:** `hasPart` is the set's direct membership, read as exhaustive ("Members" in `collection.md`); one entry per tile the listing page renders. The same `@id` twice in the array is a duplicated tile or a merge error in the producer, and a consumer deduplicating on `@id` silently drops one. The first occurrence stands; every later one is reported.
**Check:** An entry of `hasPart` carries an `@id` (a non-blank string) equal, by exact string, to the `@id` of an earlier entry in the array. One finding per repeated entry, at its path, naming the path of the first occurrence.
**Message:** Member `{id}` at `{path}` repeats the entry at `{first}`.
**Remediation:** Keep one entry per member. A product assigned to the set once appears once; a product in several sets appears once in each of them.
**Introduced:** release 0.5.0
**Applies from:** release 0.5.0; not the legacy line.
**Fixtures:** `fires` (one member listed twice), `clean`.
**Spec reference:** `collection.md#members`

#### COL-W-007 — Parent entry without `pagefront:sheetUrl`

**Severity:** warning
**Target:** `$.data.isPartOf` (the Check walks the entries)
**Description:** A category's `isPartOf` entries each resolve to another `category` sheet, and a `collection` nests only in another `collection` sheet ("Kind discriminator" in `collection.md`), so the producer that emits a sheet with parents has emitted those parents and knows their addresses. `pagefront:sheetUrl` is recommended on every entry ("Hierarchy", with the entry shape under "Members"); when it is absent, a consumer reaches the parent through `url` and the `alternate` link that page declares. The hint is a traversal hint that MAY be stale ("Traversal hints" in Pagefront Discovery); the rule asks for its presence and never checks that it resolves. A parent entry without the hint is the mark of a producer that wrote the sheet and left its parent unwritten, which the spec does not describe, and a warning because the hint's absence alone is permitted.
**Check:** An entry of `isPartOf` is an object whose `pagefront:sheetUrl` is absent, or a string that is empty or whitespace-only, which "Members" in `collection.md` treats as absent. One finding per entry, at the entry's path. A blank value is this rule's finding alone: COL-E-005 skips a hint with no host. A sheet with no `isPartOf` is a root and never fires.
**Message:** Parent `{name}` at `{path}` carries no `pagefront:sheetUrl`; consumers must reach its sheet via `url` + `alternate`.
The `{name}` placeholder renders the entry's `name`; when absent, the fixed fallback `(unnamed)`.
**Remediation:** Emit the parent's sheet and add `pagefront:sheetUrl` with its address. A category's parents are category sheets, and a collection nests only in a collection that has a sheet.
**Introduced:** catalogue 0.20.0
**Applies from:** release 0.5.0, the release that bundles Collection Sheet spec 0.1.0, whose hierarchy rule this enforces; not the legacy line.
**Fixtures:** `fires` (two parent entries without the hint), `fires-whitespace` (one parent entry whose hint is whitespace-only, and no other finding), `clean` (two hinted parents), `clean-root` (a root category with no `isPartOf`).
**Spec reference:** `collection.md#hierarchy`

#### COL-E-006 — Property both present and declared absent

**Severity:** error
**Target:** `$.data`, `$.data.hasPart[*]` and `$.data.isPartOf[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** A node declares in `pagefront:absent` which of its properties are deliberately absent and why ("Declared absence" in `vocabulary.md`). An entry naming a property the same node carries with a value states two things at once, that the fact is stated and that it is absent, and a consumer cannot tell which the publisher means. The node MUST NOT both carry a property and declare it absent.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` the node carries with a value that is not *empty or whitespace-only* (see Definitions). One finding per such entry, at the entry's path.
**Message:** `{property}` at `{path}` is declared absent and the node carries it.
**Remediation:** Remove the entry, or remove the value: the node states the fact or declares its absence, never both.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0, whose sheet specs admit `pagefront:absent`; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### COL-E-007 — Absence on request without a route

**Severity:** error
**Target:** `$.data`, `$.data.hasPart[*]` and `$.data.isPartOf[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** An entry whose reason is `onRequest` says the fact exists, is not published and is obtainable through a route ("Declared absence" in `vocabulary.md`); the route is its `method` and its `contact`, both required by the spec and the schema. Without them a consumer is told to ask and not where, which is what the retired PDP-W-015 reported for a price on request. This rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is `onRequest` and whose `method` is absent or not a non-empty string, or whose `contact` is not an object carrying at least one of `url`, `email` and `telephone` as a non-empty string. One finding per such entry.
**Message:** `{property}` at `{path}` is on request but the entry gives no {missing}.
**Remediation:** Give the entry its `method` and its `contact` (`url`, `email` or `telephone`), or change the reason to the one that holds.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires-no-method`, `fires-no-contact`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### COL-E-008 — Absence reason outside the enum

**Severity:** error
**Target:** `$.data`, `$.data.hasPart[*]` and `$.data.isPartOf[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** The `reason` of a `pagefront:absent` entry is the closed enum "Absence reasons" in `vocabulary.md`: `none`, `notApplicable`, `undisclosed`, `onRequest`, `varies` (since release 0.9.0), each with a consumer rule of its own. Any other value tells a consumer nothing it can act on. The schema rejects such a reason, and the schemas of releases 0.7.0 and 0.8.0 reject `varies` as well; this rule reports the condition for callers that lint without validating.
**Check:** For each node that admits `pagefront:absent`, each entry whose `reason` is absent, not a string, or not one of the five values. One finding per such entry.
**Message:** `{property}` at `{path}` has reason {reason}, which is not `none`, `notApplicable`, `undisclosed`, `onRequest` or `varies`.
**Remediation:** Use one of the five reasons.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

#### COL-W-008 — Declared absence of a property the node does not define

**Severity:** warning
**Target:** `$.data`, `$.data.hasPart[*]` and `$.data.isPartOf[*]` (the finding sits at the `pagefront:absent` entry)
**Description:** Declarations are node-scoped: an entry names a property of the node it sits on, as the sheet spec defines that node, never of a parent, child or sibling node ("Declared absence" in `vocabulary.md`). An entry naming a property the spec does not define for the node, `price` on a Product, a misspelt term, or a property of another node, declares nothing a consumer looks for there.
**Check:** For each node that admits `pagefront:absent`, each entry whose `property` is not a string or is not among the properties the sheet spec defines for that node: the `properties` of the data block and of the member entry in the Collection Sheet schema of release 0.7.0 (spec 0.3.0). One finding per such entry.
**Message:** `{property}` at `{path}` is not a property the spec defines for {node}.
**Remediation:** Name the property as the node uses it, and put the entry on the node the property belongs to.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `vocabulary.md#declared-absence`

## Commerce Review Sheet rules

The review-sheet catalogue, applying to Commerce Review Sheets ([`review.md`](review.md)) only, per the sheet-type dispatch described at the top of this document. Layer 1 for this sheet type is the review JSON Schema the release bundles (`../schemas/review/`; [`review.json`](review.json) is its editable head); these rules assume a schema-valid sheet. The schema enforces the array form of `@context` with the `pagefront` prefix, so this catalogue has no counterpart of PDP-E-003 and ORG-E-001; the envelope's version fields are REV-E-016 and REV-E-017, the counterparts of COL-E-003 and COL-E-004. The error rules check the subject (REV-E-001, REV-E-009), the policy (REV-E-002), each entry's identity and rating (REV-E-003, REV-E-004, REV-E-015), the four declarations (REV-E-005 to REV-E-008), the author's class (REV-E-010), translations (REV-E-011), the subject of an Organization review sheet's entries (REV-E-012), the `@type` of the two typed values (REV-E-013) and the aspects' source (REV-E-014). The warning rules cover the set (REV-W-001, REV-W-002, REV-W-003, REV-W-011), the author (REV-W-004), the consistency of the declarations with one another (REV-W-005, REV-W-006, REV-W-009, REV-W-010), the aspects (REV-W-007, REV-W-012) and the language of the text (REV-W-008). Three conditions the spec grades SHOULD (`url` on a curated policy, `name` on a platform source, `inLanguage` beside text) are warnings here, and the schema leaves them to the rules. The product-side and organization-side checks the spec reserves are PDP-W-042, PDP-W-043, PDP-W-044 and ORG-W-009, in their own sections. The rules apply from release 0.6.0, the release that bundles Review Sheet spec 0.1.0, and never to the legacy draft line, which has no Review Sheet. The review fixtures declare release 0.6.0, which bundles Review Sheet spec 0.1.0, frozen as `commerce/schemas/review/v0.1.0.json`; release 0.7.0 bundles 0.1.1, a patch with no schema change, and release 0.8.0 bundles 0.2.0.

#### REV-E-001 — Subject absent, without `@id`, or of another type

**Severity:** error
**Target:** `$.data` (the finding sits at the data block when `about` is absent, at `about` otherwise)
**Description:** `about` names the one subject the sheet carries reviews for, in the member entry shape ("Required core fields" in `review.md`): a product, a variant family or the seller. Its `@type` is `Product`, one of its Schema.org subtypes, `ProductGroup` or `Organization`, and its `@id` is the exact identity the subject's own sheet declares. Without the field, or without an `@id`, the reviews are about nothing a consumer can recognise. The schema requires `about` with `@type`, `@id` and `url` and this rule reports the condition for callers that lint without validating, and for a present `@id` that is empty or whitespace-only.
**Check:** The data block carries no `about`; or `about` is not an object; or its `@id` is absent, empty or whitespace-only; or its `@type` is absent, not a string, or not one of `Product`, `ProductGroup`, `DietarySupplement`, `Drug`, `IndividualProduct`, `ProductCollection`, `ProductModel`, `SomeProducts`, `Vehicle` (the Schema.org 30.0 subtypes of `Product`), `Organization`, `OnlineStore`, `OnlineBusiness` (the organization types the sheet-type dispatch recognises). One finding.
**Message:** `about` at `{path}` {problem}.
The `{problem}` placeholder carries `is absent`, `is not an object`, `` carries no `@id` ``, `` carries no `@type` `` or `` declares `@type` `{type}`, which is not one of … ``.
**Remediation:** Name the subject in `about`, in the member entry shape: `@type`, the exact `@id` its own sheet declares, `url` and `pagefront:sheetUrl`. One sheet, one subject.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-no-id`, `fires-other-type` (a `Collection` subject), `clean`.
**Spec reference:** `review.md#required-core-fields`

#### REV-E-002 — Review policy absent, or `collection` outside the enum

**Severity:** error
**Target:** `$.data` (the finding sits at the data block when the policy is absent, at the policy otherwise)
**Description:** `pagefront:reviewPolicy` is the publisher's statement about the set, required and single-valued ("The set" in `review.md`); its `collection` says how reviews reach the published set, from a closed enum whose `undisclosed` member is a statement where absence is a broken sheet ("Undisclosed and unclassified are statements"). The schema requires the policy and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** The data block carries no `pagefront:reviewPolicy`; or it is not an object; or it carries no `collection`; or `collection` is not one of `all`, `moderated`, `curated`, `undisclosed`. One finding.
**Message:** `pagefront:reviewPolicy` at `{path}` {problem}.
The `{problem}` placeholder carries `is absent`, `is not an object`, `` carries no `collection` `` or `` declares `collection` `{value}`, which is not one of `all`, `moderated`, `curated`, `undisclosed` ``; a non-string value renders as its JSON serialization.
**Remediation:** Declare `pagefront:reviewPolicy` with `@type` `pagefront:ReviewPolicy` and `collection` as `all`, `moderated`, `curated` or `undisclosed`; a publisher that does not state its practice writes `undisclosed`. Additional values require a spec amendment.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `review.md#the-set-pagefrontreviewpolicy`

#### REV-E-003 — Review entry without `@id`

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** `@id` is the identity a consumer deduplicates a review on, across fetches, across language sheets and against the source platform ("The review entry" in `review.md`). An entry without one cannot be recognised twice. The schema requires `@id` on an entry and this rule reports the condition for callers that lint without validating, and for a present `@id` that is empty or whitespace-only.
**Check:** An entry of `itemListElement` is an object whose `@id` is absent, or a string that is empty or whitespace-only. A non-object entry is skipped, since the schema types entries as objects. One finding per entry, at the entry's path.
**Message:** Review at `{path}` carries no `@id`.
**Remediation:** Give every review a stable `@id`, the same across fetches and language sheets; a syndicated review derives it from the platform's own identifier.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-E-004 — Review entry without a rating

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** `reviewRating` is a `Rating` with `ratingValue`, required on every entry: a review with no rating is not carried, a rating with no text is ("The review entry" in `review.md`). The schema requires both and this rule reports the condition for callers that lint without validating.
**Check:** An entry of `itemListElement` carries no `reviewRating`, or one that is not an object, or one whose `ratingValue` is absent or null. One finding per entry, at the entry's path.
**Message:** Review `{id}` at `{path}` {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `` carries no `reviewRating` `` or `` carries a `reviewRating` without `ratingValue` ``.
**Remediation:** Carry `reviewRating` as a `Rating` with `ratingValue` on every review, with `bestRating` and `worstRating` where the scale is not 1 to 5. A review with no rating is left out of the sheet.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-no-value`, `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-E-005 — `pagefront:reviewSubject` absent or outside the enum

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry when the field is absent, at the field otherwise)
**Description:** One of the four declarations required on every review entry ("Pagefront declarations" in `review.md`), a closed enum with `undisclosed`: absence is a broken sheet, where `undisclosed` is a statement ("Undisclosed and unclassified are statements"). The schema requires the field and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** An entry of `itemListElement` carries no `pagefront:reviewSubject`, or one whose value is not one of `product`, `seller`, `mixed`, `unclassified`. One finding per entry.
**Message:** `pagefront:reviewSubject` on review `{id}` at `{path}` is {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `absent` or `` `{value}`, which is not one of … ``; a non-string value renders as its JSON serialization.
**Remediation:** Declare `pagefront:reviewSubject` on every review as `product` (the product's intrinsic qualities), `seller` (the transaction), `mixed` (both in one text) or `unclassified` (no one has read it for its subject). Additional values require a spec amendment.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-E-006 — Review source absent, or `kind` outside the enum

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry when the field is absent, at the field otherwise)
**Description:** `pagefront:reviewSource` says where the review entered the publisher's possession ("Pagefront declarations" in `review.md`): an object whose `kind` is a closed enum with `undisclosed`, with the platform's `name` and the review's `url` for a third-party or marketplace source (REV-W-005). The schema requires the field and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** An entry of `itemListElement` carries no `pagefront:reviewSource`; or one that is not an object; or one carrying no `kind`; or one whose `kind` is not one of `first_party`, `third_party`, `marketplace`, `imported`, `undisclosed`. One finding per entry.
**Message:** `pagefront:reviewSource` on review `{id}` at `{path}` {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `is absent`, `is not an object`, `` carries no `kind` `` or `` declares `kind` `{value}`, which is not one of … ``.
**Remediation:** Declare `pagefront:reviewSource` on every review as an object whose `kind` is `first_party`, `third_party`, `marketplace`, `imported` or `undisclosed`, with the platform's `name` and the review's `url` for a third-party or marketplace source.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-E-007 — `pagefront:purchaseVerification` absent or outside the enum

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry when the field is absent, at the field otherwise)
**Description:** One of the four declarations required on every review entry ("Pagefront declarations" in `review.md`), a closed enum with `undisclosed`: absence is a broken sheet, where `undisclosed` is a statement ("Undisclosed and unclassified are statements"). The schema requires the field and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** An entry of `itemListElement` carries no `pagefront:purchaseVerification`, or one whose value is not one of `none`, `order_matched`, `post_purchase_invitation`, `platform_verified`, `undisclosed`. One finding per entry.
**Message:** `pagefront:purchaseVerification` on review `{id}` at `{path}` is {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `absent` or `` `{value}`, which is not one of … ``; a non-string value renders as its JSON serialization.
**Remediation:** Declare `pagefront:purchaseVerification` on every review as `none`, `order_matched`, `post_purchase_invitation`, `platform_verified` or `undisclosed`; a publisher that does not know writes `undisclosed`, never nothing.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-E-008 — `pagefront:reviewIncentive` absent or outside the enum

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry when the field is absent, at the field otherwise)
**Description:** One of the four declarations required on every review entry ("Pagefront declarations" in `review.md`), a closed enum with `undisclosed`: absence is a broken sheet, where `undisclosed` is a statement ("Undisclosed and unclassified are statements"). The schema requires the field and closes the enum; this rule reports the condition for callers that lint without validating.
**Check:** An entry of `itemListElement` carries no `pagefront:reviewIncentive`, or one whose value is not one of `none`, `discount`, `free_product`, `sample_program`, `undisclosed`. One finding per entry.
**Message:** `pagefront:reviewIncentive` on review `{id}` at `{path}` is {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `absent` or `` `{value}`, which is not one of … ``; a non-string value renders as its JSON serialization.
**Remediation:** Declare `pagefront:reviewIncentive` on every review as `none`, `discount`, `free_product`, `sample_program` or `undisclosed`; a publisher that does not know writes `undisclosed`, never nothing.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-absent`, `fires-outside-enum`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-E-009 — Subject sheet URL off the canonical host

**Severity:** error
**Target:** `$.data.about` (the finding sits at the hint)
**Description:** The `about` reference and the `pagefront:sheetUrl` on it share the *canonical host*, as members and parents do in the Collection Sheet ("Identity" in `review.md`; COL-E-005): the subject of a storefront's review sheet is the storefront's own product or organization, so a hint on another host locates nothing a consumer may trust. A hint with no host, an empty or whitespace-only string among them, is treated as absent and skipped.
**Check:** `about` carries `pagefront:sheetUrl` whose *host* differs from the *canonical host* (see Definitions). One finding, at the `pagefront:sheetUrl` path.
**Message:** Sheet URL at `{path}` is on host `{sheetUrlHost}`; the canonical page is on `{host}`.
`{host}` renders `(none)` when `canonical_url` has no host, which is unreachable on Layer-1-valid input.
**Remediation:** Point the subject's `pagefront:sheetUrl` at its sheet on the storefront host, the host of `canonical_url`. A consumer rejects a hint off that host and falls back to the subject's `url`.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#identity`

#### REV-E-010 — Review by an organization

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `author`)
**Description:** This sheet carries consumer reviews. A `Review` whose author is a publication or the merchant is a different trust class and belongs elsewhere ("What this spec does not do" in `review.md`).
**Check:** An entry of `itemListElement` carries an `author` object whose `@type` is `Organization`, `OnlineStore` or `OnlineBusiness`, the organization types the sheet-type dispatch recognises. One finding per entry.
**Message:** Review `{id}` at `{path}` has an `author` of `@type` `{type}`; this sheet carries consumer reviews.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Carry consumer reviews only, each `author` a `Person` with `name` as displayed. An expert, editorial or merchant review is left out of this sheet.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#what-this-spec-does-not-do`

#### REV-E-011 — Translation on a review entry

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the field)
**Description:** `reviewBody` and `name` are the text as the author wrote it; a publisher that shows a translation on its page does not carry it ("Language" in `review.md`).
**Check:** An entry of `itemListElement` carries `workTranslation` or `translationOfWork`. One finding per field present, at its path.
**Message:** Review `{id}` at `{path}` carries `{field}`; the sheet carries originals only.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Remove the translation. Carry the author's text in `reviewBody` and `name` with its language in `inLanguage`; translation is the consumer's operation.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (a `workTranslation` on one entry), `clean`.
**Spec reference:** `review.md#language`

#### REV-E-012 — Product review on an Organization review sheet

**Severity:** error
**Target:** `$.data` (the Check walks `itemListElement`; the finding sits at the entry's `pagefront:reviewSubject`)
**Description:** An Organization review sheet carries the reviews collected about the seller as a seller, and every entry's subject is `seller`: a review collected there is classified by where it was collected, so a `product`, `mixed` or `unclassified` entry on it is an error ("The Organization review sheet" in `review.md`). Entries whose subject is absent or not a string are REV-E-005's.
**Check:** `about` declares a `@type` of `Organization`, `OnlineStore` or `OnlineBusiness`, and an entry of `itemListElement` declares a string `pagefront:reviewSubject` other than `seller`. One finding per entry.
**Message:** Review `{id}` at `{path}` declares `pagefront:reviewSubject` `{subject}` on an Organization review sheet.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** A review on an Organization review sheet is about the seller by where it was collected: set `pagefront:reviewSubject` to `seller`. A review that is in fact about a product belongs in that product's review sheet. An `unclassified` entry has no place on this sheet: classify it as `seller` if it was collected about the seller, or move it to the product's review sheet if it is about a product.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (an Organization review sheet with one `product` entry), `fires-unclassified` (one `unclassified` entry), `clean` (the same sheet with `seller` entries only).
**Spec reference:** `review.md#the-organization-review-sheet`

#### REV-E-013 — Policy or source without its type

**Severity:** error
**Target:** `$.data` (the finding sits at the policy, or at the entry's `pagefront:reviewSource`)
**Description:** `pagefront:reviewPolicy` is one `pagefront:ReviewPolicy` and `pagefront:reviewSource` one `pagefront:ReviewSource` ("The set" and "Pagefront declarations" in `review.md`): every object-valued `pagefront:` property carries a typed value, and the `@type` is what tells a consumer which vocabulary shape it is reading. The schema requires both `@type` values and this rule reports the condition for callers that lint without validating. A policy or source that is absent or not an object is REV-E-002's or REV-E-006's.
**Check:** The data block's `pagefront:reviewPolicy` is an object whose `@type` is absent or not `pagefront:ReviewPolicy`; or an entry of `itemListElement` carries a `pagefront:reviewSource` object whose `@type` is absent or not `pagefront:ReviewSource`. One finding per value.
**Message:** `{field}` at `{path}` {problem}.
The `{field}` placeholder is `pagefront:reviewPolicy` or `pagefront:reviewSource`; `{problem}` carries `` carries no `@type` `` or `` declares `@type` `{value}`, which is not `{expected}` ``; a non-string value renders as its JSON serialization.
**Remediation:** Give the policy `@type` `pagefront:ReviewPolicy` and every source `@type` `pagefront:ReviewSource`.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-missing` (a policy and a source without `@type`), `fires-wrong` (a policy and a source with another `@type`), `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-E-014 — Aspects without their source

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** `pagefront:aspectSource` is required when `pagefront:aspect` is present ("Aspects" in `review.md`): a consumer weights the author's choice, the publisher's tagging and a classifier's inference differently, and aspects whose assigner is unknown cannot be weighted. The schema requires it beside `pagefront:aspect` and this rule reports the condition for callers that lint without validating.
**Check:** An entry carries `pagefront:aspect` and no `pagefront:aspectSource`. One finding per entry, at its path.
**Message:** Review `{id}` at `{path}` carries `pagefront:aspect` without `pagefront:aspectSource`.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Add `pagefront:aspectSource`: `author`, `publisher` or `inferred`, saying who assigned the aspects.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#aspects-pagefrontaspect`

#### REV-E-015 — Rating above 5 without its scale

**Severity:** error
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `reviewRating`)
**Description:** `bestRating` and `worstRating` are required when the scale is not 1 to 5 ("The review entry" in `review.md`). A `ratingValue` above 5 shows another scale is in use, and without its bounds a consumer cannot normalise it; a scale whose values happen to stay at or below 5 is not detected. The schema requires both bounds on a value above 5 and this rule reports the condition for callers that lint without validating.
**Check:** An entry's `reviewRating.ratingValue`, read as a JSON number or a decimal string, exceeds 5, and `bestRating` or `worstRating` is absent or null. One finding per entry.
**Message:** Review `{id}` at `{path}` rates `{value}` with no `{missing}`; a scale other than 1 to 5 declares its bounds.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{missing}` is `bestRating`, `worstRating` or `` bestRating` or `worstRating ``.
**Remediation:** Add `bestRating` and `worstRating` to `reviewRating` wherever the scale is not 1 to 5.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (a rating of 8 with no bounds), `fires-one-bound` (a rating of 8 with `bestRating` alone), `clean` (8 on a declared 0 to 10 scale).
**Spec reference:** `review.md#schemaorg-native`

#### REV-E-016 — Release / schema mismatch

**Severity:** error
**Target:** `$` (the Sheet; the finding sits at the envelope field it reads)
**Description:** The review-sheet counterpart of PDP-E-002, ORG-E-003 and COL-E-003, with the same rationale: the release manifest maps the declared `release` to exactly one Review Sheet spec version, and `$schema` must name it. A Review Sheet declaring the release that bundles Review Sheet spec 0.1.0 points `$schema` at `review/v0.1.0.json`.
**Check:** As PDP-E-002, with the Review Sheet schema the release manifest gives. Silent whenever `$schema` is absent. On the release line, fires when `$schema` is not that schema's URL, at `$['release']`. Silent when the declared `release` is not in the release manifest (REV-E-017 reports that), when the release is listed but bundles no Review Sheet spec (Layer 1 reports that), and when the Sheet carries both `release` and `format_version`. The rule does not run on the legacy line, which has no Review Sheet.
**Message:** {declared} but {found}.
The placeholders carry the same texts as in PDP-E-002, with `Review Sheet spec` in place of `Product Sheet spec`.
**Remediation:** Point `$schema` at the sheet-spec version the declared release bundles (see releases.md), or declare the release that bundles the schema the sheet was written against.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (a release 0.6.0 sheet whose `$schema` names `review/v0.2.0.json`), `clean`, `clean-no-schema`; under the test manifest, which bundles Review Sheet spec 0.1.0 in release 0.6.0.
**Spec reference:** `review.md#the-envelope`

#### REV-E-017 — Unknown release

**Severity:** error
**Target:** `$` (the finding sits at `$['release']`)
**Description:** The review-sheet counterpart of PDP-E-018, ORG-E-004 and COL-E-004, with the same rationale: a `release` the release manifest does not list selects no schema and no rules.
**Check:** The envelope's `release` is a string and equals no release in the release manifest.
**Message:** `release` at `{path}` is `{release}`, which is not a release this catalogue knows ({known}).
**Remediation:** Declare a published commerce release (see releases.md). If the release is newer than this linter, update the linter.
**Introduced:** release 0.6.0
**Applies from:** every declared release, as PDP-E-018; not the legacy line.
**Fixtures:** `fires` (release `9.9.9`), `clean`.
**Spec reference:** `review.md#the-envelope`

#### REV-W-001 — Empty `itemListElement`

**Severity:** warning
**Target:** `$.data.itemListElement`
**Description:** The array MAY be empty: a subject with no review yet has one ("Required core fields" in `review.md`). An emission pipeline that lost the reviews produces the same shape, so the warning asks for review and is no failure. An absent `itemListElement` is Layer 1's concern.
**Check:** `itemListElement` is an array with no entries.
**Message:** `itemListElement` at `{path}` is empty: the sheet carries no review.
**Remediation:** Confirm the subject has no review under the declared policy. If the publisher shows reviews for it, list them.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#required-core-fields`

#### REV-W-002 — Curated set without a policy page

**Severity:** warning
**Target:** `$.data['pagefront:reviewPolicy']`
**Description:** A `curated` policy SHOULD carry `pagefront:reviewPolicy.url` ("The set" in `review.md`): a publisher that selects which reviews to show states its criteria somewhere a reader can go. The schema leaves the conditional to this rule.
**Check:** The policy's `collection` is `curated` and its `url` is absent, empty or whitespace-only. One finding, at the policy.
**Message:** `pagefront:reviewPolicy` at `{path}` declares `collection` `curated` and no `url`.
**Remediation:** Add `url`, the human-readable page that states how reviews are selected for display.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean` (a curated set with its policy page).
**Spec reference:** `review.md#the-set-pagefrontreviewpolicy`

#### REV-W-003 — Duplicate review

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** `@id` is the key a consumer deduplicates on ("The review entry" in `review.md`). The same `@id` twice in one sheet is a merge error in the producer, and a consumer deduplicating on `@id` silently drops one. The first occurrence stands; every later one is reported.
**Check:** An entry of `itemListElement` carries an `@id` (a non-blank string) equal, by exact string, to the `@id` of an earlier entry in the array. One finding per repeated entry, at its path, naming the path of the first occurrence.
**Message:** Review `{id}` at `{path}` repeats the entry at `{first}`.
**Remediation:** Keep one entry per review. A review carried in two language sheets appears once in each, under the same `@id`.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-W-004 — Personal data on the author

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `author`)
**Description:** `author` is a `Person` with `name` as displayed and no other personal data ("The review entry" in `review.md`).
**Check:** An entry's `author` is an object carrying `email`, `telephone` or `address`. One finding per field present.
**Message:** Review `{id}` at `{path}` carries `{field}` on its `author`; a review carries the name as displayed and no other personal data.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Remove `email`, `telephone` and `address` from `author`; keep `name` as the page displays it.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (an `email` on the author), `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-W-005 — Platform source without a name

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `pagefront:reviewSource`)
**Description:** A `third_party` or `marketplace` source SHOULD carry `pagefront:reviewSource.name` ("Pagefront declarations" in `review.md`): the platform's name is what a consumer checks the review against. The schema leaves the conditional to this rule.
**Check:** An entry's `pagefront:reviewSource` is an object whose `kind` is `third_party` or `marketplace` and whose `name` is absent, empty or whitespace-only. One finding per entry.
**Message:** Review `{id}` at `{path}` names a `{kind}` source without `name`.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Add `name`, the review platform's or marketplace's name, and `url`, the review on that platform, to `pagefront:reviewSource`.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-W-006 — Platform verification without a platform

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** `platform_verified` means a third-party platform asserts the purchase under its own scheme, so `pagefront:reviewSource.kind` is then `third_party` or `marketplace` ("Pagefront declarations" in `review.md`); a `first_party` or `imported` source names no platform that could.
**Check:** An entry's `pagefront:purchaseVerification` is `platform_verified` and its `pagefront:reviewSource.kind` is `first_party` or `imported`. One finding per entry, at its path.
**Message:** Review `{id}` at `{path}` is `platform_verified` with a `{kind}` source.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Name the platform that asserts the purchase in `pagefront:reviewSource` (`third_party` or `marketplace`), or declare the verification the publisher established itself: `order_matched`, `post_purchase_invitation`, `none` or `undisclosed`.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#pagefront-declarations`

#### REV-W-007 — Subject and aspects disagree

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `pagefront:aspect`)
**Description:** The aspect list is split along the subject line ("Aspects" in `review.md`). A `product` review whose every aspect is seller-side, or a `seller` review whose every aspect is product-side, declares one thing and details another. A `mixed` review never fires, an entry whose `pagefront:reviewSubject` is `unclassified` is not judged (REV-W-012 covers it), and aspects outside the closed list are not judged.
**Check:** An entry's `pagefront:reviewSubject` is `product` and every value of the closed list its `pagefront:aspect` entries carry is seller-side (`delivery`, `customer_service`, `returns`, `packaging`, `payment`, `communication`); or the subject is `seller` and every such value is product-side (`quality`, `fit`, `durability`, `value`, `ease_of_use`, `appearance`, `as_described`, `performance`, `comfort`, `taste`). Silent when no aspect of the closed list is carried. One finding per entry.
**Message:** Review `{id}` at `{path}` declares `pagefront:reviewSubject` `{subject}` and every aspect it carries is {side}-side.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{side}` is `seller` or `product`.
**Remediation:** Declare the subject the aspects describe: `seller` for delivery, service, returns, packaging, payment and communication, `product` for the product's qualities, `mixed` where the text covers both.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-product` (a product review with delivery and returns aspects), `fires-seller` (a seller review with product aspects), `clean`.
**Spec reference:** `review.md#aspects-pagefrontaspect`

#### REV-W-008 — Review text without its language

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries)
**Description:** An entry carrying `reviewBody` or `name` SHOULD carry `inLanguage` ("The review entry" in `review.md`): a review is in its author's language, which the sheet's own `inLanguage` does not state ("Language"). The schema leaves the conditional to this rule.
**Check:** An entry carries a non-blank `reviewBody` or `name` and no non-blank `inLanguage`. One finding per entry, at its path.
**Message:** Review `{id}` at `{path}` carries text without `inLanguage`.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Add `inLanguage` to the entry, the BCP 47 tag of the language the author wrote in.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#language`

#### REV-W-009 — Media from an imported source

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `associatedMedia`)
**Description:** Media provenance is weaker than text provenance ("Linter rules" in `review.md`): `associatedMedia` on a review whose origin was not retained is reported for review.
**Check:** An entry carries `associatedMedia` and its `pagefront:reviewSource.kind` is `imported`. One finding per entry.
**Message:** Review `{id}` at `{path}` carries `associatedMedia` from an `imported` source.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Confirm the media came with the review. Where its origin is not retained, leave `associatedMedia` out.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-W-010 — Variant bought without the data that knows it

**Severity:** warning
**Target:** `$.data` (the Check walks `itemListElement`; the finding sits at the entry's `itemReviewed`)
**Description:** `itemReviewed` is the variant the author bought, purchase data the publisher holds only when it matched an order or sent the invitation, and only on a sheet whose subject is a `ProductGroup` ("The review entry" in `review.md`). It is never the author's claim.
**Check:** An entry carries `itemReviewed` and its `pagefront:purchaseVerification` is neither `order_matched` nor `post_purchase_invitation`; or an entry carries `itemReviewed` and `about` declares a `@type` other than `ProductGroup`. One finding per condition met, at the field.
**Message:** Review `{id}` at `{path}` carries `itemReviewed` {problem}.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`. `{problem}` carries `` with `pagefront:purchaseVerification` `{value}` `` or `` on a sheet whose subject is a `{type}` ``.
**Remediation:** Carry `itemReviewed` only where the publisher knows the order line (`order_matched` or `post_purchase_invitation`) and the subject is a `ProductGroup`; otherwise leave it out. It is purchase data, never the author's claim.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires-verification` (`itemReviewed` on a review verified `none`), `fires-subject` (`itemReviewed` on a standalone `Product` subject), `clean`.
**Spec reference:** `review.md#schemaorg-native`

#### REV-W-011 — `numberOfItems` and the list disagree

**Severity:** warning
**Target:** `$.data` (the finding sits at `numberOfItems`)
**Description:** `numberOfItems` equals the array length and exists so a consumer can tell a truncated document from a whole one ("Size and ordering" in `review.md`). Silent when the field is absent.
**Check:** The data block carries `numberOfItems` and its value is not equal to the length of `itemListElement` (0 when the array is absent or not an array). One finding.
**Message:** `numberOfItems` at `{path}` is {declared}; `itemListElement` carries {actual} entries.
A non-number `{declared}` renders as its JSON serialization.
**Remediation:** Set `numberOfItems` to the length of `itemListElement`, or leave it out.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `review.md#size-and-ordering`

#### REV-W-012 — Unclassified review with aspects

**Severity:** warning
**Target:** `$.data.itemListElement` (the Check walks the entries; the finding sits at the entry's `pagefront:aspect`)
**Description:** `unclassified` says no one has read the review for its subject; aspects are a classification, so a producer MUST NOT emit the two together ("Pagefront declarations" in `review.md`). An entry carrying both has been classified and declares otherwise.
**Check:** An entry's `pagefront:reviewSubject` is `unclassified` and its `pagefront:aspect` is an array with at least one entry. One finding per entry.
**Message:** Review `{id}` at `{path}` is `unclassified` and carries `pagefront:aspect` entries; aspects are a classification.
The `{id}` placeholder renders the entry's `@id`; when absent, the fixed fallback `(no @id)`.
**Remediation:** Declare the subject the aspects show (`product`, `seller` or `mixed`), or remove the aspects from a review no one has classified.
**Introduced:** release 0.6.0
**Applies from:** release 0.6.0; not the legacy line.
**Fixtures:** `fires` (an `unclassified` review with aspects), `clean` (the minimum entry: the four declarations as `undisclosed` and `unclassified`, no aspects).
**Spec reference:** `review.md#pagefront-declarations`

## Commerce Catalog Feed rules

The catalog-feed catalogue, applying to Commerce Catalog Feeds ([`feed.md`](feed.md)) only, per the sheet-type dispatch described at the top of this document: a document whose `$schema` path contains `/spec/commerce/feed/`, or whose data block is a `DataFeed` carrying `pagefront:market`. Layer 1 for this type is the Catalog Feed JSON Schema the release bundles (`../schemas/feed/`; [`feed.json`](feed.json) is its editable head); these rules assume a schema-valid Feed. The schema enforces the envelope (no `canonical_url`, no `sheet_url`, no `format_version`), the array form of `@context` with the `pagefront` prefix, the shape of the market and of the feed entries, exactly one entry in each element's `offers`, and, from Catalog Feed spec 0.2.0, the presence and type of `pagefront:coverage` and `numberOfItems` and the presence and form of `license`, so this catalogue has no counterpart of PDP-E-003 and no envelope version rules of its own: a `release` the manifest does not list, and a release that bundles no Catalog Feed schema, are Layer 1 reports. A Feed carries no `canonical_url`: where these rules say *the Feed's host*, they mean the *host* (see Definitions) of the data block's `@id`, the exact-string identity the Feed is minted on. The error rules check the two hosts (FEED-E-001, FEED-E-002), the one-market rule (FEED-E-003), the one-offer rule (FEED-E-004), the one-language rule (FEED-E-005), the element count (FEED-E-006) and a duplicated element (FEED-E-008, superseding the retired FEED-W-002); the warnings report markup in a description (FEED-W-001), a partial Feed without a description (FEED-W-003), a license outside the recognized set (FEED-W-004) and an SPDX identifier the SPDX License List does not register (FEED-W-005). FEED-E-007 is reserved for a linter that reads the Feed an entry names, FEED-E-009 for one that reads the files of a split set and compares their coverage, and FEED-E-010 for one that compares their `generated_at`; FEED-W-006 is reserved for a linter that reads the organization sheet a Feed names. No rule checks a `complete` against the catalogue: the publisher's rule of "Completeness" in `feed.md` is established at the source of truth, the platform's catalogue, which no linter sees; a false `complete` is the publisher's error, and FEED-W-003 reports the one thing a `partial` Feed can get wrong in the file. Every rule applies from release 0.7.0 and never to the legacy line, which has no Catalog Feed. The organization sheet's side of the Feed, `pagefront:catalogFeed`, is ORG-W-014, with ORG-E-010 reserved for a linter that reads the Feed an entry names.

### Errors

#### FEED-E-001 — Provider sheet URL off the Feed's host

**Severity:** error
**Target:** `$.data.provider` (the finding sits at `pagefront:sheetUrl`)
**Description:** The Feed's `provider` is the publishing organization, in the organization-reference shape, and its `pagefront:sheetUrl` names the Commerce Organization Sheet on the Feed's host. The ground is the identity sentence of "Identity and host rules" in `feed.md`: a Feed's `@id` is its own URL on the storefront origin, so the Feed's host is that `@id`'s host. A Feed is served by the storefront it lists, and that storefront's organization sheet is the one that references it back in `pagefront:catalogFeed`. A reference on another host names a publisher the Feed's host does not vouch for.
**Check:** `provider` is an object carrying `pagefront:sheetUrl` whose *host* differs from the Feed's host. A value with no host is treated as absent and skipped (the schema requires the field).
**Message:** Provider sheet URL at `{path}` is on host `{sheetUrlHost}`; the Feed is on `{host}`.
**Remediation:** Point `pagefront:sheetUrl` at the organization sheet on the Feed's own host, the host of the data block's `@id`. A Feed is served by the storefront it lists.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (a provider sheet on another host), `clean`, `clean-earlier-release` (release 0.6.0, which bundles no Feed: Layer 1 reports it and this rule is gated off).
**Spec reference:** `feed.md#identity-and-host-rules`

#### FEED-E-002 — Element sheet URL off the Feed's host

**Severity:** error
**Target:** `$.data.dataFeedElement[*]` (the finding sits at the element's `pagefront:sheetUrl`)
**Description:** Every element restates one Product Sheet of the storefront, named by its `pagefront:sheetUrl` on the Feed's host, the host of the Feed's `@id`, which is its own URL on the storefront origin ("Identity and host rules" and "Linking contract" in `feed.md`): the Feed never introduces a product the storefront has no sheet for. An element whose sheet URL is on another host restates a sheet that is not this storefront's.
**Check:** An element carrying `pagefront:sheetUrl` whose *host* differs from the Feed's host. A value with no host is treated as absent and skipped (the schema requires the field). One finding per element.
**Message:** Element sheet URL at `{path}` is on host `{sheetUrlHost}`; the Feed is on `{host}`.
**Remediation:** Point `pagefront:sheetUrl` at the element's Product Sheet on the Feed's own host, or leave the element out: a Feed restates the storefront's own sheets.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires`, `clean`.
**Spec reference:** `feed.md#linking-contract`

#### FEED-E-003 — Offer currency outside the Feed's market

**Severity:** error
**Target:** `$.data.dataFeedElement[*]` (the finding sits at the offer's `priceCurrency`)
**Description:** One market per Feed: `pagefront:market` names the country and the currency, and every element's offer is the offer for that market, priced in that currency ("Data block" in `feed.md`). An offer in another currency belongs to another Feed, listed in `pagefront:availableFeeds`.
**Check:** For each entry of an element's `offers`, a `priceCurrency` that is a string and differs, by exact string, from `pagefront:market.priceCurrency`. Silent when the market states no currency or the offer none (the schema requires both). One finding per offer.
**Message:** Offer at `{path}` is priced in `{currency}`; the Feed's market is in `{market}`.
**Remediation:** Put the offer for this market in the element, or publish the other currency's offers in the Feed for that market, listed in `pagefront:availableFeeds`.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (an offer in USD in a EUR Feed), `clean`.
**Spec reference:** `feed.md#data-block`

#### FEED-E-004 — Element without exactly one Offer

**Severity:** error
**Target:** `$.data.dataFeedElement[*]` (the finding sits at the element's `offers`)
**Description:** A Feed element is one sellable offer for one variant in one market ("Element" in `feed.md`): its `offers` carries exactly one entry, an `Offer`. A product with several offers in the market is several elements, one per offer. An `AggregateOffer` is never an element: a range is not a row. The schema rejects the same shapes; this rule reports them for callers that lint without validating.
**Check:** An element whose `offers` is absent, is an array of other than one entry, or is a single value, or whose one entry is an object with `@type` other than `Offer` (an `AggregateOffer` among them). One finding per element.
**Message:** Element at `{path}` carries {found}; a Feed element carries exactly one `Offer`.
The `{found}` placeholder renders `<n> offers`, `an AggregateOffer`, or `an entry that is no Offer`.
**Remediation:** Give the element the one Offer for the Feed's market. A product with several offers in the market is several elements, one per offer, each with its own `@id`. A price range is no element: list the offers.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires-none` (no offer), `fires-several` (two offers), `fires-aggregate` (an `AggregateOffer`), `clean`.
**Spec reference:** `feed.md#element`

#### FEED-E-005 — Element language outside the Feed's

**Severity:** error
**Target:** `$.data.dataFeedElement[*]` (the finding sits at the element's `inLanguage`)
**Description:** One language per Feed: the data block's `inLanguage` is the language of every element's `name` and `description` ("Data block" in `feed.md`). An element MAY repeat it; an element that declares another language belongs to another Feed, listed in `pagefront:availableFeeds`.
**Check:** An element carrying `inLanguage` as a string that differs, by exact string, from the data block's `inLanguage`. Silent on an element without the field, and when the Feed states no language (the schema requires it). One finding per element.
**Message:** Element at `{path}` declares `inLanguage` `{language}`; the Feed is in `{feedLanguage}`.
**Remediation:** Put the element's text in the Feed's language and drop its `inLanguage`, or publish the other language's elements in the Feed for that language, listed in `pagefront:availableFeeds`.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (an element in `fr` in an `en` Feed), `clean`, `clean-same-language` (an element repeating the Feed's language).
**Spec reference:** `feed.md#data-block`

#### FEED-E-006 — Element count differs from the elements

**Severity:** error
**Target:** `$.data` (the finding sits at `numberOfItems`)
**Description:** `numberOfItems` is the count of elements in this file, equal to the length of `dataFeedElement`, so that a consumer tells a truncated download from a small catalogue ("Completeness" in `feed.md`). A count that differs from the array is a Feed typed by hand or assembled from parts, and the consumer cannot tell which of the two numbers is right. Catalog Feed spec 0.2.0 requires the field; a Feed declaring release 0.7.0 carries it at will, and the rule reads it wherever it is present.
**Check:** The data block carries `numberOfItems` as a number and `dataFeedElement` as an array, and the number differs from the array's length. Silent when either is absent or of another type (the schema's). One finding.
**Message:** `numberOfItems` at `{path}` is {declared}; `dataFeedElement` carries {counted} elements.
**Remediation:** Regenerate the Feed: the count is derived from `dataFeedElement` when the file is written, never typed.
**Introduced:** catalogue 0.28.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (a count of 3 over two elements), `clean`, `clean-empty` (an empty Feed counting 0).
**Spec reference:** `feed.md#completeness`

#### FEED-E-007 — Entry count differs from the Feed it names (reserved)

**Severity:** error
**Target:** `$.data['pagefront:availableFeeds'][*]`
**Description:** Reserved and awaiting implementation. An entry of `pagefront:availableFeeds` MAY carry `numberOfItems`, the count of the Feed it names, so that a consumer sizes a split set before fetching it ("Completeness" in `feed.md`); an entry whose count differs from the named Feed's own `numberOfItems` is stale. Checking it needs the named Feed, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires when an entry's `numberOfItems` differs from the `numberOfItems` of the Feed fetched at the entry's `url`, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with Catalog Feed spec 0.2.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `feed.md#completeness`

#### FEED-E-008 — Duplicate element

**Severity:** error
**Target:** `$.data.dataFeedElement` (one finding per repeated entry, at the entry's path)
**Description:** An element's `@id` is the join key back to its sheet and the platforms' row id ("Element" in `feed.md`): the same `@id` twice is a duplicated row, which the platforms reject or merge, and a consumer writes no row for the repeat. A product with several offers in the market is several elements with distinct `@id`s minted on the offer, so a repeat is a producer that emitted one offer twice. An element with no `@id` is no element and fails Layer 1, since the schema requires the field. Supersedes FEED-W-002, which reported the same condition as a warning.
**Check:** Two entries of `dataFeedElement` with the same non-blank `@id`, by exact string. One finding per later entry, at its own path, naming the index of the first.
**Message:** Element `{id}` at `{path}` repeats the element at `{first}`.
**Remediation:** Keep one element per offer. A product with several offers in the market is several elements with distinct `@id`s minted on the offer.
**Introduced:** catalogue 0.29.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (the same element twice), `clean` (two distinct elements).
**Spec reference:** `feed.md#element`

#### FEED-E-009 — Split files disagree on coverage (reserved)

**Severity:** error
**Target:** `$.data['pagefront:coverage']`
**Description:** Reserved and awaiting implementation. Completeness is a property of a split set, and each file carries `pagefront:coverage` for the whole set ("Completeness" in `feed.md`); files that disagree are no set, and a consumer writes no row from them and retires nothing on them. Checking it needs the other files of the set, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires on a Feed whose `pagefront:coverage` differs from the `pagefront:coverage` of a Feed fetched at the `url` of one of its `pagefront:availableFeeds` entries for the same `pagefront:market` and `inLanguage`, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with Catalog Feed spec 0.2.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `feed.md#completeness`

#### FEED-E-010 — Split files differ in generation (reserved)

**Severity:** error
**Target:** `$.generated_at`
**Description:** Reserved and awaiting implementation. A split set is written in one run, and every file of it carries the same `generated_at`; files whose values differ are no set, and completeness holds over files whose `generated_at` match, whatever time each was fetched ("Splits" under "Completeness" in `feed.md`). Checking it needs the other files of the set, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires on a Feed whose `generated_at` differs from the `generated_at` of a Feed fetched at the `url` of one of its `pagefront:availableFeeds` entries for the same `pagefront:market` and `inLanguage`, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with Catalog Feed spec 0.2.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `feed.md#completeness`

### Warnings

#### FEED-W-001 — Element description with markup

**Severity:** warning
**Target:** `$.data.dataFeedElement[*]` (the finding sits at the element's `description`)
**Description:** An element's `description` is plain text: the producer strips the page's HTML when deriving the element, since the platforms reject markup in a description ("Element" in `feed.md`). A tag or a character entity left in the text is a derivation the producer did not finish.
**Check:** An element whose `description` is a string containing an HTML tag (`<` followed by a letter, `/` or `!`, up to `>`) or a character entity (`&` followed by a name or a numeric reference and `;`). One finding per element, naming the first match.
**Message:** Description at `{path}` contains markup (`{markup}`); the platforms reject it.
**Remediation:** Strip tags and decode entities when deriving the element from the sheet: the description is plain text.
**Introduced:** release 0.7.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (a `<br>` and an `&amp;`), `clean`.
**Spec reference:** `feed.md#element`

#### FEED-W-002 — Duplicate element (retired)

**Severity:** warning
**Target:** `$.data.dataFeedElement`
**Description:** Retired in catalogue 0.29.0, superseded by FEED-E-008. The rule warned when two entries of `dataFeedElement` carried the same `@id`. "Element" in `feed.md` now makes the repeat an error: a consumer writes no row for it, and the platforms reject or merge the duplicated row.
**Introduced:** release 0.7.0
**Deprecated in:** catalogue 0.29.0
**Superseded by:** FEED-E-008
**Spec reference:** `feed.md#element`

#### FEED-W-003 — Partial Feed without a description

**Severity:** warning
**Target:** `$.data` (the finding sits at `pagefront:coverage`)
**Description:** A `partial` Feed is one whose provider knowingly left offers out, and its `description` says which ("Completeness" in `feed.md`): a consumer retires nothing on its strength and reads the description to learn what the Feed covers. A `partial` Feed with no description tells the consumer only that something is missing.
**Check:** The data block's `pagefront:coverage` is `partial` and `description` is absent, no string, or empty once trimmed. One finding.
**Message:** Coverage at `{path}` is `partial` and the Feed has no `description` saying what is left out.
**Remediation:** Say in `description` which offers the Feed leaves out, or list them all and declare `complete`.
**Introduced:** catalogue 0.28.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (no description), `fires-blank` (a whitespace description), `clean` (a description naming what is left out), `clean-complete` (a `complete` Feed with no description).
**Spec reference:** `feed.md#completeness`

#### FEED-W-004 — License outside the recognized set

**Severity:** warning
**Target:** `$.data` (the finding sits at `license`, or at the data block when the field is absent)
**Description:** A Feed's `license` is the merchant's statement of what a consumer may do with the Feed's data and text ("License" in `feed.md`). Four identifiers permit indexing and redistribution: `CDLA-Permissive-2.0`, `CC0-1.0`, `CC-BY-4.0` and `ODC-By-1.0`. Any other value, an identifier or a URL, means a consumer MAY read the Feed and MUST NOT redistribute its content, and so does an absent value under a release whose schema leaves the field optional; the head requires it. The finding names the value, so that a merchant who did not choose sees what the default of their platform or their own terms page amounts to.
**Check:** The data block's `license` is absent, no string, blank, or a string that is not one of the four identifiers of the recognized set, by exact string. The set is read from `RECOGNIZED_FEED_LICENSES`, the one copy `feed.md` names. One finding, at `license` where the field is present and at the data block otherwise, `{license}` rendering `(none)` for an absent or blank value.
**Message:** License `{license}` at `{path}` is outside the recognized set: consumers MAY read this Feed and MUST NOT redistribute its content.
**Remediation:** Set `license` to `CDLA-Permissive-2.0` unless the merchant has a reason to choose otherwise; the recognized set is listed under "License" in feed.md.
**Introduced:** catalogue 0.30.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (an SPDX identifier outside the set), `fires-url` (a URL to the shop's own terms), `fires-absent` (no `license`, at release 0.7.0), `clean` (`CDLA-Permissive-2.0`).
**Spec reference:** `feed.md#license`

#### FEED-W-005 — Unregistered SPDX identifier

**Severity:** warning
**Target:** `$.data` (the finding sits at `license`)
**Description:** `license` is an SPDX license identifier or an absolute `https` URL ("License" in `feed.md`). A value with the form of an identifier, letters, digits, hyphens and periods, that the SPDX License List does not register is a typo, a version that does not exist, or a name of the merchant's own, and it names no license a consumer can read. The list is vendored in the linter (`src/rules/spdx-license-ids.ts`, generated from the SPDX License List release the message names by `scripts/update-spdx-license-ids.mjs`); a new release of the list is a pull request that reruns the script.
**Check:** The data block's `license` is a string matching `^[A-Za-z0-9.-]+$` and, compared without regard to case as SPDX matches identifiers, is not in the vendored SPDX License List, deprecated identifiers included. A URL is never checked here. One finding, at `license`.
**Message:** License `{license}` at `{path}` has the form of an SPDX identifier and is not in the SPDX License List ({version}).
**Remediation:** Use the identifier as the SPDX License List spells it (https://spdx.org/licenses/), or an absolute https URL to the license text.
**Introduced:** catalogue 0.30.0
**Applies from:** release 0.7.0; never to the legacy line.
**Fixtures:** `fires` (`CDLA-Permissive-2`, a version that does not exist; FEED-W-004 fires beside it), `clean` (`CC0-1.0`).
**Spec reference:** `feed.md#license`

#### FEED-W-006 — Sibling Feed the organization sheet does not list (reserved)

**Severity:** warning
**Target:** `$.data['pagefront:availableFeeds'][*]`
**Description:** Reserved and awaiting implementation. `pagefront:availableFeeds` is navigation within the set the organization sheet lists ("Linking contract" in `feed.md`): a consumer follows an entry to a split of the Feed it is reading, the same market and language, and otherwise only to a Feed the organization sheet's `pagefront:catalogFeed` names. An entry for another market or language that the organization sheet does not list points a consumer at a Feed the shop has not declared, and the consumer does not follow it. Checking it needs the organization sheet, and this catalogue judges one document at a time; the number is reserved so that a linter that fetches, when one exists, keeps the ID the spec names.
**Check:** None. The rule has no implementation yet; when implemented, it fires on an entry of `pagefront:availableFeeds` whose `pagefront:market` or `inLanguage` differs from the Feed's own and whose `url` no entry of the organization sheet's `pagefront:catalogFeed` carries, the sheet being the one `provider.pagefront:sheetUrl` names, and is skipped, the report saying so, where the linter does not fetch.
**Message:** None.
**Remediation:** None.
**Introduced:** reserved with Catalog Feed spec 0.2.0
**Applies from:** not applicable.
**Fixtures:** none.
**Spec reference:** `feed.md#linking-contract`

## Status

1. **Scoring rubric integration.** Resolved: [`scoring.md`](scoring.md) (in this directory) is the non-normative dimension taxonomy. Weighted rubrics are consumer-side and reference rule IDs at their own discretion; no catalogue work is pending on scoring.
2. **Case study validation.** The three case studies (Nitto, Kimaï, AFS Blackbird) are at release 0.5.0, re-derived from the live sites on 2026-09-04, and each writeup records its linter result. Linting the case studies on every catalogue change is the loop that surfaces missing rules.

## Changelog

The changelog, with its Unreleased entries, is [`rules-changelog.md`](rules-changelog.md).
