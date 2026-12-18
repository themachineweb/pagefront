import type { Rule } from "@pagefront/lint-core";
import { asRecord } from "./feed-shared.js";
import { isRecognizedFeedLicense, RECOMMENDED_FEED_LICENSE } from "../feed-license.js";

/**
 * FEED-W-004 — License outside the recognized set.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * A Feed's `license` is the merchant's statement of what a consumer may
 * do with the Feed's data and text ("License" in feed.md). Four
 * identifiers permit indexing and redistribution; any other value, an
 * identifier or a URL, means a consumer MAY read the Feed and MUST NOT
 * redistribute its content, and so does an absent value under a release
 * whose schema leaves the field optional. The finding names the value.
 */
export const feedW004: Rule = {
  id: "FEED-W-004",
  title: "License outside the recognized set",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asRecord(match.value);
    if (data === null) return null;
    const license = data["license"];
    if (isRecognizedFeedLicense(license)) return null;
    const stated = typeof license === "string" && license.trim() !== "";
    return {
      path: stated ? `${match.path}['license']` : match.path,
      values: { license: stated ? (license as string) : "(none)" },
    };
  },
  messageTemplate: "License `{license}` at `{path}` is outside the recognized set: consumers MAY read this Feed and MUST NOT redistribute its content.",
  remediation: `Set \`license\` to \`${RECOMMENDED_FEED_LICENSE}\` unless the merchant has a reason to choose otherwise; the recognized set is listed under "License" in feed.md.`,
  introduced: "catalogue 0.30.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#license",
};
