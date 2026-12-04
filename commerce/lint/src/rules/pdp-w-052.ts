import type { Rule } from "@pagefront/lint-core";
import { asObject } from "./configurator-pricing.js";

/**
 * PDP-W-052 — Adult content on a product for children.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `pagefront:adultContent` set to true beside an `audience` whose
 * `suggestedMaxAge` is under 18 is a contradiction worth a review ("Adult
 * content" in product.md). The audience is an object, or an array
 * containing one; the first entry whose `suggestedMaxAge` is a number
 * under the age of majority the rule names fires it.
 */
const ADULT_AGE = 18;

export const pdpW052: Rule = {
  id: "PDP-W-052",
  title: "Adult content on a product for children",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asObject(match.value);
    if (data === null || data["pagefront:adultContent"] !== true) return null;
    const audience = data["audience"];
    const entries = Array.isArray(audience) ? audience : [audience];
    for (const entry of entries) {
      const a = asObject(entry);
      if (a === null) continue;
      const maxAge = a["suggestedMaxAge"];
      if (typeof maxAge === "number" && maxAge < ADULT_AGE) return { values: { maxAge: String(maxAge) } };
    }
    return null;
  },
  messageTemplate: "`pagefront:adultContent` is `true` at `{path}` while `audience.suggestedMaxAge` is `{maxAge}`.",
  remediation: "Review the two statements: remove the flag unless the page or the platform's model states adult content, or correct the audience.",
  introduced: "release 0.7.0",
  // The term is admitted by release 0.7.0 (Product Sheet spec 0.13.0).
  appliesFrom: "0.7.0",
  specReference: "product.md#adult-content",
};
