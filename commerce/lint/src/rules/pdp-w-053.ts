import type { CheckHit, Rule } from "@pagefront/lint-core";
import { entriesOf, suitabilityObjects } from "./suitability.js";

/**
 * PDP-W-053 — Blank or long suitability text.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * The three prose fields hold short text. Fires on an entry that is empty or
 * whitespace-only, or longer than 80 characters, counted as Unicode code
 * points. A non-string entry is the schema's concern.
 */
const PROSE_FIELDS = ["intendedUse", "benefit", "audienceType"] as const;
/** The length the rule states in commerce/spec/rules.md. */
const MAX_LENGTH = 80;

export const pdpW053: Rule = {
  id: "PDP-W-053",
  title: "Blank or long suitability text",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [object, path] of suitabilityObjects(match.value, match.path)) {
      for (const field of PROSE_FIELDS) {
        for (const [entry, entryPath] of entriesOf(object, field, path)) {
          if (typeof entry !== "string") continue;
          const length = [...entry].length;
          if (entry.trim() === "") hits.push({ path: entryPath, values: { field, problem: "is empty or whitespace-only" } });
          else if (length > MAX_LENGTH) hits.push({ path: entryPath, values: { field, problem: `is ${length} characters long, over ${MAX_LENGTH}` } });
        }
      }
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{field}` entry at `{path}` {problem}.",
  remediation: "Name the activity, the outcome or the audience in a few words as the page does, or remove the entry; a sentence belongs in `description` or `pagefront:productHighlights`.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
