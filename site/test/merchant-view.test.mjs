/**
 * The reader's merchant view (src/lib/merchant-view.ts): the sheet as a
 * merchant skims it, against the case-study sheets the site serves. No
 * JSON-LD machinery reaches the page, values read as words, prices as
 * prices, and what every offer shares is said once.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildView, groupView } from "../src/lib/sheet-view.ts";
import { collectionSummary, feedSummary, linkPlaces, merchantGroups, priceText, productSummary, valueText } from "../src/lib/merchant-view.ts";
import { collectTerms } from "../src/lib/vocabulary-terms.mjs";
import { CASE_STUDIES } from "../src/lib/case-study-routes.mjs";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const TERMS = new Set([...collectTerms().values()].filter((t) => t.kind === "property").map((t) => t.name));
const SHEETS = Object.values(CASE_STUDIES).flatMap((c) =>
  c.sheets.filter((s) => ["product", "organization", "collection", "feed"].includes(s.kind)).map((s) => ({
    file: `${c.folder}/${s.file}`,
    kind: s.kind,
    sheet: JSON.parse(readFileSync(`${REPO}/${c.folder}/${s.file}`, "utf8")),
  })),
);
const merchant = ({ sheet, kind }) => merchantGroups(groupView(buildView(sheet, TERMS), kind));

/** Every item the merchant view draws, media and size-chart internals aside (the renderer draws those). */
function walk(items, out = []) {
  for (const item of items) {
    out.push(item);
    if (item.kind === "node" && !["image", "logo", "video", "pagefront:sizeChart"].includes(item.key)) walk(item.children, out);
    if (item.kind === "list" && !["image", "video"].includes(item.key)) walk([...item.items, ...(item.common ?? [])], out);
  }
  return out;
}

test("values read as words", () => {
  assert.equal(valueText("availability", "https://schema.org/InStock"), "In stock");
  assert.equal(valueText("itemCondition", "https://schema.org/NewCondition"), "New");
  assert.equal(valueText("variesBy", "https://schema.org/size"), "Size");
  assert.equal(valueText("countryOfOrigin", "FR"), "France");
  assert.equal(valueText("inLanguage", "fr"), "French");
  assert.equal(valueText("valueAddedTaxIncluded", "true"), "Yes");
  assert.equal(valueText("earliest", "2026-10-30"), "30 Oct 2026");
  assert.equal(valueText("role", "brand_owner"), "Brand owner");
  assert.equal(valueText("stage", "knitting"), "Knitting");
  assert.equal(valueText("handle", "nittoknitwear"), "nittoknitwear", "a handle keeps its case");
  assert.equal(valueText("sku", "SHP_YOURI_S"), "SHP_YOURI_S");
  assert.equal(priceText("195.00", "EUR"), "€195.00");
});

for (const entry of SHEETS) {
  test(`${entry.file}: nothing technical reaches the page`, () => {
    const { groups } = merchant(entry);
    assert.ok(!groups.some((g) => g.id === "sheet"), "no Sheet group");
    for (const item of walk(groups.flatMap((g) => g.items))) {
      assert.ok(!["@type", "@id", "@context", "$schema", "pagefront:sheetUrl"].includes(item.key), `${item.key} is hidden`);
      if (item.kind === "field") assert.ok(!/^https?:\/\/schema\.org\//.test(item.value) || item.valueKind === "url" && item.text, `${item.label}: ${item.value} is put in words`);
      // A property's name is the format's, never the merchant's: not as a label, a title or a value.
      for (const shown of [item.label, item.kind === "field" && item.valueKind === "text" ? item.value : ""]) {
        assert.ok(!/pagefront:|^[a-z]+([A-Z][a-z0-9]*)+$|^[a-z0-9]+(_[a-z0-9]+)+/.test(shown), `"${shown}" is a name of the format`);
      }
    }
  });
}

test("a declared absence reads as the fact and what is said of it, wherever it sits", () => {
  const read = (items) => items.map((i) => [i.label, i.kind === "list" ? i.items.map((e) => e.text ?? e.value) : i.value]);
  const absent = (property, reason, rest = {}) => ({ property, reason, ...rest });
  const view = (data) => merchantGroups(groupView(buildView({ data }, TERMS), "product")).groups;

  const groups = view({
    "@type": "ProductGroup",
    name: "Anorak",
    "pagefront:absent": [
      absent("pagefront:careInstructions", "undisclosed", { note: "The page gives none." }),
      absent("countryOfOrigin", "none"),
    ],
    hasVariant: ["S", "M"].map((size) => ({ "@type": "Product", name: `Anorak ${size}`, size, "pagefront:absent": [absent("gtin", "undisclosed")] })),
    offers: [{
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      "pagefront:absent": [
        absent("price", "onRequest", { method: "quote_form", contact: { url: "https://merchant.example/quote", telephone: "+33 1 00 00 00 00" }, note: "Priced per order." }),
        absent("pagefront:estimatedDelivery", "onRequest", { method: "unspecified", contact: { email: "shop@merchant.example" } }),
      ],
    }],
  });
  const items = (id) => groups.find((g) => g.id === id).items;
  assert.deepEqual(read(items("characteristics")), [["Care instructions", ["Not disclosed", "The page gives none."]], ["Country of origin", "None"]]);
  assert.deepEqual(read(items("offers")[0].items[0].children), [
    ["Availability", "In stock"],
    ["Price", ["On request, through a quote form", "https://merchant.example/quote", "+33 1 00 00 00 00", "Priced per order."]],
    ["Estimated delivery", ["On request", "shop@merchant.example"]],
  ]);
  const variants = items("variants").find((i) => i.key === "hasVariant");
  assert.deepEqual(read(variants.common), [["GTIN", "Not disclosed"]], "what every variant lacks is said once");
  assert.deepEqual(variants.items.map((v) => v.children.map((c) => c.label)), [["Name", "Size"], ["Name", "Size"]]);
});

test("the Nitto product, as a merchant reads it", () => {
  const { groups } = merchant(SHEETS.find((s) => s.file.endsWith("pull-col-roule-youri-orange.fr.json")));
  const group = (id) => groups.find((g) => g.id === id).items;
  const valueOf = (items, label) => items.find((i) => i.label === label);

  assert.equal(valueOf(group("characteristics"), "Weight").value, "850 g (En taille L)");
  assert.equal(valueOf(group("characteristics"), "Fit").value, "droite");
  assert.equal(valueOf(group("characteristics"), "Country of origin").value, "France");
  assert.equal(valueOf(group("characteristics"), "Composition").items[0].value, "100% laine mérinos extra-fine");
  assert.equal(valueOf(group("identity"), "GTIN").items[0].value, "Not disclosed");

  const offers = valueOf(group("offers"), "Offers");
  assert.equal(valueOf(offers.common, "Price").value, "€195.00 incl. VAT");
  assert.equal(valueOf(offers.common, "Item condition").value, "New");
  assert.equal(valueOf(offers.common, "Seller").text, "Nitto Knitwear");
  assert.equal(valueOf(offers.items[0].children, "Item").value, "Pull Col Roulé Youri - Orange — S");
  assert.equal(valueOf(offers.items[0].children, "Availability").value, "Out of stock");
  assert.equal(valueOf(offers.items[1].children, "Availability").value, "Limited availability");
});

test("the Nitto organization, as a merchant reads it", () => {
  const { groups } = merchant(SHEETS.find((s) => s.file.endsWith("nitto-knitwear.fr.json")));
  const items = groups.flatMap((g) => g.items);
  assert.equal(items.find((i) => i.label === "RCS").value, "808 641 435 R.C.S. Nanterre");
  assert.equal(items.find((i) => i.label === "Address").value, "45-47 rue de la Porte de Trivaux, 92140 Clamart, France");
});

test("a product at a glance: price, options and their stock, brand", () => {
  const data = (name) => SHEETS.find((s) => s.file.endsWith(name)).sheet.data;
  const nitto = productSummary(data("pull-col-roule-youri-orange.fr.json"));
  assert.equal(nitto.price, "€195.00 incl. VAT");
  assert.deepEqual(nitto.options.map((o) => [o.label, o.available]), [["S", false], ["M", true], ["L", true], ["XL", false], ["XXL", false]]);
  assert.equal(nitto.stock, "M, L: limited availability. The others: out of stock.");
  assert.equal(nitto.brand.name, "Nitto Knitwear");

  const blackbird = productSummary(data("blackbird-v3.en.json"));
  assert.equal(blackbird.price, "From €2,299.00 incl. VAT", "prices differ across offers");
  assert.equal(blackbird.options.length, 10);

  const kimai = productSummary(data("jackie-pear.en-GB.json"));
  assert.equal(kimai.options.length, 0, "no variants, no options");
  assert.equal(kimai.stock, "Made to order.");
});

test("a band's price reads as a floor, with or without a stated ceiling", () => {
  const band = { "@type": "AggregateOffer", lowPrice: "1450.00", priceCurrency: "EUR" };
  const varies = [{ property: "highPrice", reason: "varies", note: "Depends on width." }];
  assert.equal(productSummary({ offers: [{ ...band, "pagefront:absent": varies }] }).price, "From €1,450.00");
  assert.equal(productSummary({ offers: [{ ...band, highPrice: "2000.00" }] }).price, "From €1,450.00");
  assert.equal(productSummary({ offers: [{ ...band, highPrice: "1450.00" }] }).price, "€1,450.00");
});

test("a linked sheet is listed once, with every place that links to it", () => {
  const places = linkPlaces([
    { url: "https://merchant.example/org.json", name: "Merchant", path: "Brand" },
    { url: "https://merchant.example/org.json", path: "Offers › Offer 1 › Seller" },
    { url: "https://merchant.example/org.json", path: "Offers › Offer 2 › Seller" },
  ]);
  assert.deepEqual(places, [{ url: "https://merchant.example/org.json", name: "Merchant", places: ["Brand", "Seller"] }]);
});

test("feature groups listing properties read as one table, what all share said once", () => {
  const { sheet } = SHEETS.find((s) => s.file.endsWith("blackbird-v3.en.json"));
  const items = merchantGroups(groupView(buildView(sheet, TERMS), "product")).groups.flatMap((g) => g.items);
  const dims = items.find((i) => i.key === "pagefront:featureGroup");
  assert.equal(dims.kind, "list");
  assert.equal(dims.label, "Dimensions");
  assert.equal(dims.items.length, 10, "a row per size");
  assert.deepEqual(dims.items[0].children.map((c) => [c.label, c.value]), [["", "7’6 x 18″"], ["Volume", "100 L"], ["Length", "7’6 (228 cm)"], ["Width", "18″ (45.7 cm)"], ["Weight", "5.3 kg"], ["Rider weight", "75 kg and under"]]);
  assert.deepEqual(dims.common.map((c) => [c.label, c.value]), [["Construction", "PVC Sandwich Carbon"], ["Box", "Double Rail US"], ["Inserts", "No"]]);
});

test("durations and return policies read in words", () => {
  assert.equal(valueText("returnPolicyCategory", "https://schema.org/MerchantReturnFiniteReturnWindow"), "Returns accepted within a set period");
  assert.equal(valueText("returnFees", "https://schema.org/FreeReturn"), "Free returns");
  assert.equal(valueText("returnMethod", "https://schema.org/ReturnByMail"), "Returned by mail");
  const { sheet } = SHEETS.find((s) => s.file.endsWith("blackbird-v3.en.json"));
  const offers = merchantGroups(groupView(buildView(sheet, TERMS), "product")).groups.flatMap((g) => g.items).find((i) => i.key === "offers");
  const flat = (items) => items.flatMap((i) => (i.kind === "field" ? [[i.label, i.value]] : i.kind === "node" ? flat(i.children) : i.kind === "list" ? flat(i.items) : []));
  const said = flat(offers.common);
  assert.ok(said.some(([, v]) => v === "2 years"), JSON.stringify(said));
  assert.ok(said.some(([, v]) => v === "Returns accepted within a set period"));
  const terms = offers.common.filter((c) => c.key === "warranty" || c.key === "hasMerchantReturnPolicy");
  assert.deepEqual(terms.map((t) => [t.label, t.items.map((e) => [e.label, e.value])]), [
    ["Warranty", [["", "2 years"], ["", "All our products come with a 2-year warranty."]]],
    ["Returns", [["", "Returns accepted within a set period"], ["", "Within 14 days"], ["", "Returns within 14 days"]]],
  ], "values alone, no keys");
});

test("a listing at a glance: kind, parents and every member in one list, in order", () => {
  const fixture = JSON.parse(readFileSync(fileURLToPath(new URL("../../commerce/lint/test/fixtures/col-w-005/clean-collection.json", import.meta.url)), "utf8"));
  const summary = collectionSummary(fixture.data);
  assert.equal(summary.kind, "A collection");
  assert.deepEqual(summary.parents.map((p) => p.name), ["Seasonal"]);
  assert.deepEqual(summary.members.map((m) => m.name), fixture.data.hasPart.map((m) => m.name), "the sheet's own order");
  assert.deepEqual(new Map(summary.members.map((m) => [m.name, m.kind])), new Map([["Aurora Jumper", "Product"], ["Harbor Vest", "Product"], ["Cardigans", "Collection"]]));
  assert.equal(summary.count, "1 collection and 2 products");
  assert.equal(summary.members.find((m) => m.name === "Aurora Jumper").sheetUrl, "https://merchant.example/pagefront/commerce/product/aurora-jumper.en.json");

  const category = collectionSummary({
    "pagefront:collectionKind": "category",
    hasPart: [
      { "@type": "Product", "@id": "https://merchant.example/p/x#product", url: "https://merchant.example/p/x", name: "X", "pagefront:sheetUrl": "  " },
      { "@type": "Collection", "@id": "https://merchant.example/c/a#collection", url: "https://merchant.example/c/a", name: "A" },
    ],
  });
  assert.equal(category.kind, "A category of the shop");
  assert.deepEqual(category.members.map((m) => [m.name, m.kind]), [["X", "Product"], ["A", "Subcategory"]], "a subcategory keeps its place among the products");
  assert.equal(category.count, "1 subcategory and 1 product");
  assert.equal(category.members[0].sheetUrl, undefined, "a blank sheetUrl is no sheet");
  assert.equal(collectionSummary({ hasPart: [] }).count, "0 products");

  const products = collectionSummary({ hasPart: [{ "@type": "Product", name: "X" }, { "@type": "ProductGroup", name: "Y" }] });
  assert.deepEqual(products.members.map((m) => m.kind), [undefined, undefined], "members of one kind need no word for it");
});

test("a feed at a glance: market, publisher, offers grouped by product", () => {
  const { sheet } = SHEETS.find((s) => s.file.endsWith("nitto-feed-fr-eur.fr.json"));
  const feed = feedSummary(sheet.data);
  assert.equal(feed.market, "France, prices in EUR");
  assert.equal(feed.language, "French");
  assert.equal(feed.provider.name, "Nitto Knitwear");
  assert.equal(feed.provider.sheetUrl, "https://www.nittoknitwear.com/pagefront/commerce/organization/nitto-knitwear.fr.json");
  assert.equal(feed.updated, "23 Dec 2026");
  assert.equal(feed.count, "5 offers for 1 product");
  assert.equal(feed.products.length, 1);
  const [p] = feed.products;
  assert.equal(p.name, "Pull Col Roulé Youri - Orange");
  assert.equal(p.axes, "Size");
  assert.equal(p.sheetUrl, "https://www.nittoknitwear.com/pagefront/commerce/product/pull-col-roule-youri-orange.fr.json");
  assert.equal(p.category, "Pulls > Col roulé");
  assert.deepEqual(p.collections.map((c) => c.name), ["Col roulé"]);
  assert.ok(p.image.startsWith("https://cdn.shopify.com/"));
  assert.deepEqual(p.rows.map((r) => [r.label, r.price, r.availability, r.code]), [
    ["S", "€195.00 incl. VAT", "Out of stock", "SHP_YOURI_COL_ROULE_ORANGE_S"],
    ["M", "€195.00 incl. VAT", "Limited availability", "SHP_YOURI_COL_ROULE_ORANGE_M"],
    ["L", "€195.00 incl. VAT", "Limited availability", "SHP_YOURI_COL_ROULE_ORANGE_L"],
    ["XL", "€195.00 incl. VAT", "Out of stock", "SHP_YOURI_COL_ROULE_ORANGE_XL"],
    ["XXL", "€195.00 incl. VAT", "Out of stock", "SHP_YOURI_COL_ROULE_ORANGE_XXL"],
  ]);
  assert.ok(p.rows.every((r) => r.url.startsWith("https://www.nittoknitwear.com/products/")));
});

test("a feed's elements with no family are each a product; a missing price reads as its reason", () => {
  const feed = feedSummary({
    inLanguage: "en",
    "pagefront:market": { addressCountry: "GB", priceCurrency: "GBP" },
    dataFeedElement: [
      { "@type": "Product", "@id": "https://merchant.example/p/a#product", name: "Alder Tee", url: "https://merchant.example/p/a", sku: "A-1",
        offers: [{ "@type": "Offer", priceCurrency: "GBP", availability: "https://schema.org/InStock", "pagefront:absent": [{ property: "price", reason: "onRequest" }] }] },
      { "@type": "Product", "@id": "https://merchant.example/p/b#product", name: "Birch Vest", url: "https://merchant.example/p/b", mpn: "B-2", offers: [] },
    ],
  });
  assert.equal(feed.count, "2 offers");
  assert.equal(feed.market, "United Kingdom, prices in GBP");
  assert.equal(feed.provider, undefined);
  assert.deepEqual(feed.products.map((p) => [p.name, p.axes, p.rows.map((r) => [r.label, r.price, r.availability, r.code])]), [
    ["Alder Tee", "Item", [["Alder Tee", "On request", "In stock", "A-1"]]],
    ["Birch Vest", "Item", [["Birch Vest", undefined, undefined, "B-2"]]],
  ]);
  assert.equal(feedSummary({ dataFeedElement: [] }).count, "0 offers");
});

test("a feed entry reads as its market and language, linked into the reader", () => {
  const { sheet } = SHEETS.find((s) => s.file.endsWith("nitto-knitwear.fr.json"));
  const items = merchantGroups(groupView(buildView(sheet, TERMS), "organization")).groups.flatMap((g) => g.items);
  const feeds = items.find((i) => i.key === "pagefront:catalogFeed");
  assert.equal(feeds.label, "Catalog feeds");
  const entry = feeds.kind === "list" ? feeds.items[0] : feeds;
  assert.equal(entry.kind, "field");
  assert.equal(entry.text, "France, prices in EUR, in French");
  assert.equal(entry.value, "/pagefront/commerce/read?url=" + encodeURIComponent("https://www.nittoknitwear.com/pagefront/commerce/feed/fr-eur.fr.json"));

  const plain = merchantGroups(groupView(buildView({ data: { "@type": "Organization", "pagefront:catalogFeed": [
    { "@type": "DataFeed", url: "ftp://merchant.example/feed.json", inLanguage: "de", "pagefront:market": { addressCountry: "DE", priceCurrency: "EUR" } },
  ] } }, TERMS), "organization")).groups.flatMap((g) => g.items).find((i) => i.key === "pagefront:catalogFeed");
  const e = plain.kind === "list" ? plain.items[0] : plain;
  assert.equal(e.valueKind, "text", "no link to a feed that is not https");
  assert.equal(e.value, "Germany, prices in EUR, in German");

  const counted = merchantGroups(groupView(buildView({ data: { "@type": "DataFeed", "pagefront:market": { addressCountry: "FR", priceCurrency: "EUR" }, "pagefront:availableFeeds": [
    { "@type": "DataFeed", url: "https://merchant.example/pagefront/commerce/feed/de-eur.de.json", inLanguage: "de", "pagefront:market": { addressCountry: "DE", priceCurrency: "EUR" }, numberOfItems: 12 },
    { "@type": "DataFeed", url: "https://merchant.example/pagefront/commerce/feed/at-eur.de.json", inLanguage: "de", "pagefront:market": { addressCountry: "AT", priceCurrency: "EUR" }, numberOfItems: 1 },
  ] } }, TERMS), "feed")).groups.flatMap((g) => g.items).find((i) => i.key === "pagefront:availableFeeds");
  assert.deepEqual(counted.items.map((i) => i.text), ["Germany, prices in EUR, in German, 12 offers", "Austria, prices in EUR, in German, 1 offer"]);
});

test("a feed's coverage and count read as words in the about group", () => {
  const { sheet } = SHEETS.find((s) => s.file.endsWith("nitto-feed-fr-eur.fr.json"));
  const items = merchantGroups(groupView(buildView(sheet, TERMS), "feed")).groups.find((g) => g.id === "about").items;
  const coverage = items.find((i) => i.key === "pagefront:coverage");
  assert.equal(coverage.label, "Coverage");
  assert.equal(coverage.value, "Partial");
  const count = items.find((i) => i.key === "numberOfItems");
  assert.equal(count.label, "Offers listed");
  assert.equal(count.value, "5");
});

test("a family's name stops at a word boundary, and a nameless family is Unnamed", () => {
  const element = (name, size) => ({ "@type": "Product", "@id": `https://merchant.example/p/a#${size}`, name, size,
    isVariantOf: { "@type": "ProductGroup", "@id": "https://merchant.example/p/a#product" }, offers: [{ price: "10", priceCurrency: "EUR" }] });
  const names = (els) => feedSummary({ dataFeedElement: els }).products.map((p) => p.name);
  assert.deepEqual(names([element("Aurora Jumper, XL", "XL"), element("Aurora Jumper, XXL", "XXL")]), ["Aurora Jumper"]);
  assert.deepEqual(names([element("Aurora Jumper Black", "S"), element("Aurora Jumper Blue", "M")]), ["Aurora Jumper"]);
  assert.deepEqual(names([element("Aurora Jumper — S", "S"), element("Aurora Jumper — M", "M")]), ["Aurora Jumper"]);
  assert.deepEqual(names([element(undefined, "S"), element(undefined, "M")]), ["Unnamed"]);
  assert.deepEqual(names([{ "@id": "https://merchant.example/p/b#product", offers: { price: 10, priceCurrency: "EUR" } }]), ["Unnamed"]);
});
