/**
 * The reader's view of a sheet (/pagefront/commerce/read): every field of
 * the envelope and of the data block, in the sheet's own order and
 * nesting, with a label, a link to the term's definition and a kind for
 * each value. DOM-free, so it is unit-tested against the case-study
 * sheets (test/sheet-view.test.mjs); sheet-render.ts draws it.
 *
 * A label links to its definition: a `pagefront:` key to its term IRI
 * under /pagefront/vocabulary/ (which sends a browser to the vocabulary
 * entry, worker/vocabulary.ts), a key inside a pagefront object to the
 * same when the vocabulary defines it as a member, and any other key of
 * the data block to schema.org. The caller passes the vocabulary's
 * property and member names (collectTerms in vocabulary-terms.mjs, read
 * at build time), so this module carries no copy of the vocabulary.
 *
 * Only an absolute http or https string becomes a link, and only an https
 * one under an image key becomes a picture; anything else is text.
 */
export const VOCABULARY = 'https://themachineweb.org/pagefront/vocabulary/';
const PREFIX = 'pagefront:';

/** Keys whose https values are pictures, wherever they sit. */
export const IMAGE_KEYS = new Set(['image', 'logo', 'contentUrl', 'thumbnailUrl']);

export type ValueKind = 'url' | 'image' | 'text';

export interface FieldView {
  kind: 'field';
  key: string;
  label: string;
  termHref?: string;
  value: string;
  valueKind: ValueKind;
}
export interface NodeView {
  kind: 'node';
  key: string;
  label: string;
  termHref?: string;
  /** The node's @type, when it has one. */
  type?: string;
  children: ItemView[];
}
export interface ListView {
  kind: 'list';
  key: string;
  label: string;
  termHref?: string;
  items: ItemView[];
}
export type ItemView = FieldView | NodeView | ListView;

export interface SheetView {
  /** The data block's name, when it is a plain string. */
  name?: string;
  /** Every top-level key but `data`, in order. */
  envelope: ItemView[];
  /** The data block, or undefined when the sheet has none. */
  data?: NodeView;
}

export interface SheetLink {
  url: string;
  /** The `name` beside the link, when there is one. */
  name?: string;
  /** Where the link sits, as labels: "Brand › Seller". */
  path: string;
}

const SPECIAL_LABELS: Record<string, string> = {
  '@type': 'Type',
  '@id': 'Identifier',
  '@context': 'Context',
  '@value': 'Value',
  '@language': 'Language',
  $schema: 'Schema',
  schema_org_version: 'Schema.org version',
};

/** "pagefront:materialComposition" → "Material composition"; "canonical_url" → "Canonical URL". */
export function labelOf(key: string): string {
  if (SPECIAL_LABELS[key]) return SPECIAL_LABELS[key];
  const bare = key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key;
  const words = bare
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (/^(url|id|iso\d*|gtin\d*|mpn|sku|vat|gs1)$/.test(lower) || /^[A-Z0-9]{2,}$/.test(w)) return w.toUpperCase();
      return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    });
  return words.join(' ');
}

/**
 * The definition a key links to. `inPagefront` is true below a
 * `pagefront:` key, where a bare key is a member of the pagefront object
 * when the vocabulary lists it. Envelope keys and `@` keywords have none.
 */
export function termHref(key: string, inPagefront: boolean, terms: ReadonlySet<string>): string | undefined {
  if (key.startsWith('@') || key.startsWith('$')) return undefined;
  if (key.startsWith(PREFIX)) return VOCABULARY + key.slice(PREFIX.length);
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key)) return undefined;
  if (inPagefront && terms.has(key)) return VOCABULARY + key;
  return `https://schema.org/${key}`;
}

/** An absolute http(s) URL, or null. */
export function webUrl(value: string): URL | null {
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

export function valueKind(key: string, value: unknown): ValueKind {
  if (typeof value !== 'string') return 'text';
  const url = webUrl(value);
  if (!url) return 'text';
  return IMAGE_KEYS.has(key) && url.protocol === 'https:' ? 'image' : 'url';
}

function scalarText(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return value;
  return String(value);
}

interface Ctx {
  terms: ReadonlySet<string>;
  /** Below a pagefront: key, and so inside a pagefront object. */
  inPagefront: boolean;
  /** Inside the data block, where keys have definitions. */
  inData: boolean;
}

function itemOf(key: string, value: unknown, label: string, ctx: Ctx): ItemView {
  const href = ctx.inData ? termHref(key, ctx.inPagefront, ctx.terms) : undefined;
  const below: Ctx = { ...ctx, inPagefront: ctx.inPagefront || key.startsWith(PREFIX) };
  if (Array.isArray(value)) {
    return {
      kind: 'list',
      key,
      label,
      termHref: href,
      // An element of a list keeps the list's key: an image list's
      // strings are images, a hasVariant list's objects are variants.
      items: value.map((element, i) => itemOf(key, element, elementLabel(element, i), below)),
    };
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const type = typeof record['@type'] === 'string' ? (record['@type'] as string) : undefined;
    return {
      kind: 'node',
      key,
      label,
      termHref: href,
      type,
      children: Object.entries(record).map(([k, v]) => itemOf(k, v, labelOf(k), below)),
    };
  }
  return { kind: 'field', key, label, termHref: href, value: scalarText(value), valueKind: valueKind(key, value) };
}

/** A list element's label: its name, else its type, else its position. */
function elementLabel(element: unknown, i: number): string {
  if (element !== null && typeof element === 'object' && !Array.isArray(element)) {
    const r = element as Record<string, unknown>;
    if (typeof r.name === 'string' && r.name) return r.name;
    if (typeof r['@type'] === 'string') return `${r['@type']} ${i + 1}`;
  }
  return `${i + 1}`;
}

/** The view of a parsed sheet: every key, in order. */
export function buildView(sheet: Record<string, unknown>, terms: ReadonlySet<string>): SheetView {
  const envelopeCtx: Ctx = { terms, inPagefront: false, inData: false };
  const envelope = Object.entries(sheet)
    .filter(([k]) => k !== 'data')
    .map(([k, v]) => itemOf(k, v, labelOf(k), envelopeCtx));
  const raw = sheet.data;
  let data: NodeView | undefined;
  let name: string | undefined;
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    data = itemOf('data', raw, 'Data', { terms, inPagefront: false, inData: true }) as NodeView;
    const n = (raw as Record<string, unknown>).name;
    if (typeof n === 'string' && n) name = n;
  }
  return { name, envelope, data };
}

/** Every `pagefront:sheetUrl` the data block states with an https value, in document order. */
export function sheetLinks(sheet: Record<string, unknown>): SheetLink[] {
  const links: SheetLink[] = [];
  const walk = (value: unknown, path: string[]): void => {
    if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, [...path, elementLabel(v, i)]));
      return;
    }
    if (value === null || typeof value !== 'object') return;
    const record = value as Record<string, unknown>;
    const target = record['pagefront:sheetUrl'];
    if (typeof target === 'string') {
      const url = webUrl(target);
      if (url && url.protocol === 'https:') {
        links.push({ url: url.href, name: typeof record.name === 'string' ? record.name : undefined, path: path.join(' › ') });
      }
    }
    for (const [k, v] of Object.entries(record)) {
      if (k !== 'pagefront:sheetUrl') walk(v, [...path, labelOf(k)]);
    }
  };
  walk(sheet.data, []);
  return links;
}
