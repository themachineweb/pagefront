/**
 * A small shop served from files, in process. `createShop` returns a
 * `fetch` the harvester takes in place of the global one, and a TXT
 * resolver, so the tests run offline and the outputs are byte-stable
 * (the origin is always https://shop.example). The shop answers:
 *
 *   https://www.shop.example/…                 301 to https://shop.example/…
 *   /                                          200, a page
 *   /robots.txt                                200; carries a Pagefront line in `robots` mode
 *   /.well-known/pagefront                     303 to the organization sheet in `well-known`
 *                                              mode, 200 with the sheet itself in
 *                                              `well-known-direct` mode, 301 in
 *                                              `well-known-301` mode, 404 otherwise
 *   /pagefront/commerce/organization/shop.en.json   the organization sheet
 *   /pagefront/commerce/feed/<name>            the feed files of test/shop/
 *
 * Every file answers with an ETag and honours If-None-Match with a 304.
 * `versions` swaps the file a path serves (`{ "/pagefront/commerce/feed/fr-eur.fr.json": "fr-eur.fr.v2.json" }`);
 * `statuses` forces a status on a path; `redirects` answers a path with a 302 to the
 * address given (`cdn.<host>` serves the same files, for a redirect off the listed host);
 * `robots` replaces robots.txt.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const shopDir = join(here, "shop");

export const ORIGIN = "https://shop.example";
export const ORGANIZATION_URL = `${ORIGIN}/pagefront/commerce/organization/shop.en.json`;
export const FEED_BASE = `${ORIGIN}/pagefront/commerce/feed`;

const FILES = {
  "/pagefront/commerce/organization/shop.moved.json": "organization.json",
  "/pagefront/commerce/organization/shop.en.json": "organization.json",
  "/pagefront/commerce/feed/fr-eur.fr.json": "fr-eur.fr.json",
  "/pagefront/commerce/feed/de-eur.de.json": "de-eur.de.json",
  "/pagefront/commerce/feed/gb-gbp.en.json": "gb-gbp.en.json",
  "/pagefront/commerce/feed/gb-gbp.en/a.json": "gb-gbp.en.a.json",
  "/pagefront/commerce/feed/gb-gbp.en/b.json": "gb-gbp.en.b.json",
  "/pagefront/commerce/feed/us-usd.en.json": "us-usd.en.json",
  "/pagefront/commerce/feed/ca-cad.en.json": "ca-cad.en.json",
  "/pagefront/commerce/feed/it-eur.it.json": "it-eur.it.json",
  "/pagefront/commerce/feed/es-eur.es.json": "es-eur.es.json",
  "/pagefront/commerce/feed/pt-eur.pt.json": "pt-eur.pt.json",
  "/pagefront/commerce/feed/fr-eur.fr.moved.json": "fr-eur.fr.json",
};

export function fileText(name) {
  return readFileSync(join(shopDir, name), "utf8");
}

const etagOf = (text) => `"${createHash("sha256").update(text).digest("hex").slice(0, 16)}"`;

export function createShop({ carrier = "well-known", versions = {}, statuses = {}, redirects = {}, robots, host = "shop.example" } = {}) {
  const origin = `https://${host}`;
  const organizationUrl = `${origin}/pagefront/commerce/organization/shop.en.json`;
  const requests = [];
  // A redirect and a 304 carry no body: the Response constructor refuses one on a null-body status.
  const respond = (status, body = "", headers = {}) => new Response(status === 304 || (status >= 300 && status < 400) ? null : body, { status, headers });
  const file = (path, headers) => {
    const name = versions[path] ?? FILES[path];
    if (name === undefined) return respond(404, "not found");
    const text = fileText(name);
    const etag = etagOf(text);
    if (headers["if-none-match"] === etag) return respond(304, "", { etag });
    return respond(200, text, { "content-type": "application/json", etag, "last-modified": "Thu, 01 Jan 2026 00:00:00 GMT" });
  };
  const robotsText = () =>
    robots ?? `${fileText("robots.txt")}${carrier === "robots" ? `Pagefront: ${organizationUrl}\n` : ""}`;

  const fetch = async (url, init) => {
    const headers = Object.fromEntries(Object.entries(init?.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    requests.push({ url, headers });
    const u = new URL(url);
    if (u.host === `www.${host}`) return respond(301, "", { location: `${origin}${u.pathname}${u.search}` });
    // `cdn.<host>` serves the same files: a redirect there is a Feed served off its listed host.
    if ((u.host !== host && u.host !== `cdn.${host}`) || u.protocol !== "https:") throw new Error(`fixture shop: no route to ${url}`);
    const path = u.pathname;
    if (path in statuses) return respond(statuses[path], "forced");
    if (u.host === host && path in redirects) return respond(302, "", { location: redirects[path] });
    if (path === "/") return respond(200, fileText("index.html"), { "content-type": "text/html" });
    if (path === "/robots.txt") return respond(200, robotsText(), { "content-type": "text/plain" });
    if (path === "/.well-known/pagefront") {
      if (carrier === "well-known") return respond(303, "", { location: organizationUrl });
      if (carrier === "well-known-301") return respond(301, "", { location: organizationUrl });
      if (carrier === "well-known-direct") return file("/pagefront/commerce/organization/shop.en.json", headers);
      return respond(404, "not found");
    }
    return file(path, headers);
  };

  const resolveTxt = async (name) => {
    if (carrier === "dns" && name === `_pagefront.${host}`) return [[organizationUrl]];
    const e = new Error(`queryTxt ENODATA ${name}`);
    e.code = "ENODATA";
    throw e;
  };

  return { fetch, resolveTxt, requests, origin, host };
}
