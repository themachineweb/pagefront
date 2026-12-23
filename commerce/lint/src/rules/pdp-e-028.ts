import type { Rule } from "@pagefront/lint-core";
import { ENGAGEMENT_LEVELS, outsideEnum } from "./suitability.js";

/**
 * PDP-E-028 — Engagement level outside the enum.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `engagementLevel` is a closed enum. The schema rejects any other value; this rule
 * reports the condition for callers that lint without validating. One
 * finding per entry outside the enum.
 */
export const pdpE028: Rule = {
  id: "PDP-E-028",
  title: "Engagement level outside the enum",
  severity: "error",
  target: "$.data",
  check: (match) => outsideEnum(match.value, match.path, "engagementLevel", ENGAGEMENT_LEVELS),
  messageTemplate: "Engagement level {value} at `{path}` is not `casual`, `enthusiast` or `professional`.",
  remediation: "Use one of the three values where the merchant's wording settles it, or leave the field out.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
