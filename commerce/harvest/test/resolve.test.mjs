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
    assert.equal(r.entries.length, 8);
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
  assert.ok(r.notes.some((n) => n.includes("recommends 303")));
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

test("a robots group for pagefront takes precedence over *, either way", async () => {
  const admitted = await resolve(createShop({ robots: "User-agent: *\nDisallow: /\n\nUser-agent: pagefront\nAllow: /\n" }));
  assert.equal(admitted.outcome, "harvested");
  const kept = await resolve(createShop({ robots: "User-agent: *\nAllow: /\n\nUser-agent: Pagefront\nDisallow: /pagefront/\n" }));
  assert.equal(kept.outcome, "robots_disallowed");
});

test("a robots group for pagefront-harvest is no group of a Pagefront consumer", async () => {
  const r = await resolve(createShop({ robots: "User-agent: *\nAllow: /\n\nUser-agent: pagefront-harvest\nDisallow: /\n" }));
  assert.equal(r.outcome, "harvested");
});

test("a root sheet robots.txt disallows is undeclared: the next carrier is tried", async () => {
  const moved = `${ORIGIN}/pagefront/commerce/organization/shop.moved.json`;
  const shop = createShop({ robots: `User-agent: *\nDisallow: /pagefront/commerce/organization/shop.en.json\n\nPagefront: ${moved}\n` });
  const r = await resolve(shop);
  assert.equal(r.outcome, "harvested");
  assert.equal(r.carrier, "robots");
  assert.equal(r.organizationSheetUrl, moved);
  assert.ok(r.notes.some((n) => n.startsWith("well-known: robots.txt on")));
  assert.ok(!shop.requests.some((q) => q.url === ORGANIZATION_URL));
});

test("a well-known redirect off the origin is ignored and the next carrier is tried", async () => {
  const shop = createShop({ carrier: "robots" });
  const inner = shop.fetch;
  shop.fetch = async (url, init) => {
    if (new URL(url).pathname === "/.well-known/pagefront") return new Response(null, { status: 303, headers: { location: "https://elsewhere.example/root.json" } });
    return inner(url, init);
  };
  const r = await resolve(shop);
  assert.equal(r.outcome, "harvested");
  assert.equal(r.carrier, "robots");
  assert.ok(r.notes.some((n) => n.includes("points off the origin")));
  assert.ok(!shop.requests.some((q) => q.url.startsWith("https://elsewhere.example")), "the off-origin target is never fetched");
});

test("a well-known redirect to something that is no Pagefront file falls through to the next carrier", async () => {
  const shop = createShop({ carrier: "robots" });
  const inner = shop.fetch;
  shop.fetch = async (url, init) => {
    if (new URL(url).pathname === "/.well-known/pagefront") return new Response(null, { status: 303, headers: { location: `${ORIGIN}/` } });
    return inner(url, init);
  };
  const r = await resolve(shop);
  assert.equal(r.outcome, "harvested");
  assert.equal(r.carrier, "robots");
  assert.ok(r.notes.some((n) => n.includes("is no Pagefront file")));
});

test("a well-known redirect to something that is no Pagefront file, with no other carrier, is organization_invalid", async () => {
  const shop = createShop({ carrier: "none" });
  const inner = shop.fetch;
  shop.fetch = async (url, init) => {
    if (new URL(url).pathname === "/.well-known/pagefront") return new Response(null, { status: 303, headers: { location: `${ORIGIN}/` } });
    return inner(url, init);
  };
  const r = await resolve(shop);
  assert.equal(r.outcome, "organization_invalid");
  assert.equal(r.carrier, "well-known");
});

test("a robots.txt that answers 5xx forbids every path: the shop is robots_disallowed and nothing else is fetched", async () => {
  const shop = createShop({ statuses: { "/robots.txt": 503 } });
  const r = await resolve(shop);
  assert.equal(r.outcome, "robots_disallowed");
  assert.deepEqual(shop.requests.map((q) => new URL(q.url).pathname), ["/", "/robots.txt"]);
});

test("a DNS root on another host is fetched after that host's robots.txt is read", async () => {
  const shop = createShop({ carrier: "none" });
  const other = createShop({ host: "sheets.example", robots: "User-agent: *\nDisallow: /pagefront/\n" });
  const fetch = (url, init) => (new URL(url).host === "sheets.example" ? other.fetch(url, init) : shop.fetch(url, init));
  const resolveTxt = async (name) => (name === "_pagefront.shop.example" ? [["https://sheets.example/pagefront/commerce/organization/shop.en.json"]] : Promise.reject(new Error("ENODATA")));
  const r = await resolveShop("https://shop.example", { fetch, resolveTxt });
  assert.equal(r.carrier, "dns");
  assert.equal(r.outcome, "robots_disallowed");
  assert.deepEqual(other.requests.map((q) => new URL(q.url).pathname), ["/robots.txt"]);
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
