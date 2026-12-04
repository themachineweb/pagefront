import type { CheckHit, Rule } from "@pagefront/lint-core";
import { elementEntries } from "./feed-shared.js";

/**
 * FEED-W-002 — Duplicate element.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * An element's `@id` is the join key back to the sheet and the platforms'
 * row id ("Element" in feed.md): the same `@id` twice is a duplicated
 * row. The first occurrence stands; every later one fires, at its own
 * path, naming the index of the first.
 */
export const feedW002: Rule = {
  id: "FEED-W-002",
  title: "Duplicate element",
  severity: "warning",
  target: "$.data.dataFeedElement",
  check: (match) => {
    const seen = new Map<string, string>();
    const hits: CheckHit[] = [];
    for (const { entry, path } of elementEntries(match.value, match.path)) {
      const id = entry["@id"];
      if (typeof id !== "string" || id.trim() === "") continue;
      const first = seen.get(id);
      if (first === undefined) {
        seen.set(id, path);
        continue;
      }
      hits.push({ path, values: { id, first } });
    }
    return hits;
  },
  messageTemplate: "Element `{id}` at `{path}` repeats the element at `{first}`.",
  remediation: "Keep one element per offer. A product with several offers in the market is several elements with distinct `@id`s minted on the offer.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#element",
};
