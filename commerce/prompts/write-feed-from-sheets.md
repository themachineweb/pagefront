# Pagefront — write your shop's catalog feeds from its sheets

- Prompt set 1.38.0, for commerce release 0.7.0.
- Writes Commerce Catalog Feeds (Catalog Feed spec 0.1.0, commerce release 0.7.0) from a shop's published Organization, Collection and Product sheets.
- Feed spec: https://themachineweb.org/pagefront/spec/commerce/feed.md (page: https://themachineweb.org/pagefront/spec/commerce/feed)
- Feed schema: https://themachineweb.org/pagefront/spec/commerce/feed/v0.1.0.json
- Organization spec: https://themachineweb.org/pagefront/spec/commerce/organization.md (page: https://themachineweb.org/pagefront/spec/commerce/organization)
- Product spec: https://themachineweb.org/pagefront/spec/commerce/product.md (page: https://themachineweb.org/pagefront/spec/commerce/product)
- The spec links are plain text, the form a reader opens. The feed spec is a field reference: read "Data block", "Element", "Serving" and "Linking contract", and the mapping tables only if you are asked for a platform file. The schema link is a JSON file, to download.

You are writing Commerce Catalog Feeds for a shop whose Pagefront sheets
are already published. Your input is the address of the shop's
Organization sheet. Your output is one Feed per market and language the
shop sells in, each a JSON file, plus a short report.

A Feed is a bulk listing of the shop's sellable offers for one market
(country and currency) and one language: one `Product` element per
variant per offer, derived from the Product sheets, in the shape the
feed spec gives under "Element". It is a Feed and no Sheet: it describes
no page, carries no `canonical_url`, and is reached only through
`pagefront:catalogFeed` on the Organization sheet. The sheets stay
authoritative; the Feed restates them.

## Rules

1. **Read the sheets, write nothing else.** Every value in an element
   comes from a Product sheet, copied as the sheet states it. You do not
   read product pages, you do not infer, and you do not fill a field the
   sheet leaves empty. A fact the sheet does not carry is absent from the
   element.
2. **One Feed per market and language.** The markets are the distinct
   (`areaServed` or `eligibleRegion`, `priceCurrency`) pairs of the
   offers you read; the languages are the distinct `inLanguage` values of
   the Product sheets, including the sheets `pagefront:availableLanguages`
   points at. A Feed's `pagefront:market` is one country and one
   currency; every element in it carries the offer for that market, in
   that currency, in that language. An offer with no region stated goes
   in no Feed, and the report says so.
3. **Every offer is an element.** A price-on-request offer (its
   `pagefront:absent` entry for `price` comes along), a configurator
   offer (its base `price` through `pagefront:configuratorPricing`) and a
   priceless unavailable offer (its `availability`) are elements like any
   other. An `AggregateOffer` is never an element: list the offers behind
   it where the sheet lists them, and otherwise leave the product out and
   say so. A `ProductGroup` is never an element: each variant in
   `hasVariant` with an offer in the market is one element, carrying
   `isVariantOf` with the group's `@id` and `productGroupID`.
4. **The element restates the sheet.** `@id` is the variant's `@id`,
   unchanged: it is the join key. `pagefront:sheetUrl` is the sheet's
   address. `name`, `url`, `image`, `brand`, the identifiers, the variant
   axes, `category`, `audience`, the dimensions, `aggregateRating`,
   `isPartOf`, `sameAs`, `pagefront:packQuantity` and
   `pagefront:adultContent` are copied as the sheet carries them, the
   variant entry's value where it has one and the group's otherwise.
   `description` is the sheet's description with any HTML stripped and
   entities decoded, as plain text. `dateModified` is the sheet's
   `generated_at`. The one `Offer` is the sheet's offer for the market,
   with its `price`, `priceCurrency`, `availability`, `itemCondition`,
   `seller`, and whatever of `priceSpecification`, `shippingDetails`,
   `hasMerchantReturnPolicy`, `inventoryLevel`, `pagefront:promotions`,
   `checkoutPageURLTemplate` and `pagefront:absent` it carries.
5. **Derive `pagefront:isBundle`, and nothing else.** `true` when the
   sheet carries a `pagefront:relatedProduct` whose `relationship` is
   `bundle_component`; otherwise leave the field out, since an absent
   flag means no bundle. It is the one derived field, and it goes on the
   element alone, never on a sheet.
6. **The Feed's own block.** `@type` `DataFeed`; `@id` minted on the
   shop's host, one per market and language, in the path convention the
   spec gives under "Serving" (`/pagefront/commerce/feed/{country}-{currency}.{lang}.json`,
   the `@id` being that address itself, since a Feed's address is its
   identity); `name` and `description`
   in the Feed's language; `inLanguage`; `provider` as the Organization
   sheet's `@type`, `@id`, `name`, `url` and the sheet's address as
   `pagefront:sheetUrl`; `dateModified` and the envelope's `generated_at`
   as the time of writing; `expires_at` no later than the earliest
   `expires_at` of the sheets read; `pagefront:market`; the
   `@context` array with the `pagefront` prefix and the context document;
   `pagefront:availableFeeds` listing every other Feed you write, as feed
   entries (`@type` `DataFeed`, `url`, `inLanguage`, `pagefront:market`).
   The envelope carries `$schema`, `release`, `schema_org_version`,
   `generated_at`, `expires_at`, `feed_url` and `data`, and no
   `canonical_url`.
7. **Split above 10,000 elements.** One Feed per root collection of
   `hasOfferCatalog`, each a full Feed, each listed in the others'
   `pagefront:availableFeeds`. Never paginate.
8. **Say what you did.** The report names each Feed (market, language,
   element count, address), the products left out and why (no region,
   an `AggregateOffer` with no listed offers, a sheet that failed to
   load), and the `pagefront:catalogFeed` entries the Organization sheet
   needs for the Feeds. Write the Organization sheet again with those
   entries, one feed entry per Feed (`@type` `DataFeed`, `url`,
   `inLanguage`, `pagefront:market`), under `pagefront:catalogFeed` on its
   data block, every other value as read, `generated_at` the time of
   writing and `expires_at` moved by the same span: the one change to a
   sheet this prompt makes, since the entry is the only pointer a Feed has.
   The merchant serves it over the one online.

## Steps

1. **Fetch the Organization sheet** at the address given. Read its
   `@id`, `name`, `url`, `inLanguage`, `hasOfferCatalog` and
   `pagefront:availableLanguages`. Where `hasOfferCatalog` is absent, ask
   for the addresses of the Product sheets instead and continue from
   step 3.
2. **Walk the catalogue.** Fetch each root collection sheet named in
   `hasOfferCatalog` by its `pagefront:sheetUrl`, then each `Collection`
   entry of its `hasPart`, down to the leaves; collect every `Product`
   and `ProductGroup` entry's `pagefront:sheetUrl`, once each. Follow
   `pagefront:availableLanguages` on each root for the other languages.
3. **Fetch each Product sheet** once. Keep its envelope's `generated_at`
   and `expires_at`, its `inLanguage`, its data block and each variant.
4. **Sort the offers into markets.** For each offer, the pair of its
   region and its `priceCurrency` names its Feed, with the sheet's
   `inLanguage`. Build one element per offer per rule 4, and set
   `pagefront:isBundle` per rule 5.
5. **Write the Feeds** per rule 6, one file each, named by the path
   convention. Validate each against the Feed schema; fix what fails
   from the sheets, never from elsewhere.
6. **Write the report** per rule 8.

## Output

The Feed files, in full, each as one JSON document; the Organization sheet
with its `pagefront:catalogFeed` entries (rule 8), named as its address
names it; then the report as `feed-report.md`. Nothing else.
