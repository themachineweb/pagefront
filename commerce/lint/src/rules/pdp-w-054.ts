import type { CheckHit, Rule } from "@pagefront/lint-core";
import { suitabilityObjects } from "./suitability.js";

/**
 * PDP-W-054 — Engagement range with a gap.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * A page stating a range yields every value in it ("Who it's for" in
 * product.md), so the two ends without the middle are a misreading of one.
 */
export const pdpW054: Rule = {
  id: "PDP-W-054",
  title: "Engagement range with a gap",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [object, path] of suitabilityObjects(match.value, match.path)) {
      const levels = object["engagementLevel"];
      if (!Array.isArray(levels)) continue;
      if (levels.includes("casual") && levels.includes("professional") && !levels.includes("enthusiast")) {
        hits.push({ path: `${path}['engagementLevel']`, values: {} });
      }
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`engagementLevel` at `{path}` carries `casual` and `professional` without `enthusiast`.",
  remediation: "Read the page again: a range from casual to professional use includes `enthusiast`; where the page claims one end alone, remove the other.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
