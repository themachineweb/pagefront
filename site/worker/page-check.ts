/**
 * The page check behind the Check endpoint: given a product page's
 * response, read the sheet declaration the page carries, fetch the
 * sheet it declares, and compare the two. Pure functions where
 * possible, so the parsers are unit-tested without a network.
 *
 * What is checked, and in what order, follows "Discovery" in
 * commerce/spec/product.md: the sheet link is selected by
 * rel="alternate" together with type="application/pagefront+json";
 * the Link response header is the primary carrier and the <link>
 * element in the page head the fallback; where both are present the
 * header is authoritative; the recommended served Content-Type is
 * application/json ("Serving" in core/spec/discovery.md), a sheet served
 * as application/pagefront+json is still a sheet, and a response is a
 * sheet by its body alone (JSON carrying $schema), whatever its
 * Content-Type says. Nothing here constructs a
 * sheet URL: every URL fetched is one the page declared.
 */
import { buildResult, canonicalHostOf, type Provenance, type RenderModel } from '../src/lib/validate-model.ts';

export const SHEET_MEDIA_TYPE = 'application/pagefront+json';
export const MAX_REDIRECTS = 3;

export type LineStatus = 'pass' | 'warning' | 'fail' | 'info';
export interface Line {
  check: string;
  status: LineStatus;
  detail?: string;
  /** What the publisher does about a failing line, where the check has one answer. */
  remediation?: string;
}

export interface LinkRef {
  href: string;
  params: Record<string, string>;
}

export interface PageCheck {
  kind: 'page-check';
  page_url: string;
  final_url: string;
  redirects: number;
  /** Present when the submitted URL was a bare origin: the entry-point carriers. */
  entry_point?: Line[];
  discovery: Line[];
  hop: Line[];
  coherence: Line[];
  /** The conformance result for the declared sheet; null when no sheet was reached. */
  conformance: RenderModel | null;
  sheet_url?: string;
  /** Who published the sheet; present when a sheet was reached and judged. */
  provenance?: Provenance;
}

const pass = (check: string, detail?: string): Line => ({ check, status: 'pass', detail });
const warning = (check: string, detail?: string): Line => ({ check, status: 'warning', detail });
const fail = (check: string, detail?: string): Line => ({ check, status: 'fail', detail });
const info = (check: string, detail?: string): Line => ({ check, status: 'info', detail });
/** A check that had nothing to look at: reported as information, never as a pass. */
const skip = info;

/**
 * Parse a Link header field value (RFC 8288). Several headers joined
 * by commas, or one header with several links, parse the same way;
 * commas inside <…> and inside quoted parameter values do not split.
 */
export function parseLinkHeader(value: string | null): LinkRef[] {
  if (!value) return [];
  const refs: LinkRef[] = [];
  let i = 0;
  const n = value.length;
  while (i < n) {
    while (i < n && (value[i] === ' ' || value[i] === ',' || value[i] === '\t')) i++;
    if (i >= n || value[i] !== '<') {
      // Not a link-value: skip to the next comma outside quotes.
      let quoted = false;
      while (i < n && (quoted || value[i] !== ',')) { if (value[i] === '"') quoted = !quoted; i++; }
      continue;
    }
    const close = value.indexOf('>', i);
    if (close < 0) break;
    const href = value.slice(i + 1, close).trim();
    i = close + 1;
    const params: Record<string, string> = {};
    while (i < n) {
      while (i < n && (value[i] === ' ' || value[i] === '\t')) i++;
      if (value[i] === ',') { i++; break; }
      if (value[i] !== ';') { i++; continue; }
      i++;
      while (i < n && (value[i] === ' ' || value[i] === '\t')) i++;
      let name = '';
      while (i < n && /[^=;,\s]/.test(value[i])) name += value[i++];
      while (i < n && (value[i] === ' ' || value[i] === '\t')) i++;
      let val = '';
      if (value[i] === '=') {
        i++;
        while (i < n && (value[i] === ' ' || value[i] === '\t')) i++;
        if (value[i] === '"') {
          i++;
          while (i < n && value[i] !== '"') { if (value[i] === '\\' && i + 1 < n) i++; val += value[i++]; }
          i++;
        } else {
          while (i < n && value[i] !== ';' && value[i] !== ',') val += value[i++];
          val = val.trim();
        }
      }
      const key = name.toLowerCase();
      // RFC 8288: the first occurrence of a parameter wins.
      if (key && !(key in params)) params[key] = val;
    }
    refs.push({ href, params });
  }
  return refs;
}

/**
 * The <link> elements in the page head, as LinkRefs. The caller hands
 * over the head (the endpoint stops reading the page there); anything
 * from </head> or <body> on is ignored in case it was handed more. A
 * regular expression is enough for void elements with quoted
 * attributes, which is what a template emits; this is a checker, not
 * a browser.
 */
export function parseHeadLinks(html: string): LinkRef[] {
  const headEnd = html.search(/<\/head\s*>|<body[\s>]/i);
  const head = headEnd < 0 ? html : html.slice(0, headEnd);
  const refs: LinkRef[] = [];
  for (const tag of head.matchAll(/<link\b([^>]*)>/gi)) {
    const params: Record<string, string> = {};
    for (const attr of tag[1].matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
      const key = attr[1].toLowerCase();
      if (!(key in params)) params[key] = (attr[2] ?? attr[3] ?? attr[4] ?? '').trim();
    }
    const href = params.href;
    if (href === undefined) continue;
    delete params.href;
    refs.push({ href, params });
  }
  return refs;
}

export interface BodyLinkRef extends LinkRef {
  /** The anchor's text content, tags stripped and trimmed. */
  text: string;
}

/**
 * The body link ("Body link" in core/spec/discovery.md): the <a>
 * elements from the end of the head on, with their attributes and text
 * content. The same attribute grammar as the head parser; an anchor with
 * no href is skipped.
 */
export function parseBodyLinks(html: string): BodyLinkRef[] {
  const headEnd = html.search(/<\/head\s*>|<body[\s>]/i);
  const body = headEnd < 0 ? '' : html.slice(headEnd);
  const refs: BodyLinkRef[] = [];
  for (const tag of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const params: Record<string, string> = {};
    for (const attr of tag[1].matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
      const key = attr[1].toLowerCase();
      if (!(key in params)) params[key] = (attr[2] ?? attr[3] ?? attr[4] ?? '').trim();
    }
    const href = params.href;
    if (href === undefined) continue;
    delete params.href;
    refs.push({ href, params, text: tag[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() });
  }
  return refs;
}

/**
 * Why a body anchor is not a carrier ("Provenance" (b) in
 * core/spec/discovery.md): a rel the publisher does not vouch for, or an
 * href off the page's origin. Undefined when it is one.
 */
export function bodyLinkObjection(ref: BodyLinkRef, pageUrl: string): string | undefined {
  const excluded = relTokens(ref).filter((t) => t === 'ugc' || t === 'nofollow' || t === 'sponsored');
  if (excluded.length > 0) return `rel contains ${excluded.join(' and ')}`;
  const url = resolve(ref.href, pageUrl);
  if (!url) return 'its href does not resolve';
  if (new URL(url).origin !== new URL(pageUrl).origin) return `its href is on ${new URL(url).origin}, off the page's origin`;
  return undefined;
}

/** The page's body anchors of the sheet type: the carriers in order, and the rest with the objection to each. */
export function bodyCarriers(html: string, pageUrl: string): { carriers: BodyLinkRef[]; rejected: Array<[BodyLinkRef, string]> } {
  const carriers: BodyLinkRef[] = [];
  const rejected: Array<[BodyLinkRef, string]> = [];
  for (const ref of parseBodyLinks(html).filter(isSheetLink)) {
    const why = bodyLinkObjection(ref, pageUrl);
    if (why === undefined) carriers.push(ref); else rejected.push([ref, why]);
  }
  return { carriers, rejected };
}

/** Where a body link sits: in running text, or in one of the places the placement note names. */
export type BodyLinkPlacement = { kept: true } | { kept: false; where: 'footer' | 'nav' | 'link-only' };

/**
 * The elements that open a block of text: the nearest one around an
 * anchor is the paragraph the link-only test reads. Also the elements
 * whose start closes an open <p>, which HTML closes implicitly.
 */
const BLOCK_TAGS = new Set(['p', 'li', 'dd', 'dt', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'figcaption', 'summary', 'pre', 'div', 'section', 'article', 'main', 'aside', 'header', 'footer', 'nav', 'form', 'details', 'body']);
/** The page chrome the placement note names: footers and navigation. */
const CHROME_TAGS = new Set(['footer', 'nav']);

/**
 * One pass over the markup: a comment, a script, style or template
 * element with its content (never running text, and free to contain
 * what looks like tags), or a tag with its name and attributes.
 */
const MARKUP = /<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s[^>]*)?)>/g;
const ATTRIBUTE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/**
 * Whether a run of text, with character references undecoded, carries a
 * letter or a digit. Numeric references are decoded; the named ones that
 * stand for spacing and punctuation are dropped; any other named
 * reference is taken as a character of text.
 */
const SPACING_ENTITIES = /&(?:nbsp|ensp|emsp|thinsp|amp|lt|gt|quot|apos|ndash|mdash|hellip|laquo|raquo|lsquo|rsquo|ldquo|rdquo|middot|bull|copy|reg|trade|times|divide|deg|sect|para|shy|zwnj|zwj);/g;
const NUMERIC_ENTITY = /&#(?:x([0-9a-f]+)|([0-9]+));/gi;
export function hasText(chunk: string): boolean {
  const decoded = chunk
    .replace(NUMERIC_ENTITY, (_, hex, dec) => { const code = parseInt(hex ?? dec, hex ? 16 : 10); return code <= 0x10ffff ? String.fromCodePoint(code) : ' '; })
    .replace(SPACING_ENTITIES, ' ');
  return /[\p{L}\p{N}]/u.test(decoded);
}

/**
 * Where the body link sits ("Body link" in core/spec/discovery.md, the
 * placement note): readers that extract a page's main content keep
 * anchors in that content, in running text, and discard anchors in
 * footers, navigation and link-only paragraphs. One pass over the body's
 * markup, with no DOM: a stack of open blocks, the open footer and nav
 * elements, and for each anchor of the sheet type resolving to the body
 * link's URL, whether a footer or nav is open around it and whether its
 * nearest block carries a letter or digit outside its anchors. An open
 * <p> is closed by the next block's start, as HTML closes it; an end tag
 * closes its block and whatever is still open inside. The link is kept
 * when one such anchor sits in running text outside the chrome;
 * otherwise the first anchor's place is reported. Undefined when no such
 * anchor is found. The cost is one regular-expression pass over the
 * markup, so the Check stays within the Worker's CPU allowance.
 */
export function bodyLinkPlacement(html: string, pageUrl: string, sheetUrl: string): BodyLinkPlacement | undefined {
  const headEnd = html.search(/<\/head\s*>|<body[\s>]/i);
  const body = headEnd < 0 ? '' : html.slice(headEnd);

  interface Block { tag: string; hasText: boolean }
  interface Candidate { chrome: 'footer' | 'nav' | undefined; block: Block }
  const root: Block = { tag: 'body', hasText: false };
  const blocks: Block[] = [root];
  const chrome: string[] = [];
  const candidates: Candidate[] = [];
  let inAnchor = false;
  const top = () => blocks[blocks.length - 1] ?? root;

  let last = 0;
  for (const m of body.matchAll(MARKUP)) {
    // The text since the previous piece of markup belongs to the open block, unless an anchor is open.
    if (!inAnchor && m.index > last) {
      const block = top();
      if (!block.hasText && hasText(body.slice(last, m.index))) block.hasText = true;
    }
    last = m.index + m[0].length;
    if (m[3] === undefined) continue; // a comment or a skipped element
    const closing = m[2] === '/';
    const tag = m[3].toLowerCase();
    if (tag === 'a') {
      inAnchor = !closing;
      if (closing) continue;
      const params: Record<string, string> = {};
      for (const attr of m[4].matchAll(ATTRIBUTE)) {
        const key = attr[1].toLowerCase();
        if (!(key in params)) params[key] = (attr[2] ?? attr[3] ?? attr[4] ?? '').trim();
      }
      const href = params.href;
      if (href === undefined) continue;
      const ref: LinkRef = { href, params: { rel: params.rel ?? '', type: params.type ?? '' } };
      if (!isSheetLink(ref) || resolve(href, pageUrl) !== sheetUrl) continue;
      candidates.push({ chrome: chrome[0] as Candidate['chrome'], block: top() });
      continue;
    }
    if (!BLOCK_TAGS.has(tag)) continue;
    if (closing) {
      for (let i = blocks.length - 1; i > 0; i--) {
        if (blocks[i].tag === tag) { blocks.length = i; break; }
      }
      if (CHROME_TAGS.has(tag)) { const at = chrome.lastIndexOf(tag); if (at >= 0) chrome.splice(at, 1); }
      continue;
    }
    if (m[4].endsWith('/')) continue; // self-closing, no content
    if (top().tag === 'p') blocks.pop(); // <p> holds no block: a block's start closes it
    blocks.push({ tag, hasText: false });
    if (CHROME_TAGS.has(tag)) chrome.push(tag);
  }
  if (!inAnchor && last < body.length) { const block = top(); if (!block.hasText && hasText(body.slice(last))) block.hasText = true; }

  if (candidates.length === 0) return undefined;
  const placeOf = (c: Candidate): BodyLinkPlacement => c.chrome ? { kept: false, where: c.chrome } : c.block.hasText ? { kept: true } : { kept: false, where: 'link-only' };
  const places = candidates.map(placeOf);
  return places.find((p) => p.kept) ?? places[0];
}

const relTokens = (ref: LinkRef): string[] => (ref.params.rel ?? '').toLowerCase().split(/\s+/).filter(Boolean);
const mediaType = (value: string | undefined): string => (value ?? '').split(';')[0].trim().toLowerCase();

/** rel="alternate" together with the sheet media type: the spec's selector. */
export const isSheetLink = (ref: LinkRef): boolean =>
  relTokens(ref).includes('alternate') && mediaType(ref.params.type) === SHEET_MEDIA_TYPE;

/** An alternate whose type is JSON of some other kind: the near miss worth naming. */
const isJsonAlternate = (ref: LinkRef): boolean =>
  relTokens(ref).includes('alternate') && /\bjson\b/.test(mediaType(ref.params.type)) && !isSheetLink(ref);

/** The sheet type a schema URL names: `/spec/commerce/<type>/`, or the `/commerce/schemas/<type>/` path of before 2026-09-08. */
export function sheetTypeOfSchemaUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  return /\/pagefront\/(?:spec\/commerce|commerce\/schemas)\/([a-z]+)\//.exec(url)?.[1];
}

/**
 * The sheet type a link declares, when it does: the `profile` parameter
 * of a Link header, or the `data-profile` hint on a <link> element
 * ("Several Sheets for one page" in core/spec/discovery.md). Undefined
 * when the link carries neither; the type is then read from the sheet's
 * own `$schema`.
 */
export const declaredSheetType = (ref: LinkRef): string | undefined =>
  sheetTypeOfSchemaUrl(ref.params.profile ?? ref.params['data-profile']);

/**
 * What a fetched body is, read from the body alone ("Serving" in
 * core/spec/discovery.md): a sheet is a body that parses as JSON and
 * carries `$schema`; the Content-Type is advisory in both directions.
 * The other kinds name what the body is instead, for the finding.
 */
export type BodyKind = 'sheet' | 'HTML' | 'not JSON' | 'JSON without $schema';
export function classifyBody(text: string): BodyKind {
  if (/^\s*</.test(text)) return 'HTML';
  try {
    const parsed = JSON.parse(text) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) && typeof (parsed as Record<string, unknown>).$schema === 'string'
      ? 'sheet'
      : 'JSON without $schema';
  } catch {
    return 'not JSON';
  }
}

/** The Content-Types that claim a JSON body. */
const JSON_LABELS = [SHEET_MEDIA_TYPE, 'application/json'];

/**
 * The finding for a response whose Content-Type claims a sheet while
 * its body is something else: a server that echoes the Accept header
 * does exactly this. Undefined when the label and the body agree, or
 * when the label never claimed JSON. The first bytes are the one place
 * the report shows fetched content, and only this much of it.
 */
export function labelMismatch(url: string, contentType: string | null | undefined, text: string, kind: BodyKind = classifyBody(text)): Line | undefined {
  const served = mediaType(contentType ?? undefined);
  if (kind === 'sheet' || !JSON_LABELS.includes(served)) return undefined;
  const firstBytes = text.trim().replace(/\s+/g, ' ').slice(0, 40);
  const echo = kind === 'JSON without $schema' ? '' : ' The server appears to echo the Accept header.';
  return {
    check: 'Content-Type matches the body',
    status: 'warning',
    detail: `Response at ${url} is labelled ${served} but the body is ${kind} (begins with \`${firstBytes}\`).${echo}`,
    remediation: 'Serve HTML with its own Content-Type regardless of Accept, or implement negotiation properly: return the sheet, or a 303 to it, only when it exists.',
  };
}

function resolve(href: string, base: string): string | undefined {
  try { return new URL(href, base).href; } catch { return undefined; }
}

/** A URL for comparison: resolved, without its fragment. */
function comparable(href: string, base: string): string | undefined {
  try {
    const url = new URL(href, base);
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
}

/**
 * robots.txt (RFC 9309), the part a checker needs: does the group for
 * user agent `*` allow this path? Longest match wins, allow wins a tie,
 * `*` and `$` in patterns, a missing or empty group allows everything.
 */
export function robotsAllows(robots: string, path: string, agent = '*'): boolean {
  type Rule = { allow: boolean; pattern: string };
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === 'user-agent') {
      if (!lastWasAgent || !current) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((field === 'allow' || field === 'disallow') && current) {
      lastWasAgent = false;
      if (value === '') continue;
      current.rules.push({ allow: field === 'allow', pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  const wanted = agent.toLowerCase();
  const group = groups.find((g) => g.agents.includes(wanted)) ?? groups.find((g) => g.agents.includes('*'));
  if (!group) return true;
  const matches = (pattern: string): number | null => {
    const anchored = pattern.endsWith('$');
    const body = anchored ? pattern.slice(0, -1) : pattern;
    const re = new RegExp('^' + body.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
    return re.test(path) ? body.length : null;
  };
  let best: { allow: boolean; length: number } | null = null;
  for (const rule of group.rules) {
    const length = matches(rule.pattern);
    if (length === null) continue;
    if (!best || length > best.length || (length === best.length && rule.allow && !best.allow)) {
      best = { allow: rule.allow, length };
    }
  }
  return best ? best.allow : true;
}

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** The `Pagefront:` line in a robots.txt: the root Sheet's absolute URL, or undefined. */
export function robotsPagefrontLine(robots: string): string | undefined {
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = /^pagefront\s*:\s*(\S+)\s*$/i.exec(line);
    if (m) return m[1];
  }
  return undefined;
}

/**
 * The character-strings of one TXT record as a DNS-over-HTTPS JSON
 * answer renders them: each string in double quotes, several strings
 * separated by a space, `"` and `\` escaped with a backslash. Returns
 * the record's value with the strings concatenated (RFC 7208 section
 * 3.3 reads a multi-string TXT record that way). A value without quotes
 * is returned trimmed, as it is.
 */
export function txtRecordValue(data: string): string {
  const trimmed = data.trim();
  if (!trimmed.startsWith('"')) return trimmed;
  let out = '';
  let inside = false;
  for (let i = 0; i < trimmed.length; i++) {
    const c = trimmed[i];
    if (inside) {
      if (c === '\\' && i + 1 < trimmed.length) { out += trimmed[++i]; continue; }
      if (c === '"') { inside = false; continue; }
      out += c;
    } else if (c === '"') {
      inside = true;
    }
  }
  return out;
}

/**
 * Resolves the TXT records of a name. Returns the records' values, an
 * empty array when the name has none, and undefined when resolution
 * itself failed, so that the probe can say which.
 */
export type TxtResolver = (name: string) => Promise<string[] | undefined>;

export type EntryCarrier = 'well-known' | 'robots' | 'dns';

export interface EntryPoint {
  lines: Line[];
  /** The origin the carriers were read on: the host reached after the site's own redirects for `/`. */
  origin: string;
  /** The root Sheet's URL, when a carrier declared one. */
  sheetUrl?: string;
  carrier?: EntryCarrier;
}

/** The carrier, as the report names it. */
export function describeCarrier(carrier: EntryCarrier, origin: string): string {
  if (carrier === 'robots') return 'the Pagefront: line in robots.txt';
  if (carrier === 'dns') return `the TXT record at _pagefront.${new URL(origin).hostname}`;
  return '/.well-known/pagefront';
}

/**
 * The entry point of an origin ("Entry point" in core/spec/discovery.md):
 * `/.well-known/pagefront`, then the `Pagefront:` line in `/robots.txt`,
 * then the TXT record at `_pagefront.<domain>`. All three are read; the
 * well-known URI is the one tried first, so its answer is the one
 * followed when more than one declares a root. None present is
 * information, never a finding: a publisher is not required to provide an
 * entry point. `origin` is the normalised one: the host reached after the
 * site's own redirects for `/`. The well-known URI and the robots line
 * resolve on that origin; a pointer to another host fails and is not
 * followed. A TXT record is the one carrier that may name a root on
 * another host ("Delegation by DNS"); the report says so and follows it.
 */
export async function probeEntryPoint(origin: string, fetcher: Fetcher, allowedProtocols: string[], readCapped: (r: Response, n: number) => Promise<string | undefined>, resolveTxt: TxtResolver): Promise<EntryPoint> {
  const lines: Line[] = [];
  const result: EntryPoint = { lines, origin };
  const originHost = new URL(origin).host;
  const wellKnownUrl = new URL('/.well-known/pagefront', origin).href;
  const offOrigin = (carrier: string, url: string): Line => ({
    check: carrier === '/.well-known/pagefront' ? '/.well-known/pagefront declares the root sheet' : 'robots.txt declares the root sheet',
    status: 'fail',
    detail: `Entry point at ${carrier} points to ${new URL(url).host}; the well-known URI and the robots.txt line must resolve on the origin that serves them.`,
    remediation: `Serve the root sheet on ${origin}, or publish the pointer as a _pagefront DNS TXT record, the one carrier that may delegate to another host.`,
  });
  const absolute = (href: string, base: string): string | undefined => {
    const u = resolve(href, base);
    if (!u) return undefined;
    try { return allowedProtocols.includes(new URL(u).protocol) ? u : undefined; } catch { return undefined; }
  };

  let wellKnown: string | undefined;
  try {
    const res = await fetcher(wellKnownUrl, { headers: { accept: `${SHEET_MEDIA_TYPE}, application/json;q=0.9` }, redirect: 'manual' });
    const location = res.headers.get('location');
    if ([301, 302, 303, 307, 308].includes(res.status) && location) {
      wellKnown = absolute(location, wellKnownUrl);
      if (!wellKnown) {
        lines.push(fail('/.well-known/pagefront declares the root sheet', `HTTP ${res.status} to ${location}, which is not an absolute URL on an allowed protocol`));
      } else if (new URL(wellKnown).host !== originHost) {
        lines.push(offOrigin('/.well-known/pagefront', wellKnown));
        wellKnown = undefined;
      } else if (res.status === 303) {
        lines.push(pass('/.well-known/pagefront declares the root sheet', `303 See Other to ${wellKnown}`));
      } else {
        lines.push(warning('/.well-known/pagefront declares the root sheet', `HTTP ${res.status} to ${wellKnown}; the spec says 303 See Other`));
      }
      await res.body?.cancel();
    } else if (res.ok) {
      const served = mediaType(res.headers.get('content-type') ?? undefined);
      if (served === SHEET_MEDIA_TYPE || served === 'application/json') {
        wellKnown = wellKnownUrl;
        lines.push(pass('/.well-known/pagefront declares the root sheet', `serves the root sheet directly as ${served}; a 303 redirect is preferred, so that the sheet has one address`));
      } else {
        lines.push(fail('/.well-known/pagefront declares the root sheet', `HTTP ${res.status} with Content-Type ${served || 'absent'}; expected a 303 to the root sheet or the sheet itself`));
      }
      await res.body?.cancel();
    } else {
      lines.push(info('/.well-known/pagefront declares the root sheet', `not present (HTTP ${res.status})`));
      await res.body?.cancel();
    }
  } catch (error) {
    lines.push(info('/.well-known/pagefront declares the root sheet', `could not be read (${(error as Error).message || 'fetch failed'})`));
  }

  let fromRobots: string | undefined;
  try {
    const robotsUrl = new URL('/robots.txt', origin).href;
    const res = await fetcher(robotsUrl, { headers: { accept: 'text/plain' } });
    if (res.status === 404 || res.status === 410) {
      lines.push(info('robots.txt declares the root sheet', 'no robots.txt'));
    } else if (!res.ok) {
      lines.push(info('robots.txt declares the root sheet', `robots.txt answered HTTP ${res.status}`));
    } else {
      const body = (await readCapped(res, 512 * 1024)) ?? '';
      const value = robotsPagefrontLine(body);
      if (value === undefined) {
        lines.push(info('robots.txt declares the root sheet', 'no Pagefront: line'));
      } else {
        fromRobots = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? absolute(value, robotsUrl) : undefined;
        if (fromRobots && new URL(fromRobots).host !== originHost) {
          lines.push(offOrigin('the robots.txt Pagefront: line', fromRobots));
          fromRobots = undefined;
        } else {
          lines.push(fromRobots
            ? pass('robots.txt declares the root sheet', `Pagefront: ${fromRobots}`)
            : fail('robots.txt declares the root sheet', `Pagefront: ${value}; the value must be the root sheet's absolute URL`));
        }
      }
    }
  } catch {
    lines.push(info('robots.txt declares the root sheet', 'robots.txt could not be read'));
  }

  // DNS: the TXT record at _pagefront.<domain>. The record is a
  // statement by the domain's controller and may delegate the root to
  // another host; that is reported as what it is, never as a finding.
  let fromDns: string | undefined;
  const txtName = `_pagefront.${new URL(origin).hostname}`;
  const txtCheck = `DNS TXT record at ${txtName} declares the root sheet`;
  const isAbsolute = (value: string) => /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
  try {
    const records = await resolveTxt(txtName);
    if (records === undefined) {
      lines.push(info(txtCheck, 'could not be resolved'));
    } else if (records.length === 0) {
      lines.push(info(txtCheck, `no record at ${txtName}`));
    } else {
      const values = records.map((r) => r.trim());
      const first = values.find((v) => isAbsolute(v) && absolute(v, origin) !== undefined);
      fromDns = first !== undefined ? absolute(first, origin) : undefined;
      const several = values.length > 1 ? `; ${values.length} records, the first well-formed one is used` : '';
      if (!fromDns) {
        lines.push(fail(txtCheck, `${values[0]}; the value must be the root sheet's absolute URL${several}`));
      } else {
        const host = new URL(fromDns).host;
        const where = host === new URL(origin).host ? '' : `; delegated to ${host}`;
        lines.push(pass(txtCheck, `${fromDns}${where}${several}`));
      }
    }
  } catch {
    lines.push(info(txtCheck, 'could not be resolved'));
  }

  const declared: Array<[string, string]> = [];
  if (wellKnown) declared.push(['well-known', wellKnown]);
  if (fromRobots) declared.push(['robots.txt', fromRobots]);
  if (fromDns) declared.push(['DNS', fromDns]);
  if (declared.length > 1) {
    const urls = new Set(declared.map(([, url]) => url));
    lines.push(urls.size === 1
      ? pass('The carriers name the same root sheet', declared[0][1])
      : warning('The carriers name the same root sheet', `${declared.map(([c, url]) => `${c}: ${url}`).join('; ')}; ${declared[0][0] === 'well-known' ? 'the well-known URI' : declared[0][0]} is tried first and was followed`));
  }
  if (wellKnown) {
    result.sheetUrl = wellKnown;
    result.carrier = 'well-known';
  } else if (fromRobots) {
    result.sheetUrl = fromRobots;
    result.carrier = 'robots';
  } else if (fromDns) {
    result.sheetUrl = fromDns;
    result.carrier = 'dns';
  } else {
    lines.push(info('Entry point', 'no carrier declares a root sheet; the origin\'s page is checked as a page'));
  }
  return result;
}

export interface Followed {
  response: Response;
  finalUrl: string;
  redirects: number;
}

/**
 * Fetch with at most MAX_REDIRECTS redirects, each resolved against the
 * URL that issued it and checked against the allowed protocols. Throws
 * on the fourth redirect, a redirect without Location, or a disallowed
 * protocol; the caller turns that into a line.
 */
export async function fetchFollowing(
  url: string,
  init: RequestInit,
  fetcher: Fetcher,
  allowedProtocols: string[],
  maxRedirects = MAX_REDIRECTS
): Promise<Followed> {
  let current = url;
  for (let redirects = 0; ; redirects++) {
    const response = await fetcher(current, { ...init, redirect: 'manual' });
    if (![301, 302, 303, 307, 308].includes(response.status)) {
      return { response, finalUrl: current, redirects };
    }
    const location = response.headers.get('location');
    if (!location) throw new Error(`HTTP ${response.status} without a Location header`);
    if (redirects >= maxRedirects) throw new Error(`more than ${maxRedirects} redirects`);
    const next = resolve(location, current);
    if (!next) throw new Error('a redirect to an unparsable URL');
    if (!allowedProtocols.includes(new URL(next).protocol)) throw new Error('a redirect to a disallowed protocol');
    current = next;
  }
}

export interface PageCheckInput {
  /** The URL the caller submitted. */
  pageUrl: string;
  /** Where the page actually came from, after its own redirects. */
  finalUrl: string;
  redirects: number;
  response: Response;
  /** The page's <head>, as far as the endpoint read it. */
  head: string;
  /** The page from the end of its head on, as far as the endpoint read it; absent when the page was not read past the head. */
  body?: string;
  /** False when the page was cut at the endpoint's cap, so a body link may lie beyond what was read. */
  bodyComplete?: boolean;
  fetcher: Fetcher;
  allowedProtocols: string[];
  maxSheetBytes: number;
  readCapped: (response: Response, maxBytes: number) => Promise<string | undefined>;
  /** Called before the sheet and robots.txt fetches; false means rate-limited. */
  admit?: (host: string) => Promise<boolean>;
  /** Set when the sheet was reached through the entry point rather than a page's carriers. */
  entry?: EntryPoint & { sheetUrl: string };
  /** The finding for a page response labelled as a sheet, when the caller found one. */
  mismatch?: Line;
}

export async function checkPage(input: PageCheckInput): Promise<PageCheck> {
  const { pageUrl, finalUrl, redirects, response, head, entry } = input;
  const discovery: Line[] = [];
  const hop: Line[] = [];
  const coherence: Line[] = [];
  const result: PageCheck = { kind: 'page-check', page_url: pageUrl, final_url: finalUrl, redirects, discovery, hop, coherence, conformance: null };
  if (entry) result.entry_point = entry.lines;
  if (input.mismatch) discovery.push(input.mismatch);

  // Discovery: the two carriers, read as the spec selects them. A sheet
  // reached through the entry point has no page to read them from.
  const headerRefs = entry ? [] : parseLinkHeader(response.headers.get('link'));
  const headRefs = entry ? [] : parseHeadLinks(head);
  if (entry) {
    discovery.push(info('Page carriers', `not read: the root sheet was reached through ${describeCarrier(entry.carrier ?? 'well-known', entry.origin)}`));
  }
  const headerSheet = headerRefs.filter(isSheetLink);
  const headSheet = headRefs.filter(isSheetLink);
  // The body link ("Body link" in core/spec/discovery.md): the third
  // carrier, read after the header and the head; it declares the sheet
  // only on a page that carries neither.
  const pageHtml = input.body === undefined ? head : head + input.body;
  const bodyPick = entry ? { carriers: [] as BodyLinkRef[], rejected: [] as Array<[BodyLinkRef, string]> } : bodyCarriers(pageHtml, finalUrl);
  const bodyCarrier = bodyPick.carriers[0];
  const bodyUrl = bodyCarrier ? resolve(bodyCarrier.href, finalUrl) : undefined;
  const bodyOnly = headerSheet.length === 0 && headSheet.length === 0 && bodyCarrier !== undefined;
  const headerJson = headerRefs.filter(isJsonAlternate);
  const headJson = headRefs.filter(isJsonAlternate);

  const describe = (refs: LinkRef[]) => refs.map((r) => r.href).join(', ');
  let headerUrl: string | undefined;
  let headUrl: string | undefined;
  if (!entry) {
  // Either carrier conforms on its own ("Carriers" in core/spec/discovery.md:
  // the header is primary, the element the fallback, both recommended). A
  // page that declares the sheet through one of them gets information on
  // the other, never a finding; a page that declares it through neither
  // fails both lines.
  const oneCarrier = (headerSheet.length > 0) !== (headSheet.length > 0);
  discovery.push(headerSheet.length > 0
    ? pass('Link response header declares the sheet', `rel="alternate"; type="${SHEET_MEDIA_TYPE}": ${describe(headerSheet)}`)
    : oneCarrier
      ? info('Link response header declares the sheet', 'not set; the <link> element declares the sheet, which conforms on its own; the spec recommends both carriers')
      : bodyOnly
        ? info('Link response header declares the sheet', 'not set; the body link declares the sheet; the spec recommends the Link header and the head <link>')
      : fail('Link response header declares the sheet', headerJson.length > 0
        ? `an alternate link is present with type "${mediaType(headerJson[0].params.type)}"; the sheet's type is "${SHEET_MEDIA_TYPE}"`
        : headerRefs.length > 0 ? 'the header carries no alternate link of the sheet media type' : 'no Link header'));
  discovery.push(headSheet.length > 0
    ? pass('<link> element in the page head declares the sheet', describe(headSheet))
    : oneCarrier
      ? info('<link> element in the page head declares the sheet', 'not set; the Link header declares the sheet, which conforms on its own; the spec recommends both carriers')
      : bodyOnly
        ? warning('<link> element in the page head declares the sheet', 'no <link rel="alternate" type="application/pagefront+json"> in the head; the body link declares the sheet, which attributes it; the head <link> is the recommended carrier, and readers that take the document look there')
      : fail('<link> element in the page head declares the sheet', headJson.length > 0
        ? `an alternate link is present with type "${mediaType(headJson[0].params.type)}"; the sheet's type is "${SHEET_MEDIA_TYPE}"`
        : 'no <link rel="alternate" type="application/pagefront+json"> in the head'));
  discovery.push(headerSheet.length > 0 && headSheet.length > 0
    ? pass('Both carriers present (recommended)')
    : headerSheet.length + headSheet.length === 0
      ? (bodyOnly
        ? info('Both carriers present (recommended)', 'neither document carrier declares the sheet; the body link alone does')
        : fail('Both carriers present (recommended)', 'neither carrier declares the sheet'))
      : info('Both carriers present (recommended)', 'one carrier declares the sheet; the spec recommends both'));

  const anySheet = headerSheet.length > 0 || headSheet.length > 0 || bodyOnly;
  const nearMiss = headerJson.length > 0 || headJson.length > 0;
  discovery.push(anySheet
    ? pass(`type="${SHEET_MEDIA_TYPE}" on the declaration`)
    : nearMiss
      ? fail(`type="${SHEET_MEDIA_TYPE}" on the declaration`, 'the alternate link found carries another type; consumers select by rel and type together')
      : skip(`type="${SHEET_MEDIA_TYPE}" on the declaration`, 'no declaration to check'));

  discovery.push(info('Selection used rel and type only', `rel="alternate" together with type="${SHEET_MEDIA_TYPE}"; title and href shape were not consulted`));

  headerUrl = headerSheet[0] ? resolve(headerSheet[0].href, finalUrl) : undefined;
  headUrl = headSheet[0] ? resolve(headSheet[0].href, finalUrl) : undefined;
  const declared = [headerSheet[0]?.href, headSheet[0]?.href, bodyCarrier?.href].filter((h): h is string => h !== undefined);
  if (declared.length === 0) {
    discovery.push(skip('href is absolute, or resolves to an absolute URL', 'no declaration to check'));
  } else if ((headerSheet[0] && !headerUrl) || (headSheet[0] && !headUrl) || (bodyCarrier && !bodyUrl)) {
    discovery.push(fail('href is absolute, or resolves to an absolute URL', `could not resolve: ${declared.join(', ')}`));
  } else {
    const absolute = declared.every((h) => /^https?:\/\//i.test(h));
    discovery.push(pass('href is absolute, or resolves to an absolute URL', absolute ? 'absolute' : `relative, resolved against ${finalUrl}`));
  }

  if (headerUrl && headUrl) {
    discovery.push(headerUrl === headUrl
      ? pass('Header and element point at the same URL', headerUrl)
      : fail('Header and element point at the same URL', `header: ${headerUrl}; element: ${headUrl}; the header is authoritative`));
  } else {
    discovery.push(skip('Header and element point at the same URL', anySheet ? 'only one carrier present' : 'no declaration to check'));
  }

  }

  // Several Sheets for one page ("Several Sheets for one page" in
  // core/spec/discovery.md): a page declares at most one sheet link per
  // sheet type and carrier, the type read from the header's `profile`,
  // the element's `data-profile` hint, or the sheet's own `$schema`. The
  // first link of the authoritative carrier is the sheet this check
  // follows; the others are named, with their type. No sheet is fetched
  // for its type unless a carrier declares more than one link.
  if (!entry) {
    const anySheet = headerSheet.length > 0 || headSheet.length > 0;
    const pageHost = new URL(finalUrl).host;
    const typeCache = new Map<string, Promise<string | undefined>>();
    const typeOf = (ref: LinkRef): Promise<string | undefined> => {
      const hinted = declaredSheetType(ref);
      if (hinted) return Promise.resolve(hinted);
      const url = resolve(ref.href, finalUrl);
      if (!url) return Promise.resolve(undefined);
      let pending = typeCache.get(url);
      if (!pending) {
        pending = (async () => {
          try {
            if (!input.allowedProtocols.includes(new URL(url).protocol)) return undefined;
            if (input.admit && new URL(url).host !== pageHost && !(await input.admit(new URL(url).host))) return undefined;
            const followed = await fetchFollowing(url, { headers: { accept: `${SHEET_MEDIA_TYPE}, application/json;q=0.9` } }, input.fetcher, input.allowedProtocols);
            if (!followed.response.ok) { await followed.response.body?.cancel(); return undefined; }
            const body = await input.readCapped(followed.response, input.maxSheetBytes);
            if (body === undefined) return undefined;
            return sheetTypeOfSchemaUrl((JSON.parse(body) as Record<string, unknown>).$schema);
          } catch {
            return undefined;
          }
        })();
        typeCache.set(url, pending);
      }
      return pending;
    };
    const carriers: Array<[string, LinkRef[]]> = [['header', headerSheet], ['head', headSheet]];
    const duplicates: string[] = [];
    const untyped: string[] = [];
    for (const [name, refs] of carriers) {
      if (refs.length < 2) continue;
      const byType = new Map<string, number>();
      for (const ref of refs) {
        const type = await typeOf(ref);
        if (type === undefined) { untyped.push(`${name}: ${ref.href}`); continue; }
        byType.set(type, (byType.get(type) ?? 0) + 1);
      }
      for (const [type, n] of byType) if (n > 1) duplicates.push(`${name}: ${n} ${type} sheet links`);
    }
    const counts = `header: ${headerSheet.length}, head: ${headSheet.length}`;
    discovery.push(duplicates.length > 0
      ? fail('Exactly one such link per sheet type and carrier', `${duplicates.join('; ')}; a page declares at most one sheet link per sheet type, and a consumer cannot choose between two`)
      : untyped.length > 0
        ? warning('Exactly one such link per sheet type and carrier', `${counts}; the sheet type of ${untyped.join(', ')} could not be read (no profile, and no $schema reached), so the links could not be told apart`)
        : anySheet
          ? pass('Exactly one such link per sheet type and carrier', counts)
          : skip('Exactly one such link per sheet type and carrier', 'no declaration to check'));

    const primaryUrl = headerUrl ?? headUrl;
    const others = new Map<string, LinkRef>();
    for (const [, refs] of carriers) {
      for (const ref of refs) {
        const url = resolve(ref.href, finalUrl);
        if (url && url !== primaryUrl && !others.has(url)) others.set(url, ref);
      }
    }
    if (others.size > 0) {
      const named: string[] = [];
      let unknown = 0;
      for (const [url, ref] of others) {
        const type = await typeOf(ref);
        if (type === undefined) unknown++;
        named.push(`${type ?? 'a sheet of unread type'}: ${url}`);
      }
      discovery.push(unknown > 0
        ? warning('Other sheets the page declares', `${named.join('; ')}; this check follows the first link, ${primaryUrl}`)
        : info('Other sheets the page declares', `${named.join('; ')}; this check follows the first link, ${primaryUrl}, and the others are checked from their own addresses`));
    }
  }

  // The body link ("Body link" in core/spec/discovery.md): optional, so
  // present and absent are information; a body link that names another
  // sheet than the head's declaration, or has no text, is a warning.
  if (!entry) {
    const rejected = bodyPick.rejected;
    const bodyRef = bodyCarrier;
    if (!bodyRef && rejected.length > 0) {
      hop.push(info('Body link', `not a carrier: ${rejected.map(([ref, why]) => `${resolve(ref.href, finalUrl) ?? ref.href} (${why})`).join('; ')}`));
    } else if (!bodyRef) {
      hop.push(info('Body link', input.bodyComplete === false
        ? `none in the part of the page read (the page was not read past the endpoint's cap); a visible <a rel="alternate" type="${SHEET_MEDIA_TYPE}"> in the body is optional`
        : `none; a visible <a rel="alternate" type="${SHEET_MEDIA_TYPE}"> in the body is optional`));
    } else {
      const declaredUrl = headerUrl ?? headUrl;
      const declaredBy = headerUrl ? 'the Link header' : 'the head declaration';
      const count = bodyPick.carriers.length > 1 ? `; ${bodyPick.carriers.length} such links in the body, the first is read` : '';
      if (declaredUrl && bodyUrl !== declaredUrl) {
        hop.push({
          check: 'Body link',
          status: 'warning',
          detail: `Body link at ${finalUrl} points to ${bodyUrl}; ${declaredBy} points to ${declaredUrl}. Both must name the same sheet.${count}`,
          remediation: `Point the body link and the head declaration at the same sheet address.`,
        });
      } else if (bodyRef.text === '') {
        hop.push({
          check: 'Body link',
          status: 'warning',
          detail: `Body link has no text; text extractors discard empty anchors.${count}`,
          remediation: 'Give the anchor visible text, such as "Product data".',
        });
      } else {
        hop.push(info('Body link', declaredUrl
          ? `present: ${bodyUrl}, text "${bodyRef.text}"${count}`
          : `present: ${bodyUrl}, text "${bodyRef.text}"; the page's declaration, since neither the Link header nor the head declares a sheet${count}`));
      }
      // The sub-check: a body link is for readers that take a page's
      // extracted text, so it has to sit where an extractor keeps text:
      // in running text, outside the footer and the navigation. A page
      // cut at the cap is not read: its blocks may be unterminated.
      if (bodyUrl !== undefined) {
        const PLACEMENT = 'Body link placement';
        const placement = input.bodyComplete === false ? undefined : bodyLinkPlacement(pageHtml, finalUrl, bodyUrl);
        if (placement === undefined) {
          hop.push(info(PLACEMENT, input.bodyComplete === false ? "not checked: the page was not read past the endpoint's cap" : 'not checked: the page could not be parsed'));
        } else if (placement.kept) {
          hop.push(pass(PLACEMENT, `${bodyUrl} sits in running text, outside the page's footer and navigation; readers that keep only the page's main content keep it`));
        } else {
          const where = placement.where === 'footer' ? "sits in the page's footer" : placement.where === 'nav' ? "sits in the page's navigation" : 'stands in a paragraph of its own, with no running text around it';
          hop.push({
            check: PLACEMENT,
            status: 'warning',
            detail: `Body link at ${finalUrl} ${where}; readers that keep only the page's main content will not see it.`,
            remediation: 'Place the link inside the product description, as a sentence, not in the footer or as a paragraph on its own.',
          });
        }
      }
    }
  }

  // The hop: the header is authoritative where both are present; the body
  // link is followed only on a page that carries neither.
  const sheetUrl = entry ? entry.sheetUrl : (headerUrl ?? headUrl ?? bodyUrl);
  if (!sheetUrl) {
    hop.push(skip('Sheet URL fetches', 'no sheet declared'));
    coherence.push(skip('canonical_url equals the page URL', 'no sheet reached'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'no sheet reached'));
    return result;
  }
  result.sheet_url = sheetUrl;

  let sheetProtocolOk = true;
  try {
    sheetProtocolOk = input.allowedProtocols.includes(new URL(sheetUrl).protocol);
  } catch {
    sheetProtocolOk = false;
  }
  if (!sheetProtocolOk) {
    hop.push(fail('Sheet URL fetches', `${sheetUrl} does not use ${input.allowedProtocols.join(' or ')}`));
    coherence.push(skip('canonical_url equals the page URL', 'no sheet reached'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'no sheet reached'));
    return result;
  }

  const sheetHost = new URL(sheetUrl).host;
  const pageHost = new URL(finalUrl).host;
  if (input.admit && sheetHost !== pageHost && !(await input.admit(sheetHost))) {
    hop.push(fail('Sheet URL fetches', `rate limit reached for ${sheetHost}; try again in a minute`));
    coherence.push(skip('canonical_url equals the page URL', 'no sheet reached'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'no sheet reached'));
    return result;
  }

  const init: RequestInit = { headers: { accept: `${SHEET_MEDIA_TYPE}, application/json;q=0.9` } };
  let followed: Followed;
  try {
    followed = await fetchFollowing(sheetUrl, init, input.fetcher, input.allowedProtocols);
  } catch (error) {
    hop.push(fail('Sheet URL fetches', (error as Error).name === 'TimeoutError' ? 'no response in time' : (error as Error).message || 'the URL could not be fetched'));
    coherence.push(skip('canonical_url equals the page URL', 'no sheet reached'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'no sheet reached'));
    return result;
  }
  const { response: sheetResponse, finalUrl: sheetFinalUrl } = followed;
  const redirectNote = followed.redirects === 0 ? 'no redirects' : `${followed.redirects} redirect${followed.redirects === 1 ? '' : 's'} followed, now at ${sheetFinalUrl}`;
  hop.push(sheetResponse.ok
    ? pass('Sheet URL fetches', `HTTP ${sheetResponse.status}; ${redirectNote}`)
    : fail('Sheet URL fetches', `HTTP ${sheetResponse.status}; ${redirectNote}`));

  const served = mediaType(sheetResponse.headers.get('content-type') ?? undefined);
  const contentTypeCheck = 'Content-Type is application/json';
  hop.push(served === 'application/json'
    ? pass(contentTypeCheck, served)
    : served === SHEET_MEDIA_TYPE
      ? {
          check: contentTypeCheck,
          status: 'warning',
          detail: `Sheet at ${sheetFinalUrl} is served as ${SHEET_MEDIA_TYPE}; application/json is recommended: some generic JSON readers accept only that type.`,
          remediation: `Set Content-Type: application/json on the sheet response. The link's type attribute stays ${SHEET_MEDIA_TYPE}.`,
        }
      : fail(contentTypeCheck, served ? `served as ${served}` : 'no Content-Type header'));

  const text = sheetResponse.ok ? await input.readCapped(sheetResponse, input.maxSheetBytes) : undefined;
  if (sheetResponse.ok) {
    hop.push(text === undefined
      ? fail('Size', `larger than ${input.maxSheetBytes} bytes`)
      : pass('Size', `${new TextEncoder().encode(text).byteLength} bytes`));
    // The body decides what was fetched; a sheet label on something else is the echo finding.
    const mismatch = text !== undefined ? labelMismatch(sheetFinalUrl, sheetResponse.headers.get('content-type'), text) : undefined;
    if (mismatch) hop.push(mismatch);
  } else {
    hop.push(skip('Size', 'the sheet did not fetch'));
  }

  // robots.txt on the sheet's origin.
  try {
    const robotsUrl = new URL('/robots.txt', sheetFinalUrl).href;
    const robots = await input.fetcher(robotsUrl, { headers: { accept: 'text/plain' } });
    if (robots.status === 404 || robots.status === 410) {
      hop.push(pass('Not blocked by robots.txt', 'no robots.txt'));
    } else if (!robots.ok) {
      hop.push(skip('Not blocked by robots.txt', `robots.txt answered HTTP ${robots.status}`));
    } else {
      const body = (await input.readCapped(robots, 512 * 1024)) ?? '';
      const path = new URL(sheetFinalUrl).pathname + new URL(sheetFinalUrl).search;
      hop.push(robotsAllows(body, path)
        ? pass('Not blocked by robots.txt')
        : fail('Not blocked by robots.txt', `a Disallow rule for user agent * matches ${path}`));
    }
  } catch {
    hop.push(skip('Not blocked by robots.txt', 'robots.txt could not be read'));
  }

  const acao = sheetResponse.headers.get('access-control-allow-origin');
  hop.push(acao === '*'
    ? pass('Access-Control-Allow-Origin present on the sheet response', 'Access-Control-Allow-Origin: *')
    : acao
      ? warning('Access-Control-Allow-Origin present on the sheet response', `Access-Control-Allow-Origin: ${acao}; browser-based consumers on other origins cannot read the sheet`)
      : warning('Access-Control-Allow-Origin present on the sheet response', 'absent; browser-based consumers cannot read the sheet cross-origin'));

  if (text === undefined) {
    coherence.push(skip('canonical_url equals the page URL', 'no sheet reached'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'no sheet reached'));
    return result;
  }

  // Coherence: the envelope against where things actually were. The
  // page's own <link rel="canonical">, when it has one, says which URL
  // is the canonical page; the submitted URL is then only the way in.
  const pageCanonical = headRefs.filter((r) => relTokens(r).includes('canonical')).map((r) => comparable(r.href, finalUrl)).find((u): u is string => u !== undefined);
  const pageUrlForComparison = comparable(finalUrl, finalUrl) ?? finalUrl;
  const canonicalPage = pageCanonical ?? pageUrlForComparison;
  const viaNote = redirects > 0 ? ` (after ${redirects} redirect${redirects === 1 ? '' : 's'})` : '';
  if (pageCanonical !== undefined && pageCanonical !== pageUrlForComparison) {
    coherence.push(info('Submitted URL is the canonical page', `the page names ${pageCanonical} as canonical; you submitted ${pageUrlForComparison}${viaNote}; canonical_url is compared with the page's canonical`));
  }
  let envelope: Record<string, unknown> | null = null;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) envelope = parsed as Record<string, unknown>;
  } catch {
    envelope = null;
  }
  if (!envelope) {
    coherence.push(fail('canonical_url equals the page URL', 'the sheet is not a JSON object'));
    coherence.push(skip('sheet_url, where present, equals the URL the sheet was fetched from', 'the sheet is not a JSON object'));
  } else {
    const canonical = envelope.canonical_url;
    if (typeof canonical !== 'string') {
      coherence.push(fail('canonical_url equals the page URL', 'canonical_url is missing'));
    } else if (entry) {
      coherence.push(info('canonical_url equals the page URL', `no page was submitted; the root sheet names ${canonical} as its page`));
    } else {
      const same = comparable(canonical, finalUrl) === canonicalPage;
      coherence.push(same
        ? pass('canonical_url equals the page URL', pageCanonical !== undefined ? `${canonical}, the page's declared canonical` : canonical)
        : fail('canonical_url equals the page URL', pageCanonical !== undefined
          ? `canonical_url: ${canonical}; the page names ${pageCanonical} as canonical`
          : `canonical_url: ${canonical}; page: ${pageUrlForComparison}${viaNote}; the page declares no rel="canonical"`));
    }
    const declaredSheetUrl = envelope.sheet_url;
    if (declaredSheetUrl === undefined) {
      coherence.push(info('sheet_url, where present, equals the URL the sheet was fetched from', 'sheet_url is not declared; it is optional'));
    } else if (typeof declaredSheetUrl !== 'string') {
      coherence.push(info('sheet_url, where present, equals the URL the sheet was fetched from', 'sheet_url is not a string; the schema reports it under Conformance'));
    } else {
      coherence.push(resolve(declaredSheetUrl, sheetFinalUrl) === sheetFinalUrl
        ? pass('sheet_url, where present, equals the URL the sheet was fetched from', declaredSheetUrl)
        : info('sheet_url, where present, equals the URL the sheet was fetched from', `sheet_url: ${declaredSheetUrl}; fetched from: ${sheetFinalUrl}; sheet_url is informational and the page's declaration is authoritative`));
    }
  }

  // Conformance: the existing pipeline, unchanged.
  const conformance = buildResult(text, 'url');
  if (conformance.kind === 'scope-error') conformance.declared = conformance.declared.slice(0, 200);
  result.conformance = conformance;

  // Provenance: the sheet was reached through a declaration, the page's
  // carriers or the entry point ("Provenance" in core/spec/discovery.md,
  // condition (a)). It is the statement of the origin its canonical_url
  // names when that origin is the one that declared it.
  if (conformance.kind === 'report' || conformance.kind === 'layer1') {
    const origin = canonicalHostOf(text);
    const declaringHost = entry ? new URL(entry.origin).host : new URL(finalUrl).host;
    const declaredBy = entry ? describeCarrier(entry.carrier ?? 'well-known', entry.origin) : `the page at ${finalUrl}`;
    const base: Provenance = { status: 'attributed', via: 'page_declaration', origin, checked_url: sheetFinalUrl, declared_url: sheetUrl, reason: null };
    result.provenance = origin === null
      ? { ...base, status: 'unattributed', reason: 'canonical_url is missing or is not an absolute URL, so the sheet names no origin' }
      : origin === declaringHost
        ? base
        : { ...base, status: 'unattributed', reason: `${declaredBy} declares the sheet, but canonical_url names ${origin}` };
    if (result.provenance.status === 'unattributed') result.provenance.via = null;
  }
  return result;
}

/** A URL for exact comparison: scheme and host lowercased, a default port dropped, nothing else changed. */
export function normaliseUrl(url: string): string | undefined {
  try {
    const u = new URL(url);
    // The WHATWG parser lowercases the scheme and the host and drops a default port.
    return u.href;
  } catch {
    return undefined;
  }
}

export interface BackLinkInput {
  /** The sheet's text, for its canonical_url. */
  text: string;
  /** The URL the sheet was fetched from, after its redirects: F. */
  fetchedUrl: string;
  fetcher: Fetcher;
  allowedProtocols: string[];
  /** Reads a page response: its head and, for the body link, the rest as far as the endpoint reads it; empty strings for a body with no head. */
  readPage: (response: Response, url: string) => Promise<{ head: string; body: string }>;
  /** Called before the canonical page is fetched on another host; false means rate-limited. */
  admit?: (host: string) => Promise<boolean>;
}

/**
 * The back-link check ("Provenance" in core/spec/discovery.md, condition
 * (b)), for a sheet the checker was handed by its URL and not through a
 * declaration: fetch the sheet's canonical_url, HEAD first and GET when
 * HEAD is refused or carries no Link declaration, following redirects;
 * select the declaration as "Selection" does, by rel="alternate" and the
 * sheet media type together, the header authoritative where both
 * document carriers declare one, and the body link read only on a page
 * that carries neither, under the origin and rel conditions of (b);
 * resolve it against the page, follow its own
 * redirects, and compare it with the URL the sheet was fetched from by
 * exact string after normalisation. Anything else, a page that cannot
 * be fetched included, is unattributed with the reason; never
 * not_checked.
 */
export async function checkBackLink(input: BackLinkInput): Promise<Provenance> {
  const { text, fetchedUrl, fetcher, allowedProtocols } = input;
  const checked = normaliseUrl(fetchedUrl) ?? fetchedUrl;
  const origin = canonicalHostOf(text);
  const unattributed = (reason: string, declared: string | null = null): Provenance =>
    ({ status: 'unattributed', via: null, origin, checked_url: checked, declared_url: declared, reason });

  let canonical: string | undefined;
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    canonical = typeof parsed.canonical_url === 'string' ? parsed.canonical_url : undefined;
  } catch {
    canonical = undefined;
  }
  if (canonical === undefined || origin === null) return unattributed('canonical_url is missing or is not an absolute URL, so there is no page to ask');
  let canonicalUrl: URL;
  try {
    canonicalUrl = new URL(canonical);
  } catch {
    return unattributed('canonical_url is not an absolute URL, so there is no page to ask');
  }
  if (!allowedProtocols.includes(canonicalUrl.protocol)) {
    return unattributed(`canonical_url ${canonical} does not use ${allowedProtocols.join(' or ')}`);
  }
  if (input.admit && canonicalUrl.host !== new URL(fetchedUrl).host && !(await input.admit(canonicalUrl.host))) {
    return unattributed(`rate limit reached for ${canonicalUrl.host}; try again in a minute`);
  }

  // The page: HEAD first, since the header alone can settle it; GET when
  // HEAD is refused or declares nothing, since the <head> may.
  const accept = { accept: 'text/html, application/xhtml+xml;q=0.9, */*;q=0.8' };
  let followed: Followed | undefined;
  let headerRefs: LinkRef[] = [];
  let headRefs: LinkRef[] = [];
  let bodyPick: { carriers: BodyLinkRef[]; rejected: Array<[BodyLinkRef, string]> } = { carriers: [], rejected: [] };
  let lastError: string | undefined;
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      followed = await fetchFollowing(canonical, { method, headers: accept }, fetcher, allowedProtocols);
    } catch (error) {
      lastError = (error as Error).name === 'TimeoutError' ? 'no response in time' : ((error as Error).message || 'the page could not be fetched');
      followed = undefined;
      continue;
    }
    if (!followed.response.ok) {
      await followed.response.body?.cancel();
      if (method === 'HEAD') continue;
      return unattributed(`canonical_url ${canonical} answered HTTP ${followed.response.status}`);
    }
    headerRefs = parseLinkHeader(followed.response.headers.get('link')).filter(isSheetLink);
    if (method === 'HEAD') {
      await followed.response.body?.cancel();
      if (headerRefs.length > 0) break;
      continue;
    }
    try {
      const page = await input.readPage(followed.response, followed.finalUrl);
      headRefs = parseHeadLinks(page.head).filter(isSheetLink);
      bodyPick = bodyCarriers(page.head + page.body, followed.finalUrl);
    } catch (error) {
      return unattributed(`canonical_url ${canonical} could not be read (${(error as Error).name === 'TimeoutError' || (error as Error).name === 'AbortError' ? 'no response in time' : 'the response could not be read'})`);
    }
    break;
  }
  if (followed === undefined) return unattributed(`canonical_url ${canonical} could not be fetched (${lastError ?? 'the page could not be fetched'})`);
  const pageUrl = followed.finalUrl;

  // Selection: the header is authoritative where both carriers declare.
  // A page may declare one sheet per sheet type ("Several Sheets for one
  // page"): condition (b) holds when any of its links, resolved and
  // followed, is the URL the sheet was fetched from.
  const chosen: LinkRef[] = headerRefs.length > 0 ? headerRefs : headRefs.length > 0 ? headRefs : bodyPick.carriers;
  const carrier = headerRefs.length > 0 ? 'Link header' : headRefs.length > 0 ? 'page head' : 'page body';
  if (chosen.length === 0) {
    return unattributed(bodyPick.rejected.length > 0
      ? `${pageUrl} declares no sheet in its Link header or head, and its body link is not a carrier: ${bodyPick.rejected.map(([ref, why]) => `${resolve(ref.href, pageUrl) ?? ref.href} (${why})`).join('; ')}`
      : `${pageUrl} declares no sheet`);
  }
  const declaredUrls: string[] = [];
  let lastProblem: string | undefined;
  for (const ref of chosen) {
    const declaredRaw = resolve(ref.href, pageUrl);
    if (declaredRaw === undefined) { lastProblem = `${ref.href} does not resolve to a URL`; continue; }
    if (!allowedProtocols.includes(new URL(declaredRaw).protocol)) { lastProblem = `${declaredRaw} does not use ${allowedProtocols.join(' or ')}`; continue; }
    // The declaration's own redirects: F is where the sheet came from, so the declared URL is followed the same way.
    let declaredFinal: string;
    try {
      const target = await fetchFollowing(declaredRaw, { method: 'HEAD', headers: { accept: `${SHEET_MEDIA_TYPE}, application/json;q=0.9` } }, fetcher, allowedProtocols);
      await target.response.body?.cancel();
      declaredFinal = target.finalUrl;
    } catch (error) {
      lastProblem = `${declaredRaw} could not be followed (${(error as Error).name === 'TimeoutError' ? 'no response in time' : ((error as Error).message || 'the URL could not be fetched')})`;
      continue;
    }
    const declared = normaliseUrl(declaredFinal) ?? declaredFinal;
    if (declared === checked) {
      return { status: 'attributed', via: 'back_link', origin, checked_url: checked, declared_url: declared, reason: null };
    }
    declaredUrls.push(declared);
  }
  if (declaredUrls.length === 0) return unattributed(`${pageUrl} declares ${chosen.map((r) => r.href).join(', ')} in its ${carrier}; ${lastProblem ?? 'none could be followed'}`);
  return unattributed(
    declaredUrls.length === 1
      ? `${pageUrl} declares ${declaredUrls[0]}, which is not the URL the sheet was fetched from`
      : `${pageUrl} declares ${declaredUrls.length} sheets in its ${carrier} (${declaredUrls.join(', ')}), none of which is the URL the sheet was fetched from`,
    declaredUrls[0]);
}
