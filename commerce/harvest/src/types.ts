/**
 * The harvester's contracts. The row shapes mirror SCHEMA.md column for
 * column, in column order: write.ts serializes a row's own keys in the
 * order they are declared here, so a change to a row type is a change to
 * the dataset and to SCHEMA.md in the same pull request.
 */

/** The three entry-point carriers of core/spec/discovery.md, in their stated order. */
export type Carrier = "well-known" | "robots" | "dns";

/** The lint verdict on a Feed, judged by the release it declares. */
export type LintVerdict = "clean" | "warnings" | "errors" | "invalid";

/** What became of one shop in one run. */
export type ShopOutcome =
  | "harvested"
  | "no_feed"
  | "no_entry_point"
  | "unreachable"
  | "organization_invalid"
  | "robots_disallowed";

/** What became of one feed fetch in one run. */
export type FeedOutcome =
  | "fetched"
  | "not_modified"
  | "fresh"
  | "failed"
  | "invalid"
  | "discarded"
  | "license_read_only"
  | "robots_disallowed";

/** A feed entry as the organization sheet and `pagefront:availableFeeds` carry it. */
export interface FeedEntry {
  url: string;
  inLanguage: string;
  market: Market;
  /** Present on an `availableFeeds` entry only. */
  numberOfItems?: number;
}

export interface Market {
  addressCountry: string;
  priceCurrency: string;
}

/** One row of the `shops` table. */
export interface ShopRow {
  run_id: string;
  shop: string;
  resolved_origin: string | null;
  carrier: Carrier | null;
  entry_point_status: number | null;
  organization_sheet_url: string | null;
  organization_id: string | null;
  organization_release: string | null;
  feeds_listed: number;
  outcome: ShopOutcome;
  harvested_at: string;
  error: string | null;
}

/** One row of the `feeds` table: one fetch of one Feed file. */
export interface FeedRow {
  feed_fetch_id: string;
  run_id: string;
  shop: string;
  feed_url: string;
  listed_in: string;
  outcome: FeedOutcome;
  http_status: number | null;
  etag: string | null;
  last_modified: string | null;
  harvested_at: string;
  release: string | null;
  generated_at: string | null;
  expires_at: string | null;
  date_modified: string | null;
  in_language: string | null;
  market_country: string | null;
  market_currency: string | null;
  coverage: string | null;
  license: string | null;
  number_of_items: number | null;
  lint_verdict: LintVerdict | null;
  lint_errors: number | null;
  lint_warnings: number | null;
  lint_rules: string | null;
  notes: string | null;
}

/** One row of the `offers` table: one Feed element, flattened per SCHEMA.md. */
export interface OfferRow {
  shop: string;
  feed_url: string;
  feed_fetch_id: string;
  feed_generated_at: string | null;
  feed_expires_at: string | null;
  feed_coverage: string | null;
  feed_license: string | null;
  harvested_at: string;
  lint_verdict: LintVerdict;
  release: string;
  id: string | null;
  type: string | null;
  sheet_url: string | null;
  name: string | null;
  description: string | null;
  url: string | null;
  image: string | null;
  brand: string | null;
  sku: string | null;
  gtin: string | null;
  gtin13: string | null;
  mpn: string | null;
  product_id: string | null;
  is_variant_of: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  pattern: string | null;
  category: string | null;
  audience: string | null;
  weight: string | null;
  height: string | null;
  width: string | null;
  depth: string | null;
  aggregate_rating: string | null;
  has_energy_consumption_details: string | null;
  has_certification: string | null;
  is_part_of: string | null;
  same_as: string | null;
  pack_quantity: number | null;
  adult_content: boolean | null;
  is_bundle: boolean | null;
  date_modified: string | null;
  in_language: string | null;
  offer_id: string | null;
  offer_url: string | null;
  offer_price: string | null;
  offer_price_currency: string | null;
  offer_availability: string | null;
  offer_item_condition: string | null;
  offer_area_served: string | null;
  offer_eligible_region: string | null;
  offer_seller: string | null;
  offer_price_specification: string | null;
  offer_shipping_details: string | null;
  offer_has_merchant_return_policy: string | null;
  offer_inventory_level: string | null;
  offer_promotions: string | null;
  offer_checkout_page_url_template: string | null;
  offer_absent: string | null;
  offer_extra: string | null;
  element_extra: string | null;
}

/** Why an offer was retired: a later complete Feed omitted it, or the organization sheet withdrew the Feed that carried it. */
export type RetiredReason = "omitted" | "withdrawn";

/** One row of the `retired` table: an offer a later complete Feed omitted, or one a withdrawn Feed alone carried. */
export interface RetiredRow {
  run_id: string;
  shop: string;
  id: string;
  market_country: string;
  market_currency: string;
  in_language: string;
  reason: RetiredReason;
  last_seen_feed_url: string;
  last_seen_run_id: string;
  last_seen_date_modified: string | null;
  retired_by_feed_fetch_id: string | null;
  retired_by_feed_url: string | null;
  retired_by_date_modified: string | null;
  retired_by_organization_sheet_url: string | null;
  harvested_at: string;
}

/** What the state file keeps per feed URL. */
export interface FeedState {
  etag: string | null;
  lastModified: string | null;
  generatedAt: string | null;
  expiresAt: string | null;
  dateModified: string | null;
  numberOfItems: number | null;
  coverage: string | null;
  license: string | null;
  inLanguage: string | null;
  market: Market | null;
  lintVerdict: LintVerdict | null;
  /** The rule ids that fired at the last successful fetch, sorted, space-separated; null when none or unknown. */
  lintRules: string | null;
  lastSuccess: string | null;
  consecutiveFailures: number;
  /** The element `@id`s the file carried at its last successful fetch. */
  elementIds: string[];
  /** The split files it listed for its own market and language at its last successful fetch. */
  splits: string[];
  /** The `feeds` row of the fetch that last read the file, re-emitted unchanged by a run that does not read it again. */
  row: FeedRow | null;
  /** The file's flattened rows as of that fetch, re-emitted unchanged likewise. */
  rows: OfferRow[];
}

/**
 * What the state file keeps per offer `@id`: for each feed URL the offer
 * was last seen in, the run that saw it. An offer sold in several markets
 * is in several feeds, and each market's completeness is judged on its own.
 */
export type OfferState = Record<string, string>;

export interface ShopState {
  shop: string;
  feeds: Record<string, FeedState>;
  offers: Record<string, OfferState>;
}

/** The run report, `report.json`. */
export interface RunReport {
  run_id: string;
  started_at: string;
  finished_at: string;
  shops: Record<ShopOutcome, number> & { total: number };
  /**
   * `total`, `by_verdict` and `by_license` count the rows of the run's `feeds` table; `checks` counts what this run did to
   * each file; `expires_at_not_advanced` counts, per shop, the files read this run whose `expires_at` did not move past
   * the previous run's, a publisher that rebuilt nothing ("The envelope" in product.md).
   */
  feeds: { total: number; checks: Record<string, number>; by_verdict: Record<string, number>; by_license: Record<string, number>; expires_at_not_advanced: Record<string, number> };
  /** `dropped` counts the elements that got no row and why: `no_id`, `duplicate_id`, `set_invalid` (a split set disagreeing on coverage). */
  offers: { total: number; by_market: Record<string, number>; dropped: Record<string, number> };
  retired: number;
  questions: string[];
}

/** A minimal fetch: the harvester uses `GET` and nothing else. */
export type FetchLike = (url: string, init: { headers: Record<string, string>; redirect: "manual" }) => Promise<Response>;

/** A TXT resolver: node:dns `resolveTxt` or a test stub. Rejects when the name has no record. */
export type ResolveTxt = (name: string) => Promise<string[][]>;

export interface RunOptions {
  /** The shops file; default `shops.txt` beside the working folder. */
  shopsFile?: string;
  /** Shop homepage addresses, in place of a file. */
  shops?: string[];
  outDir: string;
  stateDir: string;
  /** Fetch a Feed before its `expires_at`. */
  force?: boolean;
  /** The run's clock, ISO 8601; defaults to now. Injected for byte-stable tests. */
  now?: string;
  fetch?: FetchLike;
  resolveTxt?: ResolveTxt;
  /** Milliseconds to wait between two requests to the same shop; default 0: requests are sequential and nothing more. */
  pauseMs?: number;
  /** Writes the Parquet twins; default true. */
  parquet?: boolean;
}
