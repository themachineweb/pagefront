import type { CheckHit, Rule } from "@pagefront/lint-core";
import { absentEntries, asNode } from "./absent.js";
import { isEmptyOrWhitespace } from "./org-shared.js";

/**
 * PDP-W-056 — Open band with no parameters named.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * An `AggregateOffer` declaring `highPrice` absent with reason `varies`
 * ("From prices" in product.md) names what the price depends on in the
 * entry's `note`. Fires on an entry whose `note` is empty or
 * whitespace-only; silent on `onRequest`, whose route answers instead.
 */
export const pdpW056: Rule = {
  id: "PDP-W-056",
  title: "Open band with no parameters named",
  severity: "warning",
  target: "$.data.offers[*]",
  check: (match) => {
    const offer = asNode(match.value);
    if (offer === null || offer["@type"] !== "AggregateOffer") return null;
    const hits: CheckHit[] = absentEntries(offer, match.path)
      .filter((e) => e.property === "highPrice" && e.reason === "varies" && isEmptyOrWhitespace(e.raw["note"]))
      .map((e) => ({ path: e.path }));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`highPrice` at `{path}` is declared `varies` with no `note` naming what the price depends on.",
  remediation: "Name the parameters in `note`, in plain words, as the page does (\"Depends on width, height and wood\").",
  introduced: "release 0.9.0",
  // The open band is admitted by release 0.9.0 (Product Sheet spec 0.15.0).
  appliesFrom: "0.9.0",
  specReference: "product.md#from-prices",
};
