/**
 * The page check's parsers (worker/page-check.ts), without a network:
 * the Link header, the <link> elements in a page head, the sheet-link
 * selector, and robots.txt.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { parseLinkHeader, parseHeadLinks, parseBodyLinks, isSheetLink, bodyLinkPlacement, hasText, robotsAllows, robotsPagefrontLine, txtRecordValue } from "../worker/page-check.ts";

test("Link header: several links, quoted parameters, commas inside <> and quotes", () => {
  const refs = parseLinkHeader(
    '<https://m.example/a,b.json>; rel="alternate"; type="application/pagefront+json"; title="Sheet, en", ' +
    '<https://m.example/feed>; rel=alternate; type=application/rss+xml, ' +
    '</style.css>; rel=preload; as=style'
  );
  assert.equal(refs.length, 3);
  assert.deepEqual(refs[0], { href: "https://m.example/a,b.json", params: { rel: "alternate", type: "application/pagefront+json", title: "Sheet, en" } });
  assert.deepEqual(refs[1].params, { rel: "alternate", type: "application/rss+xml" });
  assert.equal(refs[2].href, "/style.css");
  assert.deepEqual(parseLinkHeader(null), []);
  assert.deepEqual(parseLinkHeader(""), []);
});

test("Link header: the first occurrence of a parameter wins; profile is kept", () => {
  const [ref] = parseLinkHeader('<https://m.example/s.json>; rel="alternate"; rel="stylesheet"; type="application/pagefront+json"; profile="https://themachineweb.org/pagefront/spec/commerce/product/v0.10.0.json"');
  assert.equal(ref.params.rel, "alternate");
  assert.equal(ref.params.profile, "https://themachineweb.org/pagefront/spec/commerce/product/v0.10.0.json");
});

test("head links: quoted, single-quoted and unquoted attributes; elements after the head are ignored", () => {
  const html = `<!doctype html><html><head>
    <link rel="alternate" type="application/pagefront+json" href="https://m.example/s.json" title='Sheet'>
    <link rel=stylesheet href=/a.css>
    <LINK REL="Alternate" TYPE="application/pagefront+json; charset=utf-8" HREF="/relative.json" />
    </head><body><link rel="alternate" type="application/pagefront+json" href="https://m.example/in-body.json"></body></html>`;
  const refs = parseHeadLinks(html);
  assert.deepEqual(refs.map((r) => r.href), ["https://m.example/s.json", "/a.css", "/relative.json"]);
  assert.equal(refs[0].params.title, "Sheet");
  assert.equal(refs[2].params.rel, "Alternate");
});

test("body links: anchors after the head with their text, tags stripped; anchors in the head and without href are ignored", () => {
  const html = `<!doctype html><html><head><title>A</title><a rel="alternate" type="application/pagefront+json" href="https://m.example/in-head.json">x</a></head>
    <body><h1>A</h1><a href="/about">About <em>us</em></a>
    <p class="pagefront-data"><A REL="alternate" TYPE="application/pagefront+json" HREF="https://m.example/s.json">
      Product <span>data</span>
    </A></p>
    <a name="anchor"></a>
    <a rel="alternate" type="application/pagefront+json" href="/empty.json"></a></body></html>`;
  const refs = parseBodyLinks(html);
  assert.deepEqual(refs.map((r) => [r.href, r.text]), [["/about", "About us"], ["https://m.example/s.json", "Product data"], ["/empty.json", ""]]);
  assert.equal(refs.filter(isSheetLink).length, 2);
  assert.deepEqual(parseBodyLinks("<html><head><a href=\"/x\">x</a></head></html>"), []);
});

// A product page with enough prose for an extractor to find its main
// content: header and navigation, a description of three paragraphs, a
// price, a footer. The body link goes in one of three places.
const productPage = ({ footer = "", description = "" } = {}) => `<!doctype html><html><head><title>Anorak</title>
  <link rel="alternate" type="application/pagefront+json" href="https://m.example/sheets/anorak.en.json"></head>
  <body><header><nav><a href="/">Home</a> <a href="/shop">Shop</a> <a href="/about">About</a></nav></header>
  <main><h1>Anorak</h1><div class="product-description">
    <p>The anorak is cut from a three-layer waterproof fabric with taped seams and a two-way front zip. The hood adjusts with a single pull at the back and the hem with a drawcord. Two hand pockets close with zips and an inside pocket takes a phone.</p>
    <p>Wash at 30 degrees, reproof after ten washes, and do not tumble dry. The shell is made from fabric woven to the merchant's own specification.</p>
    <p>Available in four colours and sizes from XS to XXL. The fit is regular with room for a mid layer.</p>
    ${description}
  </div><p class="price">240.00</p></main>
  <footer><p>Terms of sale</p>${footer}</footer></body></html>`;
const sheetAnchor = (text = "Product data (JSON)") => `<a rel="alternate" type="application/pagefront+json" href="/sheets/anorak.en.json">${text}</a>`;
const PAGE = "https://m.example/product/anorak";
const SHEET = "https://m.example/sheets/anorak.en.json";

test("body link placement: a footer or nav link is dropped, a sentence in the description is kept, a link-only paragraph is dropped", () => {
  assert.deepEqual(bodyLinkPlacement(productPage({ footer: `<p class="pagefront-data">${sheetAnchor()}</p>` }), PAGE, SHEET), { kept: false, where: "footer" });
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p>Full specifications, materials and care for this product are published as ${sheetAnchor()}.</p>` }), PAGE, SHEET), { kept: true });
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p class="pagefront-data">${sheetAnchor()}</p>` }), PAGE, SHEET), { kept: false, where: "link-only" });
  // Punctuation and spacing entities around the anchor do not make running text; a word does, in any inline element.
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p>&nbsp;${sheetAnchor()}&nbsp;.</p>` }), PAGE, SHEET), { kept: false, where: "link-only" });
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p><em>Data:</em> ${sheetAnchor()}</p>` }), PAGE, SHEET), { kept: true });
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p>&#201;t&eacute; ${sheetAnchor()}</p>` }), PAGE, SHEET), { kept: true });
  // Navigation anywhere around the anchor drops it, however deep.
  const nav = `<!doctype html><html><body><nav><ul><li><p>Links ${sheetAnchor()} here</p></li></ul></nav><main><p>Text</p></main></body></html>`;
  assert.deepEqual(bodyLinkPlacement(nav, PAGE, SHEET), { kept: false, where: "nav" });
  // A <p> left unclosed is closed by the next block, as HTML closes it: the anchor's paragraph is the one it opened in.
  const unclosed = `<!doctype html><html><body><main><p>Specifications are published as ${sheetAnchor()}<p>${sheetAnchor()}<div>Other text</div></main></body></html>`;
  assert.deepEqual(bodyLinkPlacement(unclosed, PAGE, SHEET), { kept: true });
  const unclosedAlone = `<!doctype html><html><body><main><p>${sheetAnchor()}<p>Other text</p></main></body></html>`;
  assert.deepEqual(bodyLinkPlacement(unclosedAlone, PAGE, SHEET), { kept: false, where: "link-only" });
  // Script and style content is not text.
  const script = `<!doctype html><html><body><main><div><script>var words = "lots of text";</script>${sheetAnchor()}<style>p { color: red }</style></div></main></body></html>`;
  assert.deepEqual(bodyLinkPlacement(script, PAGE, SHEET), { kept: false, where: "link-only" });
  // Two anchors to the sheet: one in running text is enough; otherwise the first one's place is reported.
  assert.deepEqual(bodyLinkPlacement(productPage({ footer: `<p>${sheetAnchor()}</p>`, description: `<p>See ${sheetAnchor()} for the full data.</p>` }), PAGE, SHEET), { kept: true });
  assert.deepEqual(bodyLinkPlacement(productPage({ footer: `<nav>${sheetAnchor()}</nav>`, description: `<p>${sheetAnchor()}</p>` }), PAGE, SHEET), { kept: false, where: "link-only" });
  // An anchor of another sheet does not stand in for the body link; the anchor's own text does not count as running text.
  assert.equal(bodyLinkPlacement(productPage({ description: `<p>See <a rel="alternate" type="application/pagefront+json" href="/sheets/other.json">other</a>.</p>` }), PAGE, SHEET), undefined);
  assert.deepEqual(bodyLinkPlacement(productPage({ description: `<p>${sheetAnchor("Full specifications, materials and care for this product")}</p>` }), PAGE, SHEET), { kept: false, where: "link-only" });
});

test("hasText: letters and digits, with character references as the parser hands them over", () => {
  assert.equal(hasText("Product data:"), true);
  assert.equal(hasText("  . , ; "), false);
  assert.equal(hasText("&nbsp;&mdash;&hellip;"), false);
  assert.equal(hasText("&#233;"), true);
  assert.equal(hasText("&#xE9;"), true);
  assert.equal(hasText("&eacute;"), true);
  assert.equal(hasText("2024"), true);
  assert.equal(hasText("&#99999999;"), false, "a reference beyond Unicode is not text and does not throw");
});

test("sheet-link selection: rel and type together, case-insensitive, parameters on the type ignored", () => {
  const yes = { href: "x", params: { rel: "Alternate", type: "application/pagefront+json; charset=utf-8" } };
  const multiRel = { href: "x", params: { rel: "alternate nofollow", type: "application/pagefront+json" } };
  const jsonType = { href: "x", params: { rel: "alternate", type: "application/json" } };
  const titleOnly = { href: "x", params: { rel: "describedby", title: "Pagefront product sheet", type: "application/pagefront+json" } };
  const noType = { href: "x", params: { rel: "alternate" } };
  assert.equal(isSheetLink(yes), true);
  assert.equal(isSheetLink(multiRel), true);
  assert.equal(isSheetLink(jsonType), false);
  assert.equal(isSheetLink(titleOnly), false);
  assert.equal(isSheetLink(noType), false);
});

test("robots.txt: longest match wins, allow wins a tie, wildcards and $, missing group allows", () => {
  const robots = `
# comment
User-agent: Googlebot
Disallow: /

User-agent: *
Disallow: /private/
Allow: /private/sheets/
Disallow: /*.pdf$
Disallow: /tmp
Allow: /tmp
`;
  assert.equal(robotsAllows(robots, "/product/anorak.en.json"), true);
  assert.equal(robotsAllows(robots, "/private/anorak.en.json"), false);
  assert.equal(robotsAllows(robots, "/private/sheets/anorak.en.json"), true);
  assert.equal(robotsAllows(robots, "/docs/manual.pdf"), false);
  assert.equal(robotsAllows(robots, "/docs/manual.pdf?v=2"), true);
  assert.equal(robotsAllows(robots, "/tmp/x"), true, "allow wins the tie");
  assert.equal(robotsAllows(robots, "/anything", "Googlebot"), false);
  assert.equal(robotsAllows("User-agent: Other\nDisallow: /", "/x"), true, "no group for * and none for us");
  assert.equal(robotsAllows("User-agent: *\nDisallow:", "/x"), true, "empty Disallow allows all");
  assert.equal(robotsAllows("", "/x"), true);
});

test("robots.txt: the Pagefront line is the root sheet's URL; other fields and comments are ignored", () => {
  assert.equal(robotsPagefrontLine("User-agent: *\nDisallow: /private/\nPagefront: https://m.example/pagefront/org.en.json # root\n"), "https://m.example/pagefront/org.en.json");
  assert.equal(robotsPagefrontLine("pagefront:https://m.example/root.json"), "https://m.example/root.json");
  assert.equal(robotsPagefrontLine("User-agent: *\nDisallow: /\n"), undefined);
  assert.equal(robotsPagefrontLine("# Pagefront: https://m.example/commented-out.json\n"), undefined);
  assert.equal(robotsPagefrontLine(""), undefined);
});

test("TXT record value: quoted as DNS-over-HTTPS renders it, several strings concatenated, escapes, bare value", () => {
  // The data field of a real answer, as observed on 2026-10-16.
  assert.equal(txtRecordValue('"v=DMARC1; p=reject; rua=mailto:a@dmarc.example,mailto:b@example"'), "v=DMARC1; p=reject; rua=mailto:a@dmarc.example,mailto:b@example");
  assert.equal(txtRecordValue('"https://merchant.example/pagefront/org.en.json"'), "https://merchant.example/pagefront/org.en.json");
  assert.equal(txtRecordValue('"https://merchant.example/pagefront/" "org.en.json"'), "https://merchant.example/pagefront/org.en.json");
  assert.equal(txtRecordValue('"a \\"quoted\\" b\\\\c"'), 'a "quoted" b\\c');
  assert.equal(txtRecordValue("  https://merchant.example/root.json  "), "https://merchant.example/root.json");
  assert.equal(txtRecordValue(""), "");
});
