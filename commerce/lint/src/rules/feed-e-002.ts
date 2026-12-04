import type { Rule } from "@pagefront/lint-core";
import { asRecord, feedHost } from "./feed-shared.js";
import { hostOf, renderHost } from "./sheet-url-host.js";

/**
 * FEED-E-002 — Element sheet URL off the Feed's host.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * Every element restates a Product Sheet on the Feed's host, which its
 * `pagefront:sheetUrl` names ("Linking contract" in feed.md; the host is
 * the Feed's `@id`'s, its own URL per "Identity and host rules"): the Feed
 * never introduces a product the storefront has no sheet for. An element
 * whose sheet URL is on another host fires, at that URL. A value with no
 * host is treated as absent and skipped (the schema requires the field).
 */
export const feedE002: Rule = {
  id: "FEED-E-002",
  title: "Element sheet URL off the Feed's host",
  severity: "error",
  target: "$.data.dataFeedElement[*]",
  check: (match, ctx) => {
    const element = asRecord(match.value);
    if (element === null) return null;
    const urlHost = hostOf(element["pagefront:sheetUrl"]);
    const host = feedHost(ctx.sheet);
    if (urlHost === null || urlHost === host) return null;
    return { path: `${match.path}['pagefront:sheetUrl']`, values: { sheetUrlHost: renderHost(urlHost), host: renderHost(host) } };
  },
  messageTemplate: "Element sheet URL at `{path}` is on host `{sheetUrlHost}`; the Feed is on `{host}`.",
  remediation: "Point `pagefront:sheetUrl` at the element's Product Sheet on the Feed's own host, or leave the element out: a Feed restates the storefront's own sheets.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#linking-contract",
};
