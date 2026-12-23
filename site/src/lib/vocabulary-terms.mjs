/**
 * The pagefront vocabulary's term documents: one JSON-LD description per
 * term IRI under https://themachineweb.org/pagefront/vocabulary/, and one
 * document for the namespace itself. Served as static assets
 * (/pagefront/vocabulary/types/<Type>.jsonld,
 * /pagefront/vocabulary/properties/<property>.jsonld,
 * /pagefront/vocabulary/terms.jsonld; two folders because a type and a
 * property may share a name up to case, which a case-insensitive file
 * system folds into one file) and, through the Worker
 * (worker/vocabulary.ts), at the term IRIs under
 * content negotiation: JSON-LD to a client asking for it, a redirect to the
 * term's entry on the vocabulary page otherwise.
 *
 * Two sources, both in the repository: commerce/spec/context-terms.json,
 * the source of the served context (one definition per type and per
 * property, with the members of each pagefront object), gives the set of
 * terms, their kind and what holds what; commerce/spec/vocabulary.md gives
 * each term's definition text (the first paragraph under its
 * `### pagefront:<term>` heading) and the anchor of that entry on the
 * published page. A member naming an enumeration gives one more term per value,
 * described by the value's line in the enumeration's list and anchored at the
 * enumeration's heading. The anchors are computed with the slugger the page uses
 * (github-slugger, every heading in document order, so a type and a
 * property of one name get distinct ids, `pagefrontgemstone` and
 * `pagefrontgemstone-1`).
 *
 * Plain .mjs so the tests import it under Node. The markdown is read from
 * the site folder, where the build runs, as the content loaders resolve the
 * repository's documents (`base: '..'`).
 */
import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import source from '../../../commerce/spec/context-terms.json' with { type: 'json' };
import { CURRENT_RELEASE } from './releases.mjs';

export const NAMESPACE = source.namespace;
export const CONTEXT_URL = source.contextUrl;
export const SITE = 'https://themachineweb.org';
export const PAGE_URL = `${SITE}/pagefront/spec/commerce/vocabulary`;
/** The namespace document's asset name. */
export const INDEX_ASSET = 'terms';
/** The folder a term's document is served from, by its kind; worker/vocabulary.ts derives the same from the name's case. */
export const folderOf = (term) => (term.kind === 'class' ? 'types' : 'properties');

/** The @context every document shares. */
export const DOCUMENT_CONTEXT = {
  rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
  owl: 'http://www.w3.org/2002/07/owl#',
  schema: 'https://schema.org/',
  pagefront: NAMESPACE,
  'rdfs:isDefinedBy': { '@type': '@id' },
  'rdfs:seeAlso': { '@type': '@id' },
  'schema:domainIncludes': { '@type': '@id' },
  'schema:rangeIncludes': { '@type': '@id' },
};

/**
 * Every heading of vocabulary.md with the id the published page gives it,
 * in document order; fenced code is skipped, markdown marks removed, as
 * the design-notes plugin does for the notes.
 */
export function headingAnchors(markdown) {
  const slugger = new GithubSlugger();
  const anchors = [];
  let inFence = false;
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const m = /^(#{1,6}) (.+?)\s*$/.exec(line);
    if (!m) continue;
    const text = m[2].replace(/[`*]/g, '');
    anchors.push({ level: m[1].length, text, slug: slugger.slug(text) });
  }
  return anchors;
}

/** The first paragraph under a heading, as plain text; null when the heading is missing. */
function firstParagraphAfter(markdown, heading) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return null;
  let i = start + 1;
  while (i < lines.length && lines[i].trim() === '') i++;
  const paragraph = [];
  while (i < lines.length && lines[i].trim() !== '' && !/^#{1,6} /.test(lines[i])) paragraph.push(lines[i].trim()), i++;
  return plainText(paragraph.join(' '));
}

/** Markdown inline marks removed: code spans keep their text, links keep their text, emphasis marks go. */
export function plainText(markdown) {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The terms of the vocabulary from context-terms.json: a Map from term
 * name to { kind: 'class' | 'property', parents: [{ kind, name }], range, hasEntry }.
 * A type is a class; a property, a topLevel member and any member is a
 * property; a member's parents are the types and properties whose objects
 * hold it; `range` is the type a property's value has, where the source says.
 * A value of an enumeration (`kind: 'value'`) carries the enumeration's heading;
 * its parent is the property that takes it.
 */
export function collectTerms() {
  const terms = new Map();
  const get = (name, kind) => {
    if (!terms.has(name)) terms.set(name, { name, kind, parents: [], range: null });
    const t = terms.get(name);
    if (kind === 'class') t.kind = 'class';
    return t;
  };
  const walkMembers = (members, parent, seen) => {
    for (const [name, def] of Object.entries(members ?? {})) {
      const t = get(name, 'property');
      if (!t.parents.some((p) => p.kind === parent.kind && p.name === parent.name)) t.parents.push(parent);
      if (def.type !== undefined) t.range = def.type;
      for (const value of def.enumeration?.values ?? []) {
        if (terms.has(value)) throw new Error(`context-terms.json: ${value} is both an enumeration value and another term`);
        Object.assign(get(value, 'value'), { heading: def.enumeration.heading, parents: [{ kind: 'property', name }] });
      }
      if (def.members !== undefined && !seen.includes(`${parent.kind}:${parent.name}/${name}`)) {
        walkMembers(def.members, { kind: 'property', name }, [...seen, `${parent.kind}:${parent.name}/${name}`]);
      }
    }
  };
  for (const [name, def] of Object.entries(source.types)) {
    get(name, 'class');
    walkMembers(def.members, { kind: 'class', name }, []);
  }
  for (const [name, def] of Object.entries(source.properties)) {
    const t = get(name, 'property');
    if (def.type !== undefined) t.range = def.type;
    walkMembers(def.members, { kind: 'property', name }, []);
  }
  for (const t of terms.values()) {
    if ((t.kind === 'class') !== /^[A-Z]/.test(t.name)) {
      throw new Error(`context-terms.json: ${t.name} breaks the case convention the term assets rely on (types UpperCamelCase, properties lowerCamelCase)`);
    }
  }
  return terms;
}

function readVocabulary() {
  return fs.readFileSync(path.resolve(process.cwd(), '..', 'commerce/spec/vocabulary.md'), 'utf8');
}

/**
 * The anchor of a term's entry on the page: its own `### pagefront:<term>`
 * heading, or, for a member described inside its parent's entry, the
 * nearest ancestor with a heading.
 */
export function anchorFor(term, terms, anchors, seen = []) {
  if (term.kind === 'value') {
    const list = anchors.find((a) => a.level === 3 && a.text === term.heading);
    if (!list) throw new Error(`vocabulary.md has no "### ${term.heading}" enumeration`);
    return list.slug;
  }
  const own = anchors.find((a) => a.level === 3 && a.text === `pagefront:${term.name}`);
  if (own) return own.slug;
  for (const parent of term.parents) {
    if (seen.includes(parent.name)) continue;
    const p = terms.get(parent.name);
    if (p) return anchorFor(p, terms, anchors, [...seen, term.name]);
  }
  throw new Error(`vocabulary.md has no "### pagefront:${term.name}" entry, and no ancestor of the term has one`);
}

/** The JSON-LD node of an enumeration value: its definition is its line in the list under the enumeration's heading. */
function valueNode(term, terms, markdown, anchors) {
  const section = markdown.split(`\n### ${term.heading}\n`)[1]?.split(/\n#{2,3} /)[0] ?? '';
  const line = section.split('\n').find((l) => l.startsWith(`- \`${term.name}\`: `));
  if (!line) throw new Error(`vocabulary.md, "${term.heading}": no entry for ${term.name}`);
  return {
    '@id': `${NAMESPACE}${term.name}`,
    '@type': 'rdfs:Resource',
    'rdfs:label': term.name,
    'rdfs:comment': plainText(line.slice(line.indexOf(': ') + 2)),
    'rdfs:isDefinedBy': NAMESPACE,
    'rdfs:seeAlso': `${PAGE_URL}#${anchorFor(term, terms, anchors)}`,
  };
}

/** The JSON-LD node of one term, without its @context. */
function termNode(term, terms, markdown, anchors) {
  if (term.kind === 'value') return valueNode(term, terms, markdown, anchors);
  const heading = `### pagefront:${term.name}`;
  const own = anchors.find((a) => a.level === 3 && a.text === `pagefront:${term.name}`);
  const node = {
    '@id': `${NAMESPACE}${term.name}`,
    '@type': term.kind === 'class' ? 'rdfs:Class' : 'rdf:Property',
    'rdfs:label': term.name,
  };
  if (own) {
    const comment = firstParagraphAfter(markdown, heading);
    if (comment) node['rdfs:comment'] = comment;
  }
  node['rdfs:isDefinedBy'] = NAMESPACE;
  node['rdfs:seeAlso'] = `${PAGE_URL}#${anchorFor(term, terms, anchors)}`;
  if (term.parents.length > 0) node['schema:domainIncludes'] = term.parents.map((p) => `pagefront:${p.name}`);
  if (term.range) node['schema:rangeIncludes'] = `pagefront:${term.range}`;
  return node;
}

/** Every term document, keyed by term name, each a complete JSON-LD document. */
export function termDocuments() {
  const markdown = readVocabulary();
  const anchors = headingAnchors(markdown);
  const terms = collectTerms();
  const docs = new Map();
  for (const term of terms.values()) {
    docs.set(term.name, { '@context': DOCUMENT_CONTEXT, ...termNode(term, terms, markdown, anchors) });
  }
  return docs;
}

/** The static paths of the term documents: { kind, term, body }. */
export function termAssets() {
  const terms = collectTerms();
  return [...termDocuments()].map(([name, doc]) => ({ kind: folderOf(terms.get(name)), term: name, body: render(doc) }));
}

/** The namespace document: the vocabulary node and every term node in one graph. */
export function vocabularyDocument() {
  const markdown = readVocabulary();
  const anchors = headingAnchors(markdown);
  const graph = [
    {
      '@id': NAMESPACE,
      '@type': 'owl:Ontology',
      'rdfs:label': 'Pagefront Vocabulary',
      'rdfs:comment': `The terms Pagefront adds on top of Schema.org for commerce. Each term IRI answers its own description; the context document is ${CONTEXT_URL}.`,
      'schema:version': CURRENT_RELEASE,
      'rdfs:seeAlso': PAGE_URL,
    },
  ];
  const terms = collectTerms();
  for (const term of [...terms.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    graph.push(termNode(term, terms, markdown, anchors));
  }
  return { '@context': DOCUMENT_CONTEXT, '@graph': graph };
}

/** A document as served: pretty-printed, trailing newline. */
export const render = (doc) => `${JSON.stringify(doc, null, 2)}\n`;
