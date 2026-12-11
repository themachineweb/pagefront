import type { Rule } from "@pagefront/lint-core";
import { asRecord } from "./feed-shared.js";

/**
 * FEED-W-003 — Partial Feed without a description.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * A `partial` Feed is one whose provider knowingly left offers out, and
 * its `description` says which ("Completeness" in feed.md): a consumer
 * retires nothing on its strength and reads the description to learn what
 * the Feed covers. `pagefront:coverage` `partial` beside a `description`
 * that is absent, no string, or empty once trimmed fires, at the coverage.
 */
export const feedW003: Rule = {
  id: "FEED-W-003",
  title: "Partial Feed without a description",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asRecord(match.value);
    if (data === null || data["pagefront:coverage"] !== "partial") return null;
    const description = data["description"];
    if (typeof description === "string" && description.trim() !== "") return null;
    return { path: `${match.path}['pagefront:coverage']` };
  },
  messageTemplate: "Coverage at `{path}` is `partial` and the Feed has no `description` saying what is left out.",
  remediation: "Say in `description` which offers the Feed leaves out, or list them all and declare `complete`.",
  introduced: "catalogue 0.28.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#completeness",
};
