/**
 * The four tables' columns, in order, with their Parquet types. SCHEMA.md
 * documents the same list and a test keeps the two equal. JSON Lines is
 * the canonical output; the Parquet twin is derived from it column by
 * column, every column nullable.
 */
export type ColumnType = "STRING" | "INT64" | "BOOLEAN";

export interface Column {
  name: string;
  type: ColumnType;
}

const s = (name: string): Column => ({ name, type: "STRING" });
const i = (name: string): Column => ({ name, type: "INT64" });
const b = (name: string): Column => ({ name, type: "BOOLEAN" });

export const OFFERS_COLUMNS: readonly Column[] = [
  s("shop"), s("feed_url"), s("feed_fetch_id"), s("feed_generated_at"), s("feed_expires_at"), s("feed_coverage"), s("feed_license"),
  s("harvested_at"), s("lint_verdict"), s("release"),
  s("id"), s("type"), s("sheet_url"), s("name"), s("description"), s("url"), s("image"), s("brand"),
  s("sku"), s("gtin"), s("gtin13"), s("mpn"), s("product_id"), s("is_variant_of"),
  s("color"), s("size"), s("material"), s("pattern"), s("category"), s("audience"),
  s("weight"), s("height"), s("width"), s("depth"), s("aggregate_rating"),
  s("has_energy_consumption_details"), s("has_certification"), s("is_part_of"), s("same_as"),
  i("pack_quantity"), b("adult_content"), b("is_bundle"), s("date_modified"), s("in_language"),
  s("offer_id"), s("offer_url"), s("offer_price"), s("offer_price_currency"), s("offer_availability"),
  s("offer_item_condition"), s("offer_area_served"), s("offer_eligible_region"), s("offer_seller"),
  s("offer_price_specification"), s("offer_shipping_details"), s("offer_has_merchant_return_policy"),
  s("offer_inventory_level"), s("offer_promotions"), s("offer_checkout_page_url_template"), s("offer_absent"),
  s("offer_extra"), s("element_extra"),
];

export const SHOPS_COLUMNS: readonly Column[] = [
  s("run_id"), s("shop"), s("resolved_origin"), s("carrier"), i("entry_point_status"),
  s("organization_sheet_url"), s("organization_id"), s("organization_release"), i("feeds_listed"),
  s("outcome"), s("harvested_at"), s("error"),
];

export const FEEDS_COLUMNS: readonly Column[] = [
  s("feed_fetch_id"), s("run_id"), s("shop"), s("feed_url"), s("listed_in"), s("outcome"), i("http_status"),
  s("etag"), s("last_modified"), s("harvested_at"), s("release"), s("generated_at"), s("expires_at"),
  s("date_modified"), s("in_language"), s("market_country"), s("market_currency"), s("coverage"), s("license"),
  i("number_of_items"), s("lint_verdict"), i("lint_errors"), i("lint_warnings"), s("lint_rules"), s("notes"),
];

export const RETIRED_COLUMNS: readonly Column[] = [
  s("run_id"), s("shop"), s("id"), s("market_country"), s("market_currency"), s("in_language"), s("reason"),
  s("last_seen_feed_url"), s("last_seen_run_id"), s("last_seen_date_modified"),
  s("retired_by_feed_fetch_id"), s("retired_by_feed_url"), s("retired_by_date_modified"), s("retired_by_organization_sheet_url"), s("harvested_at"),
];

export const TABLES: Record<"offers" | "shops" | "feeds" | "retired", readonly Column[]> = {
  offers: OFFERS_COLUMNS,
  shops: SHOPS_COLUMNS,
  feeds: FEEDS_COLUMNS,
  retired: RETIRED_COLUMNS,
};
