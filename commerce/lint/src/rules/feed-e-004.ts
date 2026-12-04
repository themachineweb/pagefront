import type { Rule } from "@pagefront/lint-core";
import { asRecord } from "./feed-shared.js";

/**
 * FEED-E-004 — Element without exactly one Offer.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * A Feed element is one sellable offer for one variant in one market
 * ("Element" in feed.md): its `offers` array carries exactly one entry
 * whose `@type` is `Offer`. No offer, several, or an `AggregateOffer` (a
 * range is not a row) fires, at the element's `offers`. The schema rejects
 * the same shapes; this rule reports them for callers that lint without
 * validating.
 */
export const feedE004: Rule = {
  id: "FEED-E-004",
  title: "Element without exactly one Offer",
  severity: "error",
  target: "$.data.dataFeedElement[*]",
  check: (match) => {
    const element = asRecord(match.value);
    if (element === null) return null;
    const offers = element["offers"];
    const list = Array.isArray(offers) ? offers : offers === undefined ? [] : [offers];
    let found: string | null = null;
    if (list.length !== 1) found = `${list.length} offers`;
    else {
      const offer = asRecord(list[0]);
      const type = offer === null ? undefined : offer["@type"];
      if (type === "AggregateOffer") found = "an AggregateOffer";
      else if (type !== "Offer") found = "an entry that is no Offer";
    }
    if (found === null) return null;
    return { path: `${match.path}['offers']`, values: { found } };
  },
  messageTemplate: "Element at `{path}` carries {found}; a Feed element carries exactly one `Offer`.",
  remediation: "Give the element the one Offer for the Feed's market. A product with several offers in the market is several elements, one per offer, each with its own `@id`. A price range is no element: list the offers.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#element",
};
