/**
 * The reader's view of a sheet (src/lib/sheet-view.ts), against the
 * case-study sheets the site serves: every key of a sheet appears in the
 * view, every pagefront:sheetUrl is found, every vocabulary link names a
 * term the vocabulary defines, and nothing but an absolute http(s) URL
 * becomes a link.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildView, groupView, isTable, labelOf, mediaOf, sheetLinks, sizeTableOf, tableOf, termHref, typeName, valueKind, VOCABULARY } from "../src/lib/sheet-view.ts";
import { collectTerms } from "../src/lib/vocabulary-terms.mjs";
import { CASE_STUDIES } from "../src/lib/case-study-routes.mjs";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const TERMS = new Set([...collectTerms().values()].filter((t) => t.kind === "property").map((t) => t.name));
const ALL_TERMS = new Set(collectTerms().keys());

const SHEETS = Object.values(CASE_STUDIES).flatMap((c) =>
  c.sheets.filter((s) => ["product", "organization", "collection", "feed"].includes(s.kind)).map((s) => ({
    file: `${c.folder}/${s.file}`,
    kind: s.kind,
    text: readFileSync(`${REPO}/${c.folder}/${s.file}`, "utf8"),
  })),
);

test("labels read as words", () => {
  assert.equal(labelOf("pagefront:materialComposition"), "Material composition");
  assert.equal(labelOf("canonical_url"), "Canonical URL");
  assert.equal(labelOf("productGroupID"), "Product group ID");
  assert.equal(labelOf("vatID"), "VAT ID");
  assert.equal(labelOf("gtin13"), "GTIN13");
  assert.equal(labelOf("@type"), "Type");
  assert.equal(labelOf("$schema"), "Schema");
  assert.equal(labelOf("schema_org_version"), "Schema.org version");
});

test("a key links to its definition", () => {
  assert.equal(termHref("pagefront:materialComposition", false, TERMS), `${VOCABULARY}materialComposition`);
  assert.equal(termHref("percentage", true, TERMS), `${VOCABULARY}percentage`);
  assert.equal(termHref("name", true, TERMS), "https://schema.org/name");
  assert.equal(termHref("material", false, TERMS), "https://schema.org/material");
  assert.equal(termHref("@type", false, TERMS), undefined);
});

test("only an absolute http(s) URL is a link, and only an https one under an image key a picture", () => {
  assert.equal(valueKind("url", "javascript:alert(1)"), "text");
  assert.equal(valueKind("url", "data:text/html,<b>x</b>"), "text");
  assert.equal(valueKind("url", "/relative/path"), "text");
  assert.equal(valueKind("url", "merchant.example/page"), "text");
  assert.equal(valueKind("url", "https://merchant.example/page"), "url");
  assert.equal(valueKind("image", "https://merchant.example/a.jpg"), "image");
  assert.equal(valueKind("image", "http://merchant.example/a.jpg"), "url");
  assert.equal(valueKind("name", 42), "text");
});

/** Every key path of a JSON value, with list positions dropped. */
function keyPaths(value, path = "", out = []) {
  if (Array.isArray(value)) value.forEach((v) => keyPaths(v, path, out));
  else if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      out.push(`${path}/${k}`);
      keyPaths(v, `${path}/${k}`, out);
    }
  }
  return out;
}

/** The same paths, read back from a view. */
function viewPaths(items, path = "", out = []) {
  for (const item of items) {
    const here = `${path}/${item.key}`;
    out.push(here);
    walkItem(item, here, out);
  }
  return out;
}
function walkItem(item, here, out) {
  if (item.kind === "node") viewPaths(item.children, here, out);
  if (item.kind === "list") for (const entry of item.items) walkItem(entry, here, out);
}

/** Every termHref in a view. */
function hrefs(items, out = []) {
  for (const item of items) {
    if (item.termHref) out.push(item.termHref);
    if (item.kind === "node") hrefs(item.children, out);
    if (item.kind === "list") hrefs(item.items.filter((e) => e.kind !== "field" || e.termHref), out);
  }
  return out;
}

for (const { file, kind, text } of SHEETS) {
  const sheet = JSON.parse(text);

  test(`${file}: every key of the sheet is in the view, in order`, () => {
    const view = buildView(sheet, TERMS);
    const { data, ...envelope } = sheet;
    const fromView = [...viewPaths(view.envelope), ...viewPaths(view.data ? [view.data] : [])];
    const fromSheet = [...keyPaths(envelope), ...keyPaths({ data })];
    assert.deepEqual(fromView, fromSheet);
    assert.equal(view.name, typeof data.name === "string" ? data.name : undefined);
  });

  test(`${file}: every vocabulary link names a term the vocabulary defines`, () => {
    const view = buildView(sheet, TERMS);
    for (const href of hrefs(view.data.children).filter((h) => h.startsWith(VOCABULARY))) {
      assert.ok(ALL_TERMS.has(href.slice(VOCABULARY.length)), `${href} is a vocabulary term`);
    }
  });

  test(`${file}: every https pagefront:sheetUrl is a linked sheet`, () => {
    const expected = [...text.matchAll(/"pagefront:sheetUrl"\s*:\s*"(https:[^"]+)"/g)].map((m) => new URL(m[1]).href);
    assert.deepEqual(sheetLinks(sheet).map((l) => l.url), expected);
  });

  test(`${file}: every top-level field shows once, in a group or the hero`, () => {
    const view = buildView(sheet, TERMS);
    const { hero, groups } = groupView(view, kind);
    const { data, ...envelope } = sheet;
    const absent = data["pagefront:absent"] ?? [];
    const expected = [
      ...Object.keys(envelope),
      ...Object.keys(data).filter((k) => k !== "pagefront:absent"),
      ...absent.map(() => "pagefront:absent"),
    ].sort();
    const shown = groups.flatMap((g) => g.items.flatMap((i) => (i.kind === "list" && i.key === "pagefront:absent" ? i.items.map(() => i.key) : [i.key])));
    if (hero.description !== undefined) shown.push("description");
    assert.deepEqual(shown.sort(), expected);
    assert.ok(groups.every((g) => g.items.length > 0), "no empty group");
  });

  test(`${file}: a declared absence sits with the property it names`, () => {
    const { groups } = groupView(buildView(sheet, TERMS), kind);
    for (const entry of sheet.data["pagefront:absent"] ?? []) {
      const group = groups.find((g) => g.items.some((i) => i.kind === "absence" && i.property === entry.property));
      assert.ok(group, `${entry.property} declared absent is placed`);
      assert.notEqual(group.id, "sheet");
    }
  });
}

test("a variant table has a column per plain field and flags nested members", () => {
  const sheet = JSON.parse(SHEETS.find((s) => s.file.endsWith("pull-col-roule-youri-orange.fr.json")).text);
  const variants = buildView(sheet, TERMS).data.children.find((c) => c.key === "hasVariant");
  const { columns } = tableOf(variants);
  assert.deepEqual(columns.map((c) => c.key), Object.keys(sheet.data.hasVariant[0]).filter((k) => typeof sheet.data.hasVariant[0][k] !== "object"));
});

test("the Nitto feed groups: about the feed, then the offers", () => {
  const { text } = SHEETS.find((s) => s.file.endsWith("nitto-feed-fr-eur.fr.json"));
  const { hero, groups } = groupView(buildView(JSON.parse(text), TERMS), "feed");
  assert.equal(hero.name, "Nitto Knitwear, offres France, en euros");
  assert.deepEqual(groups.map((g) => g.id), ["about", "elements", "sheet"]);
});

test("the Nitto product groups in the decided order", () => {
  const sheet = JSON.parse(SHEETS.find((s) => s.file.endsWith("pull-col-roule-youri-orange.fr.json")).text);
  const { groups } = groupView(buildView(sheet, TERMS), "product");
  assert.deepEqual(groups.map((g) => g.id), ["identity", "description", "characteristics", "variants", "offers", "makers", "compliance", "related", "sheet"]);
  assert.ok(groups[0].items.some((i) => i.kind === "absence" && i.property === "gtin"));
  assert.deepEqual(groups[3].items.map((i) => i.key), ["variesBy", "hasVariant", "isVariantOf"]);
});

test("a list is a table for variants and members, or when every entry holds plain values only", () => {
  const field = (key, value) => ({ kind: "field", key, label: key, value, valueKind: "text" });
  const node = (...children) => ({ kind: "node", key: "x", label: "x", children });
  assert.equal(isTable({ kind: "list", key: "values", items: [node(field("size", "S"), field("value", "66"))] }), true);
  assert.equal(isTable({ kind: "list", key: "pagefront:featureGroup", items: [node(field("name", "1"), node())] }), false);
  assert.equal(isTable({ kind: "list", key: "hasVariant", items: [node(node())] }), true);
  assert.equal(isTable({ kind: "list", key: "image", items: [field("image", "https://merchant.example/a.jpg")] }), false);
  assert.equal(isTable({ kind: "list", key: "hasVariant", items: [] }), false);
});


const nitto = () => buildView(JSON.parse(SHEETS.find((s) => s.file.endsWith("pull-col-roule-youri-orange.fr.json")).text), TERMS).data;

test("an ImageObject is a thumbnail with its roles; a VideoObject its thumbnail linked to the video", () => {
  const images = nitto().children.find((c) => c.key === "image");
  assert.deepEqual(mediaOf(images.items[0]), {
    thumb: "https://cdn.shopify.com/s/files/1/0620/7661/6884/files/PULL_COL_ROULE_ORANGE_YOURI_LAINE_MERINOS_2.webp",
    href: "https://cdn.shopify.com/s/files/1/0620/7661/6884/files/PULL_COL_ROULE_ORANGE_YOURI_LAINE_MERINOS_2.webp",
    roles: ["hero", "lifestyle"],
    caption: undefined,
  });
  const withVideo = JSON.parse(SHEETS.find((s) => s.file.endsWith("blackbird-v3.en.json")).text);
  withVideo.data.video = [{
    "@type": "VideoObject",
    url: "https://merchant.example/video",
    embedUrl: "https://merchant.example/embed/video",
    thumbnailUrl: "https://merchant.example/video.png",
    additionalProperty: [{ "@type": "PropertyValue", name: "role", value: "lifestyle" }],
  }];
  const video = mediaOf(buildView(withVideo, TERMS).data.children.find((c) => c.key === "video").items[0]);
  assert.equal(video.href, "https://merchant.example/video");
  assert.equal(video.thumb, "https://merchant.example/video.png");
  assert.deepEqual(video.roles, ["lifestyle"]);
  const plain = { kind: "node", key: "image", label: "x", type: "ImageObject", children: [{ kind: "field", key: "url", label: "URL", value: "http://merchant.example/a.jpg", valueKind: "url" }] };
  assert.equal(mediaOf(plain), null, "no https picture, no thumbnail");
});

test("a size chart is a table: a row per measurement, a column per size", () => {
  const chart = nitto().children.find((c) => c.key === "pagefront:sizeChart");
  const table = sizeTableOf(chart);
  assert.equal(table.unit, "CMT");
  assert.deepEqual(table.sizes, ["S", "M", "L", "XL", "XXL"]);
  assert.deepEqual(table.rows[0], { name: "A) Hauteur pointe/épaule", values: ["66", "68", "70", "72", "74"] });
  assert.equal(table.rows.length, 3);
});

test("a compact pagefront type drops its prefix", () => {
  assert.equal(typeName("pagefront:SizeChart"), "SizeChart");
  assert.equal(typeName("ImageObject"), "ImageObject");
});
