import type { Rule } from "@pagefront/lint-core";
import { declaresAbsent } from "./absent.js";
import { isUnavailable } from "./unavailable-offer.js";

/**
 * PDP-W-016 — Possibly-missed price.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * Bespoke cross-field check: `availability` and `priceCurrency` present,
 * but no `price`, no `priceSpecification`, and no `pagefront:absent` entry
 * naming `price` (absent.ts), whatever its reason.
 * Silent when `availability` is OutOfStock, SoldOut or Discontinued: an
 * offer the page shows as unavailable is published without a price
 * ("Unavailable offers without a price"), so the missing price is no
 * sign of an extraction failure. An `AggregateOffer` is outside the rule:
 * it states its price in `lowPrice` and `highPrice`.
 */
export const pdpW016: Rule = {
  id: "PDP-W-016",
  title: "Possibly-missed price",
  severity: "warning",
  target: "$.data.offers[*]",
  check: (match) => {
    const offer = match.value;
    if (typeof offer !== "object" || offer === null) return null;
    const o = offer as Record<string, unknown>;
    if (o["@type"] === "AggregateOffer" || isUnavailable(o)) return null;
    return o["availability"] !== undefined &&
      o["priceCurrency"] !== undefined &&
      o["price"] === undefined &&
      o["priceSpecification"] === undefined &&
      !declaresAbsent(o, "price")
      ? {}
      : null;
  },
  messageTemplate:
    "Offer at `{path}` has commercial structure (availability, priceCurrency) but no price declaration (no `price`, no `priceSpecification`, no `pagefront:absent` entry for `price`).",
  remediation:
    'Add `price` (and confirm `priceCurrency`) if the price was missed during extraction. If the merchant intentionally publishes no price, declare it absent on the Offer: a `pagefront:absent` entry `{ "property": "price", "reason": "onRequest", "method": …, "contact": { … } }`, with `none`, `notApplicable` or `undisclosed` where the price has no route.',
  introduced: "v0.6",
  appliesFrom: "0.3.0",
  appliesToLegacy: true,
  specReference: "product.md#price-on-request-offers",
};
