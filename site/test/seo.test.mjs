/**
 * What search engines read from the built site: one H1 per page, the
 * Schema.org JSON-LD (src/lib/structured-data.mjs), the canonical Link
 * header of every markdown twin (public/_headers) and the sitemap's
 * <lastmod> (src/lib/sitemap-lastmod.mjs). The checks on the build are
 * skipped when the site is not built.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { breadcrumbs, crumbName, structuredData, SECTION_CRUMBS, ORIGIN } from "../src/lib/structured-data.mjs";
import { sourcesOf, hasFullHistory } from "../src/lib/sitemap-lastmod.mjs";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const REPO = fileURLToPath(new URL("../..", import.meta.url));
const DIST = join(SITE, "dist");
const built = existsSync(join(DIST, "sitemap-0.xml"));
const skip = !built && "run npm run build first";

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const pathOf = (file) => "/" + relative(DIST, file).split("\\").join("/").replace(/\.html$/, "").replace(/^index$/, "");
const isPage = (p) => existsSync(join(DIST, p === "/" ? "index.html" : `${p.slice(1)}.html`));

test("crumbName drops the site suffix of a title", () => {
  assert.equal(crumbName("Product sheet — Pagefront Spec"), "Product sheet");
  assert.equal(crumbName("Nitto Knitwear — Pagefront Case Study"), "Nitto Knitwear");
  assert.equal(crumbName("Check your sheets — Shopify — Pagefront"), "Check your sheets — Shopify");
});

test("a breadcrumb runs from the home page through the section pages above, the last crumb without item", () => {
  const trail = breadcrumbs("/pagefront/spec/commerce/product", "Product sheet — Pagefront Spec");
  assert.deepEqual(
    trail.itemListElement.map((c) => [c.position, c.name, c.item]),
    [
      [1, "The Machine Web", `${ORIGIN}/`],
      [2, "Pagefront", `${ORIGIN}/pagefront`],
      [3, "Specification", `${ORIGIN}/pagefront/spec`],
      [4, "Product sheet", undefined],
    ],
  );
  assert.equal(breadcrumbs("/manifesto", "x"), undefined);
  assert.equal(breadcrumbs("/pagefront", "x"), undefined);
});

test("every section crumb is a built page", { skip }, () => {
  for (const p of SECTION_CRUMBS.keys()) assert.ok(isPage(p), `${p} is a page`);
});

test("every built page has one H1, and its JSON-LD parses and links only built pages", { skip }, () => {
  for (const file of walk(DIST).filter((f) => f.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    const page = pathOf(file);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${page}: one H1`);
    const nodes = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    if (page === "/") assert.ok(nodes.some((n) => n["@type"] === "WebSite"), "home page carries WebSite");
    if (page.startsWith("/pagefront/")) {
      const trail = nodes.find((n) => n["@type"] === "BreadcrumbList");
      assert.ok(trail, `${page}: BreadcrumbList`);
      for (const c of trail.itemListElement.filter((c) => c.item)) {
        assert.ok(isPage(new URL(c.item).pathname), `${page}: crumb ${c.item} is a page`);
      }
    }
  }
});

/** The _headers rules as [pattern RegExp, header lines]; `*` is the splat. */
function headerRules() {
  const rules = [];
  for (const line of readFileSync(join(SITE, "public/_headers"), "utf8").split("\n")) {
    if (line.startsWith("/")) {
      const rx = new RegExp("^" + line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace("*", "(.*)") + "$");
      rules.push([rx, []]);
    } else if (/^\s+\S/.test(line) && rules.length) {
      rules.at(-1)[1].push(line.trim());
    }
  }
  return rules;
}

test("every markdown twin is served as UTF-8 markdown and names a built page as canonical", { skip }, () => {
  const rules = headerRules();
  const twins = walk(join(DIST, "pagefront")).filter((f) => f.endsWith(".md")).map(pathOf);
  assert.ok(twins.length > 20, `expected markdown twins, found ${twins.length}`);
  for (const twin of twins) {
    const headers = rules.flatMap(([rx, lines]) => {
      const m = rx.exec(twin);
      return m ? lines.map((l) => l.replace(":splat", m[1] ?? "")) : [];
    });
    assert.ok(headers.includes("Content-Type: text/markdown; charset=utf-8"), `${twin}: markdown Content-Type`);
    const links = headers.filter((h) => h.startsWith("Link:"));
    assert.equal(links.length, 1, `${twin}: one Link header`);
    const m = /^Link: <([^>]+)>; rel="canonical"$/.exec(links[0]);
    assert.ok(m, `${twin}: canonical Link`);
    assert.ok(m[1].startsWith(`${ORIGIN}/`) && isPage(new URL(m[1]).pathname), `${twin}: canonical ${m[1]} is a built page`);
  }
});

test("every sitemap page has sources that exist, and a lastmod with full history", { skip }, () => {
  const xml = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  const entries = [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)];
  assert.ok(entries.length > 30, `expected sitemap entries, found ${entries.length}`);
  for (const [, loc, lastmod] of entries) {
    const files = sourcesOf(new URL(loc).pathname);
    assert.ok(files, `${loc}: sources known to sitemap-lastmod.mjs`);
    for (const f of files) assert.ok(existsSync(join(REPO, f)), `${loc}: source ${f} exists`);
    if (hasFullHistory()) assert.ok(lastmod && !Number.isNaN(Date.parse(lastmod)), `${loc}: lastmod`);
  }
});

test("the explainer's title and description carry its terms, the description short enough for a result", { skip }, () => {
  const html = readFileSync(join(DIST, "agentic-commerce.html"), "utf8");
  assert.match(html, /<title>Agentic commerce: what it means for your shop — The Machine Web<\/title>/);
  const description = /<meta name="description" content="([^"]*)"/.exec(html)[1];
  assert.ok(description.length <= 155, `description ${description.length} characters`);
  assert.match(description, /agentic storefront/i);
});

test("the explainer carries an Article, like the manifesto", () => {
  const nodes = structuredData("https://themachineweb.org/agentic-commerce", "Agentic commerce: what it means for your shop — The Machine Web");
  const article = nodes.find((n) => n["@type"] === "Article");
  assert.equal(article.headline, "Agentic commerce: what it means for your shop");
  assert.equal(article.author.name, "Stephane Lee");
  assert.equal(nodes.some((n) => n["@type"] === "BreadcrumbList"), false, "a root page has no breadcrumb");
});

test("the home page leads with the explainer, the top menu puts it first, and llms.txt lists it", { skip }, () => {
  const home = readFileSync(join(DIST, "index.html"), "utf8");
  assert.match(home, /<nav[^>]*>\s*<a href="\/agentic-commerce"/, "first item of the top menu");
  assert.match(home, /<section class="lead"[^>]*>\s*<h2[^>]*><a href="\/agentic-commerce"[^>]*>Agentic commerce<\/a><\/h2>/, "the lead section");
  assert.ok(home.indexOf('<section class="lead"') < home.indexOf('<div class="doors"'), "the lead stands above the two doors");
  const manifesto = readFileSync(join(DIST, "manifesto.html"), "utf8");
  assert.match(manifesto, /<nav[^>]*>\s*<a href="\/agentic-commerce"/, "the same menu on the manifesto");
  const llms = readFileSync(join(DIST, "llms.txt"), "utf8");
  assert.match(llms, /\(https:\/\/themachineweb\.org\/agentic-commerce\)/);
});
