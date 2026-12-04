import type { Rule } from "@pagefront/lint-core";
import { asRecord, MARKUP } from "./feed-shared.js";

/**
 * FEED-W-001 — Element description with markup.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * An element's `description` is plain text: the producer strips the
 * page's HTML, since the platforms reject markup ("Element" in feed.md).
 * Fires when the description contains an HTML tag or a character entity.
 */
export const feedW001: Rule = {
  id: "FEED-W-001",
  title: "Element description with markup",
  severity: "warning",
  target: "$.data.dataFeedElement[*]",
  check: (match) => {
    const element = asRecord(match.value);
    const description = element === null ? undefined : element["description"];
    if (typeof description !== "string") return null;
    const found = MARKUP.exec(description);
    if (found === null) return null;
    return { path: `${match.path}['description']`, values: { markup: found[0] } };
  },
  messageTemplate: "Description at `{path}` contains markup (`{markup}`); the platforms reject it.",
  remediation: "Strip tags and decode entities when deriving the element from the sheet: the description is plain text.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#element",
};
