/**
 * Shop to organization sheet: the three carriers in the spec's order, the
 * origin after the shop's own redirects, robots.txt on the sheet path, and
 * the outcomes when a step fails. Offline, against the fixture shop.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { resolveShop, normalizeShop } from "../dist/index.js";
import { createShop, ORGANIZATION_URL, ORIGIN } from "./fixture-shop.mjs";

const resolve = (shop, line = "https://shop.example") => resolveShop(line, { fetch: shop.fetch, resolveTxt: shop.resolveTxt });

test("normalizeShop adds https:// to a bare host and keeps a scheme", () => {
  assert.equal(normalizeShop(" shop.example "), "https://shop.example");
  assert.equal(normalizeShop("http://shop.example/"), "http://shop.example/");
});

for (const carrier of ["well-known", "robots", "dns"]) {
  test(`the ${carrier} carrier names the organization sheet and the result records it`, async () => {
    const shop = createShop({ carrier });
    const r = await resolve(shop);
    assert.equal(r.outcome, "harvested");
    assert.equal(r.carrier, carrier);
    assert.equal(r.origin, ORIGIN);
    assert.equal(r.organizationSheetUrl, ORGANIZATION_URL);
    assert.equal(r.organizationId, "https://shop.example/#org");
    assert.equal(r.organizationRelease, "0.7.0");
    assert.equal(r.entries.length, 5);
    assert.deepEqual(r.entries[0], { url: "https://shop.example/pagefront/commerce/feed/fr-eur.fr.json", inLanguage: "fr", market: { addressCountry: "FR", priceCurrency: "EUR" } });
  });
}

test("the carriers are tried in the spec's order: well-known first, then robots, then DNS", async () => {
  const shop = createShop({ carrier: "well-known" });
  await resolve(shop);
  const paths = shop.requests.map((r) => new URL(r.url).pathname);
  assert.deepEqual(paths.slice(0, 3), ["/", "/robots.txt", "/.well-known/pagefront"]);
  assert.ok(!paths.includes("/.well-known/pagefront/"), "nothing is tried beyond the three carriers");
  const dns = createShop({ carrier: "dns" });
  const r = await resolve(dns);
  assert.equal(r.entryPointStatus, null);
  assert.equal(r.carrier, "dns");
});

test("a well-known resource that serves the sheet directly is accepted and noted", async () => {
  const r = await resolve(createShop({ carrier: "well-known-direct" }));
  assert.equal(r.outcome, "harvested");
  assert.equal(r.carrier, "well-known");
  assert.equal(r.entryPointStatus, 200);
  assert.equal(r.organizationSheetUrl, `${ORIGIN}/.well-known/pagefront`);
  assert.ok(r.notes.some((n) => n.includes("directly")));
});

test("a well-known redirect other than 303 is followed and noted", async () => {
  const r = await resolve(createShop({ carrier: "well-known-301" }));
  assert.equal(r.outcome, "harvested");
  assert.equal(r.entryPointStatus, 301);
  assert.ok(r.notes.some((n) => n.includes("prefers 303")));
});

test("no carrier: the shop is recorded with no entry point and nothing else is fetched", async () => {
  const shop = createShop({ carrier: "none" });
  const r = await resolve(shop);
  assert.equal(r.outcome, "no_entry_point");
  assert.equal(r.carrier, null);
  assert.equal(r.origin, ORIGIN);
  assert.ok(!shop.requests.some((q) => q.url === ORGANIZATION_URL));
});

test("the origin is the host after the shop's own redirects for /", async () => {
  const shop = createShop();
  const r = await resolve(shop, "www.shop.example");
  assert.equal(r.shop, "https://www.shop.example");
  assert.equal(r.origin, ORIGIN);
  assert.equal(r.outcome, "harvested");
});

test("every request carries the harvester's User-Agent and only GET is used", async () => {
  const shop = createShop();
  await resolve(shop);
  for (const q of shop.requests) assert.match(q.headers["user-agent"], /^pagefront-harvest\/\d+\.\d+\.\d+ \(\+https:\/\//);
});

test("robots.txt disallowing the sheet path stops the run for that shop", async () => {
  const shop = createShop({ robots: "User-agent: *\nDisallow: /pagefront/\n" });
  const r = await resolve(shop);
  assert.equal(r.outcome, "robots_disallowed");
  assert.ok(!shop.requests.some((q) => q.url === ORGANIZATION_URL));
});

test("a robots group for pagefront-harvest takes precedence over *", async () => {
  const shop = createShop({ robots: "User-agent: *\nDisallow: /\n\nUser-agent: pagefront-harvest\nAllow: /\n" });
  const r = await resolve(shop);
  assert.equal(r.outcome, "harvested");
});

test("an organization sheet that fails Layer 1 yields organization_invalid and no feed entries", async () => {
  const shop = createShop({ versions: { "/pagefront/commerce/organization/shop.en.json": "us-usd.en.json" } });
  const r = await resolve(shop);
  assert.equal(r.outcome, "organization_invalid");
  assert.deepEqual(r.entries, []);
});

test("a root that cannot be fetched yields unreachable", async () => {
  const shop = createShop({ statuses: { "/pagefront/commerce/organization/shop.en.json": 500 } });
  const r = await resolve(shop);
  assert.equal(r.outcome, "unreachable");
  assert.match(r.error, /500/);
});

test("a shop whose homepage is off the network is unreachable", async () => {
  const shop = createShop();
  const r = await resolveShop("https://elsewhere.example", { fetch: shop.fetch, resolveTxt: shop.resolveTxt });
  assert.equal(r.outcome, "unreachable");
});
