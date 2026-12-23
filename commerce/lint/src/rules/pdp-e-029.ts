import type { CheckHit, Rule } from "@pagefront/lint-core";
import { suitabilityObjects } from "./suitability.js";

/**
 * PDP-E-029 — Suitability object without a field.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * An object stating nothing is no statement. A field is carried when its key
 * is present with a value other than an empty array. The schema rejects such
 * an object; this rule reports it for callers that lint without validating.
 */
const FIELDS = ["experienceLevel", "engagementLevel", "intendedUse", "benefit", "audienceType"] as const;

export const pdpE029: Rule = {
  id: "PDP-E-029",
  title: "Suitability object without a field",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [object, path] of suitabilityObjects(match.value, match.path)) {
      const carried = FIELDS.some((f) => object[f] !== undefined && !(Array.isArray(object[f]) && (object[f] as unknown[]).length === 0));
      if (!carried) hits.push({ path, values: {} });
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`pagefront:suitability` at `{path}` carries none of `experienceLevel`, `engagementLevel`, `intendedUse`, `benefit` and `audienceType`.",
  remediation: "State what the merchant says about whom the product is for, or remove the object.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
