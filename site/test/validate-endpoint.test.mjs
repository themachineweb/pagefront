/**
 * The Check endpoint (worker/validate.ts): the request contract, every
 * limit that keeps it a checker rather than a fetcher, type detection,
 * and the page check against a local server that plays the publisher.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { handle, validateSheetUrl, validateSheetText, dohTxtResolver, DOH_ENDPOINT, VALIDATE_PATH, FORMER_VALIDATE_PATHS } from "../worker/validate.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (...p) => readFileSync(join(here, "..", "..", "commerce", ...p), "utf8");
const CLEAN = fixture("lint", "test", "cli-fixtures", "clean.json");
const BROKEN = fixture("lint", "test", "cli-fixtures", "layer1-fails.json");
const ORGANIZATION = fixture("lint", "test", "fixtures", "org-e-001", "clean.json");
const COLLECTION = fixture("lint", "test", "fixtures", "col-e-001", "clean.json");

const assets = { fetch: async () => new Response("asset", { status: 200 }) };
const env = { ASSETS: assets };
const local = { allowedProtocols: ["http:"] };
const call = (path, init, options) => handle(new Request(`https://themachineweb.org${path}`, init), env, options);

test("other paths fall through to the assets binding", async () => {
  const res = await call("/pagefront");
  assert.equal(await res.text(), "asset");
  const page = await call("/pagefront/commerce/validate");
  assert.equal(await page.text(), "asset");
});

test("the endpoint answers at its path and at both former paths", async () => {
  assert.equal(VALIDATE_PATH, "/pagefront/commerce/validate.json");
  for (const path of [VALIDATE_PATH, ...FORMER_VALIDATE_PATHS]) {
    const res = await call(`${path}?sheet=${encodeURIComponent(CLEAN)}`);
    assert.equal(res.status, 200, path);
    assert.equal((await res.json()).kind, "report", path);
  }
});

test("request contract: GET with ?url=, CORS open, nothing cached", async () => {
  const missing = await call(VALIDATE_PATH);
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).kind, "bad-request");

  const put = await call(VALIDATE_PATH, { method: "PUT" });
  assert.equal(put.status, 405);

  const both = await call(`${VALIDATE_PATH}?url=https://a.example/s.json&sheet=%7B%7D`);
  assert.equal(both.status, 400);

  const preflight = await call(VALIDATE_PATH, { method: "OPTIONS" });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");

  const bad = await call(`${VALIDATE_PATH}?url=not-a-url`);
  assert.equal(bad.status, 400);
  assert.equal(bad.headers.get("access-control-allow-origin"), "*");
  assert.equal(bad.headers.get("cache-control"), "no-store");
});

test("?sheet= and POST validate the caller's own JSON without fetching", async () => {
  const inline = await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(CLEAN)}`);
  assert.equal(inline.status, 200);
  assert.equal((await inline.json()).kind, "report");

  const broken = await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(BROKEN)}`);
  assert.equal((await broken.json()).kind, "layer1");

  const posted = await call(VALIDATE_PATH, { method: "POST", body: CLEAN, headers: { "content-type": "application/json" } });
  assert.equal(posted.status, 200);
  assert.equal((await posted.json()).kind, "report");

  const notJson = await validateSheetText("<html>", {});
  assert.equal(notJson.body.kind, "invalid-json");

  const big = await validateSheetText("x".repeat(20), {}, { maxBytes: 10 });
  assert.equal(big.status, 413);

  const limited = await validateSheetText(CLEAN, { VALIDATE_RATE_TOTAL: { limit: async () => ({ success: false }) } });
  assert.equal(limited.status, 429);
});

test("type detection: product, organization, collection, unresolvable", async () => {
  const product = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(CLEAN)}`)).json();
  assert.equal(product.kind, "report");
  assert.equal(product.sheet_type, "product");

  const organization = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(ORGANIZATION)}`)).json();
  assert.equal(organization.kind, "report");
  assert.equal(organization.sheet_type, "organization");

  const collection = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(COLLECTION)}`)).json();
  assert.equal(collection.kind, "report");
  assert.equal(collection.sheet_type, "collection");
  assert.equal(collection.report.sheet_spec_version, "0.1.0");

  // Detection by the data block when $schema is absent.
  const byShape = JSON.parse(ORGANIZATION);
  delete byShape.$schema;
  const shaped = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(JSON.stringify(byShape))}`)).json();
  assert.equal(shaped.sheet_type, "organization");

  // Neither $schema nor a recognisable data block: nothing is judged.
  const unresolvable = { release: "0.4.0", canonical_url: "https://merchant.example/x", data: { "@type": "Thing", name: "x" } };
  const unknown = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(JSON.stringify(unresolvable))}`)).json();
  assert.deepEqual(unknown, { kind: "unknown-type" });
  const notAnObject = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent("[1,2]")}`)).json();
  assert.deepEqual(notAnObject, { kind: "unknown-type" });
});

test("https only, no credentials, by default", async () => {
  const http = await validateSheetUrl("http://merchant.example/sheet.json", {});
  assert.equal(http.status, 400);
  const creds = await validateSheetUrl("https://user:pw@merchant.example/sheet.json", {});
  assert.equal(creds.status, 400);
});

test("a sheet on this site's own host is read through the assets binding", async () => {
  let asked;
  const ownAssets = { fetch: async (req) => { asked = req.url; return new Response(CLEAN, { headers: { "content-type": "application/json" } }); } };
  const res = await handle(
    new Request(`https://themachineweb.org${VALIDATE_PATH}?url=https://themachineweb.org/pagefront/commerce/case-studies/x/sheet.json`),
    { ASSETS: ownAssets }
  );
  assert.equal(asked, "https://themachineweb.org/pagefront/commerce/case-studies/x/sheet.json");
  assert.equal((await res.json()).kind, "report");
});

test("rate limits: per host and total, 429 when either refuses", async () => {
  const refuse = { limit: async () => ({ success: false }) };
  const allow = { limit: async () => ({ success: true }) };
  const perHost = await validateSheetUrl("https://merchant.example/s.json", { VALIDATE_RATE_PER_HOST: refuse, VALIDATE_RATE_TOTAL: allow });
  assert.equal(perHost.status, 429);
  const total = await validateSheetUrl("https://merchant.example/s.json", { VALIDATE_RATE_PER_HOST: allow, VALIDATE_RATE_TOTAL: refuse });
  assert.equal(total.status, 429);
});

/**
 * A local publisher for the back-link check ("Provenance" in
 * core/spec/discovery.md): sheets reached by their URL, whose
 * canonical_url is a page on this server that declares, or fails to
 * declare, that very URL. Scenario name → the page's answer; the sheet
 * at /sheets/<name>.json always names /page/<name> as its canonical_url.
 */
function attributionPublisher() {
  let base = "";
  const SHEET_TYPE = "application/pagefront+json";
  const SERVED_TYPE = "application/json";
  const element = (href) => `<link rel="alternate" type="${SHEET_TYPE}" href="${href}">`;
  const header = (href) => `<${href}>; rel="alternate"; type="${SHEET_TYPE}"`;
  const page = (links, body = "") => `<!doctype html><html><head><title>Anorak</title>${links}</head><body><h1>Anorak</h1>${body}</body></html>`;
  const anchor = (href, rel = "alternate") => `<p class="pagefront-data"><a rel="${rel}" type="${SHEET_TYPE}" href="${href}">Product data</a></p>`;
  const sheetFor = (name) => {
    const sheet = JSON.parse(CLEAN);
    sheet.canonical_url = `${base}/page/${name}`;
    sheet.sheet_url = `${base}/sheets/${name}.json`;
    return JSON.stringify(sheet);
  };
  let headCount = 0;
  const scenarios = {
    // The element declares the sheet's own URL.
    match: (n) => ({ html: page(element(`/sheets/${n}.json`)) }),
    // Only the header declares it; HEAD alone settles the check.
    "header-match": (n) => ({ html: page(""), headers: { link: header(`${base}/sheets/${n}.json`) } }),
    // The page and the declaration both redirect: /page/redirect → /page/redirect-final, which declares /old/redirect.json → /sheets/redirect.json.
    redirect: () => ({ status: 301, location: "/page/redirect-final" }),
    "redirect-final": () => ({ html: page(element(`/old/redirect.json`)) }),
    elsewhere: (n) => ({ html: page(element(`/sheets/${n}-other.json`)) }),
    none: () => ({ html: page(`<link rel="alternate" type="application/rss+xml" href="/feed">`) }),
    two: (n) => ({ html: page(element(`/sheets/${n}.json`) + element(`/sheets/${n}-fr.json`)) }),
    "two-other": (n) => ({ html: page(element(`/sheets/${n}-other.json`) + element(`/sheets/${n}-fr.json`)) }),
    // The header names the sheet's URL and the head names another: the header wins.
    disagree: (n) => ({ html: page(element(`/sheets/${n}-other.json`)), headers: { link: header(`${base}/sheets/${n}.json`) } }),
    // The reverse: the header names another URL, so the matching element does not count.
    "disagree-reverse": (n) => ({ html: page(element(`/sheets/${n}.json`)), headers: { link: header(`${base}/sheets/${n}-other.json`) } }),
    gone: () => ({ status: 404 }),
    slow: () => ({ slow: true }),
    // A server that refuses HEAD: GET is tried next.
    "head-refused": (n) => ({ html: page(element(`/sheets/${n}.json`)), refuseHead: true }),
    // The victim's page declares its own sheet; the forged sheet names that page.
    victim: (n) => ({ html: page(element(`/sheets/${n}.json`)) }),
    // The body link as the third carrier (condition (b)): alone it attributes; alone with a rel the publisher does not vouch for, or off the origin, it does not; beside a head declaration the head attributes.
    "body-only": (n) => ({ html: page("", anchor(`/sheets/${n}.json`)) }),
    "body-nofollow": (n) => ({ html: page("", anchor(`/sheets/${n}.json`, "alternate nofollow")) }),
    "body-off-origin": (n) => ({ html: page("", anchor(`https://elsewhere.example/sheets/${n}.json`)) }),
    "head-body-agree": (n) => ({ html: page(element(`/sheets/${n}.json`), anchor(`/sheets/${n}.json`)) }),
    "head-body-disagree": (n) => ({ html: page(element(`/sheets/${n}-other.json`), anchor(`/sheets/${n}.json`)) }),
  };
  const server = createServer((req, res) => {
    const url = new URL(req.url, base);
    const path = url.pathname;
    let m;
    if ((m = /^\/page\/([a-z-]+)$/.exec(path))) {
      const scenario = scenarios[m[1]];
      if (!scenario) { res.writeHead(404); return res.end(); }
      const s = scenario(m[1]);
      if (s.slow) return;
      if (req.method === "HEAD") headCount++;
      if (s.refuseHead && req.method === "HEAD") { res.writeHead(405); return res.end(); }
      if (s.status) { res.writeHead(s.status, s.location ? { location: s.location } : {}); return res.end(); }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", ...(s.headers ?? {}) });
      return res.end(req.method === "HEAD" ? undefined : s.html);
    }
    if ((m = /^\/old\/([a-z-]+)\.json$/.exec(path))) {
      res.writeHead(307, { location: `/sheets/${m[1]}.json` });
      return res.end();
    }
    if ((m = /^\/sheets\/([a-z-]+?)(-other|-fr)?\.json$/.exec(path))) {
      const name = m[1];
      // The forged sheet lints clean and names the victim's page.
      const body = name === "forged" ? sheetFor("victim") : sheetFor(name);
      res.writeHead(200, { "content-type": SERVED_TYPE, "access-control-allow-origin": "*" });
      return res.end(req.method === "HEAD" ? undefined : body);
    }
    res.writeHead(404);
    res.end();
  });
  return {
    async start() {
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      base = `http://127.0.0.1:${server.address().port}`;
      return base;
    },
    stop() { server.closeAllConnections?.(); server.close(); },
    headCount: () => headCount,
  };
}

test("provenance of a sheet by its URL: the back link from canonical_url, matched by exact string after redirects on both sides", async () => {
  const pub = attributionPublisher();
  const base = await pub.start();
  const check = async (name) => {
    const { body } = await validateSheetUrl(`${base}/sheets/${name}.json`, {}, local);
    assert.equal(body.kind, "report", name);
    assert.ok(body.provenance, `${name}: no provenance block`);
    return body;
  };
  try {
    const match = await check("match");
    assert.deepEqual(match.provenance, {
      status: "attributed", via: "back_link", origin: new URL(base).host,
      checked_url: `${base}/sheets/match.json`, declared_url: `${base}/sheets/match.json`, reason: null,
    });

    // The Link header on HEAD settles it: no GET needed.
    const headerMatch = await check("header-match");
    assert.equal(headerMatch.provenance.status, "attributed");
    assert.equal(headerMatch.provenance.via, "back_link");

    // Both sides redirect: the sheet at /old/redirect.json lands at /sheets/redirect.json (F), the page redirects to its final URL, which declares /old/redirect.json.
    const redirected = await validateSheetUrl(`${base}/old/redirect.json`, {}, local);
    assert.equal(redirected.body.kind, "report");
    assert.equal(redirected.body.provenance.status, "attributed");
    assert.equal(redirected.body.provenance.checked_url, `${base}/sheets/redirect.json`);
    assert.equal(redirected.body.provenance.declared_url, `${base}/sheets/redirect.json`);

    const elsewhere = await check("elsewhere");
    assert.equal(elsewhere.provenance.status, "unattributed");
    assert.equal(elsewhere.provenance.via, null);
    assert.equal(elsewhere.provenance.declared_url, `${base}/sheets/elsewhere-other.json`);
    assert.equal(elsewhere.provenance.reason, `${base}/page/elsewhere declares ${base}/sheets/elsewhere-other.json, which is not the URL the sheet was fetched from`);

    const none = await check("none");
    assert.equal(none.provenance.status, "unattributed");
    assert.equal(none.provenance.reason, `${base}/page/none declares no sheet`);
    assert.equal(none.provenance.declared_url, null);

    // Several Sheets for one page: any of the page's links may be the one that attributes the sheet.
    const two = await check("two");
    assert.equal(two.provenance.status, "attributed");
    assert.equal(two.provenance.via, "back_link");
    assert.equal(two.provenance.declared_url, `${base}/sheets/two.json`);
    const twoOther = await check("two-other");
    assert.equal(twoOther.provenance.status, "unattributed");
    assert.match(twoOther.provenance.reason, /declares .* in its page head/);

    const gone = await check("gone");
    assert.equal(gone.provenance.status, "unattributed");
    assert.equal(gone.provenance.reason, `canonical_url ${base}/page/gone answered HTTP 404`);
    assert.equal(gone.provenance.origin, new URL(base).host);

    const slow = await validateSheetUrl(`${base}/sheets/slow.json`, {}, { ...local, fetchTimeoutMs: 300 });
    assert.equal(slow.body.kind, "report");
    assert.equal(slow.body.provenance.status, "unattributed", "a timeout is unattributed, never not_checked");
    assert.match(slow.body.provenance.reason, /could not be fetched \(no response in time\)/);

    // The header is authoritative where both carriers declare.
    const disagree = await check("disagree");
    assert.equal(disagree.provenance.status, "attributed");
    assert.equal(disagree.provenance.declared_url, `${base}/sheets/disagree.json`);
    const reverse = await check("disagree-reverse");
    assert.equal(reverse.provenance.status, "unattributed");
    assert.equal(reverse.provenance.declared_url, `${base}/sheets/disagree-reverse-other.json`);

    // The body link: the third carrier, read only on a page with neither document carrier.
    const bodyOnly = await check("body-only");
    assert.equal(bodyOnly.provenance.status, "attributed");
    assert.equal(bodyOnly.provenance.via, "back_link");
    assert.equal(bodyOnly.provenance.declared_url, `${base}/sheets/body-only.json`);
    const bodyNofollow = await check("body-nofollow");
    assert.equal(bodyNofollow.provenance.status, "unattributed");
    assert.equal(bodyNofollow.provenance.reason, `${base}/page/body-nofollow declares no sheet in its Link header or head, and its body link is not a carrier: ${base}/sheets/body-nofollow.json (rel contains nofollow)`);
    const bodyOffOrigin = await check("body-off-origin");
    assert.equal(bodyOffOrigin.provenance.status, "unattributed");
    assert.equal(bodyOffOrigin.provenance.reason, `${base}/page/body-off-origin declares no sheet in its Link header or head, and its body link is not a carrier: https://elsewhere.example/sheets/body-off-origin.json (its href is on https://elsewhere.example, off the page's origin)`);
    const agree = await check("head-body-agree");
    assert.equal(agree.provenance.status, "attributed");
    const headBodyDisagree = await check("head-body-disagree");
    assert.equal(headBodyDisagree.provenance.status, "unattributed", "the head attributes; a matching body link never does beside it");
    assert.equal(headBodyDisagree.provenance.declared_url, `${base}/sheets/head-body-disagree-other.json`);

    // HEAD refused: GET reads the head.
    const headRefused = await check("head-refused");
    assert.equal(headRefused.provenance.status, "attributed");
    assert.ok(pub.headCount() > 0, "HEAD is tried first");

    // The forgery: a sheet that lints clean and names another publisher's page comes back unattributed.
    const forged = await check("forged");
    assert.equal(forged.report.summary.errors, 0);
    assert.equal(forged.provenance.status, "unattributed");
    assert.equal(forged.provenance.origin, new URL(base).host);
    assert.equal(forged.provenance.checked_url, `${base}/sheets/forged.json`);
    assert.equal(forged.provenance.declared_url, `${base}/sheets/victim.json`);
    assert.equal(forged.provenance.reason, `${base}/page/victim declares ${base}/sheets/victim.json, which is not the URL the sheet was fetched from`);
    assert.equal("provenance" in forged.report, false, "provenance never enters the report");
    assert.deepEqual(forged.report.summary, { errors: 0, warnings: 0, info: 0, rules_fired: [] });

    // Through the endpoint, the block travels with the JSON body.
    const viaEndpoint = await (await handle(new Request(`https://themachineweb.org${VALIDATE_PATH}?url=${encodeURIComponent(`${base}/sheets/match.json`)}`), env, local)).json();
    assert.equal(viaEndpoint.provenance.status, "attributed");
  } finally {
    pub.stop();
  }
});

test("provenance through a page: attributed via the page's declaration; a pasted or posted sheet is not checked", async () => {
  const pub = publisher();
  const base = await pub.start();
  try {
    const { body } = await validateSheetUrl(`${base}/page/both`, {}, local);
    assert.equal(body.kind, "page-check");
    assert.equal(body.conformance.kind, "report");
    assert.deepEqual(body.provenance, {
      status: "attributed", via: "page_declaration", origin: new URL(base).host,
      checked_url: `${base}/sheets/page/both.json`, declared_url: `${base}/sheets/page/both.json`, reason: null,
    });
    assert.equal("provenance" in body.conformance, false, "the block sits beside conformance, at the top level");

    // The page declares a sheet whose canonical_url names another origin: the declaring origin is not the one the sheet claims.
    const mismatch = await validateSheetUrl(`${base}/page/canonical-mismatch`, {}, local);
    assert.equal(mismatch.body.provenance.status, "attributed", "same host: the page is the origin");
    const noSheet = await validateSheetUrl(`${base}/page/neither`, {}, local);
    assert.equal(noSheet.body.provenance, undefined, "no sheet reached, no provenance");
  } finally {
    pub.stop();
  }

  const pasted = await validateSheetText(CLEAN, {});
  assert.equal(pasted.body.kind, "report");
  assert.deepEqual(pasted.body.provenance, {
    status: "not_checked", via: null, origin: new URL(JSON.parse(CLEAN).canonical_url).host,
    checked_url: null, declared_url: null, reason: "a sheet with no address cannot be attributed; serve it and check it by URL",
  });
  const posted = await (await call(VALIDATE_PATH, { method: "POST", body: CLEAN, headers: { "content-type": "application/json" } })).json();
  assert.equal(posted.provenance.status, "not_checked");
  const inline = await (await call(`${VALIDATE_PATH}?sheet=${encodeURIComponent(BROKEN)}`)).json();
  assert.equal(inline.kind, "layer1");
  assert.equal(inline.provenance.status, "not_checked");
});

/**
 * A local publisher. Pages and sheets are generated per scenario so the
 * sheet's canonical_url can name the page that declares it.
 */
function publisher() {
  let base = "";
  const SHEET_TYPE = "application/pagefront+json";
  const SERVED_TYPE = "application/json";
  const sheetFor = (page, overrides = {}) => {
    const sheet = JSON.parse(CLEAN);
    sheet.canonical_url = `${base}${page}`;
    sheet.sheet_url = `${base}/sheets${page}.json`;
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined) delete sheet[k]; else sheet[k] = v;
    }
    return JSON.stringify(sheet);
  };
  const element = (href, type = SHEET_TYPE, extra = "") => `<link rel="alternate" type="${type}" href="${href}"${extra}>`;
  const header = (href, type = SHEET_TYPE, extra = "") => `<${href}>; rel="alternate"; type="${type}"${extra}`;
  const PRODUCT_PROFILE = "https://themachineweb.org/pagefront/spec/commerce/product/v0.12.0.json";
  const REVIEW_PROFILE = "https://themachineweb.org/pagefront/spec/commerce/review/v0.1.0.json";
  const page = (links, extraHead = "", body = "") => `<!doctype html><html><head><title>Anorak</title>${links}${extraHead}</head><body><h1>Anorak</h1>${body}</body></html>`;
  const canonical = (href) => `<link rel="canonical" href="${href}">`;
  const bodyLink = (href, text = "Product data", rel = "alternate") => `<p class="pagefront-data"><a rel="${rel}" type="${SHEET_TYPE}" href="${href}">${text}</a></p>`;
  // A product page with navigation, a description and a footer; the body link goes in the footer or in the description.
  const anchor = (href, text = "Product data (JSON)") => `<a rel="alternate" type="${SHEET_TYPE}" href="${href}">${text}</a>`;
  const productPage = (links, { footer = "", description = "" } = {}) => `<!doctype html><html><head><title>Anorak</title>${links}</head><body><header><nav><a href="/">Home</a> <a href="/shop">Shop</a> <a href="/about">About</a></nav></header><main><h1>Anorak</h1><div class="product-description"><p>The anorak is cut from a three-layer waterproof fabric with taped seams and a two-way front zip. The hood adjusts with a single pull at the back and the hem with a drawcord. Two hand pockets close with zips and an inside pocket takes a phone.</p><p>Wash at 30 degrees, reproof after ten washes, and do not tumble dry. The shell is made from fabric woven to the merchant's own specification.</p><p>Available in four colours and sizes from XS to XXL. The fit is regular with room for a mid layer.</p>${description}</div><p class="price">240.00</p></main><footer><p>Terms of sale</p>${footer}</footer></body></html>`;

  // name → { html?, headers?, status?, location?, sheet?, sheetHeaders? }
  const scenarios = {
    both: (p) => ({ html: page(element(`${base}/sheets${p}.json`)), headers: { link: header(`${base}/sheets${p}.json`) } }),
    "header-only": (p) => ({ html: page(""), headers: { link: header(`${base}/sheets${p}.json`) } }),
    "element-only": (p) => ({ html: page(element(`${base}/sheets${p}.json`)) }),
    neither: () => ({ html: page(`<link rel="alternate" type="application/rss+xml" href="/feed">`) }),
    "two-links": (p) => ({ html: page(element(`${base}/sheets${p}.json`) + element(`${base}/sheets${p}-fr.json`)) }),
    // Several Sheets for one page: a product sheet and a review sheet, each typed by its hint; the review sheet need not exist for the page to be checked.
    "two-types": (p) => ({ html: page(element(`${base}/sheets${p}.json`, SHEET_TYPE, ` data-profile="${PRODUCT_PROFILE}"`) + element(`${base}/reviews${p}.json`, SHEET_TYPE, ` data-profile="${REVIEW_PROFILE}"`)) }),
    // Two product sheet links in one header, typed by their profile: a declaration error.
    "two-same-header": (p) => ({ html: page(""), headers: { link: `${header(`${base}/sheets${p}.json`, SHEET_TYPE, `; profile="${PRODUCT_PROFILE}"`)}, ${header(`${base}/sheets${p}-fr.json`, SHEET_TYPE, `; profile="${PRODUCT_PROFILE}"`)}` } }),
    "json-type": (p) => ({ html: page(element(`${base}/sheets${p}.json`, "application/json")) }),
    "relative-href": (p) => ({ html: page(element(`/sheets${p}.json`)) }),
    disagree: (p) => ({ html: page(element(`${base}/sheets${p}.json`)), headers: { link: header(`${base}/sheets${p}-other.json`) } }),
    "canonical-mismatch": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheet: sheetFor(p, { canonical_url: `${base}/somewhere-else` }) }),
    // The page names another URL as canonical and the sheet agrees with it: the submitted URL was only the way in.
    "non-canonical": (p) => ({ html: page(element(`${base}/sheets${p}.json`), canonical(`${base}/page/both`)), sheet: sheetFor(p, { canonical_url: `${base}/page/both` }) }),
    // The page names a canonical and the sheet names a third URL.
    "canonical-disagree": (p) => ({ html: page(element(`${base}/sheets${p}.json`), canonical(`${base}/page/both`)), sheet: sheetFor(p, { canonical_url: `${base}/page/other` }) }),
    // The page names itself as canonical, with a relative href.
    "self-canonical": (p) => ({ html: page(element(`${base}/sheets${p}.json`), canonical(p)) }),
    "sheet-url-absent": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheet: sheetFor(p, { sheet_url: undefined }) }),
    "sheet-url-mismatch": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheet: sheetFor(p, { sheet_url: `${base}/old/location.json` }) }),
    // Served as the sheet media type: still a sheet, with the warning that application/json is recommended.
    "ct-sheet-type": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheetHeaders: { "content-type": SHEET_TYPE } }),
    // The optional body link ("Body link" in Discovery): beside the head link, pointing elsewhere, and without text.
    "body-link": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}.json`)) }),
    "body-link-differs": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}-other.json`)) }),
    // Not a carrier: rel says the publisher does not vouch for the anchor, or the href leaves the origin.
    "body-link-ugc": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}.json`, "Product data", "alternate ugc")) }),
    "body-link-nofollow": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}.json`, "Product data", "nofollow alternate")) }),
    "body-link-sponsored": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}.json`, "Product data", "alternate sponsored")) }),
    "body-link-off-origin": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`https://elsewhere.example/sheets${p}.json`)) }),
    // A page with the body link alone: it declares the sheet, which attributes; the head line warns.
    "body-only": (p) => ({ html: page("", "", bodyLink(`${base}/sheets${p}.json`)) }),
    "body-link-empty": (p) => ({ html: page(element(`${base}/sheets${p}.json`), "", bodyLink(`${base}/sheets${p}.json`, "")) }),
    // Where the body link sits: a footer is dropped; a sentence closing the description is kept; a link-only paragraph in the description is dropped.
    "body-link-footer": (p) => ({ html: productPage(element(`${base}/sheets${p}.json`), { footer: `<p class="pagefront-data">${anchor(`${base}/sheets${p}.json`)}</p>` }) }),
    "body-link-sentence": (p) => ({ html: productPage(element(`${base}/sheets${p}.json`), { description: `<p>Full specifications, materials and care for this product are published as ${anchor(`${base}/sheets${p}.json`)}.</p>` }) }),
    "body-link-paragraph": (p) => ({ html: productPage(element(`${base}/sheets${p}.json`), { description: `<p class="pagefront-data">${anchor(`${base}/sheets${p}.json`)}</p>` }) }),
    "ct-other": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheetHeaders: { "content-type": "text/plain" } }),
    "no-cors": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheetHeaders: { "access-control-allow-origin": null } }),
    "robots-blocked": (p) => ({ html: page(element(`${base}/private${p}.json`)) }),
    "sheet-missing": (p) => ({ html: page(element(`${base}/sheets${p}-gone.json`)) }),
    "sheet-redirects": (p) => ({ html: page(element(`${base}/moved${p}.json`)) }),
    redirect: () => ({ status: 302, location: "/page/both" }),
    "redirect-loop-1": () => ({ status: 301, location: "/page/redirect-loop-2" }),
    "redirect-loop-2": () => ({ status: 301, location: "/page/redirect-loop-3" }),
    "redirect-loop-3": () => ({ status: 301, location: "/page/redirect-loop-4" }),
    "redirect-loop-4": () => ({ status: 301, location: "/page/both" }),
    // A server that echoes the first Accept media type as Content-Type: the page arrives labelled as a sheet.
    echo: (p) => ({ html: page(element(`${base}/sheets${p}.json`)), headers: { "content-type": "application/pagefront+json; charset=utf-8" } }),
    // The same server at the sheet URL: HTML labelled as the sheet (the echoed Accept value).
    "sheet-echo": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheet: "<!doctype html><html><head><title>Home</title></head><body></body></html>", sheetHeaders: { "content-type": `${SHEET_TYPE}; charset=utf-8` } }),
    // JSON at the sheet URL that carries no $schema.
    "sheet-noschema": (p) => ({ html: page(element(`${base}/sheets${p}.json`)), sheet: '{"a":1}', sheetHeaders: { "content-type": "application/json" } }),
  };

  const server = createServer((req, res) => {
    const url = new URL(req.url, base);
    const path = url.pathname;
    if (path === "/robots.txt") {
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end("User-agent: *\nDisallow: /private/\n");
    }
    let m;
    if ((m = /^\/page\/([a-z0-9-]+)$/.exec(path))) {
      const scenario = scenarios[m[1]];
      if (!scenario) { res.writeHead(404); return res.end(); }
      const s = scenario(path);
      if (s.status) { res.writeHead(s.status, { location: s.location }); return res.end(); }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", ...(s.headers ?? {}) });
      return res.end(s.html);
    }
    if ((m = /^\/moved\/page\/([a-z0-9-]+)\.json$/.exec(path))) {
      res.writeHead(307, { location: `/sheets/page/${m[1]}.json` });
      return res.end();
    }
    if ((m = /^\/(sheets|private)\/page\/([a-z0-9-]+?)(-fr|-other)?\.json$/.exec(path))) {
      const name = m[2];
      const scenario = scenarios[name];
      if (!scenario || name.endsWith("gone")) { res.writeHead(404); return res.end(); }
      const s = scenario(`/page/${name}`);
      const headers = { "content-type": SERVED_TYPE, "access-control-allow-origin": "*", ...(s.sheetHeaders ?? {}) };
      for (const [k, v] of Object.entries(headers)) if (v === null) delete headers[k];
      res.writeHead(200, headers);
      // A redirected sheet is fetched from /sheets/…, which is where sheet_url points.
      return res.end(s.sheet ?? sheetFor(`/page/${name}`));
    }
    res.writeHead(404);
    res.end();
  });
  return {
    async start() {
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      base = `http://127.0.0.1:${server.address().port}`;
      return base;
    },
    stop() { server.closeAllConnections?.(); server.close(); },
  };
}

const line = (lines, check) => {
  const found = lines.find((l) => l.check === check);
  assert.ok(found, `no line "${check}" in ${JSON.stringify(lines.map((l) => l.check))}`);
  return found;
};
const statuses = (lines) => Object.fromEntries(lines.map((l) => [l.check, l.status]));

test("page check: discovery with both carriers, header only, element only, neither, two links", async () => {
  const pub = publisher();
  const base = await pub.start();
  const check = async (name) => (await validateSheetUrl(`${base}/page/${name}`, {}, local)).body;
  try {
    const both = await check("both");
    assert.equal(both.kind, "page-check");
    assert.deepEqual(statuses(both.discovery), {
      "Link response header declares the sheet": "pass",
      "<link> element in the page head declares the sheet": "pass",
      "Both carriers present (recommended)": "pass",
      'type="application/pagefront+json" on the declaration': "pass",
      "Exactly one such link per sheet type and carrier": "pass",
      "Selection used rel and type only": "info",
      "href is absolute, or resolves to an absolute URL": "pass",
      "Header and element point at the same URL": "pass",
    });
    assert.equal(both.sheet_url, `${base}/sheets/page/both.json`);
    assert.equal(both.conformance.kind, "report");
    assert.equal(both.conformance.sheet_type, "product");
    assert.deepEqual(statuses(both.coherence), {
      "canonical_url equals the page URL": "pass",
      "sheet_url, where present, equals the URL the sheet was fetched from": "pass",
    });

    const headerOnly = await check("header-only");
    assert.equal(line(headerOnly.discovery, "Link response header declares the sheet").status, "pass");
    assert.equal(line(headerOnly.discovery, "<link> element in the page head declares the sheet").status, "info");
    assert.equal(line(headerOnly.discovery, "Both carriers present (recommended)").status, "info");
    assert.equal(line(headerOnly.discovery, "Header and element point at the same URL").status, "info");
    assert.equal(headerOnly.conformance.kind, "report");

    const elementOnly = await check("element-only");
    assert.equal(line(elementOnly.discovery, "Link response header declares the sheet").status, "info");
    assert.equal(line(elementOnly.discovery, "<link> element in the page head declares the sheet").status, "pass");
    assert.equal(line(elementOnly.discovery, "Both carriers present (recommended)").status, "info");
    assert.equal(elementOnly.conformance.kind, "report");

    const neither = await check("neither");
    assert.equal(line(neither.discovery, "Link response header declares the sheet").status, "fail");
    assert.equal(line(neither.discovery, "<link> element in the page head declares the sheet").status, "fail");
    assert.equal(line(neither.discovery, "Both carriers present (recommended)").status, "fail");
    assert.equal(neither.conformance, null);
    assert.equal(neither.sheet_url, undefined);
    assert.ok(!JSON.stringify(neither).includes("<h1>"), "fetched content must never be echoed");

    // Two links of one type, told apart by fetching their $schema: a declaration error.
    const two = await check("two-links");
    assert.equal(line(two.discovery, "Exactly one such link per sheet type and carrier").status, "fail");
    assert.match(line(two.discovery, "Exactly one such link per sheet type and carrier").detail, /2 product sheet links/);
    // Two links of one type in the header, typed by profile, with no fetch needed.
    const sameHeader = await check("two-same-header");
    assert.equal(line(sameHeader.discovery, "Exactly one such link per sheet type and carrier").status, "fail");
    assert.match(line(sameHeader.discovery, "Exactly one such link per sheet type and carrier").detail, /header: 2 product sheet links/);
    // A product sheet and a review sheet on one page: one link per type passes, the second is named, the first is followed.
    const twoTypes = await check("two-types");
    assert.equal(line(twoTypes.discovery, "Exactly one such link per sheet type and carrier").status, "pass");
    const others = line(twoTypes.discovery, "Other sheets the page declares");
    assert.equal(others.status, "info");
    assert.match(others.detail, /review: .*\/reviews\/page\/two-types\.json/);
    assert.equal(twoTypes.sheet_url, `${base}/sheets/page/two-types.json`);
    assert.equal(twoTypes.conformance.kind, "report");
    assert.equal(twoTypes.provenance.status, "attributed");
    assert.equal(both.discovery.find((l) => l.check === "Other sheets the page declares"), undefined, "a page with one sheet has no such line");

    const jsonType = await check("json-type");
    const typeLine = line(jsonType.discovery, 'type="application/pagefront+json" on the declaration');
    assert.equal(typeLine.status, "fail");
    assert.match(line(jsonType.discovery, "<link> element in the page head declares the sheet").detail, /application\/json/);
    assert.equal(jsonType.conformance, null, "a near miss is not selected");

    const relative = await check("relative-href");
    assert.equal(line(relative.discovery, "href is absolute, or resolves to an absolute URL").status, "pass");
    assert.equal(relative.sheet_url, `${base}/sheets/page/relative-href.json`);

    const disagree = await check("disagree");
    assert.equal(line(disagree.discovery, "Header and element point at the same URL").status, "fail");
    assert.equal(disagree.sheet_url, `${base}/sheets/page/disagree-other.json`, "the header is authoritative");
  } finally {
    pub.stop();
  }
});

test("page check: the hop (status, redirects, Content-Type, size, robots, CORS)", async () => {
  const pub = publisher();
  const base = await pub.start();
  const check = async (name) => (await validateSheetUrl(`${base}/page/${name}`, {}, local)).body;
  try {
    const both = await check("both");
    assert.deepEqual(statuses(both.hop), {
      "Body link": "info",
      "Sheet URL fetches": "pass",
      "Content-Type is application/json": "pass",
      "Size": "pass",
      "Not blocked by robots.txt": "pass",
      "Access-Control-Allow-Origin present on the sheet response": "pass",
    });
    assert.match(line(both.hop, "Size").detail, /^\d+ bytes$/);

    const sheetType = line((await check("ct-sheet-type")).hop, "Content-Type is application/json");
    assert.equal(sheetType.status, "warning");
    assert.match(sheetType.detail, /^Sheet at .*\/sheets\/page\/ct-sheet-type\.json is served as application\/pagefront\+json; application\/json is recommended: some generic JSON readers accept only that type\.$/);
    assert.equal(sheetType.remediation, "Set Content-Type: application/json on the sheet response. The link's type attribute stays application/pagefront+json.");
    assert.equal(line((await check("ct-other")).hop, "Content-Type is application/json").status, "fail");

    // The body link: optional, so absent and present are information; another sheet or no text is a warning.
    assert.match(line(both.hop, "Body link").detail, /^none; a visible <a rel="alternate" type="application\/pagefront\+json"> in the body is optional$/);
    const withBody = line((await check("body-link")).hop, "Body link");
    assert.equal(withBody.status, "info");
    assert.equal(withBody.detail, `present: ${base}/sheets/page/body-link.json, text "Product data"`);
    const differs = line((await check("body-link-differs")).hop, "Body link");
    assert.equal(differs.status, "warning");
    assert.equal(differs.detail, `Body link at ${base}/page/body-link-differs points to ${base}/sheets/page/body-link-differs-other.json; the head declaration points to ${base}/sheets/page/body-link-differs.json. Both must name the same sheet.`);
    const empty = line((await check("body-link-empty")).hop, "Body link");
    assert.equal(empty.status, "warning");
    assert.equal(empty.detail, "Body link has no text; text extractors discard empty anchors.");
    for (const [name, why] of [["ugc", "rel contains ugc"], ["nofollow", "rel contains nofollow"], ["sponsored", "rel contains sponsored"]]) {
      const rejected = line((await check(`body-link-${name}`)).hop, "Body link");
      assert.equal(rejected.status, "info", name);
      assert.equal(rejected.detail, `not a carrier: ${base}/sheets/page/body-link-${name}.json (${why})`);
    }
    const bodyOnlyPage = await check("body-only");
    assert.equal(line(bodyOnlyPage.discovery, "<link> element in the page head declares the sheet").status, "warning");
    assert.equal(line(bodyOnlyPage.discovery, "Link response header declares the sheet").status, "info");
    assert.equal(line(bodyOnlyPage.discovery, "Both carriers present (recommended)").status, "info");
    assert.equal(line(bodyOnlyPage.hop, "Body link").detail, `present: ${base}/sheets/page/body-only.json, text "Product data"; the page's declaration, since neither the Link header nor the head declares a sheet`);
    assert.equal(line(bodyOnlyPage.hop, "Sheet URL fetches").status, "pass");
    assert.equal(bodyOnlyPage.provenance.status, "attributed");
    assert.equal(bodyOnlyPage.provenance.via, "page_declaration");
    const offOrigin = line((await check("body-link-off-origin")).hop, "Body link");
    assert.equal(offOrigin.status, "info");
    assert.equal(offOrigin.detail, `not a carrier: https://elsewhere.example/sheets/page/body-link-off-origin.json (its href is on https://elsewhere.example, off the page's origin)`);

    // The sub-check: the body link sits where an extractor keeps text, in running text outside the footer and the navigation.
    const PLACEMENT = "Body link placement";
    const hasPlacement = (hop) => hop.some((l) => l.check === PLACEMENT);
    assert.equal(hasPlacement(both.hop), false, "no body link, no sub-check");
    assert.equal(hasPlacement((await check("body-link-off-origin")).hop), false, "an anchor that is not a carrier gets no sub-check");
    const footer = line((await check("body-link-footer")).hop, PLACEMENT);
    assert.equal(footer.status, "warning");
    assert.equal(footer.detail, `Body link at ${base}/page/body-link-footer sits in the page's footer; readers that keep only the page's main content will not see it.`);
    assert.equal(footer.remediation, "Place the link inside the product description, as a sentence, not in the footer or as a paragraph on its own.");
    assert.equal(line((await check("body-link-footer")).hop, "Body link").status, "info", "the Body link line itself still reports the link as present");
    const sentence = line((await check("body-link-sentence")).hop, PLACEMENT);
    assert.equal(sentence.status, "pass");
    assert.equal(sentence.detail, `${base}/sheets/page/body-link-sentence.json sits in running text, outside the page's footer and navigation; readers that keep only the page's main content keep it`);
    const paragraph = line((await check("body-link-paragraph")).hop, PLACEMENT);
    assert.equal(paragraph.status, "warning");
    assert.equal(paragraph.detail, `Body link at ${base}/page/body-link-paragraph stands in a paragraph of its own, with no running text around it; readers that keep only the page's main content will not see it.`);
    assert.equal(line((await check("no-cors")).hop, "Access-Control-Allow-Origin present on the sheet response").status, "warning");

    const blocked = await check("robots-blocked");
    assert.equal(line(blocked.hop, "Not blocked by robots.txt").status, "fail");
    assert.equal(blocked.conformance.kind, "report", "the sheet is still judged");

    const missing = await check("sheet-missing");
    assert.equal(line(missing.hop, "Sheet URL fetches").status, "fail");
    assert.match(line(missing.hop, "Sheet URL fetches").detail, /HTTP 404/);
    assert.equal(missing.conformance, null);

    const moved = await check("sheet-redirects");
    const fetched = line(moved.hop, "Sheet URL fetches");
    assert.equal(fetched.status, "pass");
    assert.match(fetched.detail, /1 redirect followed/);
    assert.equal(line(moved.coherence, "sheet_url, where present, equals the URL the sheet was fetched from").status, "pass",
      "compared with the URL after the sheet's own redirects");
  } finally {
    pub.stop();
  }
});

test("page check: coherence (canonical_url, sheet_url absent, sheet_url mismatch) and a redirecting page", async () => {
  const pub = publisher();
  const base = await pub.start();
  const check = async (name) => (await validateSheetUrl(`${base}/page/${name}`, {}, local)).body;
  try {
    const mismatch = await check("canonical-mismatch");
    const canonical = line(mismatch.coherence, "canonical_url equals the page URL");
    assert.equal(canonical.status, "fail");
    assert.match(canonical.detail, /somewhere-else/);
    assert.match(canonical.detail, /declares no rel="canonical"/);
    assert.equal(mismatch.coherence.find((l) => l.check === "Submitted URL is the canonical page"), undefined);

    // Submitted URL is not the canonical page, and the sheet agrees with the page's canonical.
    const nonCanonical = await check("non-canonical");
    const submitted = line(nonCanonical.coherence, "Submitted URL is the canonical page");
    assert.equal(submitted.status, "info");
    assert.match(submitted.detail, /page\/both/);
    assert.equal(line(nonCanonical.coherence, "canonical_url equals the page URL").status, "pass");
    assert.equal(nonCanonical.coherence[0].check, "Submitted URL is the canonical page", "the note comes first");

    // The sheet disagrees with the page's own canonical.
    const disagree = await check("canonical-disagree");
    const disagreeLine = line(disagree.coherence, "canonical_url equals the page URL");
    assert.equal(disagreeLine.status, "fail");
    assert.match(disagreeLine.detail, /page\/other.*page\/both/);

    // A page naming itself canonical, by a relative href: no note, a pass.
    const self = await check("self-canonical");
    assert.equal(self.coherence.find((l) => l.check === "Submitted URL is the canonical page"), undefined);
    assert.equal(line(self.coherence, "canonical_url equals the page URL").status, "pass");

    // A fragment on the submitted URL does not count against the comparison.
    const fragment = (await validateSheetUrl(`${base}/page/both#top`, {}, local)).body;
    assert.equal(fragment.kind, "page-check");
    assert.equal(line(fragment.coherence, "canonical_url equals the page URL").status, "pass");

    const absent = await check("sheet-url-absent");
    assert.equal(line(absent.coherence, "sheet_url, where present, equals the URL the sheet was fetched from").status, "info");

    const sheetMismatch = await check("sheet-url-mismatch");
    const hint = line(sheetMismatch.coherence, "sheet_url, where present, equals the URL the sheet was fetched from");
    assert.equal(hint.status, "info");
    assert.match(hint.detail, /old\/location/);

    const redirected = await check("redirect");
    assert.equal(redirected.kind, "page-check");
    assert.equal(redirected.page_url, `${base}/page/redirect`);
    assert.equal(redirected.final_url, `${base}/page/both`);
    assert.equal(redirected.redirects, 1);
    assert.equal(line(redirected.coherence, "canonical_url equals the page URL").status, "pass",
      "canonical_url is compared with the page URL after its own redirects");

    const tooMany = await check("redirect-loop-1");
    assert.equal(tooMany.kind, "fetch-error");
    assert.match(tooMany.detail, /more than 3 redirects/);
  } finally {
    pub.stop();
  }
});

test("a page is read to the end of its head only; the body is never downloaded", async () => {
  let bodyBytesWritten = 0;
  let ended = false;
  const server = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.write(`<!doctype html><html><head><title>Big</title><link rel="alternate" type="application/pagefront+json" href="/missing.json"></head>`);
    // A body that never ends: the check must finish without it.
    const filler = "<p>" + "x".repeat(65_536) + "</p>\n";
    const timer = setInterval(() => {
      if (res.writableEnded || res.destroyed) return clearInterval(timer);
      if (res.write(filler)) bodyBytesWritten += filler.length;
    }, 5);
    res.on("close", () => { ended = true; clearInterval(timer); });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const started = Date.now();
    const { body } = await validateSheetUrl(`${base}/page`, {}, { ...local, fetchTimeoutMs: 5_000 });
    assert.equal(body.kind, "page-check");
    assert.equal(body.discovery.find((l) => l.check === "<link> element in the page head declares the sheet").status, "pass");
    assert.ok(Date.now() - started < 4_000, "the check waited for the body");
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.ok(ended, "the connection was not cancelled after the head");
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

/** An origin that may or may not declare its entry point. */
function originServer() {
  let base = "";
  const mode = { wellKnown: "absent", robots: "absent", dns: "absent", root: "page" };
  const rootSheet = () => ORGANIZATION;
  const seen = [];
  /** The same server under its other name: the host a redirect or an off-origin pointer lands on. */
  const other = () => base.replace("127.0.0.1", "localhost");
  /** The injected TXT resolver: what a DNS-over-HTTPS answer would have yielded for _pagefront.<host>. */
  const resolveTxt = async (name) => {
    seen.push(name);
    const expectedHost = mode.root === "redirect" ? "localhost" : new URL(base).hostname;
    if (name !== `_pagefront.${expectedHost}`) return [];
    switch (mode.dns) {
      case "absent": return [];
      case "record": return [`${base}/pagefront/org.en.json`];
      case "delegated": return [`${other()}/pagefront/org.en.json`];
      case "several": return ["v=spf1 -all", `${base}/pagefront/org.en.json`, `${base}/pagefront/other.en.json`];
      case "relative": return ["/pagefront/org.en.json"];
      case "error": return undefined;
      case "throws": throw new Error("resolver down");
      default: return [];
    }
  };
  const server = createServer((req, res) => {
    const path = new URL(req.url, base).pathname;
    if (path === "/.well-known/pagefront") {
      if (mode.wellKnown === "303") { res.writeHead(303, { location: `${mode.root === "redirect" ? other() : base}/pagefront/org.en.json` }); return res.end(); }
      if (mode.wellKnown === "303-off-origin") { res.writeHead(303, { location: `${mode.root === "redirect" ? base : other()}/pagefront/org.en.json` }); return res.end(); }
      if (mode.wellKnown === "302-relative") { res.writeHead(302, { location: "/pagefront/org.en.json" }); return res.end(); }
      if (mode.wellKnown === "direct") { res.writeHead(200, { "content-type": "application/pagefront+json", "access-control-allow-origin": "*" }); return res.end(rootSheet()); }
      if (mode.wellKnown === "html") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<!doctype html><p>no</p>"); }
      res.writeHead(404); return res.end();
    }
    if (path === "/robots.txt") {
      if (mode.robots === "absent") { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": "text/plain" });
      if (mode.robots === "line") return res.end(`User-agent: *\nDisallow: /private/\nPagefront: ${base}/pagefront/org.en.json\n`);
      if (mode.robots === "other-line") return res.end(`User-agent: *\nPagefront: ${base}/pagefront/other.en.json\n`);
      if (mode.robots === "relative") return res.end("Pagefront: /pagefront/org.en.json\n");
      if (mode.robots === "off-origin") return res.end(`User-agent: *\nPagefront: ${other()}/pagefront/org.en.json\n`);
      return res.end("User-agent: *\nDisallow: /private/\n");
    }
    if (path === "/pagefront/org.en.json" || path === "/pagefront/other.en.json") {
      res.writeHead(200, { "content-type": "application/pagefront+json", "access-control-allow-origin": "*" });
      return res.end(rootSheet());
    }
    if (path === "/" && mode.root === "missing") { res.writeHead(404); return res.end(); }
    if (path === "/" && mode.root === "redirect" && (req.headers.host ?? "").startsWith("127.0.0.1")) {
      res.writeHead(301, { location: `${other()}/` }); return res.end();
    }
    if (path === "/") {
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(`<!doctype html><html><head><title>Home</title><link rel="alternate" type="application/pagefront+json" href="${base}/pagefront/org.en.json"></head><body></body></html>`);
    }
    if (path === "/about") {
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(`<!doctype html><html><head><title>About</title></head><body></body></html>`);
    }
    res.writeHead(404); res.end();
  });
  return {
    mode,
    seen,
    resolveTxt,
    other,
    async start() { await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve)); base = `http://127.0.0.1:${server.address().port}`; return base; },
    stop() { server.closeAllConnections?.(); server.close(); },
  };
}

test("entry point: a bare origin is asked for /.well-known/pagefront, then robots.txt, and the root sheet is judged", async () => {
  const srv = originServer();
  const base = await srv.start();
  const check = async (path = "/") => (await validateSheetUrl(`${base}${path}`, {}, { ...local, resolveTxt: srv.resolveTxt })).body;
  const txtCheck = `DNS TXT record at _pagefront.${new URL(base).hostname} declares the root sheet`;
  try {
    srv.mode.wellKnown = "303";
    let body = await check();
    assert.equal(body.kind, "page-check");
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "pass");
    assert.match(line(body.entry_point, "/.well-known/pagefront declares the root sheet").detail, /303 See Other/);
    assert.equal(line(body.entry_point, "robots.txt declares the root sheet").status, "info");
    assert.equal(line(body.entry_point, txtCheck).status, "info");
    assert.equal(line(body.entry_point, txtCheck).detail, `no record at _pagefront.${new URL(base).hostname}`);
    assert.deepEqual(srv.seen, [`_pagefront.${new URL(base).hostname}`], "the TXT record is resolved at the underscored name of the origin's host");
    assert.equal(body.entry_point[0].check, "Origin");
    assert.match(body.entry_point[0].detail, /no redirect to another host/);
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`);
    assert.equal(line(body.discovery, "Page carriers").status, "info");
    assert.equal(body.discovery.length, 1, "no page carriers are reported for a sheet reached through the entry point");
    assert.equal(line(body.hop, "Sheet URL fetches").status, "pass");
    assert.equal(line(body.coherence, "canonical_url equals the page URL").status, "info");
    assert.equal(body.conformance.kind, "report");
    assert.equal(body.conformance.sheet_type, "organization");

    srv.mode.wellKnown = "302-relative";
    body = await check();
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "warning");
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`, "a relative Location resolves against the well-known URI");

    srv.mode.wellKnown = "direct";
    body = await check();
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "pass");
    assert.equal(body.sheet_url, `${base}/.well-known/pagefront`);
    assert.equal(body.conformance.kind, "report");

    srv.mode.wellKnown = "html";
    body = await check();
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "fail");

    srv.mode.wellKnown = "absent";
    srv.mode.robots = "line";
    body = await check();
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "info");
    assert.equal(line(body.entry_point, "robots.txt declares the root sheet").status, "pass");
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`);
    assert.match(line(body.discovery, "Page carriers").detail, /robots\.txt/);
    assert.equal(body.conformance.kind, "report");

    srv.mode.robots = "relative";
    body = await check();
    assert.equal(line(body.entry_point, "robots.txt declares the root sheet").status, "fail");

    srv.mode.wellKnown = "303";
    srv.mode.robots = "other-line";
    body = await check();
    assert.equal(line(body.entry_point, "The carriers name the same root sheet").status, "warning");
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`, "the well-known URI is followed");

    // No carrier: information only, and the origin's page is checked as a page.
    srv.mode.wellKnown = "absent";
    srv.mode.robots = "plain";
    body = await check();
    assert.equal(body.kind, "page-check");
    assert.deepEqual(body.entry_point.map((l) => l.status), ["info", "info", "info", "info", "info"]);
    assert.equal(line(body.discovery, "<link> element in the page head declares the sheet").status, "pass");
    assert.equal(body.conformance.kind, "report");

    // Not a bare origin: no entry-point probe.
    srv.mode.wellKnown = "303";
    body = await check("/about");
    assert.equal(body.entry_point, undefined);
    assert.equal(body.conformance, null);
  } finally {
    srv.stop();
  }
});

test("entry point: the DNS TXT record is the third carrier, tried after the two HTTP carriers, and may delegate the root off-origin", async () => {
  const srv = originServer();
  const base = await srv.start();
  const host = new URL(base).hostname;
  const check = async () => (await validateSheetUrl(`${base}/`, {}, { ...local, resolveTxt: srv.resolveTxt })).body;
  const txtCheck = `DNS TXT record at _pagefront.${host} declares the root sheet`;
  try {
    // The record alone declares the root; it is followed and the root sheet is judged.
    srv.mode.dns = "record";
    let body = await check();
    assert.equal(line(body.entry_point, "/.well-known/pagefront declares the root sheet").status, "info");
    assert.equal(line(body.entry_point, "robots.txt declares the root sheet").status, "info");
    assert.equal(line(body.entry_point, txtCheck).status, "pass");
    assert.equal(line(body.entry_point, txtCheck).detail, `${base}/pagefront/org.en.json`);
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`);
    assert.match(line(body.discovery, "Page carriers").detail, new RegExp(`TXT record at _pagefront\\.${host.replace(/\./g, "\\.")}`));
    assert.equal(body.conformance.kind, "report");
    assert.equal(body.conformance.sheet_type, "organization");

    // A record naming another host is a delegation, reported as such and followed.
    srv.mode.dns = "delegated";
    body = await check();
    assert.equal(line(body.entry_point, txtCheck).status, "pass");
    assert.match(line(body.entry_point, txtCheck).detail, /; delegated to localhost:\d+$/);
    assert.equal(body.sheet_url, `${base.replace("127.0.0.1", "localhost")}/pagefront/org.en.json`);
    assert.equal(line(body.hop, "Sheet URL fetches").status, "pass");
    assert.equal(body.conformance.kind, "report");

    // Several records: the first well-formed one is used.
    srv.mode.dns = "several";
    body = await check();
    assert.equal(line(body.entry_point, txtCheck).status, "pass");
    assert.match(line(body.entry_point, txtCheck).detail, /3 records, the first well-formed one is used/);
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`);

    // A value that is not an absolute URL fails the carrier; the origin's page is checked.
    srv.mode.dns = "relative";
    body = await check();
    assert.equal(line(body.entry_point, txtCheck).status, "fail");
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`, "reached through the page's own <link>");
    assert.equal(line(body.discovery, "<link> element in the page head declares the sheet").status, "pass");

    // Resolution failures are information.
    srv.mode.dns = "error";
    body = await check();
    assert.equal(line(body.entry_point, txtCheck).status, "info");
    assert.equal(line(body.entry_point, txtCheck).detail, "could not be resolved");
    srv.mode.dns = "throws";
    body = await check();
    assert.equal(line(body.entry_point, txtCheck).status, "info");

    // The HTTP carriers are tried first: a well-known 303 wins, and agreement with the record is reported.
    srv.mode.dns = "record";
    srv.mode.wellKnown = "303";
    body = await check();
    assert.equal(line(body.entry_point, "The carriers name the same root sheet").status, "pass");
    assert.equal(body.sheet_url, `${base}/pagefront/org.en.json`);
    assert.match(line(body.discovery, "Page carriers").detail, /well-known/);
    srv.mode.robots = "other-line";
    body = await check();
    assert.equal(line(body.entry_point, "The carriers name the same root sheet").status, "warning");
    assert.match(line(body.entry_point, "The carriers name the same root sheet").detail, /DNS: /);
  } finally {
    srv.stop();
  }
});

test("entry point: the origin is normalised through its own redirects for /, and a well-known or robots pointer off that origin fails", async () => {
  const srv = originServer();
  const base = await srv.start();
  const check = async () => (await validateSheetUrl(`${base}/`, {}, { ...local, resolveTxt: srv.resolveTxt })).body;
  const wk = "/.well-known/pagefront declares the root sheet";
  const rb = "robots.txt declares the root sheet";
  try {
    // No redirect: a well-known 303 to another host fails, is not followed, and the page is checked.
    srv.mode.wellKnown = "303-off-origin";
    let body = await check();
    assert.equal(line(body.entry_point, wk).status, "fail");
    assert.match(line(body.entry_point, wk).detail, /^Entry point at \/\.well-known\/pagefront points to localhost:\d+; the well-known URI and the robots\.txt line must resolve on the origin that serves them\.$/);
    assert.match(line(body.entry_point, wk).remediation, new RegExp(`^Serve the root sheet on ${base.replace(/[.]/g, "\\.")}, or publish the pointer as a _pagefront DNS TXT record`));
    assert.equal(line(body.entry_point, "Entry point").status, "info", "no carrier declared a root, so the origin's page is checked");
    assert.equal(line(body.discovery, "<link> element in the page head declares the sheet").status, "pass");

    // A robots line naming another host fails the same way.
    srv.mode.wellKnown = "absent";
    srv.mode.robots = "off-origin";
    body = await check();
    assert.equal(line(body.entry_point, rb).status, "fail");
    assert.match(line(body.entry_point, rb).detail, /^Entry point at the robots\.txt Pagefront: line points to localhost:\d+;/);
    assert.ok(line(body.entry_point, rb).remediation);

    // A DNS record naming another host is a delegation, never a finding, even beside the failing pointers.
    srv.mode.dns = "delegated";
    body = await check();
    assert.equal(line(body.entry_point, rb).status, "fail");
    assert.match(line(body.entry_point, `DNS TXT record at _pagefront.${new URL(base).hostname} declares the root sheet`).detail, /delegated to localhost:\d+/);
    assert.equal(body.sheet_url, `${srv.other()}/pagefront/org.en.json`);
    assert.equal(body.conformance.kind, "report");

    // The site redirects / to its other name: that host is the origin, so pointers to it pass,
    // the TXT name is built from it, and a pointer back to the submitted host fails.
    srv.mode.root = "redirect";
    srv.mode.dns = "absent";
    srv.mode.robots = "absent";
    srv.mode.wellKnown = "303";
    srv.seen.length = 0;
    body = await check();
    assert.equal(body.entry_point[0].check, "Origin");
    assert.match(body.entry_point[0].detail, /^http:\/\/localhost:\d+, reached from http:\/\/127\.0\.0\.1:\d+\/ after 1 redirect; the carriers are read there$/);
    assert.equal(line(body.entry_point, wk).status, "pass");
    assert.equal(body.sheet_url, `${srv.other()}/pagefront/org.en.json`);
    assert.deepEqual(srv.seen, ["_pagefront.localhost"], "the TXT name uses the normalised host");
    assert.equal(line(body.entry_point, "DNS TXT record at _pagefront.localhost declares the root sheet").detail, "no record at _pagefront.localhost");
    assert.match(line(body.discovery, "Page carriers").detail, /well-known/);
    assert.equal(body.final_url, `${srv.other()}/`);
    assert.equal(body.redirects, 1);

    srv.mode.wellKnown = "303-off-origin";
    body = await check();
    assert.equal(line(body.entry_point, wk).status, "fail");
    assert.match(line(body.entry_point, wk).detail, /points to 127\.0\.0\.1:\d+;/);

    // No root declared on the redirected origin: the landing page is checked, from the response already fetched.
    srv.mode.wellKnown = "absent";
    body = await check();
    assert.equal(body.final_url, `${srv.other()}/`);
    assert.equal(line(body.discovery, "<link> element in the page head declares the sheet").status, "pass");

    // An origin whose / answers an error and declares no root: the entry-point lines still come back.
    srv.mode.root = "missing";
    body = await check();
    assert.equal(body.kind, "no-sheet");
    assert.equal(body.detail, "HTTP 404");
    assert.equal(body.entry_point[0].check, "Origin");
    assert.match(body.entry_point[0].detail, /no redirect to another host/);
    assert.equal(line(body.entry_point, "Entry point").status, "info");
  } finally {
    srv.stop();
  }
});

test("the body decides what a response is: a page labelled as a sheet is a page with the echo finding, at the page and at the sheet URL", async () => {
  const srv = publisher();
  const base = await srv.start();
  const check = async (name) => (await validateSheetUrl(`${base}/page/${name}`, {}, local)).body;
  try {
    const echo = await check("echo");
    assert.equal(echo.kind, "page-check");
    const finding = line(echo.discovery, "Content-Type matches the body");
    assert.equal(echo.discovery[0], finding, "the finding comes first");
    assert.equal(finding.status, "warning");
    assert.equal(finding.detail, `Response at ${base}/page/echo is labelled application/pagefront+json but the body is HTML (begins with \`<!doctype html><html><head><title>Anorak\`). The server appears to echo the Accept header.`);
    assert.match(finding.remediation, /^Serve HTML with its own Content-Type regardless of Accept, or implement negotiation properly: return the sheet, or a 303 to it, only when it exists\.$/);
    assert.equal(line(echo.discovery, "<link> element in the page head declares the sheet").status, "pass");
    assert.equal(line(echo.hop, "Sheet URL fetches").status, "pass");
    assert.equal(echo.conformance.kind, "report");

    const sheetEcho = await check("sheet-echo");
    const hopFinding = line(sheetEcho.hop, "Content-Type matches the body");
    assert.equal(hopFinding.status, "warning");
    assert.match(hopFinding.detail, new RegExp(`^Response at ${base.replace(/[.]/g, "\\.")}/sheets/page/sheet-echo\\.json is labelled application/pagefront\\+json but the body is HTML \\(begins with \`<!doctype html>`));
    assert.equal(sheetEcho.conformance.kind, "no-sheet");

    const noSchema = await check("sheet-noschema");
    const noSchemaFinding = line(noSchema.hop, "Content-Type matches the body");
    assert.equal(noSchemaFinding.status, "warning");
    assert.match(noSchemaFinding.detail, /labelled application\/json but the body is JSON without \$schema \(begins with `\{"a":1\}`\)\.$/);
    assert.equal(noSchema.conformance.kind, "unknown-type");

    // A page whose label and body agree carries no such line.
    const both = await check("both");
    assert.equal(both.discovery.find((l) => l.check === "Content-Type matches the body"), undefined);
    assert.equal(both.hop.find((l) => l.check === "Content-Type matches the body"), undefined);
  } finally {
    srv.stop();
  }
});

test("the default TXT resolver reads the DNS-over-HTTPS JSON answer: NOERROR with records, NXDOMAIN as none, other codes and transport errors as failure", async () => {
  const answers = {
    "_pagefront.merchant.example": { Status: 0, Answer: [{ name: "_pagefront.merchant.example", type: 16, TTL: 300, data: '"https://merchant.example/pagefront/org.en.json"' }] },
    "_pagefront.none.example": { Status: 3, Authority: [] },
    "_pagefront.fail.example": { Status: 2 },
  };
  const requests = [];
  const fetcher = async (url, init) => {
    requests.push({ url, accept: init.headers.accept });
    const name = new URL(url).searchParams.get("name");
    if (name === "_pagefront.down.example") return new Response("", { status: 502 });
    return new Response(JSON.stringify(answers[name]), { status: 200, headers: { "content-type": "application/dns-json" } });
  };
  const resolve = dohTxtResolver(fetcher);
  assert.deepEqual(await resolve("_pagefront.merchant.example"), ["https://merchant.example/pagefront/org.en.json"]);
  assert.deepEqual(await resolve("_pagefront.none.example"), []);
  assert.equal(await resolve("_pagefront.fail.example"), undefined);
  assert.equal(await resolve("_pagefront.down.example"), undefined);
  assert.equal(requests[0].url, `${DOH_ENDPOINT}?name=_pagefront.merchant.example&type=TXT`);
  assert.equal(requests[0].accept, "application/dns-json");
});

test("fetch outcomes for a sheet URL: report, layer 1, no sheet, too large, not JSON or HTML, timeout", async () => {
  const server = createServer((req, res) => {
    const route = {
      "/clean.json": [200, "application/json", CLEAN],
      "/broken.json": [200, "application/json", BROKEN],
      "/plain.txt": [200, "text/plain", "hello"],
      "/big.json": [200, "application/json", "[" + "1,".repeat(600_000) + "1]"],
      "/mislabelled.json": [200, "text/html", CLEAN],
      "/noschema.json": [200, "application/json", '{"a":1}'],
    }[req.url];
    if (req.url === "/slow.json") return; // never answers
    if (!route) { res.writeHead(404); return res.end(); }
    res.writeHead(route[0], { "content-type": route[1] });
    res.end(route[2]);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const ok = await validateSheetUrl(`${base}/clean.json`, {}, local);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.kind, "report");
    assert.equal(ok.body.sheet_url, `${base}/clean.json`);
    assert.equal(ok.body.report.summary.errors, 0);

    const layer1 = await validateSheetUrl(`${base}/broken.json`, {}, local);
    assert.equal(layer1.body.kind, "layer1");
    assert.ok(layer1.body.schemaErrors.length > 0);

    const gone = await validateSheetUrl(`${base}/gone.json`, {}, local);
    assert.deepEqual(gone.body, { kind: "no-sheet", detail: "HTTP 404", sheet_url: `${base}/gone.json` });

    // Not a sheet by its body: the page path is tried (headers, head) before any verdict, and nothing is echoed.
    const plain = await validateSheetUrl(`${base}/plain.txt`, {}, local);
    assert.equal(plain.body.kind, "page-check");
    assert.equal(plain.body.conformance, null);
    assert.equal(plain.body.discovery.find((l) => l.check === "Content-Type matches the body"), undefined, "text/plain never claimed a sheet");
    assert.ok(!JSON.stringify(plain.body).includes("hello"), "fetched content must never be echoed");

    // The body decides: a sheet labelled text/html is a sheet.
    const mislabelled = await validateSheetUrl(`${base}/mislabelled.json`, {}, local);
    assert.equal(mislabelled.body.kind, "report");

    // JSON without $schema is not a sheet: the page path runs and the label finding names what the body is.
    const noSchema = await validateSheetUrl(`${base}/noschema.json`, {}, local);
    assert.equal(noSchema.body.kind, "page-check");
    assert.equal(noSchema.body.discovery[0].check, "Content-Type matches the body");
    assert.equal(noSchema.body.discovery[0].status, "warning");
    assert.equal(noSchema.body.discovery[0].detail, `Response at ${base}/noschema.json is labelled application/json but the body is JSON without $schema (begins with \`{"a":1}\`).`);
    assert.equal(noSchema.body.conformance, null);

    const big = await validateSheetUrl(`${base}/big.json`, {}, local);
    assert.equal(big.body.kind, "no-sheet");
    assert.match(big.body.detail, /larger than/);

    const slow = await validateSheetUrl(`${base}/slow.json`, {}, { ...local, fetchTimeoutMs: 300 });
    assert.equal(slow.body.kind, "fetch-error");
    assert.match(slow.body.detail, /within 300 ms/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test("a page URL is asked for HTML first: a storefront that negotiates on Accept answers with the page, and its head link is read", async () => {
  // Shopify answers a product page URL with the product's JSON when the
  // client prefers application/json, and with the page otherwise.
  const quality = (accept, type) => {
    const entry = (accept ?? "").split(",").map((p) => p.trim()).find((p) => p.startsWith(type));
    if (entry === undefined) return 0;
    const q = /;\s*q=([\d.]+)/.exec(entry);
    return q ? Number(q[1]) : 1;
  };
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url, accept: req.headers.accept });
    if (req.url === "/products/bag") {
      if (quality(req.headers.accept, "application/json") > quality(req.headers.accept, "text/html")) {
        res.writeHead(200, { "content-type": "application/json" });
        return res.end('{"product":{"id":1,"title":"Bag"}}');
      }
      res.writeHead(200, { "content-type": "text/html" });
      return res.end('<!doctype html><html><head><title>Bag</title><link rel="alternate" type="application/pagefront+json" href="/sheets/bag.json"></head><body>Bag</body></html>');
    }
    if (req.url === "/sheets/bag.json") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(CLEAN);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const body = (await validateSheetUrl(`${base}/products/bag`, {}, local)).body;
    assert.equal(body.kind, "page-check");
    assert.equal(body.discovery.find((l) => l.check === "Content-Type matches the body"), undefined, "the page came back as HTML");
    assert.equal(body.discovery.find((l) => l.check === "<link> element in the page head declares the sheet").status, "pass");
    assert.equal(body.hop.find((l) => l.check === "Sheet URL fetches").status, "pass");
    assert.equal(body.conformance.kind, "report");
    const page = requests.find((r) => r.url === "/products/bag");
    assert.match(page.accept, /^text\/html/, "the page is asked for as HTML first");
    const sheet = requests.find((r) => r.url === "/sheets/bag.json");
    assert.match(sheet.accept, /^application\/pagefront\+json/, "the sheet is still asked for as a sheet");
  } finally {
    server.close();
  }
});
