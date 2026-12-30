# Commerce Catalog Feed

Status: normative spec.
Catalog Feed spec version: 0.2.0
Commerce release: 0.8.0
Schema.org version targeted: 30.0 (2026-03-19)

The Commerce Catalog Feed is the Pagefront document that lists a storefront's sellable offers in bulk: one `Product` element per variant per offer, for one market and one language, in the vocabulary the Product Sheet already uses. It exists so that the flat product feeds the platforms ingest (Google Merchant Center, Meta Catalog, the OpenAI product feed, and whoever comes next) are produced from one Pagefront file by a mapping table, in place of a crawl of the collection tree and a fetch of every product sheet.

It is a Feed and no Sheet. A Sheet describes a page; a catalogue has no page, which is why [`organization.md`](organization.md) and [`collection.md`](collection.md) say no catalog sheet is planned, and that decision stands. The Feed has no `canonical_url`, no `alternate` link discovers it, and it is reached only by reference from the Commerce Organization Sheet. The Product Sheets stay authoritative; the Feed restates what they say, for bulk ingestion.

## Purpose

Checked 2026-12-04 against each platform's own specification, the three feeds are one shape:

| | Google Merchant Center | Meta Catalog | OpenAI product feed |
|---|---|---|---|
| Row | one item, at variant level; `item_group_id` groups | one item, at variant level; `item_group_id` | one item (`item_id`); `group_id` with `listing_has_variations` |
| Required on every row | `id`, `title`, `description`, `link`, `image_link`, `availability`, `price`; `brand` for new products | `title`, `link`, `image_link`, `price`, `availability`, `condition`; `description` and one of `gtin`, `mpn`, `brand` for ads | `item_id`, `title`, `description`, `url`, `image_url`, `availability`, `price`, `brand`, `seller_name`, `target_countries`, `store_country` |
| Delivery | file or API, per target country and language | file or API, scheduled fetch | JSONL, CSV or TSV, per market |
| Price form | `79.99 EUR`, tax rules per country | `9.99 EUR`, one currency per feed | `79.99 USD` |

Three things follow. The row is the offer for one variant in one market. Every required field is already in a Product Sheet's data block. Every platform partitions by market, country and currency, and by language, so the Feed does too.

## Base type

The `data` block roots on Schema.org **`DataFeed`**, its own type for a bulk listing, and its elements ride in `dataFeedElement`. `ItemList`, `OfferCatalog` and `ProductGroup` are never the base of a Feed.

## Envelope

The keys of a Sheet's envelope where they apply, so that Layer 1 reuses its checks; the page-bound keys are absent.

```json
{
  "$schema": "https://themachineweb.org/pagefront/spec/commerce/feed/v0.2.0.json",
  "release": "0.8.0",
  "schema_org_version": "30.0",
  "generated_at": "2026-12-04T18:00:00Z",
  "expires_at": "2026-12-11T18:00:00Z",
  "feed_url": "https://merchant.com/pagefront/commerce/feed/fr-eur.fr.json",
  "data": { "...": "..." }
}
```

- **`$schema`** *(required)*: this spec's schema for the declared release, `feed/v0.2.0.json`. It MUST name the version the release table bundles.
- **`release`** *(required)*: the commerce release the Feed is written against. A release the manifest does not list, and a release that bundles no Catalog Feed schema, are Layer 1 reports.
- **`schema_org_version`** *(required)*.
- **`generated_at`** *(required)*, **`expires_at`** *(required)*: `generated_at` is the same on every file of a split set, which is written in one run ("Splits" under "Completeness"). `expires_at` is the time by which the publisher will have regenerated the Feed, as "The envelope" in [`product.md`](product.md#the-envelope) defines it. It is required here where a Sheet recommends it: a Feed is always built by a schedule or a job, so the publisher always knows the interval, and consumers fetch Feeds in bulk, so the schedule is what spares the shop. It is counted from the Feed's most recent rebuild, and a rebuild that changes no element advances it alone, as the same section says. It SHOULD be no longer than the shortest `expires_at` among the sheets the Feed restates, where those carry one.
- **`feed_url`** *(optional)*: the address the Feed is served from as known at generation time, informational, as `sheet_url` is on a Sheet. Where present it equals the data block's `@id`.
- **`data`** *(required)*.

`canonical_url`, `sheet_url` and `format_version` are rejected: the Feed has no page and no legacy draft line. A file carrying one of them is no Feed.

## Data block

Required: `@context`, `@type`, `@id`, `name`, `inLanguage`, `provider`, `dateModified`, `license`, `pagefront:market`, `pagefront:coverage`, `numberOfItems`, `dataFeedElement`. Optional: `description`, `pagefront:availableFeeds`.

- **`@context`**: the array form `["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`, as every Feed uses `pagefront:market`; the schema requires the array form carrying the inline prefix object or the context document. See "How to use this vocabulary" in [`vocabulary.md`](vocabulary.md#how-to-use-this-vocabulary).
- **`@type`**: `"DataFeed"`.
- **`@id`**: the Feed's own URL on the storefront origin, the address it is served from: a Feed has no page, so its address is its identity ("Identity and host rules"). An exact string, one per host, market and language. Its host is the Feed's host.
- **`name`**: the Feed's name, in `inLanguage`.
- **`inLanguage`**: one language per Feed, a BCP 47 tag. Every element's `name` and `description` are in it. Check: FEED-E-005 (an element declaring another language).
- **`provider`**: the publishing organization, in the organization-reference shape (`@type`, `@id`, `pagefront:sheetUrl` required; `name` and `url` recommended, `name` so that a mapping needs no second fetch for a seller name). The organization sheet is on the Feed's host. Check: FEED-E-001.
- **`dateModified`**: when the Feed's content last changed.
- **`license`**: the license under which the merchant publishes the Feed's data and text: an SPDX license identifier (`https://spdx.org/licenses/`; letters, digits, hyphens and periods) or an absolute `https` URL to a license text. Free text is refused at Layer 1. The grant is explicit: no license is granted by publishing, by this specification or by implication, and a Feed without the field fails Layer 1. The value is the merchant's own statement, written where they made it; the Feed restates what the merchant published and grants nothing of its own. The recommended value, the recognized set and what any other value means are in "License". Checks: FEED-W-004 (a value outside the recognized set), FEED-W-005 (an identifier the SPDX License List does not register).
- **`pagefront:market`**: `{ "addressCountry": "FR", "priceCurrency": "EUR" }`, an ISO 3166-1 alpha-2 code and an ISO 4217 code, nothing else, no `@type`. One market per Feed: every element's offer is the offer for that country, priced in that currency. Check: FEED-E-003 (an offer in another currency).
- **`pagefront:coverage`**: `"complete"` or `"partial"`, with no default. `complete`: every sellable offer of `provider` in `pagefront:market` and `inLanguage` is an element, the price-on-request and the priceless unavailable offers included ("Element"). `partial`: the provider knowingly left offers out, and `description` says which. The rule and what a consumer does with it are in "Completeness". Check: FEED-W-003 (`partial` with no `description`).
- **`numberOfItems`**: the number of elements in this file, a non-negative integer equal to the length of `dataFeedElement`. Derived from the array when the file is written, never typed. Check: FEED-E-006.
- **`pagefront:availableFeeds`**: the sibling Feeds of the same storefront, for other markets, other languages and the splits of a large catalogue, as feed entries; the Feed-level analogue of `pagefront:availableLanguages`. An entry MAY carry `numberOfItems`, the count of the Feed it names ("Completeness").
- **`dataFeedElement`**: the elements ("Element"), as an array. It MAY be empty; an empty `complete` Feed states that the provider sells nothing in the market ("Completeness").

**Feed entry.** The one reference shape, used by `pagefront:availableFeeds` here and by `pagefront:catalogFeed` on the organization sheet: `{ "@type": "DataFeed", "url", "inLanguage", "pagefront:market" }`, all four required. An entry in `pagefront:availableFeeds` MAY add `numberOfItems`; the organization sheet's entry carries the four members and nothing else. No entry-level term is minted. The entry and the Feed it names are one storefront's two statements of the same Feed, and they agree: a fetched Feed whose `pagefront:market` or `inLanguage` differs from the entry that named it is discarded by the consumer ("Linking contract"). Check: ORG-E-010 (reserved, for a linter that reads the named Feed).

Delta feeds are outside this version: platforms ingest full feeds, and a mode nobody consumes yet earns no terms ("Decisions and their grounds").

## Completeness

A Feed declares its completeness in `pagefront:coverage`. There is no default: a Feed without the field fails Layer 1, and a consumer reads no completeness into a file that states none.

- **`complete`**: every sellable offer of `provider` in `pagefront:market` and `inLanguage` is an element. Absence is then a statement: an offer that is not an element is not offered in that market. A consumer MAY retire an offer it holds when a later `complete` Feed, by `dateModified`, from the same `provider`, `pagefront:market` and `inLanguage` omits it. `complete` is unconditional: the later Feed retires every offer it omits, and an empty `complete` Feed states that the provider sells nothing in that market. The spec sets no guard on the size of a drop; whether a drop is plausible is an index's judgment, made outside the Feed. This is the removal a delta feed would otherwise carry; delta feeds stay outside this version.
- **`partial`**: the provider knowingly left offers out, and `description` says which. A consumer MUST NOT retire anything on the strength of a `partial` Feed. Check: FEED-W-003.

**Withdrawal.** A Feed the organization sheet no longer lists in `pagefront:catalogFeed` is withdrawn, and a consumer MAY retire the offers it alone carried on the strength of the sheet that dropped it, the entry being the Feed's only pointer ("Catalog feeds" in [`organization.md`](organization.md#catalog-feeds-any-role)).

**The publisher's rule.** A publisher MUST NOT declare `complete` unless it has enumerated every sellable offer of `provider` in `pagefront:market` from the source of truth, the platform's catalogue, and every such offer is an element of this Feed or of a split of it listed in `pagefront:availableFeeds` for the same market and language. The set of sheets or pages a publisher holds is no source of truth for this: a Feed built from a subset (a run over listed products, a sample, a category) MUST declare `partial`, and its `description` MUST name what is left out. A publisher that cannot establish the first condition declares `partial`. `partial` is never an error; a false `complete` is one. The rule exists for the consumer's side above: a consumer retires offers on the strength of `complete`, and the publisher's rule is what makes that retirement safe.

`numberOfItems` is the count of elements in this file, equal to the length of `dataFeedElement`. It exists so that a consumer tells a truncated download from a small catalogue. Check: FEED-E-006.

**Errors and completeness.** A Feed with an error that bears on its extent is no `complete` Feed for a consumer, and the consumer retires nothing on it. The extent errors are a count that differs from the elements (FEED-E-006), an element without exactly one `Offer` (FEED-E-004), and a Layer 1 failure, which leaves the file's shape unknown. Every other error sits on the element that carries it and leaves completeness standing: an offer in another currency (FEED-E-003) or an element in another language (FEED-E-005) is a row the consumer marks or drops, and the set still states what the provider offers.

**Splits.** Completeness is a property of the set. Each file of a split set ("Serving") carries `pagefront:coverage` for the whole set and `numberOfItems` for itself. An entry of `pagefront:availableFeeds` MAY carry `numberOfItems`, the count of the Feed it names, so that a consumer sizes the set before fetching it; a consumer that then fetches the Feed holds the Feed's own count as the count, and reports an entry that disagrees as stale (FEED-E-007, reserved). A split is a partition and no page: the files are unordered, and there is no cursor. The files of a set agree on `pagefront:coverage`, since the field describes the set; files that disagree are no set, and a consumer writes no row from them and retires nothing on them, as on a Feed with an extent error. Check: FEED-E-009 (reserved, for a linter that reads the files a set lists). Every file of a set carries the same `generated_at`: a set is written in one run, and files whose values differ are no set. Completeness holds over files whose `generated_at` match, whatever time each was fetched; a consumer that holds one file from this fetch and another from an earlier one reads the set's completeness once the two agree on `generated_at`. Check: FEED-E-010 (reserved, for a linter that reads the files a set lists).

## Element

One `Product` per sellable offer in the Feed's market. A `ProductGroup` is never an element; its variants are, each carrying `isVariantOf`. A product with several offers in the market (several sellers on a marketplace) is one element per offer, with distinct `@id`s minted on the offer (`…#offer-<seller>`). The `@id` is what makes an entry an element: an entry without one is no element, the schema refuses it at Layer 1, and a consumer writes no row for it. The same `@id` twice is an error, and a consumer writes no row for the repeat; the first entry stands. Check: FEED-E-008 (the same `@id` twice).

Required on every element:

| Field | Source in the Product Sheet | Note |
|---|---|---|
| `@type` | `Product` | a subtype of `Product` is accepted; `ProductGroup` is rejected |
| `@id` | the variant's `@id` | the exact string the sheet emits: the join key back to the sheet and the platforms' row id |
| `pagefront:sheetUrl` | the sheet's URL | on the Feed's host; consumers resolve the full sheet from it, under the traversal-hint rule. Check: FEED-E-002 |
| `name` | `name` | |
| `description` | `description`, as plain text | the producer strips the page's HTML; the platforms reject markup. Check: FEED-W-001 |
| `url` | `url` | the variant's page, or the parent page with the variant preselected |
| `image` | `image[]` | ordered; the first entry is the primary, the `hero` or `packshot` role first where roles are declared |
| `brand` | `brand` | a `Brand` with `name` |
| one of `sku`, `gtin`, `gtin13`, `mpn`, `productID` | the same | as the Product Sheet requires |
| `offers` | the `Offer` for the Feed's market | exactly one `Offer`; an `AggregateOffer` is never accepted, since a range is not a row. Check: FEED-E-004 |

The one `Offer` carries, from the sheet's offer: `price` and `priceCurrency` (the currency MUST equal `pagefront:market.priceCurrency`), `availability`, `itemCondition` (required on every Offer, as the Product Sheet requires it), `seller` (an organization reference), and, where the sheet has them, `priceSpecification` (sale pricing with `priceType`, `validFrom` and `validThrough`; the VAT basis), `shippingDetails`, `hasMerchantReturnPolicy`, `inventoryLevel`, `pagefront:promotions`, `checkoutPageURLTemplate`, `pagefront:absent`. The Offer definition is the Product Sheet schema's, copied.

Every offer in the market is an element: a price-on-request offer (its `pagefront:absent` entry for `price` comes along), a configurator offer (it carries a base `price` through `pagefront:configuratorPricing`) and a priceless unavailable offer (it carries `availability`). A `complete` Feed lists them all ("Completeness"); what a platform cannot take, its mapping drops. The one shape that is never an element is `AggregateOffer`.

Recommended on every element, where the sheet has them: `isVariantOf` (the `@id` of the `ProductGroup`, with `productGroupID`), the variant axes `color`, `size`, `material` and `pattern` as the sheet carries them, `category`, `audience` (`suggestedGender`, `suggestedMinAge`, `suggestedMaxAge`), `weight`, `height`, `width`, `depth`, `aggregateRating`, `hasEnergyConsumptionDetails`, `hasCertification`, `isPartOf` (collection membership, for a product type path), `sameAs`, `pagefront:packQuantity`, `pagefront:adultContent`, `dateModified` (the sheet's `generated_at`). An element MAY repeat the Feed's `inLanguage`.

Derived where it is `true`: **`pagefront:isBundle`**, a boolean. The Feed producer sets it `true` when the sheet carries a `pagefront:relatedProduct` whose `relationship` is `bundle_component`, or when the page states the product is a set and the producer could not extract the components, and omits it otherwise: an absent flag means the element is no bundle. The Feed is the derived artifact, so the derivation happens here, once; a platform mapping reads the flag, present or absent, and infers nothing from the sheet. The term is never on a Product Sheet.

Everything else in the Product Sheet (media beyond images, documents, Q&A, reviews, materials, configurators, size charts, highlights) stays in the sheet. The element is thin by design: a Feed of 50,000 elements has to stay a few tens of megabytes. A consumer that wants the rest follows `pagefront:sheetUrl`.

```json
{
  "@type": "Product",
  "@id": "https://merchant.com/products/aurora-jumper#size-m",
  "pagefront:sheetUrl": "https://merchant.com/pagefront/commerce/product/aurora-jumper.en.json",
  "name": "Aurora Jumper, M",
  "description": "A merino jumper, knitted in one piece.",
  "url": "https://merchant.com/products/aurora-jumper?variant=m",
  "image": [{ "@type": "ImageObject", "url": "https://merchant.com/images/aurora-jumper-1.jpg" }],
  "brand": { "@type": "Brand", "name": "Merchant" },
  "sku": "AUR-JUMP-M",
  "isVariantOf": { "@type": "ProductGroup", "@id": "https://merchant.com/products/aurora-jumper#product", "productGroupID": "aurora-jumper" },
  "size": "M",
  "offers": [{
    "@type": "Offer",
    "@id": "https://merchant.com/products/aurora-jumper#offer-m",
    "url": "https://merchant.com/products/aurora-jumper?variant=m",
    "price": "149.00",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/InStock",
    "itemCondition": "https://schema.org/NewCondition",
    "areaServed": "FR",
    "seller": { "@type": "Organization", "@id": "https://merchant.com/#org", "name": "Merchant", "pagefront:sheetUrl": "https://merchant.com/pagefront/commerce/organization/merchant.fr.json" }
  }]
}
```

## Serving

A Feed is one JSON object, as every Pagefront file. It is served from the storefront host, at the URL the organization sheet's `pagefront:catalogFeed` entry names. That entry is the only pointer: no page declares the Feed, no `alternate` link, no sitemap entry. The chain is the origin's entry point, the organization sheet, `pagefront:catalogFeed`, the Feed, as `hasOfferCatalog` leads to the collection roots.

Above 10,000 elements a producer MUST split the Feed, through `pagefront:availableFeeds`, one Feed per top-level category being the natural cut, each still a full-shape Feed carrying the set's `pagefront:coverage` and its own `numberOfItems` ("Completeness"), and MUST NOT paginate: a Feed is ingested whole, and page-walking is what this spec exists to remove. There is no second serialization: JSON Lines is not introduced, since the platforms take neither Pagefront form directly.

The path convention, parallel to the sheets' and like theirs never parsed by a consumer:

```
/pagefront/commerce/feed/{country}-{currency}.{lang}.json
/pagefront/commerce/feed/fr-eur.fr.json
/pagefront/commerce/feed/us-usd.en.json
/pagefront/commerce/feed/fr-eur.fr/women.json      (a split Feed, listed in pagefront:availableFeeds)
```

Platforms fetch their own format from a URL, so the Feed URL is not the URL a merchant registers with Merchant Center, Commerce Manager or OpenAI. The platform file is produced from the Feed by the mapping tables below, either generated and served by the merchant at a second URL, or by a converter that takes the Feed URL and returns the platform file. The converter is the intended deployment: one Feed, N platform files, no per-platform pipeline on the merchant's side.

## Identity and host rules

`@id` is the exact-string identity key, as everywhere in the format (see "Product identity and deduplication" in [`product.md`](product.md)). **A Feed's `@id` is the Feed's own URL on the storefront origin**: a Feed has no page, so its address is its identity, and a consumer that holds the `@id` holds the address. This differs from an organization `@id`, which may be minted on another domain the organization controls ("Linking contract" in [`organization.md`](organization.md#linking-contract-identity-only)); a Feed's identity and its origin are one. An element's `@id` is the `@id` the variant's Product Sheet emits, unchanged; the Feed's own `@id` is minted once per host, market and language.

**The Feed's host** is the *host* (see Definitions in [`rules.md`](rules.md)) of the data block's `@id`, which the sentence above makes the Feed's own address; a Feed has no `canonical_url` to read it from. `feed_url`, where present, equals the `@id`. Two references are checked against that host: the `provider`'s `pagefront:sheetUrl` (Check: FEED-E-001) and every element's `pagefront:sheetUrl` (Check: FEED-E-002); both rules rest on the sentence above. A Feed is served by the storefront it lists, and it lists that storefront's sheets and no other publisher's.

**The listed address is the identity.** The address that identifies a Feed is the `url` of the `pagefront:catalogFeed` entry that names it, and the Feed's `@id` equals it. A consumer keys what it holds by that address, whatever address the server finally answered from. A server MAY answer the listed address with a redirect to another address on the same host; the identity is unchanged, and a consumer MAY note the redirect. A redirect to another host serves the Feed from a host other than the storefront's: the Feed is invalid, by the host rules above, and the consumer discards it.

## Linking contract

- The organization sheet references its Feeds in `pagefront:catalogFeed`, an array of feed entries, beside `hasOfferCatalog` ("Catalog feeds" in [`organization.md`](organization.md#catalog-feeds-any-role)). It is the sheet's fourth admitted outbound edge, on the ground `hasOfferCatalog` stands on: the list is short and stable, one entry per market and language, and what changes daily lives in the Feed. Check: ORG-W-014 (an entry off the sheet's host).
- A consumer follows a feed entry by its `url`. The fetched Feed's `provider.@id` MUST equal the organization sheet's data-block `@id`, by exact string, and its `provider.pagefront:sheetUrl` MUST name that sheet by the address the entry point listed, a same-host redirect on the way to the sheet changing nothing and the sheet's envelope `sheet_url` being informational; its `pagefront:market` and `inLanguage` MUST equal the entry's, member by member and by exact string. On a mismatch the consumer discards the Feed: the entry and the Feed are the same storefront's statements, and a consumer acts on neither where they disagree.
- `pagefront:availableFeeds` is navigation within the set the organization sheet lists. A consumer follows an entry of it to a split of the Feed it is reading, the same market and language, and otherwise only to a Feed the organization sheet's `pagefront:catalogFeed` names. A sibling for another market or language that the organization sheet does not list is no statement of the shop's, and a consumer does not follow it. Check: FEED-W-006 (reserved, for a linter that reads the organization sheet).
- Every element's `@id` MUST equal the `@id` of a Product Sheet on the Feed's host, and its `pagefront:sheetUrl` MUST be on that host. The Feed never introduces a product the storefront has no sheet for: it restates, it publishes nothing of its own.
- A consumer holding both prefers the sheet. Where an element and its sheet disagree (a price, an availability), the sheet is the publisher's statement and the Feed is stale; the consumer uses the sheet and MAY report the Feed's `generated_at`.

## License

`license` on the data block states what a consumer may do with the Feed's data and text. This specification names licenses and writes none: the value is an SPDX license identifier or an absolute `https` URL to a license text, and no license text enters this document or the repository beyond identifiers and links.

**Recommended value: `CDLA-Permissive-2.0`**, the Community Data License Agreement Permissive 2.0. It is written for data: it grants the use, modification and sharing of the Data; it has no attribution clause, its one condition being that the agreement text travels with Data that is shared on; and it states that Results computed from the Data, an index or a model among them, are bound by nothing in it. A merchant with no reason to choose otherwise writes it.

**The recognized set.** Four identifiers permit indexing and redistribution of the Feed's data and text:

- `CDLA-Permissive-2.0`
- `CC0-1.0`
- `CC-BY-4.0`
- `ODC-By-1.0`

Any other value, identifier or URL, means a consumer MAY read the Feed and MUST NOT redistribute its content. A Feed that states no license, under a release whose schema leaves the field optional, is read in the same way. The set is stated here and nowhere else, and it changes by pull request; the linter and the harvester read it from one shared constant, `RECOGNIZED_FEED_LICENSES` of `@pagefront/lint-commerce`. Checks: FEED-W-004 (a value outside the set, the value named), FEED-W-005 (a value with the form of an SPDX identifier that the SPDX License List does not register).

**Scope.** The license covers the Feed's data and text, the descriptions included. Images and other media the Feed references are linked and never copied: the license does not cover them, and the shop's ordinary terms apply to them.

## Consumers

Three rules bind a consumer whatever the Feed's license. They are conformance to this specification; they are no license terms, and no license text is edited to carry them.

- A consumer MUST NOT present a value from a Feed past its `expires_at` as current ("Envelope").
- A consumer MUST carry the Feed's provenance, the shop, the Feed's address and its `generated_at`, with any element it redistributes.
- A consumer MUST NOT present a Feed's `description` as its own text.

## Rules

Codes are reserved here and defined under "Commerce Catalog Feed rules" in [`rules.md`](rules.md), with their fixtures, since catalogue 0.27.0; the two lists are kept identical. Every rule applies from release 0.7.0 and never to the legacy line, which has no Catalog Feed.

- **FEED-E-001** the `provider`'s `pagefront:sheetUrl` is off the Feed's host.
- **FEED-E-002** an element's `pagefront:sheetUrl` is off the Feed's host.
- **FEED-E-003** an element's offer `priceCurrency` differs from `pagefront:market.priceCurrency`.
- **FEED-E-004** an element with no offer, with several, or with an `AggregateOffer`.
- **FEED-E-005** an element declaring an `inLanguage` other than the Feed's.
- **FEED-E-006** `numberOfItems` differing from the length of `dataFeedElement`.
- **FEED-E-007** (reserved) `numberOfItems` on a `pagefront:availableFeeds` entry differing from the `numberOfItems` of the Feed it names; awaits a linter that reads the named Feed.
- **FEED-E-008** the same element `@id` twice; supersedes FEED-W-002 since catalogue 0.29.0.
- **FEED-E-009** (reserved) a file of a split set whose `pagefront:coverage` differs from another file's of the same set; awaits a linter that reads the files a set lists.
- **FEED-E-010** (reserved) a file of a split set whose `generated_at` differs from another file's of the same set; awaits a linter that reads the files a set lists.
- **FEED-W-001** an element `description` containing markup.
- **FEED-W-002** (retired in catalogue 0.29.0) the same element `@id` twice, as a warning; FEED-E-008 reports it.
- **FEED-W-003** `pagefront:coverage` `partial` with `description` absent or empty.
- **FEED-W-004** `license` outside the recognized set, the value named; consumers read the Feed and redistribute none of it.
- **FEED-W-005** `license` with the form of an SPDX identifier that the SPDX License List does not register.
- **FEED-W-006** (reserved) an entry of `pagefront:availableFeeds` for another market or language that the organization sheet's `pagefront:catalogFeed` does not list; awaits a linter that reads the organization sheet.
- **ORG-W-014**, on the Organization Sheet: a `pagefront:catalogFeed` entry whose `url` is off the sheet's host.
- **ORG-E-010** (reserved), on the Organization Sheet: a `pagefront:catalogFeed` entry whose `pagefront:market` or `inLanguage` differs from the Feed fetched at its `url`; awaits a linter that reads the named Feed.

The envelope's version fields, the market and feed-entry shapes, the one-offer rule, the presence and type of `pagefront:coverage` and `numberOfItems`, and the presence and form of `license` are enforced by the schema at Layer 1, so this catalogue has no envelope rules of its own; a `release` the manifest does not list, or one that bundles no Catalog Feed schema, is a Layer 1 report.

## Mapping tables

Platform column from Feed element path. "—" means the platform has no equivalent; "×" means the Feed does not carry it and the merchant supplies it in the platform's own setup. Re-checked 2026-12-04 against the Google Merchant Center product data specification, Meta's catalog product fields reference and the OpenAI product feed specification.

**Rows every mapping drops:** an element whose offer's `price` is a `pagefront:absent` entry (a price on request; an entry naming another property drops nothing), and an element whose offer carries no `price` at all (a priceless unavailable offer). All three platforms require a price on every row and have no price-on-request field. A configurator offer is kept at its base `price`.

**The row id.** The platform id is the element `@id`. Where a platform caps the length (Google at 50 characters, Meta at 100), `sku` is the fallback, decided once per merchant and kept stable; the `@id` then travels in a custom label or in the merchant's mapping table.

### Google Merchant Center

| Google attribute | Feed element | Transform |
|---|---|---|
| `id` | `@id` | 50 characters; `sku` as the fallback ("The row id") |
| `title` | `name` | 150 characters |
| `description` | `description` | 5,000 characters |
| `link` | `url` | |
| `image_link` | `image[0].url` (or `contentUrl`) | |
| `additional_image_link` | `image[1..10]` | max 10 |
| `availability` | `offers[0].availability` | `InStock`, `LimitedAvailability`, `OnlineOnly` → `in_stock`; `OutOfStock`, `SoldOut`, `Discontinued`, `InStoreOnly` → `out_of_stock` (an online feed); `PreOrder`, `MadeToOrder` → `preorder`; `BackOrder` → `backorder` |
| `availability_date` | `offers[0].availabilityStarts`, or the lead time of `pagefront:madeToOrderTerms` | ISO 8601; required with `preorder`, within a year |
| `price` | `offers[0].price` + `priceCurrency` | `"79.99 EUR"`. Google takes prices without tax for the US and Canada and with VAT or GST everywhere else; the sheet's `priceSpecification.valueAddedTaxIncluded` says which basis the page shows, and a basis the market does not want is reported by the mapping and left as the merchant stated it |
| `sale_price` | `offers[0].price` where `priceSpecification` carries a `priceType` `ListPrice` entry; `price` then takes the list price | |
| `sale_price_effective_date` | `priceSpecification.validFrom` / `validThrough` | ISO 8601, start and end separated by `/` |
| `brand` | `brand.name` | 70 characters |
| `gtin` | `gtin13` or `gtin` | the first value where an array; 8, 12, 13 or 14 digits |
| `mpn` | `mpn` | 70 characters; with `brand` where no GTIN exists |
| `identifier_exists` | — | `no` only when none of `gtin`, `mpn`, `brand` is present |
| `condition` | `offers[0].itemCondition` | `NewCondition` → `new`, `RefurbishedCondition` → `refurbished`, `UsedCondition` and `DamagedCondition` → `used` |
| `item_group_id` | `isVariantOf.@id`, or `isVariantOf.productGroupID` | 50 characters, same fallback as `id` |
| `color`, `size`, `material`, `pattern` | the same fields | 100, 100, 200 and 100 characters |
| `gender` | `audience.suggestedGender` | `male`, `female`, `unisex` |
| `age_group` | `audience.suggestedMinAge` / `suggestedMaxAge` | `newborn` to 3 months, `infant` to 12 months, `toddler` to 5 years, `kids` to 13, `adult`; only where the sheet declares an audience |
| `google_product_category` | × | the merchant's taxonomy map; `category` is the hint |
| `product_type` | `isPartOf[].name` path, or `category` | joined with ` > `, 750 characters |
| `shipping` | `offers[0].shippingDetails` | `country:region:service:price` from `shippingDestination`, `deliveryTime`, `shippingRate`; else × (account level) |
| `shipping_weight` | `weight` | `value unit`, in `lb`, `oz`, `g` or `kg` |
| `product_detail` | `additionalProperty[]` | `section:name:value` |
| `product_highlight` | `pagefront:productHighlights` | 150 characters each; the Feed does not carry them: pull from the sheet or leave out |
| `certification` | `hasCertification[]` | `authority:name:code` |
| `energy_efficiency_class` | `hasEnergyConsumptionDetails.hasEnergyEfficiencyCategory` | the enum suffix |
| `multipack` | `pagefront:packQuantity` | integer; absent → omit |
| `is_bundle` | `pagefront:isBundle` | `yes` when `true`; absent → `no` |
| `adult` | `pagefront:adultContent` | `yes` / `no`; never derived from `audience` |

### Meta Catalog

| Meta field | Feed element | Transform |
|---|---|---|
| `id` | `@id` | 100 characters; same fallback as Google |
| `title` | `name` | 200 characters |
| `description` | `description` | 9,999 characters |
| `availability` | `offers[0].availability` | Meta takes `in stock`, `out of stock` and `preorder`; map as Google, with the space form |
| `condition` | `offers[0].itemCondition` | required: `new`, `refurbished`, `used`; Meta's finer used grades are not derived |
| `price` | `offers[0].price` + `priceCurrency` | `"9.99 EUR"`, one currency per feed, which one market per Feed guarantees |
| `link` | `url` | on the merchant's own domain, which the Feed's host rule guarantees |
| `image_link` | `image[0]` | at least 500 × 500 pixels |
| `brand` | `brand.name` | 100 characters |
| `item_group_id`, `color`, `size`, `gender`, `age_group`, `material`, `pattern` | as Google | `item_group_id` 100 characters; Meta's `age_group` adds `teen` and `all ages` |
| `sale_price`, `sale_price_effective_date` | as Google | the sale price below the full price |
| `gtin`, `mpn`, `product_type`, `google_product_category`, `shipping`, `additional_image_link` | as Google | `additional_image_link` max 50, per Meta's catalog product fields reference read 2026-12-04 (the draft said 20); `product_type` 1,000 characters |
| `quantity_to_sell_on_facebook` | `offers[0].inventoryLevel.value` | checkout only; × when the sheet has no inventory |

### OpenAI product feed

| OpenAI attribute | Feed element | Transform |
|---|---|---|
| `item_id` | `@id` | |
| `title` | `name` | 150 characters |
| `description` | `description` | 5,000 characters, plain text |
| `url` | `url` | |
| `brand` | `brand.name` | required |
| `seller_name` | `provider.name`, else the organization sheet's `name` | required; the Feed carries `provider.name` so this needs no second fetch |
| `seller_url` | `provider.url` | |
| `image_url` | `image[0]` | |
| `additional_image_urls` | `image[1..]` | an array in JSONL, comma-separated in CSV |
| `availability` | `offers[0].availability` | `in_stock`, `out_of_stock`, `pre_order`, `backorder`, `unknown`; a row without one is rejected |
| `price` | `offers[0].price` + `priceCurrency` | `"79.99 USD"` |
| `sale_price` | as Google | greater than zero, below `price`, same currency |
| `group_id`, `listing_has_variations` | `isVariantOf.@id`; `true` where present | `group_id` differs from `item_id`, which the group's own `@id` guarantees |
| `variant_dict` | `{ color, size, material, pattern }` of the element, non-empty members only | with `listing_has_variations` `true` |
| `gtin` | `gtin13` / `gtin` | 8, 12, 13 or 14 digits with a valid check digit |
| `mpn` | `mpn` | with `brand` |
| `condition` | `offers[0].itemCondition` | `new`, `refurbished`, `used` |
| `product_category` | `isPartOf[].name` path, or `category` | joined with ` > ` |
| `material`, `color`, `size`, `gender`, `age_group` | as Google | OpenAI's `age_group`: `newborn`, `infant`, `toddler`, `kids`, `adult` |
| `dimensions`, `weight` | `height`, `width`, `depth`, `weight` | `dimensions` as an object with at least two of `length`, `width`, `height` and a `unit`; `weight` with `item_weight_unit`; units from `unitCode` |
| `shipping_price`, `shipping` | `offers[0].shippingDetails` | omitted means unknown, which matches the sheet's silence |
| `accepts_returns`, `return_deadline_in_days`, `return_policy` | `offers[0].hasMerchantReturnPolicy`, else the seller sheet's, by product-else-seller | `merchantReturnDays`, `url` |
| `review_count`, `star_rating` | `aggregateRating.reviewCount`, `.ratingValue` | the rating 0 to 5, with a positive count |
| `target_countries`, `store_country` | `pagefront:market.addressCountry`; the provider's address | one Feed, one country; OpenAI's shared format currently represents US, CA and MX |
| `is_eligible_search`, `is_eligible_checkout`, `is_ads_eligible` | × | merchant policy, no catalogue data |
| `seller_privacy_policy`, `seller_tos` | the organization sheet | × in the Feed |

## Companion changes

The changes made with this document, each recorded under "Unreleased" in the document it touched:

- **`feed.json`**: the editable schema head for Catalog Feed spec 0.1.0, `$id` `https://themachineweb.org/pagefront/spec/commerce/feed/v0.1.0.json`. Envelope: `$schema`, `release`, `schema_org_version`, `generated_at`, `data` required; `expires_at`, `feed_url` optional; `canonical_url`, `sheet_url` and `format_version` rejected. Data block and element per this document; the Offer, image, amount, identifier and member-entry definitions are copies of the Product Sheet head's, since a published schema is self-contained. No schema is published until the release.
- **`organization.md`** / **`organization.json`**: `pagefront:catalogFeed` under "Catalog feeds (any role)", the sheet's fourth admitted outbound edge, named in the linking contract's closing note; the "no separate catalog sheet" sentence says a Catalog Feed is no Sheet; the schema admits the field as an array of feed entries. ORG-W-014.
- **`product.md`**: one paragraph under "Discovery": a Feed restates the sheet and the sheet wins on disagreement. No schema change.
- **`collection.md`**: the "no separate catalog sheet" sentence gains the same clause.
- **`vocabulary.md`**: `pagefront:market`, `pagefront:catalogFeed`, `pagefront:availableFeeds` and `pagefront:isBundle` in the properties list and in the context document ("Minted terms" below). `itemCondition`, `pagefront:packQuantity` and `pagefront:adultContent`, which the Feed element carries as the sheet does, landed with the Product Sheet in the previous change.
- **`releases.md`**: the Catalog Feed spec added to "Sheet spec versions" at 0.1.0, unreleased, under a heading saying it is a Feed. No release is added; `releases.json` is unchanged.
- **`rules.md`** and **`commerce/lint`**: catalogue 0.27.0 adds the "Commerce Catalog Feed rules" section and the `FEED-` catalogue (`feed-catalogue.ts`, one file per rule, fixtures per rule), ORG-W-014 with its fixtures, the feed type in the sheet-type dispatch (`$schema` path `/spec/commerce/feed/`, data-block fallback `DataFeed` with `pagefront:market`), and a Layer 1 report that the declared release bundles no Catalog Feed schema until a release does. The rules apply from release 0.7.0; the fixtures declare it and run against the test manifest, whose 0.7.0 row resolves this spec's 0.1.0 to `feed.json`, so the release pull request adds the row to `commerce/spec/releases.json` and to the release table, freezes the head as `commerce/schemas/feed/v0.1.0.json`, and changes nothing in the fixtures.
- **`commerce/case-studies/nitto/nitto-feed-fr-eur.fr.json`**: the worked example, derived by hand from the Nitto product and organization sheets of the case study: the French-market, euro, French-language Feed, five elements, one per size of the one product sheet, validating at Layer 1 against the head and linting clean.
- **The write prompts** (`commerce/prompts/chat-route/write-core.md`, "FEEDS", and the code route through its include): the Feeds are written in the write phase from the product sheets of the run, one per market and language, listed in the organization sheet's `pagefront:catalogFeed`, and served with the sheets. The standalone producer prompt of 2026-12-04 is retired.

## Minted terms

Five, each with a Schema.org gap as the trigger; the definitions are in [`vocabulary.md`](vocabulary.md).

- `pagefront:market`, on the Feed and on feed entries: `spatialCoverage` covers the country on a `DataFeed`, and nothing on a `Dataset` carries a currency; the pair is one fact. Shape: `addressCountry` (ISO 3166-1 alpha-2), `priceCurrency` (ISO 4217).
- `pagefront:coverage`, on the Feed: `Dataset` has no property stating whether the data covers its population; `spatialCoverage` and `temporalCoverage` describe the data's subject and say nothing about its completeness. Value: `complete` or `partial`.
- `pagefront:catalogFeed`, on the organization sheet: `Organization` has no property pointing at a `DataFeed`; `includedInDataCatalog` runs the other way. Value: an array of feed entries.
- `pagefront:availableFeeds`, on the Feed: `workTranslation` is language alone, and `hasPart` would make a split Feed look like membership; the siblings are peers. Value: an array of feed entries.
- `pagefront:isBundle`, on a Feed element only: Schema.org has no bundle flag on `Product`, and the Product Sheet states bundling as a relationship (`bundle_component`), which a row cannot carry. Derived by the Feed producer; never on a Product Sheet.

Native, so unminted: `provider`, `dateModified`, `dataFeedElement`, `numberOfItems` (see "Decisions and their grounds" for its domain), `license` ("License"), `inventoryLevel`, `url`, `inLanguage`; `pagefront:sheetUrl` already exists.

## Decisions and their grounds

- **A Feed and no Sheet.** A Sheet describes a page and a catalogue has no page. Adding a page-less document type keeps the "no catalog sheet" sentences of the organization and collection specs true, keeps discovery page-bound, and gives the Feed one pointer, `pagefront:catalogFeed`.
- **One Feed per market and language.** Every platform partitions by country, currency and language, and a row is the offer for one variant in one market. A Feed that mixed markets would need per-element market fields that no platform row takes.
- **Every offer is an element, `AggregateOffer` never.** A `complete` Feed lists every offer and the mapping drops what a platform cannot take; a range is not a row, and the offers behind a range are rows.
- **`itemCondition`, `pagefront:packQuantity`, `pagefront:adultContent` on the Product Sheet.** The platforms require condition on every row and have multipack and adult flags; the facts belong to the product, so they landed on the sheet and the Feed restates them.
- **`pagefront:isBundle` derived, on the Feed only, and carried only where `true`.** The sheet already states bundling as relationships; a row needs a flag; the derivation happens once, in the Feed, where the mapping reads it. An absent flag means no bundle, so an element that is no bundle carries nothing for it.
- **Completeness is declared.** A consumer that builds an index from Feeds has to know whether absence from a Feed means anything, and a file says nothing about that by itself. `pagefront:coverage` makes the Feed say it, with no default, so that a `complete` Feed carries the removal semantics a delta feed would and a `partial` Feed retires nothing ("Completeness").
- **`partial` is the producer's safe default; `complete` is a claim.** A producer that holds sheets holds what it was given, and the Nitto worked example shows the gap: one product sheet, five elements, a shop that sells more. A `complete` there would tell a consumer to retire every other product of the shop. `partial` costs a consumer nothing, since it acts on none of it; `complete` needs the catalogue, read from the platform, and is false without it ("Completeness").
- **`numberOfItems` on a `DataFeed`.** Schema.org declares the property's domain as `ItemList`. The Feed uses it on `DataFeed` all the same: the count of elements is the same fact, the term is in every consumer's vocabulary, and a Schema.org domain states where a property is expected and stops no processor from reading it elsewhere. No term is minted for it.
- **No delta feeds, no JSON Lines.** Platforms ingest full feeds, and a second serialization for one file type buys nothing while the platforms take neither Pagefront form directly. Splits through `pagefront:availableFeeds` replace pagination, since a Feed is ingested whole; a `complete` Feed carries the removals a delta feed would ("Completeness").
- **The platform id is `@id`, `sku` the fallback.** `@id` is the join key the sheets already carry; where a platform caps the length, the fallback is decided once per merchant and said once, in the mapping tables.

## Still to come

- **A divergence rule across sheets.** A linter that reads both a Feed and its sheets could report an element whose price or availability disagrees with its sheet; the single-document linter cannot.
- **The entry count across files.** FEED-E-007 is reserved for a linter that fetches the Feed a `pagefront:availableFeeds` entry names and compares the entry's `numberOfItems` with the Feed's own ("Completeness"); the single-document linter cannot.
- **The entry's market and language against the Feed's.** ORG-E-010 is reserved for a linter that fetches the Feed a `pagefront:catalogFeed` entry names and compares the entry's `pagefront:market` and `inLanguage` with the Feed's own ("Feed entry"); the single-document linter cannot.
- **Coverage across the files of a set.** FEED-E-009 is reserved for a linter that fetches the files a split set lists in `pagefront:availableFeeds` and compares their `pagefront:coverage` ("Completeness"); the single-document linter cannot.
- **One generation across the files of a set.** FEED-E-010 is reserved for a linter that fetches the files a split set lists in `pagefront:availableFeeds` and compares their `generated_at` ("Completeness"); the single-document linter cannot.
- **Siblings the organization sheet does not list.** FEED-W-006 is reserved for a linter that reads the organization sheet a Feed's `provider` names and reports an entry of `pagefront:availableFeeds`, for another market or language, that its `pagefront:catalogFeed` does not list ("Linking contract"); the single-document linter cannot.
- **From prices.** A product whose page states only a floor ("From prices" in [`product.md`](product.md#from-prices)) has an `AggregateOffer` and so no element; a Feed that leaves one out is `partial` ("Completeness"). Whether an open band gets a row is a later decision.

## References

- Catalog Feed schema, spec version 0.2.0: `https://themachineweb.org/pagefront/spec/commerce/feed/v0.2.0.json` (published file: [`../schemas/feed/v0.2.0.json`](../schemas/feed/v0.2.0.json); the editable head for the next version is [`feed.json`](feed.json))
- Catalog Feed schema, spec version 0.1.0, for Feeds declaring release 0.7.0: `https://themachineweb.org/pagefront/spec/commerce/feed/v0.1.0.json`
- Pagefront Spec (Product Sheet): [`product.md`](product.md)
- Commerce Organization Sheet: [`organization.md`](organization.md)
- Commerce Collection Sheet: [`collection.md`](collection.md)
- Pagefront Vocabulary: [`vocabulary.md`](vocabulary.md)
- Commerce releases: [`releases.md`](releases.md)
- Schema.org `DataFeed`: `https://schema.org/DataFeed`; `DataFeedItem`: `https://schema.org/DataFeedItem`
- Google Merchant Center product data specification: `https://support.google.com/merchants/answer/7052112`
- Meta catalog product fields: `https://developers.facebook.com/docs/commerce-platform/catalog/fields/`
- OpenAI product feed specification: `https://developers.openai.com/commerce/specs/feed`

## Changelog

The changelog, with its Unreleased entries, is [`feed-changelog.md`](feed-changelog.md).
