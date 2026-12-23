/**
 * The vocabulary's term documents (src/lib/vocabulary-terms.mjs): every
 * term of context-terms.json has one, kinds and parents follow the source,
 * anchors are the page's ids (github-slugger over every heading in order,
 * so a type and a property of one name differ by `-1`), definitions come
 * from vocabulary.md with the markdown marks gone, and the namespace
 * document lists every term once at the current release.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import GithubSlugger from "github-slugger";
import {
  NAMESPACE, PAGE_URL, collectTerms, termDocuments, termAssets, vocabularyDocument, headingAnchors, plainText, render,
} from "../src/lib/vocabulary-terms.mjs";
import { assetPathOf } from "../worker/vocabulary.ts";
import { CURRENT_RELEASE } from "../src/lib/releases.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const source = JSON.parse(readFileSync(join(here, "..", "..", "commerce", "spec", "context-terms.json"), "utf8"));
const markdown = readFileSync(join(here, "..", "..", "commerce", "spec", "vocabulary.md"), "utf8");

test("every type, property and member of context-terms.json is a term with a document", () => {
  const terms = collectTerms();
  const docs = termDocuments();
  for (const name of Object.keys(source.types)) {
    assert.equal(terms.get(name)?.kind, "class", name);
    assert.equal(docs.get(name)["@type"], "rdfs:Class", name);
  }
  for (const name of Object.keys(source.properties)) {
    assert.equal(terms.get(name)?.kind, "property", name);
    assert.equal(docs.get(name)["@type"], "rdf:Property", name);
  }
  const members = new Set();
  const values = new Set();
  const walk = (defs) => {
    for (const [name, def] of Object.entries(defs ?? {})) {
      members.add(name);
      for (const value of def.enumeration?.values ?? []) values.add(value);
      walk(def.members);
    }
  };
  for (const def of Object.values(source.types)) walk(def.members);
  for (const def of Object.values(source.properties)) walk(def.members);
  for (const name of members) assert.ok(docs.has(name), `member ${name} has no document`);
  assert.equal(docs.size, new Set([...Object.keys(source.types), ...Object.keys(source.properties), ...members, ...values]).size);
});

test("the asset of every term is where the Worker looks for it, and no two assets fold together on a case-insensitive file system", () => {
  const assets = termAssets();
  for (const { kind, term } of assets) assert.equal(assetPathOf(term), `/pagefront/vocabulary/${kind}/${term}.jsonld`, term);
  const folded = assets.map((a) => `${a.kind}/${a.term}`.toLowerCase());
  assert.equal(new Set(folded).size, folded.length);
});

test("each document names its IRI, its definition source and its page entry", () => {
  for (const [name, doc] of termDocuments()) {
    assert.equal(doc["@id"], `${NAMESPACE}${name}`);
    assert.equal(doc["rdfs:label"], name);
    assert.equal(doc["rdfs:isDefinedBy"], NAMESPACE);
    const entry = doc["@type"] === "rdfs:Resource" ? /#(experience|engagement)-levels$/ : /#pagefront[^/]*$/;
    assert.ok(doc["rdfs:seeAlso"].startsWith(PAGE_URL) && entry.test(doc["rdfs:seeAlso"]), `${name}: ${doc["rdfs:seeAlso"]}`);
    assert.equal(doc["@context"].pagefront, NAMESPACE);
  }
});

test("anchors are the page's heading ids: slugged in document order, a type and its property distinct", () => {
  const anchors = headingAnchors(markdown);
  const slugger = new GithubSlugger();
  const expected = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) inFence = !inFence;
    if (inFence) continue;
    const m = /^#{1,6} (.+?)\s*$/.exec(line);
    if (m) expected.push(slugger.slug(m[1].replace(/[`*]/g, "")));
  }
  assert.deepEqual(anchors.map((a) => a.slug), expected);
  const docs = termDocuments();
  assert.equal(docs.get("Gemstone")["rdfs:seeAlso"], `${PAGE_URL}#pagefrontgemstone`);
  assert.equal(docs.get("gemstone")["rdfs:seeAlso"], `${PAGE_URL}#pagefrontgemstone-1`);
  // A member described inside its parent's entry points at the parent; a nested member at the nearest headed ancestor.
  assert.equal(docs.get("colorGrade")["rdfs:seeAlso"], `${PAGE_URL}#pagefrontgemstone`);
  assert.equal(docs.get("when")["rdfs:seeAlso"], `${PAGE_URL}#pagefrontconfiguratorpricing`);
});

test("parents and ranges follow the source; a member held by two objects lists both", () => {
  const docs = termDocuments();
  assert.deepEqual(docs.get("note")["schema:domainIncludes"], ["pagefront:ConfiguratorDimension", "pagefront:absent"]);
  assert.deepEqual(docs.get("role")["schema:domainIncludes"], ["pagefront:Document", "pagefront:LegalEntity"]);
  assert.equal(docs.get("gemstone")["schema:rangeIncludes"], "pagefront:Gemstone");
  assert.equal(docs.get("Gemstone")["schema:domainIncludes"], undefined);
  assert.deepEqual(docs.get("feature")["schema:domainIncludes"], ["pagefront:FeatureGroup"]);
});

test("definitions are the first paragraph under the term's heading, markdown marks removed", () => {
  const docs = termDocuments();
  const headed = markdown.match(/^### pagefront:(\S+)/gm).map((h) => h.slice("### pagefront:".length));
  for (const name of headed) {
    const comment = docs.get(name)?.["rdfs:comment"];
    assert.ok(comment && comment.length > 0, `${name} has no definition`);
    assert.ok(!/[`*]|\]\(/.test(comment), `${name}: markdown left in "${comment}"`);
  }
  assert.equal(docs.get("gemstone")["rdfs:comment"], "Used on Product to express typed gemstone grading. Value is a pagefront:Gemstone.");
  assert.equal(docs.get("colorGrade")["rdfs:comment"], undefined, "a member without a heading carries no text");
  assert.equal(plainText("A [link](https://x.example) and `code` and **bold** *em*."), "A link and code and bold em.");
});

test("the namespace document lists the vocabulary and every term once, at the current release", () => {
  const doc = vocabularyDocument();
  const [vocab, ...terms] = doc["@graph"];
  assert.equal(vocab["@id"], NAMESPACE);
  assert.equal(vocab["@type"], "owl:Ontology");
  assert.equal(vocab["schema:version"], CURRENT_RELEASE);
  assert.equal(vocab["rdfs:seeAlso"], PAGE_URL);
  const ids = terms.map((t) => t["@id"]);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, termDocuments().size);
  assert.deepEqual(ids, [...ids].sort((a, b) => a.localeCompare(b)));
  assert.ok(render(doc).endsWith("}\n"));
});

test("a value of a published enumeration has a document: its line in the list, anchored at the enumeration", () => {
  const docs = termDocuments();
  assert.deepEqual(docs.get("beginner"), {
    "@context": docs.get("beginner")["@context"],
    "@id": `${NAMESPACE}beginner`,
    "@type": "rdfs:Resource",
    "rdfs:label": "beginner",
    "rdfs:comment": "no prior skill assumed.",
    "rdfs:isDefinedBy": NAMESPACE,
    "rdfs:seeAlso": `${PAGE_URL}#experience-levels`,
  });
  for (const value of ["intermediate", "advanced", "casual", "enthusiast", "professional"]) {
    assert.ok(docs.get(value)["rdfs:comment"].length > 0, value);
  }
  assert.equal(docs.get("professional")["rdfs:seeAlso"], `${PAGE_URL}#engagement-levels`);
});
