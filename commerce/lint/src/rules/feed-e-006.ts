import type { Rule } from "@pagefront/lint-core";
import { asRecord } from "./feed-shared.js";

/**
 * FEED-E-006 — Element count differs from the elements.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `numberOfItems` is the count of elements in this file, equal to the
 * length of `dataFeedElement`, so that a consumer tells a truncated
 * download from a small catalogue ("Completeness" in feed.md). A number
 * that differs from the array fires, at `numberOfItems`. Silent when the
 * count is absent or no number, or the elements no array: the schema
 * reports those.
 */
export const feedE006: Rule = {
  id: "FEED-E-006",
  title: "Element count differs from the elements",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const data = asRecord(match.value);
    if (data === null) return null;
    const declared = data["numberOfItems"];
    const elements = data["dataFeedElement"];
    if (typeof declared !== "number" || !Array.isArray(elements)) return null;
    if (declared === elements.length) return null;
    return { path: `${match.path}['numberOfItems']`, values: { declared, counted: elements.length } };
  },
  messageTemplate: "`numberOfItems` at `{path}` is {declared}; `dataFeedElement` carries {counted} elements.",
  remediation: "Regenerate the Feed: the count is derived from `dataFeedElement` when the file is written, never typed.",
  introduced: "catalogue 0.28.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#completeness",
};
