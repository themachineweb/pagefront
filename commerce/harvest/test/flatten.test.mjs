/** Element to row, by SCHEMA.md. */
import test from "node:test";
import assert from "node:assert/strict";
import { flattenElement, OFFERS_COLUMNS } from "../dist/index.js";
import { fileText } from "./fixture-shop.mjs";

const PROV = {
  shop: "https://shop.example",
  feed_url: "https://shop.example/pagefront/commerce/feed/fr-eur.fr.json",
  feed_fetch_id: "0123456789abcdef",
  feed_generated_at: "2026-01-01T00:00:00Z",
  feed_expires_at: "2026-01-08T00:00:00Z",
  feed_coverage: "complete",
  feed_license: "CDLA-Permissive-2.0",
  harvested_at: "2026-01-01T00:00:00Z",
  lint_verdict: "clean",
  release: "0.7.0",
};
const lamp = () => JSON.parse(fileText("fr-eur.fr.json")).data.dataFeedElement[0];

test("a row carries every column of SCHEMA.md, in order, and nothing else", () => {
  const row = flattenElement(lamp(), PROV);
  assert.deepEqual(Object.keys(row), OFFERS_COLUMNS.map((c) => c.name));
});

test("scalars land as the Feed carries them; objects and arrays land as JSON text", () => {
  const row = flattenElement(lamp(), PROV);
  assert.equal(row.id, "https://shop.example/products/aurora-lamp#product");
  assert.equal(row.sheet_url, "https://shop.example/pagefront/commerce/product/aurora-lamp.en.json");
  assert.equal(row.name, "Aurora Table Lamp");
  assert.equal(row.sku, "AUR-LAMP");
  assert.equal(row.gtin13, "4006381333931");
  assert.equal(row.material, "steel");
  assert.equal(row.image, JSON.stringify(lamp().image));
  assert.equal(row.brand, '{"@type":"Brand","name":"Merchant"}');
  assert.equal(row.offer_price, "129.00");
  assert.equal(row.offer_price_currency, "EUR");
  assert.equal(row.offer_availability, "https://schema.org/InStock");
  assert.equal(row.offer_item_condition, "https://schema.org/NewCondition");
  assert.equal(row.offer_area_served, "FR");
  assert.equal(row.offer_price_specification, JSON.stringify(lamp().offers[0].priceSpecification));
  assert.equal(row.offer_seller, JSON.stringify(lamp().offers[0].seller));
  assert.equal(row.gtin, null);
  assert.equal(row.pack_quantity, null);
  assert.equal(row.is_bundle, null);
  assert.equal(row.element_extra, null);
  assert.equal(row.offer_extra, null);
});

test("a member SCHEMA.md does not name is kept in element_extra or offer_extra", () => {
  const e = lamp();
  e["pagefront:packQuantity"] = 6;
  e["pagefront:isBundle"] = true;
  e.gtin = ["04006381333931"];
  e.additionalProperty = [{ "@type": "PropertyValue", name: "finish", value: "matte" }];
  e.offers[0].availabilityStarts = "2026-02-01";
  const row = flattenElement(e, PROV);
  assert.equal(row.pack_quantity, 6);
  assert.equal(row.is_bundle, true);
  assert.equal(row.gtin, '["04006381333931"]');
  assert.equal(row.element_extra, JSON.stringify({ additionalProperty: e.additionalProperty }));
  assert.equal(row.offer_extra, '{"availabilityStarts":"2026-02-01"}');
});

test("an element with no offer, or that is no object, yields a row of nulls under the provenance", () => {
  const row = flattenElement("not an element", PROV);
  assert.equal(row.shop, PROV.shop);
  assert.equal(row.id, null);
  assert.equal(row.offer_price, null);
});
