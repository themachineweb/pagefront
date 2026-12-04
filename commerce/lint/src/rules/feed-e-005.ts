import type { Rule } from "@pagefront/lint-core";
import { asRecord, feedLanguage } from "./feed-shared.js";

/**
 * FEED-E-005 — Element language outside the Feed's.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * One language per Feed: every element's `name` and `description` are in
 * the Feed's `inLanguage` ("Data block" in feed.md). An element that
 * declares an `inLanguage` of its own fires when the value is a string
 * other than the Feed's. Silent on an element without the field, and when
 * the Feed states no language (the schema requires it).
 */
export const feedE005: Rule = {
  id: "FEED-E-005",
  title: "Element language outside the Feed's",
  severity: "error",
  target: "$.data.dataFeedElement[*]",
  check: (match, ctx) => {
    const element = asRecord(match.value);
    const feed = feedLanguage(ctx.sheet);
    if (element === null || feed === null) return null;
    const language = element["inLanguage"];
    if (typeof language !== "string" || language === feed) return null;
    return { path: `${match.path}['inLanguage']`, values: { language, feedLanguage: feed } };
  },
  messageTemplate: "Element at `{path}` declares `inLanguage` `{language}`; the Feed is in `{feedLanguage}`.",
  remediation: "Put the element's text in the Feed's language and drop its `inLanguage`, or publish the other language's elements in the Feed for that language, listed in `pagefront:availableFeeds`.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#data-block",
};
