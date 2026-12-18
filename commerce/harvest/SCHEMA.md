# Harvester dataset schema

The four tables the harvester writes, every column in the order the files
carry it. JSON Lines is the canonical form: one object per line, the keys
below in this order, a missing value as `null`. The Parquet twin has the
same columns with the types below, every column nullable; a STRING column
holds a JSONL string as it is and any other JSON value as its JSON text.

Column names are the Pagefront property names, prefix dropped, in
snake_case; `offer_` prefixes the members of the element's one Offer.
"Provenance" says where a row came from and what the run found; "content"
restates a member of the file. No column is computed from content: a
content column is the member as the file carries it, or its JSON text where
a flat column would lose its shape.

`test/schema.test.mjs` keeps this document equal to the column lists in
`src/schema.ts`.

## `offers`

One row per Feed element: one offer of one variant in one market, every file of every shop, as of the run. The provenance columns come first, then the element's own members, then its Offer's. One file per market and run, `offers.<country>-<currency>.jsonl`.

| Column | Kind | Type | Source |
|---|---|---|---|
| `shop` | provenance | STRING | the shop's line of `shops.txt`, normalised to a URL |
| `feed_url` | provenance | STRING | the address the Feed file was fetched from, as listed |
| `feed_fetch_id` | provenance | STRING | the `feeds` row this row came from |
| `feed_generated_at` | provenance | STRING | the Feed's envelope `generated_at` |
| `feed_expires_at` | provenance | STRING | the Feed's envelope `expires_at` |
| `feed_coverage` | provenance | STRING | the Feed's `pagefront:coverage`; null on a release whose schema has no such field |
| `feed_license` | provenance | STRING | the Feed's `license`, the license this row is redistributable under; every row comes from a Feed whose license is in the recognized set ("License" in `feed.md`) |
| `harvested_at` | provenance | STRING | the run's clock |
| `lint_verdict` | provenance | STRING | `clean`, `warnings` or `errors`; a file that is `invalid` produces no row |
| `release` | provenance | STRING | the Feed's envelope `release`, the release it was judged by |
| `id` | content | STRING | `@id` |
| `type` | content | STRING | `@type` |
| `sheet_url` | content | STRING | `pagefront:sheetUrl` |
| `name` | content | STRING | `name` |
| `description` | content | STRING | `description` |
| `url` | content | STRING | `url` |
| `image` | content | STRING | `image`, as JSON |
| `brand` | content | STRING | `brand`, as JSON |
| `sku` | content | STRING | `sku` |
| `gtin` | content | STRING | `gtin`; an array as JSON |
| `gtin13` | content | STRING | `gtin13`; an array as JSON |
| `mpn` | content | STRING | `mpn` |
| `product_id` | content | STRING | `productID` |
| `is_variant_of` | content | STRING | `isVariantOf`, as JSON |
| `color` | content | STRING | `color` |
| `size` | content | STRING | `size` |
| `material` | content | STRING | `material` |
| `pattern` | content | STRING | `pattern` |
| `category` | content | STRING | `category` |
| `audience` | content | STRING | `audience`, as JSON |
| `weight` | content | STRING | `weight`, as JSON |
| `height` | content | STRING | `height`, as JSON |
| `width` | content | STRING | `width`, as JSON |
| `depth` | content | STRING | `depth`, as JSON |
| `aggregate_rating` | content | STRING | `aggregateRating`, as JSON |
| `has_energy_consumption_details` | content | STRING | `hasEnergyConsumptionDetails`, as JSON |
| `has_certification` | content | STRING | `hasCertification`, as JSON |
| `is_part_of` | content | STRING | `isPartOf`, as JSON |
| `same_as` | content | STRING | `sameAs`, as JSON |
| `pack_quantity` | content | INT64 | `pagefront:packQuantity` |
| `adult_content` | content | BOOLEAN | `pagefront:adultContent` |
| `is_bundle` | content | BOOLEAN | `pagefront:isBundle`; absent means no bundle and stays null |
| `date_modified` | content | STRING | `dateModified` |
| `in_language` | content | STRING | `inLanguage`, where the element repeats the Feed's |
| `offer_id` | content | STRING | `offers[0].@id` |
| `offer_url` | content | STRING | `offers[0].url` |
| `offer_price` | content | STRING | `offers[0].price`, as the Feed carries it |
| `offer_price_currency` | content | STRING | `offers[0].priceCurrency` |
| `offer_availability` | content | STRING | `offers[0].availability` |
| `offer_item_condition` | content | STRING | `offers[0].itemCondition` |
| `offer_area_served` | content | STRING | `offers[0].areaServed`; an object as JSON |
| `offer_eligible_region` | content | STRING | `offers[0].eligibleRegion`; an object or array as JSON |
| `offer_seller` | content | STRING | `offers[0].seller`, as JSON |
| `offer_price_specification` | content | STRING | `offers[0].priceSpecification`, as JSON |
| `offer_shipping_details` | content | STRING | `offers[0].shippingDetails`, as JSON |
| `offer_has_merchant_return_policy` | content | STRING | `offers[0].hasMerchantReturnPolicy`, as JSON |
| `offer_inventory_level` | content | STRING | `offers[0].inventoryLevel`, as JSON |
| `offer_promotions` | content | STRING | `offers[0].pagefront:promotions`, as JSON |
| `offer_checkout_page_url_template` | content | STRING | `offers[0].checkoutPageURLTemplate` |
| `offer_absent` | content | STRING | `offers[0].pagefront:absent`, as JSON |
| `offer_extra` | content | STRING | every other member of the Offer, as one JSON object; `@type` is always `Offer` and is left out |
| `element_extra` | content | STRING | every other member of the element, as one JSON object |

## `shops`

One row per shop line per run.

| Column | Kind | Type | Source |
|---|---|---|---|
| `run_id` | provenance | STRING | the run |
| `shop` | provenance | STRING | the shop's line, normalised to a URL |
| `resolved_origin` | provenance | STRING | the origin after the shop's own redirects for `/` |
| `carrier` | provenance | STRING | `well-known`, `robots` or `dns`: the entry-point carrier that answered; null when none did |
| `entry_point_status` | provenance | INT64 | the HTTP status the carrier answered: the redirect of `/.well-known/pagefront`, or the robots.txt response; null for DNS |
| `organization_sheet_url` | provenance | STRING | the address the organization sheet was fetched from |
| `organization_id` | content | STRING | the organization sheet's data-block `@id` |
| `organization_release` | content | STRING | the organization sheet's envelope `release` |
| `feeds_listed` | content | INT64 | the number of well-formed `pagefront:catalogFeed` entries |
| `outcome` | provenance | STRING | `harvested`, `no_feed`, `no_entry_point`, `unreachable`, `organization_invalid` or `robots_disallowed` |
| `harvested_at` | provenance | STRING | the run's clock |
| `error` | provenance | STRING | why the outcome is not `harvested`; null otherwise |

## `feeds`

One row per Feed file per run: the file an entry names and every split file reached from it. A file the run did not read again carries the row of the fetch that last read it, unchanged. `offers.feed_fetch_id` points here.

| Column | Kind | Type | Source |
|---|---|---|---|
| `feed_fetch_id` | provenance | STRING | the first sixteen hex digits of SHA-256 over the run id, the shop and the feed URL |
| `run_id` | provenance | STRING | the run |
| `shop` | provenance | STRING | the shop |
| `feed_url` | provenance | STRING | the address fetched, as listed |
| `listed_in` | provenance | STRING | the organization sheet that listed it, or the Feed whose `pagefront:availableFeeds` did |
| `outcome` | provenance | STRING | `fetched`, `not_modified` (304), `fresh` (not fetched: before `expires_at`), `failed`, `invalid` (no Feed, or Layer 1 failed, or served from another host than the listed address), `discarded` (the provider does not name the organization sheet back, or the Feed's market or language differs from the entry that named it), `license_read_only` (the `license` is outside the recognized set, or absent: the Feed is read and produces no row), `robots_disallowed` |
| `http_status` | provenance | INT64 | the status answered; null when nothing was fetched |
| `etag` | provenance | STRING | the `ETag` answered, or the one on file |
| `last_modified` | provenance | STRING | the `Last-Modified` answered, or the one on file |
| `harvested_at` | provenance | STRING | the run's clock |
| `release` | content | STRING | the envelope `release` |
| `generated_at` | content | STRING | the envelope `generated_at` |
| `expires_at` | content | STRING | the envelope `expires_at` |
| `date_modified` | content | STRING | the data block's `dateModified` |
| `in_language` | content | STRING | `inLanguage` |
| `market_country` | content | STRING | `pagefront:market.addressCountry` |
| `market_currency` | content | STRING | `pagefront:market.priceCurrency` |
| `coverage` | content | STRING | `pagefront:coverage` |
| `license` | content | STRING | `license`, as the Feed carries it; null where the Feed states none |
| `number_of_items` | content | INT64 | `numberOfItems`, as declared |
| `lint_verdict` | provenance | STRING | `clean`, `warnings`, `errors` or `invalid` |
| `lint_errors` | provenance | INT64 | the report's error count |
| `lint_warnings` | provenance | INT64 | the report's warning count |
| `lint_rules` | provenance | STRING | the rule ids that fired, sorted, space-separated |
| `notes` | provenance | STRING | what the run noticed, `; `-separated: the Layer 1 messages of an invalid file, a provider mismatch, a license outside the recognized set, an entry whose market or language the Feed contradicts, a redirect, a set that disagrees on coverage, an `expires_at` that did not advance |

## `retired`

One row per offer retired, per market and language, with the fetch that proved it: a later complete Feed that omits the offer (`omitted`), or the organization sheet fetch that no longer lists the Feed the offer alone was in (`withdrawn`). See "Retirement" in README.md.

| Column | Kind | Type | Source |
|---|---|---|---|
| `run_id` | provenance | STRING | the run that retired the offer |
| `shop` | provenance | STRING | the shop |
| `id` | content | STRING | the offer's `@id` |
| `market_country` | content | STRING | the market the offer is retired from |
| `market_currency` | content | STRING | its currency |
| `in_language` | content | STRING | the language of the Feeds judged |
| `reason` | provenance | STRING | `omitted` (a later complete Feed leaves it out) or `withdrawn` (the organization sheet no longer lists the Feed it was in) |
| `last_seen_feed_url` | provenance | STRING | the Feed the offer was last seen in, for this market and language |
| `last_seen_run_id` | provenance | STRING | the run that saw it there |
| `last_seen_date_modified` | provenance | STRING | that Feed's `dateModified` as it stood then |
| `retired_by_feed_fetch_id` | provenance | STRING | `omitted`: the `feeds` row of the complete Feed that omits it; null when `withdrawn` |
| `retired_by_feed_url` | provenance | STRING | `omitted`: that Feed's address; null when `withdrawn` |
| `retired_by_date_modified` | provenance | STRING | `omitted`: that Feed's `dateModified`; null when `withdrawn` |
| `retired_by_organization_sheet_url` | provenance | STRING | `withdrawn`: the address the organization sheet that no longer lists the Feed was fetched from; null when `omitted` |
| `harvested_at` | provenance | STRING | the run's clock |
