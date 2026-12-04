import type { Rule } from "@pagefront/lint-core";
import { asObject } from "./configurator-pricing.js";

/**
 * PDP-W-051 — Pack quantity on a ProductGroup.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `pagefront:packQuantity` is a property of the sellable unit ("Pack
 * quantity" in product.md): on a ProductGroup it belongs on each
 * hasVariant entry, or on the variant's own sheet. Fires when the data
 * block's `@type` is `ProductGroup` and it carries the term.
 */
export const pdpW051: Rule = {
  id: "PDP-W-051",
  title: "Pack quantity on a ProductGroup",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asObject(match.value);
    if (data === null || data["@type"] !== "ProductGroup") return null;
    if (!Object.prototype.hasOwnProperty.call(data, "pagefront:packQuantity")) return null;
    return { values: {} };
  },
  messageTemplate: "`pagefront:packQuantity` at `{path}` sits on a ProductGroup; the pack is a property of the sellable unit.",
  remediation: "Move the value to each `hasVariant` entry, or to the variant's own sheet, and remove it from the group.",
  introduced: "release 0.7.0",
  // The term is admitted by release 0.7.0 (Product Sheet spec 0.13.0).
  appliesFrom: "0.7.0",
  specReference: "product.md#pack-quantity",
};
