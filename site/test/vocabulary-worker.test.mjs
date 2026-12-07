/**
 * The term IRIs' handler (worker/vocabulary.ts): which paths it takes,
 * content negotiation, the redirect to the page entry carried by the
 * document, the 404 for an unknown term, and the headers every answer sets.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { handleVocabulary, termOf, wantsJsonLd, assetPathOf } from "../worker/vocabulary.ts";

const PAGE = "https://themachineweb.org/pagefront/spec/commerce/vocabulary";
const docs = {
  "/pagefront/vocabulary/properties/gemstone.jsonld": { "@id": "https://themachineweb.org/pagefront/vocabulary/gemstone", "rdfs:seeAlso": `${PAGE}#pagefrontgemstone-1` },
  "/pagefront/vocabulary/terms.jsonld": { "@graph": [] },
};
const assets = {
  fetch: async (input) => {
    const path = new URL(input instanceof Request ? input.url : input).pathname;
    return path in docs
      ? new Response(JSON.stringify(docs[path]), { status: 200, headers: { "content-type": "application/octet-stream" } })
      : new Response("not found", { status: 404 });
  },
};
const env = { ASSETS: assets };
const call = (path, init) => handleVocabulary(new Request(`https://themachineweb.org${path}`, init), env);

test("paths: the namespace, with or without its slash, and one plain segment; dots and other paths fall through", () => {
  assert.equal(termOf("/pagefront/vocabulary"), "");
  assert.equal(termOf("/pagefront/vocabulary/"), "");
  assert.equal(termOf("/pagefront/vocabulary/gemstone"), "gemstone");
  assert.equal(termOf("/pagefront/vocabulary/Gemstone"), "Gemstone");
  assert.equal(termOf("/pagefront/vocabulary/context.jsonld"), null);
  assert.equal(termOf("/pagefront/vocabulary/gemstone.jsonld"), null);
  assert.equal(termOf("/pagefront/vocabulary/a/b"), null);
  assert.equal(termOf("/pagefront/vocabularyx"), null);
  assert.equal(termOf("/pagefront/commerce/validate.json"), null);
  assert.equal(assetPathOf("Gemstone"), "/pagefront/vocabulary/types/Gemstone.jsonld");
  assert.equal(assetPathOf("gemstone"), "/pagefront/vocabulary/properties/gemstone.jsonld");
  assert.equal(assetPathOf(""), "/pagefront/vocabulary/terms.jsonld");
  assert.equal(call("/pagefront/vocabulary/context.jsonld"), null);
  assert.equal(call("/pagefront"), null);
});

test("Accept: JSON-LD when it names application/ld+json or application/json; a bare */* or a browser does not", () => {
  assert.equal(wantsJsonLd("application/ld+json"), true);
  assert.equal(wantsJsonLd("application/json"), true);
  assert.equal(wantsJsonLd("text/html, application/ld+json;q=0.9"), true);
  assert.equal(wantsJsonLd("application/ld+json; profile=\"http://www.w3.org/ns/json-ld#expanded\""), true);
  assert.equal(wantsJsonLd("*/*"), false);
  assert.equal(wantsJsonLd("text/html,application/xhtml+xml,*/*;q=0.8"), false);
  assert.equal(wantsJsonLd(null), false);
});

test("a term IRI answers its document to a JSON-LD client, with the media type, CORS and Vary", async () => {
  const res = await call("/pagefront/vocabulary/gemstone", { headers: { accept: "application/ld+json" } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/ld+json; charset=utf-8");
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  assert.equal(res.headers.get("vary"), "Accept");
  assert.equal(res.headers.get("content-location"), "/pagefront/vocabulary/properties/gemstone.jsonld");
  assert.equal((await res.json())["@id"], "https://themachineweb.org/pagefront/vocabulary/gemstone");
});

test("a term IRI redirects anyone else to the term's entry on the page, the anchor the document carries", async () => {
  const res = await call("/pagefront/vocabulary/gemstone");
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), `${PAGE}#pagefrontgemstone-1`);
  assert.equal(res.headers.get("vary"), "Accept");
  const browser = await call("/pagefront/vocabulary/gemstone", { headers: { accept: "text/html,*/*;q=0.8" } });
  assert.equal(browser.status, 302);
});

test("the namespace IRI answers the vocabulary document or redirects to the page", async () => {
  for (const path of ["/pagefront/vocabulary/", "/pagefront/vocabulary"]) {
    const json = await call(path, { headers: { accept: "application/json" } });
    assert.equal(json.status, 200);
    assert.equal(json.headers.get("content-location"), "/pagefront/vocabulary/terms.jsonld");
    assert.deepEqual(await json.json(), { "@graph": [] });
    const page = await call(path);
    assert.equal(page.status, 302);
    assert.equal(page.headers.get("location"), PAGE);
  }
});

test("an unknown term is 404 in both branches; OPTIONS is 204; other methods 405", async () => {
  for (const init of [{}, { headers: { accept: "application/ld+json" } }]) {
    const res = await call("/pagefront/vocabulary/noSuchTerm", init);
    assert.equal(res.status, 404);
    assert.equal((await res.json()).kind, "not-found");
    assert.equal(res.headers.get("vary"), "Accept");
  }
  assert.equal((await call("/pagefront/vocabulary/gemstone", { method: "OPTIONS" })).status, 204);
  assert.equal((await call("/pagefront/vocabulary/gemstone", { method: "POST" })).status, 405);
  const head = await call("/pagefront/vocabulary/gemstone", { method: "HEAD", headers: { accept: "application/ld+json" } });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});
