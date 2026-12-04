import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asRecord } from "./org-shared.js";
import { hostOf, renderHost } from "./sheet-url-host.js";

/**
 * ORG-W-014 — Catalog Feed entry off the sheet's host.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `pagefront:catalogFeed` lists the storefront's Catalog Feeds, each a
 * feed entry whose `url` is on the organization sheet's own host
 * ("Catalog feeds" in organization.md): a Feed is served by the
 * storefront it lists, as `hasOfferCatalog` leads to collection sheets
 * on the same host (ORG-W-007). An entry whose `url` is on another host
 * fires. A value with no host is treated as absent and skipped. One
 * finding per entry, at the `url` path.
 */
export const orgW014: Rule = {
  id: "ORG-W-014",
  title: "Catalog Feed entry off the sheet's host",
  severity: "warning",
  target: "$.data['pagefront:catalogFeed']",
  check: (match, ctx) => {
    if (!Array.isArray(match.value)) return null;
    const canonicalHost = hostOf(ctx.sheet.canonical_url);
    const hits: CheckHit[] = [];
    match.value.forEach((item: unknown, i: number) => {
      const entry = asRecord(item);
      if (entry === null) return;
      const urlHost = hostOf(entry["url"]);
      if (urlHost === null || urlHost === canonicalHost) return;
      hits.push({ path: `${match.path}[${i}]['url']`, values: { urlHost: renderHost(urlHost), host: renderHost(canonicalHost) } });
    });
    return hits;
  },
  messageTemplate: "Catalog Feed entry URL at `{path}` is on host `{urlHost}`; the canonical page is on `{host}`.",
  remediation: "Point the entry's `url` at the Feed on this organization sheet's own host. A storefront serves its own Feeds.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "organization.md#catalog-feeds",
};
