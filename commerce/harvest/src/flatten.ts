/**
 * One Feed element to one `offers` row, by SCHEMA.md. A scalar member lands
 * in its column as the Feed carries it; a member whose shape a column would
 * lose (an object, an array) lands as its JSON text; a member SCHEMA.md
 * does not name lands in `element_extra` (or `offer_extra` for the Offer),
 * as JSON text, so that no member of the element is dropped. Nothing is
 * computed from content: every content column is a member or its JSON.
 */
import type { LintVerdict, OfferRow } from "./types.js";

export interface RowProvenance {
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
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** A string column: the value when it is a string; its JSON text otherwise; null when absent. */
function text(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

/** A JSON column: the member's JSON text, whatever its shape; null when absent. */
function json(v: unknown): string | null {
  return v === undefined ? null : JSON.stringify(v);
}

function integer(v: unknown): number | null {
  return typeof v === "number" && Number.isInteger(v) ? v : null;
}

function boolean(v: unknown): boolean | null {
  return typeof v === "boolean" ? v : null;
}

/** Element members with a column of their own, in the element's vocabulary. */
const ELEMENT_MEMBERS = new Set([
  "@id", "@type", "pagefront:sheetUrl", "name", "description", "url", "image", "brand",
  "sku", "gtin", "gtin13", "mpn", "productID", "isVariantOf", "color", "size", "material", "pattern",
  "category", "audience", "weight", "height", "width", "depth", "aggregateRating",
  "hasEnergyConsumptionDetails", "hasCertification", "isPartOf", "sameAs",
  "pagefront:packQuantity", "pagefront:adultContent", "pagefront:isBundle", "dateModified", "inLanguage",
  "offers",
]);

/** Offer members with a column of their own; `@type` is always `Offer` by the schema and has none. */
const OFFER_MEMBERS = new Set([
  "@type", "@id", "url", "price", "priceCurrency", "availability", "itemCondition", "areaServed", "eligibleRegion",
  "seller", "priceSpecification", "shippingDetails", "hasMerchantReturnPolicy", "inventoryLevel",
  "pagefront:promotions", "checkoutPageURLTemplate", "pagefront:absent",
]);

function rest(obj: Obj, named: Set<string>): string | null {
  const extra: Obj = {};
  for (const key of Object.keys(obj)) if (!named.has(key)) extra[key] = obj[key];
  return Object.keys(extra).length === 0 ? null : JSON.stringify(extra);
}

/** The one Offer of an element: the first entry of `offers` when it is an array, `offers` itself when it is an object. */
function offerOf(element: Obj): Obj | null {
  const offers = element.offers;
  if (Array.isArray(offers)) return isObj(offers[0]) ? offers[0] : null;
  return isObj(offers) ? offers : null;
}

export function flattenElement(element: unknown, provenance: RowProvenance): OfferRow {
  const e: Obj = isObj(element) ? element : {};
  const o: Obj = offerOf(e) ?? {};
  return {
    ...provenance,
    id: text(e["@id"]),
    type: text(e["@type"]),
    sheet_url: text(e["pagefront:sheetUrl"]),
    name: text(e.name),
    description: text(e.description),
    url: text(e.url),
    image: json(e.image),
    brand: json(e.brand),
    sku: text(e.sku),
    gtin: text(e.gtin),
    gtin13: text(e.gtin13),
    mpn: text(e.mpn),
    product_id: text(e.productID),
    is_variant_of: json(e.isVariantOf),
    color: text(e.color),
    size: text(e.size),
    material: text(e.material),
    pattern: text(e.pattern),
    category: text(e.category),
    audience: json(e.audience),
    weight: json(e.weight),
    height: json(e.height),
    width: json(e.width),
    depth: json(e.depth),
    aggregate_rating: json(e.aggregateRating),
    has_energy_consumption_details: json(e.hasEnergyConsumptionDetails),
    has_certification: json(e.hasCertification),
    is_part_of: json(e.isPartOf),
    same_as: json(e.sameAs),
    pack_quantity: integer(e["pagefront:packQuantity"]),
    adult_content: boolean(e["pagefront:adultContent"]),
    is_bundle: boolean(e["pagefront:isBundle"]),
    date_modified: text(e.dateModified),
    in_language: text(e.inLanguage),
    offer_id: text(o["@id"]),
    offer_url: text(o.url),
    offer_price: text(o.price),
    offer_price_currency: text(o.priceCurrency),
    offer_availability: text(o.availability),
    offer_item_condition: text(o.itemCondition),
    offer_area_served: text(o.areaServed),
    offer_eligible_region: text(o.eligibleRegion),
    offer_seller: json(o.seller),
    offer_price_specification: json(o.priceSpecification),
    offer_shipping_details: json(o.shippingDetails),
    offer_has_merchant_return_policy: json(o.hasMerchantReturnPolicy),
    offer_inventory_level: json(o.inventoryLevel),
    offer_promotions: json(o["pagefront:promotions"]),
    offer_checkout_page_url_template: text(o.checkoutPageURLTemplate),
    offer_absent: json(o["pagefront:absent"]),
    offer_extra: rest(o, OFFER_MEMBERS),
    element_extra: rest(e, ELEMENT_MEMBERS),
  };
}
