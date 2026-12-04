import type { Rule } from "@pagefront/lint-core";
import { asRecord, feedHost } from "./feed-shared.js";
import { hostOf, renderHost } from "./sheet-url-host.js";

/**
 * FEED-E-001 — Provider sheet URL off the Feed's host.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * The Feed's `provider` is the publishing organization, referenced by
 * `pagefront:sheetUrl`; the organization sheet is on the Feed's host
 * ("Identity and host rules" in feed.md, whose identity sentence makes
 * the Feed's `@id` its own URL on the storefront origin, hence the
 * Feed's host). A reference on another host
 * names a publisher the Feed's host does not vouch for. A value with no
 * host is treated as absent and skipped (the schema requires the field).
 */
export const feedE001: Rule = {
  id: "FEED-E-001",
  title: "Provider sheet URL off the Feed's host",
  severity: "error",
  target: "$.data.provider",
  check: (match, ctx) => {
    const provider = asRecord(match.value);
    if (provider === null) return null;
    const urlHost = hostOf(provider["pagefront:sheetUrl"]);
    const host = feedHost(ctx.sheet);
    if (urlHost === null || urlHost === host) return null;
    return { path: `${match.path}['pagefront:sheetUrl']`, values: { sheetUrlHost: renderHost(urlHost), host: renderHost(host) } };
  },
  messageTemplate: "Provider sheet URL at `{path}` is on host `{sheetUrlHost}`; the Feed is on `{host}`.",
  remediation: "Point `pagefront:sheetUrl` at the organization sheet on the Feed's own host, the host of the data block's `@id`. A Feed is served by the storefront it lists.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#identity-and-host-rules",
};
