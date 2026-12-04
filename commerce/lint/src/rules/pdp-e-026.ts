import type { Rule } from "@pagefront/lint-core";
import { asObject } from "./configurator-pricing.js";

/**
 * PDP-E-026 — Offer without `itemCondition`.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * From release 0.7.0 every Offer states the condition of the item it
 * sells ("Offers" in product.md): a page silent on condition is selling
 * new, and the producer emits NewCondition. Fires on an entry of `offers`
 * whose `@type` is `Offer` that carries no `itemCondition`, or one that is
 * empty or whitespace-only. An AggregateOffer is outside the rule; a
 * value outside the four URIs is the schema's concern.
 */
export const pdpE026: Rule = {
  id: "PDP-E-026",
  title: "Offer without itemCondition",
  severity: "error",
  target: "$.data.offers[*]",
  check: (match) => {
    const offer = asObject(match.value);
    if (offer === null || offer["@type"] !== "Offer") return null;
    const condition = offer["itemCondition"];
    if (condition !== undefined && !(typeof condition === "string" && condition.trim() === "")) return null;
    return { values: {} };
  },
  messageTemplate: "Offer at `{path}` carries no `itemCondition`.",
  remediation: "State the condition the page shows; where the page shows none, the item is new: emit `https://schema.org/NewCondition`.",
  introduced: "release 0.7.0",
  // The requirement is introduced by release 0.7.0 (Product Sheet spec 0.13.0).
  appliesFrom: "0.7.0",
  specReference: "product.md#offers",
};
