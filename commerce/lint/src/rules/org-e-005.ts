import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asRecord } from "./org-shared.js";
import { hostOf, renderHost } from "./sheet-url-host.js";

/** The two feed URLs of a `pagefront:LiveState` object, in document order. */
export const LIVE_STATE_FIELDS = ["availabilityFeed", "pricingFeed"] as const;

/**
 * ORG-E-005 — Live-state feed URL off the sheet's host.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `pagefront:liveState` declares the two feeds where the seller
 * publishes current availability and price (organization.md, "Seller
 * block"); the spec requires each feed's host to equal the sheet's host,
 * the canonical host of the catalogue's Definitions. One finding per
 * field present whose value is a full absolute URL with a host that
 * differs. A value with no host, or that is not a string, is ORG-E-006's
 * and is skipped here, as is a field the object does not carry (the
 * schema asks for at least one of the two). Applies from release 0.7.0.
 */
export const orgE005: Rule = {
  id: "ORG-E-005",
  title: "Live-state feed URL off the sheet's host",
  severity: "error",
  target: "$.data",
  check: (match, ctx) => {
    const data = asRecord(match.value);
    const liveState = data === null ? null : asRecord(data["pagefront:liveState"]);
    if (liveState === null) return null;
    const canonicalHost = hostOf(ctx.sheet.canonical_url);
    const hits: CheckHit[] = [];
    for (const field of LIVE_STATE_FIELDS) {
      const feedHost = hostOf(liveState[field]);
      if (feedHost === null || feedHost === canonicalHost) continue;
      hits.push({
        path: `${match.path}['pagefront:liveState']['${field}']`,
        values: { feedHost, host: renderHost(canonicalHost) },
      });
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "Live-state feed URL at `{path}` is on host `{feedHost}`; the canonical page is on `{host}`.",
  remediation:
    "Publish the feed on the storefront host, the host of this sheet's canonical page, and declare that address.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "organization.md#seller-block-seller",
};
