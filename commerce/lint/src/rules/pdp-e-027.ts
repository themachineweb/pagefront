import type { Rule } from "@pagefront/lint-core";
import { EXPERIENCE_LEVELS, outsideEnum } from "./suitability.js";

/**
 * PDP-E-027 — Experience level outside the enum.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `experienceLevel` is a closed enum. The schema rejects any other value; this rule
 * reports the condition for callers that lint without validating. One
 * finding per entry outside the enum.
 */
export const pdpE027: Rule = {
  id: "PDP-E-027",
  title: "Experience level outside the enum",
  severity: "error",
  target: "$.data",
  check: (match) => outsideEnum(match.value, match.path, "experienceLevel", EXPERIENCE_LEVELS),
  messageTemplate: "Experience level {value} at `{path}` is not `beginner`, `intermediate` or `advanced`.",
  remediation: "Use one of the three values where the merchant's wording settles it, or leave the field out.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
