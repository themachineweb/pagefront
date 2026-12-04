import type { CheckHit, Rule } from "@pagefront/lint-core";
import { isFullAbsoluteUrl } from "@pagefront/lint-core";
import { asRecord } from "./org-shared.js";
import { LIVE_STATE_FIELDS } from "./org-e-005.js";

/**
 * ORG-E-006 — Live-state feed URL is not an absolute `https` URL.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * Each feed URL of `pagefront:liveState` is an address a consumer
 * requests with GET for a value it will act on (organization.md, "Seller
 * block"), so it has to be a full absolute URL with the scheme `https`.
 * One finding per field present whose value is not a string or not such
 * a URL; a field the object does not carry is skipped (the schema asks for
 * at least one of the two). A value that passes here and is on another
 * host is ORG-E-005's. Applies from release 0.7.0.
 */
export const orgE006: Rule = {
  id: "ORG-E-006",
  title: "Live-state feed URL is not an absolute https URL",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const data = asRecord(match.value);
    const liveState = data === null ? null : asRecord(data["pagefront:liveState"]);
    if (liveState === null) return null;
    const hits: CheckHit[] = [];
    for (const field of LIVE_STATE_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(liveState, field)) continue;
      const value = liveState[field];
      if (isFullAbsoluteUrl(value) && /^https:/i.test(value as string)) continue;
      hits.push({
        path: `${match.path}['pagefront:liveState']['${field}']`,
        values: { url: JSON.stringify(value) },
      });
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "Live-state feed URL at `{path}` is `{url}`, which is not an absolute `https` URL.",
  remediation: "Give each feed its absolute `https` address on the storefront host.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "organization.md#seller-block-seller",
};
