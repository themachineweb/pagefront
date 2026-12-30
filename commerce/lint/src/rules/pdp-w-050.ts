import type { CheckHit, Rule } from "@pagefront/lint-core";
import { answers, asNode, carries } from "./absent.js";
import { productNodesWithSets } from "./absent-walk.js";

/**
 * PDP-W-050 — Silence on an answerable property.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). The answerable properties are
 * the list under "Declared absence" in product.md: on each Offer, the
 * delivery estimate, the warranty (unless the data block carries the
 * manufacturer's), and returns and shipping where the seller reference
 * carries no `pagefront:sheetUrl`; on the data block, materials, care, an
 * identifier, the country of origin, and the made-to-order terms where an
 * Offer is MadeToOrder; on each variant entry, an identifier. `price` is
 * PDP-W-016's. An `AggregateOffer` is asked for nothing: the spec defines
 * none of the Offer's four on it, and PDP-W-049 would report declaring them.
 * One finding per node per unanswered property or group.
 */
const IDENTIFIER = ["gtin", "gtin13", "mpn"] as const;
const MATERIALS = ["material", "pagefront:materialComposition"] as const;

export const pdpW050: Rule = {
  id: "PDP-W-050",
  title: "Silence on an answerable property",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asNode(match.value);
    if (data === null) return null;
    const hits: CheckHit[] = [];
    const silent = (node: Record<string, unknown>, path: string, nodeName: string, label: string, group: readonly string[]) => {
      if (!answers(node, group)) hits.push({ path, values: { node: nodeName, property: label } });
    };
    const offers = Array.isArray(data["offers"]) ? data["offers"] : data["offers"] === undefined ? [] : [data["offers"]];
    const madeToOrder = offers.some((o) => {
      const offer = asNode(o);
      return offer !== null && typeof offer["availability"] === "string" && /\/MadeToOrder$/.test(offer["availability"]);
    });
    for (const [node, path, , nodeName] of productNodesWithSets(data, match.path)) {
      if (nodeName === "the data block") {
        silent(node, path, "Product", "material", MATERIALS);
        silent(node, path, "Product", "pagefront:careInstructions", ["pagefront:careInstructions"]);
        silent(node, path, "Product", "gtin", IDENTIFIER);
        silent(node, path, "Product", "countryOfOrigin", ["countryOfOrigin"]);
        if (madeToOrder) silent(node, path, "Product", "pagefront:madeToOrderTerms", ["pagefront:madeToOrderTerms"]);
      } else if (nodeName === "a variant entry") {
        silent(node, path, "Variant entry", "gtin", IDENTIFIER);
      } else if (nodeName === "an Offer") {
        silent(node, path, "Offer", "pagefront:estimatedDelivery", ["pagefront:estimatedDelivery"]);
        if (!carries(data, "pagefront:manufacturerWarranty")) silent(node, path, "Offer", "warranty", ["warranty"]);
        const seller = asNode(node["seller"]);
        const sellerSheet = seller !== null && typeof seller["pagefront:sheetUrl"] === "string" && seller["pagefront:sheetUrl"].trim() !== "";
        if (!sellerSheet) {
          silent(node, path, "Offer", "hasMerchantReturnPolicy", ["hasMerchantReturnPolicy"]);
          silent(node, path, "Offer", "shippingDetails", ["shippingDetails"]);
        }
      }
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "{node} at `{path}` is silent on `{property}`: no value and no declaration.",
  remediation: "State the fact, or declare its absence in `pagefront:absent` with the reason that holds.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "product.md#declared-absence",
};
