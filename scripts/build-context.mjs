#!/usr/bin/env node
/**
 * Generates the pagefront JSON-LD context from commerce/spec/context-terms.json,
 * one definition per type and per top-level property, and writes it twice:
 *
 *   - commerce/spec/context.jsonld, the document the site serves at
 *     https://themachineweb.org/pagefront/vocabulary/context.jsonld;
 *   - the ```json block under "## JSON-LD Context" in commerce/spec/vocabulary.md.
 *
 * The two are identical by construction, and commerce/lint's context.test.mjs
 * fails when either drifts from the source.
 *
 * What the context carries, so that a JSON-LD 1.1 processor expands every
 * pagefront-minted name into the vocabulary's namespace:
 *
 *   - "@version": 1.1, since scoped contexts and JSON literals are 1.1 features;
 *   - the `pagefront` prefix, so a sheet referencing this document needs no
 *     inline prefix;
 *   - one term per type alias (`Gemstone`), with a type-scoped context mapping
 *     the type's pagefront-minted members; and the same term under its compact
 *     IRI spelling (`pagefront:Gemstone`), which is what sheets write in
 *     `@type`: a scoped context attaches to the term definition a processor
 *     finds under the string as written, so both spellings carry it;
 *   - one term per top-level property (`gemstone`), with a property-scoped
 *     context mapping the members of the pagefront object it holds; and again
 *     the same under `pagefront:gemstone`, the key sheets write. The
 *     property-scoped context applies to the value whatever `@type` string the
 *     sheet used, which makes it the robust attachment; the type-scoped one
 *     covers a pagefront object reached through a Schema.org property.
 *
 * Inside a scoped context a member is a plain term (`"colorGrade": {"@id":
 * "pagefront:colorGrade"}`); an array member carries its container; a member
 * holding a pagefront object carries that type's scoped context in turn
 * (`productionLeadTime` under `MadeToOrderTerms` carries `Duration`'s); a
 * member holding a JSON map with free keys (a configuration, a measurement
 * row) is a JSON literal, so its keys are not read as terms; a member holding
 * a URL to follow is an IRI reference; a member whose values are identifiers
 * of a published enumeration (`experienceLevel`) is typed `@vocab` under a
 * scope whose default vocabulary is the namespace, so `beginner` expands to
 * the value's IRI. Schema.org-native members are not in
 * the source, so they stay unmapped and expand under Schema.org.
 *
 * Usage: node scripts/build-context.mjs            writes both files
 *        node scripts/build-context.mjs --check    exits 1 when either differs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SOURCE_PATH = join(root, "commerce/spec/context-terms.json");
export const CONTEXT_PATH = join(root, "commerce/spec/context.jsonld");
export const VOCABULARY_PATH = join(root, "commerce/spec/vocabulary.md");

/** The vocabulary's namespace, the default vocabulary of an enumerated member's scope; buildContext checks it against the source. */
const NAMESPACE = "https://themachineweb.org/pagefront/vocabulary/";

/** The scoped context of a set of members, each member a term definition. */
function scopedContext(members, types, seen) {
  const out = {};
  for (const [name, def] of Object.entries(members)) {
    out[name] = termDefinition(name, def, types, seen);
  }
  return out;
}

/** One term definition: the IRI, its container or value type, and its own scoped context where it holds pagefront objects. */
function termDefinition(name, def, types, seen) {
  const term = { "@id": `pagefront:${name}` };
  if (def.json) {
    term["@type"] = "@json";
    return term;
  }
  if (def.iri) term["@type"] = "@id";
  if (def.container) term["@container"] = def.container;
  if (def.enumeration) {
    term["@type"] = "@vocab";
    term["@context"] = { "@vocab": NAMESPACE };
    return term;
  }
  const members = membersOf(def, types, seen);
  if (members !== null) term["@context"] = members;
  return term;
}

/** The members a term's value carries: its named type's, or its own inline list; null when it holds no pagefront object. */
function membersOf(def, types, seen) {
  if (def.type !== undefined) {
    if (!(def.type in types)) throw new Error(`context-terms.json: unknown type ${def.type}`);
    if (seen.includes(def.type)) throw new Error(`context-terms.json: ${def.type} contains itself through ${seen.join(" > ")}`);
    return scopedContext(types[def.type].members, types, [...seen, def.type]);
  }
  if (def.members !== undefined) return scopedContext(def.members, types, seen);
  return null;
}

/** The whole context object (the value of "@context") built from the source. */
export function buildContext(source) {
  const { namespace, types, properties } = source;
  if (namespace !== NAMESPACE) throw new Error(`context-terms.json: namespace ${namespace} is not ${NAMESPACE}`);
  const context = { "@version": 1.1, pagefront: namespace };
  for (const typeName of Object.keys(types).sort()) {
    const scoped = scopedContext(types[typeName].members, types, [typeName]);
    const alias = { "@id": `pagefront:${typeName}` };
    if (Object.keys(scoped).length > 0) alias["@context"] = scoped;
    context[typeName] = alias;
    context[`pagefront:${typeName}`] = { ...alias };
  }
  // A type member flagged topLevel is also a term of its own, outside any scope.
  const topLevel = {};
  for (const type of Object.values(types)) {
    for (const [name, def] of Object.entries(type.members)) {
      if (def.topLevel) topLevel[name] = def;
    }
  }
  const allProperties = { ...properties, ...topLevel };
  for (const name of Object.keys(allProperties).sort()) {
    const def = allProperties[name];
    const term = termDefinition(name, { ...def, topLevel: undefined }, types, []);
    context[name] = term;
    context[`pagefront:${name}`] = { ...term };
  }
  return context;
}

/** The served document: the context under "@context", pretty-printed, with a trailing newline. */
export function renderContextDocument(context) {
  return `${JSON.stringify({ "@context": context }, null, 2)}\n`;
}

/** vocabulary.md with its context block replaced by `document`; throws when the block is not found. */
export function replaceVocabularyBlock(markdown, document) {
  const heading = markdown.indexOf("\n## JSON-LD Context");
  if (heading < 0) throw new Error("vocabulary.md: no '## JSON-LD Context' section");
  const open = markdown.indexOf("```json\n", heading);
  const close = markdown.indexOf("\n```", open + 8);
  if (open < 0 || close < 0) throw new Error("vocabulary.md: no ```json block under '## JSON-LD Context'");
  return `${markdown.slice(0, open + 8)}${document}${markdown.slice(close + 1)}`;
}

/** The context block as vocabulary.md prints it, parsed. */
export function vocabularyBlock(markdown) {
  const heading = markdown.indexOf("\n## JSON-LD Context");
  const open = markdown.indexOf("```json\n", heading);
  const close = markdown.indexOf("\n```", open + 8);
  return markdown.slice(open + 8, close + 1);
}

export function generate() {
  const source = JSON.parse(readFileSync(SOURCE_PATH, "utf8"));
  const document = renderContextDocument(buildContext(source));
  return { source, document };
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { document } = generate();
  const vocabulary = readFileSync(VOCABULARY_PATH, "utf8");
  const updated = replaceVocabularyBlock(vocabulary, document);
  if (process.argv.includes("--check")) {
    const drift = [];
    if (readFileSync(CONTEXT_PATH, "utf8") !== document) drift.push("commerce/spec/context.jsonld");
    if (vocabulary !== updated) drift.push("commerce/spec/vocabulary.md");
    if (drift.length > 0) {
      console.error(`build-context: out of date: ${drift.join(", ")}; run node scripts/build-context.mjs`);
      process.exit(1);
    }
    console.log("build-context: context.jsonld and vocabulary.md match the source");
  } else {
    writeFileSync(CONTEXT_PATH, document);
    writeFileSync(VOCABULARY_PATH, updated);
    console.log(`build-context: wrote commerce/spec/context.jsonld (${document.length} bytes) and the vocabulary.md block`);
  }
}
