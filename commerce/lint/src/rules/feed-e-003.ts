import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asRecord, marketCurrency } from "./feed-shared.js";

/**
 * FEED-E-003 — Offer currency outside the Feed's market.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * One market per Feed: every element's offer is the offer for
 * `pagefront:market`, in its currency ("Data block" in feed.md). An
 * offer whose `priceCurrency` is a string other than the market's
 * currency fires, at that field. Silent when the market states no
 * currency or the offer none (the schema requires both).
 */
export const feedE003: Rule = {
  id: "FEED-E-003",
  title: "Offer currency outside the Feed's market",
  severity: "error",
  target: "$.data.dataFeedElement[*]",
  check: (match, ctx) => {
    const element = asRecord(match.value);
    const market = marketCurrency(ctx.sheet);
    if (element === null || market === null || !Array.isArray(element["offers"])) return null;
    const hits: CheckHit[] = [];
    element["offers"].forEach((item: unknown, i: number) => {
      const offer = asRecord(item);
      const currency = offer === null ? undefined : offer["priceCurrency"];
      if (typeof currency !== "string" || currency === market) return;
      hits.push({ path: `${match.path}['offers'][${i}]['priceCurrency']`, values: { currency, market } });
    });
    return hits;
  },
  messageTemplate: "Offer at `{path}` is priced in `{currency}`; the Feed's market is in `{market}`.",
  remediation: "Put the offer for this market in the element, or publish the other currency's offers in the Feed for that market, listed in `pagefront:availableFeeds`.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#data-block",
};
