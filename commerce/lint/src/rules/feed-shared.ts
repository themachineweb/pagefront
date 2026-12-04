import type { Sheet } from "@pagefront/lint-core";
import { asRecord } from "./org-shared.js";
import { hostOf } from "./sheet-url-host.js";

/**
 * Shared helpers for the Commerce Catalog Feed rules (feed.md). A Feed
 * has no `canonical_url`: its *host* is the host of the data block's
 * `@id`, which is the Feed's own URL on the storefront origin, its
 * address being its identity ("Identity and host rules" in feed.md). The elements are the entries of
 * `dataFeedElement`, each a `Product` for one offer in the Feed's market.
 */
export { asRecord };

export function feedData(sheet: Sheet): Record<string, unknown> | null {
  return asRecord(sheet.data);
}

/** The Feed's host: the host of the data block's `@id`, or null when it has none. */
export function feedHost(sheet: Sheet): string | null {
  const data = feedData(sheet);
  return data === null ? null : hostOf(data["@id"]);
}

/** The Feed's market currency, or null when the market does not state one. */
export function marketCurrency(sheet: Sheet): string | null {
  const data = feedData(sheet);
  const market = data === null ? null : asRecord(data["pagefront:market"]);
  const currency = market === null ? undefined : market["priceCurrency"];
  return typeof currency === "string" && currency.trim() !== "" ? currency : null;
}

/** The Feed's language, or null when the data block does not state one. */
export function feedLanguage(sheet: Sheet): string | null {
  const data = feedData(sheet);
  const language = data === null ? undefined : data["inLanguage"];
  return typeof language === "string" && language.trim() !== "" ? language : null;
}

/** The entries of an element array value, each with its normalized path. */
export function elementEntries(value: unknown, basePath: string): { entry: Record<string, unknown>; path: string }[] {
  if (!Array.isArray(value)) return [];
  const out: { entry: Record<string, unknown>; path: string }[] = [];
  value.forEach((item, i) => {
    const entry = asRecord(item);
    if (entry !== null) out.push({ entry, path: `${basePath}[${i}]` });
  });
  return out;
}

/** Markup in a description: an HTML tag or a character entity. */
export const MARKUP = /<\/?[a-zA-Z!][^>]*>|&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/;
