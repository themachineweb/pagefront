# Commerce live-state feed

Status: normative spec.
Live-state feed version: 0.1.0
Commerce release: none yet; the feed joins the next commerce release.
Schema.org version targeted: 30.0 (2026-03-19)

A Pagefront sheet is a dated snapshot: an offer's `availability` and `price` are what the merchant stated at `generated_at`, and nothing in a sheet tells an agent where current stock and price are. The live-state feed is where. A seller declares it once, on its Commerce Organization Sheet, and a consumer that reads a Product Sheet reaches it through the offer's seller reference and replaces the sheet's availability and price with the feed's, under the rules in "Live state" in [`product.md`](product.md#live-state). The feed carries current values for the seller's offers and nothing else about the products.

## Where the feed is declared

- **`pagefront:liveState`** on the seller's Commerce Organization Sheet ("Seller block" in [`organization.md`](organization.md#seller-block-seller)): a `pagefront:LiveState` object carrying `availabilityFeed` and `pricingFeed`, at least one of them, each the absolute `https` URL of a feed; one URL may serve both. The feed's host MUST equal the sheet's host. A producer publishes it only when the merchant states it; it MUST NOT construct one from a platform's URL pattern. Consumers read the feed with GET and never write to it. Checks: ORG-E-005 (a feed URL off the sheet's host), ORG-E-006 (a feed URL that is not an absolute `https` URL).
- **Reaching it from a Product Sheet.** A consumer follows `Offer.seller` to the seller's sheet, located by the reference's `pagefront:sheetUrl` and checked per the linking contract in [`organization.md`](organization.md#linking-contract-identity-only), and reads `pagefront:liveState` there. A seller reference without `pagefront:sheetUrl` leaves the feed unreachable from the product sheet. The discovery principle holds: a consumer MUST NOT construct a feed URL from any pattern ([`../../core/spec/discovery.md`](../../core/spec/discovery.md)).
- **Two URLs, one feed or two.** `availabilityFeed` is the feed a consumer reads for current availability, `pricingFeed` the one it reads for the current price and its VAT basis. A seller that publishes one document for both gives the same URL twice; a consumer that needs both and finds the same URL requests it once. A seller that declares one feed alone publishes current values of that kind only.

## The feed

One JSON object, served as `application/json`:

- **`live_state_version`** *(required)*: `"0.1.0"`, the Live State feed spec version this document follows. The feed is not a sheet, so it carries neither `release` nor `$schema`; this field is its version statement.
- **`generated_at`** *(required)*: when the feed was generated, RFC 3339. A consumer applies the feed to a sheet only when this is later than the sheet's `generated_at`.
- **`records`** *(required)*: an array of records, one per offer the feed answers for; MAY be empty. A feed MUST NOT carry two records with the same identifier and `areaServed`.

The object admits no other property.

## A record

Each record names one offer and states what is current about it:

- **The identifier** *(exactly one of)*: `@id`, the offer's `@id`; `sku`, the sku of the item the offer offers; or `gtin`, a GTIN of that item, 8, 12, 13 or 14 digits. Each is matched against the offer by exact string: `@id` against the offer's `@id`; `sku` against the `sku` of the item the offer's `itemOffered` names, or of the data block on a single-offer sheet; `gtin` against that item's `gtin` and `gtin13` values, any listed GTIN counting ("Multiple GTINs" in [`product.md`](product.md)). A record carrying two identifiers does not validate.
- **`areaServed`** *(required)*: the market the record is for, as a string in the form the offer's `areaServed` or `eligibleRegion` states it (`"FR"`). The record matches an offer whose `areaServed` or `eligibleRegion` equals it by exact string, or holds it where the offer's value is an array of strings; an offer whose region is an object matches no record.
- **`availability`**: a Schema.org `ItemAvailability` URI in the form the Product Sheet schema accepts (`https://schema.org/InStock`; the `http://` form is accepted as there). Source: the merchant's own stock signal, as "Source of availability" in [`product.md`](product.md) reads it from the page.
- **`price`** and **`priceCurrency`**: the current displayed consumer price for the record's market and its ISO 4217 code, together or neither; `price` an amount in the two carriers the Product Sheet spec gives amounts ("Amounts" in [`product.md`](product.md)), zero or positive.
- **`priceSpecification`**: the VAT basis of the price, an object carrying `valueAddedTaxIncluded` (boolean) and optionally `@type` `PriceSpecification`, and nothing else. Stated only where the merchant states the basis ("Tax inclusion" in [`product.md`](product.md)).

A record carries at least one of `availability`, `price` and `priceSpecification`. A record with a buyable availability, any value other than `OutOfStock`, `SoldOut` and `Discontinued`, MUST carry a price. A feed MUST NOT carry anything else about the product: a record admits no other property, so a name, an image, a description or a URL does not validate.

What a consumer does with a matching record is in "Live state" in [`product.md`](product.md#live-state): the record's `availability`, `price`, `priceCurrency` and VAT basis replace the sheet's; a value the record does not carry keeps the sheet's; a record makes an unavailable offer buyable only by carrying a price. Where the feed does not answer for an offer, the sheet's values stand, under the sheet's `expires_at`.

## Example

A seller on `merchant.com` whose organization sheet declares one feed for both URLs:

```json
"pagefront:liveState": {
  "@type": "pagefront:LiveState",
  "availabilityFeed": "https://merchant.com/pagefront/commerce/live-state.json",
  "pricingFeed": "https://merchant.com/pagefront/commerce/live-state.json"
}
```

The feed, with one record per offer:

```json
{
  "live_state_version": "0.1.0",
  "generated_at": "2026-12-04T09:30:00Z",
  "records": [
    {
      "@id": "https://merchant.com/products/aurora-jumper#offer-s",
      "areaServed": "FR",
      "availability": "https://schema.org/InStock",
      "price": "189.00",
      "priceCurrency": "EUR",
      "priceSpecification": { "@type": "PriceSpecification", "valueAddedTaxIncluded": true }
    },
    {
      "sku": "AUR-JMP-M",
      "areaServed": "FR",
      "availability": "https://schema.org/SoldOut"
    },
    {
      "gtin": "4006381333931",
      "areaServed": "GB",
      "price": 165,
      "priceCurrency": "GBP"
    }
  ]
}
```

## Schema

The feed's JSON Schema is published at its `$id`, `https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json`, from the release that bundles the feed; the editable head is [`live-state.json`](live-state.json). The schema validates the object and each record in full: the one identifier, the required `areaServed`, the shape of each value, `price` and `priceCurrency` together, a price on a buyable availability, and no other property.

## Linter rules

The feed itself has no linter rules in this version. The sheet that declares it is checked: ORG-E-005 (a feed URL off the sheet's host) and ORG-E-006 (a feed URL that is not an absolute `https` URL) in [`rules.md`](rules.md); PDP-W-031 names the feed among what a seller reference without `pagefront:sheetUrl` or `url` leaves unreachable.

## Versioning

The Live State feed spec has its own semver, 0.1.0, which `live_state_version` carries. It is released with the commerce bundle as a member, like a sheet spec: its head schema freezes at the release and it joins the release table ("Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md), [`releases.md`](releases.md)). Before 1.0 a breaking or an additive change bumps the minor and a fix or clarification bumps the patch.

## References

- Live-state feed schema, version 0.1.0: `https://themachineweb.org/pagefront/spec/commerce/live-state/v0.1.0.json` (editable head: [`live-state.json`](live-state.json))
- Commerce Organization Sheet: [`organization.md`](organization.md)
- Pagefront Product Sheet: [`product.md`](product.md)
- Pagefront Vocabulary: [`vocabulary.md`](vocabulary.md)
- Pagefront Discovery: [`../../core/spec/discovery.md`](../../core/spec/discovery.md)

## Changelog

The changelog, with its Unreleased entries, is [`live-state-changelog.md`](live-state-changelog.md).
