/**
 * The reader's view of a sheet (/pagefront/commerce/read): every field of
 * the envelope and of the data block, in the sheet's own order and
 * nesting, with a label, a link to the term's definition and a kind for
 * each value. DOM-free, so it is unit-tested against the case-study
 * sheets (test/sheet-view.test.mjs). The page draws the merchant view
 * built from it (merchant-view.ts), which drops the technical members and
 * the definition links.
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
  /** What to show instead of the value, when the value is a link target. */
  text?: string;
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
  /** What every entry states alike, said once (the merchant view's offers). */
  common?: ItemView[];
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

/** The reader page, and the address that opens a sheet there. */
export const READER_PATH = '/pagefront/commerce/read';

export function readerHref(sheetUrl: string): string {
  return `${READER_PATH}?url=${encodeURIComponent(sheetUrl)}`;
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
    if (typeof r['@type'] === 'string') return `${typeName(r['@type'])} ${i + 1}`;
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

/* ---- Groups ------------------------------------------------------------
 * The reader shows a sheet's top-level fields in groups a merchant reads
 * by: identity, description, characteristics, variants, offers and so on
 * (decided with the user, 2026-12-09). Each group lists the keys it takes,
 * in the order shown; a key no group names goes to "Other fields". The
 * merchant view (merchant-view.ts) then drops what is technical. A declared absence on the data block shows in
 * the group of the property it names; nested declarations (on a variant,
 * on an offer) stay where they sit. The envelope and `@context` make the
 * "Sheet" group.
 */

export type LaidOutType = 'product' | 'organization' | 'collection' | 'feed';

interface GroupDef {
  id: string;
  title: string;
  keys: string[];
}

const GROUPS: Record<LaidOutType, GroupDef[]> = {
  product: [
    { id: 'identity', title: 'Identity', keys: ['@type', '@id', 'name', 'url', 'sku', 'gtin', 'gtin8', 'gtin12', 'gtin13', 'gtin14', 'mpn', 'productID', 'productGroupID', 'inLanguage', 'pagefront:availableLanguages'] },
    { id: 'description', title: 'Description and media', keys: ['description', 'pagefront:productHighlights', 'pagefront:featureGroup', 'image', 'video', 'pagefront:document'] },
    { id: 'characteristics', title: 'Characteristics', keys: ['category', 'color', 'material', 'pagefront:materialComposition', 'pagefront:fabricComposition', 'weight', 'width', 'height', 'depth', 'pagefront:sizeChart', 'pagefront:sizeRecommendation', 'pagefront:suitability', 'additionalProperty', 'pagefront:construction', 'pagefront:gemstone', 'pagefront:careInstructions', 'countryOfOrigin', 'pagefront:packQuantity', 'pagefront:adultContent'] },
    { id: 'variants', title: 'Variants', keys: ['variesBy', 'hasVariant', 'isVariantOf'] },
    { id: 'offers', title: 'Offers', keys: ['offers', 'pagefront:configurator', 'pagefront:madeToOrderTerms', 'pagefront:manufacturerWarranty'] },
    { id: 'makers', title: 'Brand and makers', keys: ['brand', 'manufacturer', 'pagefront:legalEntity', 'pagefront:manufacturingChain'] },
    { id: 'compliance', title: 'Compliance', keys: ['hasCertification', 'pagefront:safetyWarning', 'pagefront:safetyNotice', 'hasEnergyConsumptionDetails'] },
    { id: 'related', title: 'Q&A and related', keys: ['question', 'aggregateRating', 'review', 'subjectOf', 'pagefront:relatedProduct', 'isRelatedTo', 'isSimilarTo', 'isPartOf', 'hasPart'] },
  ],
  organization: [
    { id: 'identity', title: 'Identity', keys: ['@type', '@id', 'name', 'legalName', 'url', 'pagefront:commerceRole', 'slogan', 'description', 'logo', 'foundingDate', 'numberOfEmployees', 'parentOrganization', 'subOrganization', 'inLanguage', 'pagefront:availableLanguages'] },
    { id: 'legal', title: 'Legal identifiers', keys: ['iso6523Code', 'identifier', 'vatID', 'taxID', 'leiCode', 'duns', 'globalLocationNumber', 'hasCertification'] },
    { id: 'contact', title: 'Contact', keys: ['address', 'telephone', 'email', 'contactPoint', 'sameAs', 'pagefront:socialAccount', 'location'] },
    { id: 'brands', title: 'Brands and resellers', keys: ['brand', 'pagefront:authorizedResellers'] },
    { id: 'terms', title: 'Selling terms', keys: ['hasMerchantReturnPolicy', 'pagefront:fulfillmentTerms', 'paymentAccepted', 'pagefront:checkoutHosts', 'pagefront:liveState'] },
    { id: 'catalogue', title: 'Catalogue', keys: ['pagefront:catalogFeed', 'hasOfferCatalog'] },
    { id: 'qa', title: 'Q&A', keys: ['question', 'aggregateRating', 'subjectOf'] },
  ],
  collection: [
    { id: 'identity', title: 'Identity', keys: ['@type', '@id', 'name', 'url', 'pagefront:collectionKind', 'inLanguage', 'pagefront:availableLanguages'] },
    { id: 'description', title: 'Description and media', keys: ['description', 'image'] },
    { id: 'members', title: 'Members', keys: ['hasPart'] },
    { id: 'hierarchy', title: 'Hierarchy and brand', keys: ['isPartOf', 'brand'] },
  ],
  feed: [
    { id: 'about', title: 'About the feed', keys: ['@type', '@id', 'name', 'url', 'description', 'inLanguage', 'pagefront:market', 'pagefront:coverage', 'numberOfItems', 'provider', 'dateModified', 'license', 'pagefront:availableFeeds'] },
    { id: 'elements', title: 'Offers', keys: ['dataFeedElement'] },
  ],
};

/** Lists shown as a table, one row per entry: variants and collection members. */
export const TABLE_KEYS = new Set(['hasVariant', 'hasPart', 'offers']);

/**
 * A list shown as a table: variants, collection members, and any list
 * whose entries are all objects of plain values (measurements, opening
 * hours, language siblings).
 */
export function isTable(list: ListView): boolean {
  if (list.items.length === 0) return false;
  if (TABLE_KEYS.has(list.key)) return true;
  return list.items.every((e) => e.kind === 'node' && e.children.every((c) => c.kind === 'field'));
}

/** A declared absence of the data block, shown in the group of the property it names. */
export interface AbsenceView {
  kind: 'absence';
  key: 'pagefront:absent';
  /** The property declared absent, as the entry names it. */
  property: string;
  reason?: string;
  /** The entry's other members (note, method, contact...). */
  details: ItemView[];
}

export type GroupItem = ItemView | AbsenceView;

export interface GroupView {
  id: string;
  title: string;
  items: GroupItem[];
}

export interface Hero {
  name?: string;
  /** The first https picture of `image` (or `logo`). */
  image?: string;
  /** The data block's `description`, when it is a plain string; it then shows here alone. */
  description?: string;
}

export interface GroupedSheet {
  hero: Hero;
  groups: GroupView[];
}

function firstImage(item: ItemView | undefined): string | undefined {
  if (!item) return undefined;
  if (item.kind === 'field') return item.valueKind === 'image' ? item.value : undefined;
  if (item.kind === 'list') {
    for (const entry of item.items) {
      const found = firstImage(entry);
      if (found) return found;
    }
    return undefined;
  }
  for (const key of ['contentUrl', 'url', 'thumbnailUrl']) {
    const child = item.children.find((c) => c.key === key);
    if (child?.kind === 'field' && webUrl(child.value)?.protocol === 'https:') return child.value;
  }
  return undefined;
}

/** An entry of `pagefront:absent` as the property it names, the reason and the rest; null when it names none. */
export function absenceOf(entry: ItemView): AbsenceView | null {
  if (entry.kind !== 'node') return null;
  const property = entry.children.find((c) => c.key === 'property');
  if (property?.kind !== 'field') return null;
  const reason = entry.children.find((c) => c.key === 'reason');
  return {
    kind: 'absence',
    key: 'pagefront:absent',
    property: property.value,
    reason: reason?.kind === 'field' ? reason.value : undefined,
    details: entry.children.filter((c) => c !== property && c !== reason),
  };
}

/** The view's fields sorted into the groups of its type, with the hero above them. */
export function groupView(view: SheetView, type: LaidOutType): GroupedSheet {
  const children = view.data?.children ?? [];
  const byKey = new Map(children.map((c) => [c.key, c]));
  const hero: Hero = { name: view.name };
  const imageKey = type === 'organization' ? 'logo' : 'image';
  hero.image = firstImage(byKey.get(imageKey));
  const description = byKey.get('description');
  if (description?.kind === 'field' && description.valueKind === 'text') hero.description = description.value;

  const placed = new Set<string>(['@context', 'pagefront:absent']);
  if (hero.description !== undefined) placed.add('description');
  const groups: GroupView[] = GROUPS[type].map((def) => {
    const items: GroupItem[] = [];
    for (const key of def.keys) {
      const item = byKey.get(key);
      if (item && !placed.has(key)) {
        items.push(item);
        placed.add(key);
      }
    }
    return { id: def.id, title: def.title, items };
  });

  // Each declaration of the data block joins the group of its property,
  // after that group's fields; one naming a property no group takes, or
  // malformed, stays in the Sheet group.
  const sheetItems: GroupItem[] = [...view.envelope];
  const context = byKey.get('@context');
  if (context) sheetItems.push(context);
  const absent = byKey.get('pagefront:absent');
  if (absent) {
    const entries = absent.kind === 'list' ? absent.items : [absent];
    const leftover: ItemView[] = [];
    for (const entry of entries) {
      const absence = absenceOf(entry);
      const home = absence && groups.find((g, i) => GROUPS[type][i].keys.includes(absence.property));
      if (absence && home) home.items.push(absence);
      else leftover.push(entry);
    }
    if (absent.kind !== 'list') sheetItems.push(absent);
    else if (leftover.length > 0) sheetItems.push({ ...absent, items: leftover });
  }
  groups.push({ id: 'sheet', title: 'Sheet', items: sheetItems });

  const other = children.filter((c) => !placed.has(c.key));
  if (other.length > 0) groups.push({ id: 'other', title: 'Other fields', items: other });

  return { hero, groups: groups.filter((g) => g.items.length > 0) };
}

export interface TableColumn {
  key: string;
  label: string;
  termHref?: string;
}

/**
 * A table of a list's entries: one column per plain field any entry
 * carries, in first-seen order; `rest` is true when some entry carries a
 * nested object or list, which the row then shows below its cells.
 */
export function tableOf(list: ListView): { columns: TableColumn[]; rest: boolean } {
  const columns: TableColumn[] = [];
  const seen = new Set<string>();
  let rest = false;
  for (const entry of list.items) {
    if (entry.kind !== 'node') {
      rest = true;
      continue;
    }
    for (const child of entry.children) {
      if (child.kind !== 'field') {
        rest = true;
        continue;
      }
      if (!seen.has(child.key)) {
        seen.add(child.key);
        columns.push({ key: child.key, label: child.label, termHref: child.termHref });
      }
    }
  }
  return { columns, rest };
}

/* ---- Presentation helpers ------------------------------------------------ */

/** A type as the reader shows it: "pagefront:SizeChart" → "SizeChart". */
export function typeName(type: string): string {
  return type.startsWith(PREFIX) ? type.slice(PREFIX.length) : type;
}

/** A picture or a video, shown as a thumbnail linked to the media, with its roles. */
export interface MediaView {
  thumb: string;
  href: string;
  roles: string[];
  caption?: string;
}

function fieldValue(node: NodeView, key: string): string | undefined {
  const child = node.children.find((c) => c.key === key);
  return child?.kind === 'field' ? child.value : undefined;
}

function https(value: string | undefined): string | undefined {
  return value !== undefined && webUrl(value)?.protocol === 'https:' ? value : undefined;
}

/**
 * The thumbnail of an image field, an ImageObject or a VideoObject, or
 * null when it has no https picture to show. Roles are the
 * `additionalProperty` entries named "role" ("Image roles" in product.md).
 */
export function mediaOf(item: ItemView): MediaView | null {
  if (item.kind === 'field') return item.valueKind === 'image' ? { thumb: item.value, href: item.value, roles: [] } : null;
  if (item.kind !== 'node' || (item.type !== 'ImageObject' && item.type !== 'VideoObject')) return null;
  const source = item.type === 'ImageObject'
    ? https(fieldValue(item, 'contentUrl')) ?? https(fieldValue(item, 'url'))
    : undefined;
  const thumb = https(fieldValue(item, 'thumbnailUrl')) ?? source;
  if (!thumb) return null;
  const target = source ?? [fieldValue(item, 'url'), fieldValue(item, 'embedUrl'), fieldValue(item, 'contentUrl')].find((v) => v !== undefined && webUrl(v));
  const roles: string[] = [];
  const properties = item.children.find((c) => c.key === 'additionalProperty');
  const entries = properties?.kind === 'list' ? properties.items : properties ? [properties] : [];
  for (const entry of entries) {
    if (entry.kind === 'node' && fieldValue(entry, 'name') === 'role') {
      const value = fieldValue(entry, 'value');
      if (value) roles.push(value);
    }
  }
  return { thumb, href: target ?? thumb, roles, caption: fieldValue(item, 'caption') };
}

/** A size chart's measurements as a table: a row per measurement, a column per size. */
export interface SizeTable {
  unit?: string;
  sizes: string[];
  rows: { name: string; values: string[] }[];
}

/** The size table of a node carrying `measurements` with per-size `values`, or null when the shape differs. */
export function sizeTableOf(node: NodeView): SizeTable | null {
  const measurements = node.children.find((c) => c.key === 'measurements');
  if (measurements?.kind !== 'list' || measurements.items.length === 0) return null;
  const sizes: string[] = [];
  const declared = node.children.find((c) => c.key === 'sizes');
  if (declared?.kind === 'list') for (const s of declared.items) if (s.kind === 'field') sizes.push(s.value);
  const rows: SizeTable['rows'] = [];
  for (const entry of measurements.items) {
    if (entry.kind !== 'node') return null;
    const values = entry.children.find((c) => c.key === 'values');
    if (values?.kind !== 'node' || values.children.some((c) => c.kind !== 'field')) return null;
    if (entry.children.some((c) => !['@type', 'name', 'values'].includes(c.key))) return null;
    for (const v of values.children) if (!sizes.includes(v.key)) sizes.push(v.key);
    rows.push({ name: fieldValue(entry, 'name') ?? entry.label, values: [] });
  }
  measurements.items.forEach((entry, i) => {
    const values = (entry as NodeView).children.find((c) => c.key === 'values') as NodeView;
    rows[i].values = sizes.map((size) => fieldValue(values, size) ?? '');
  });
  return { unit: fieldValue(node, 'unitCode'), sizes, rows };
}

/** The keys a size table shows, so the rest of the chart is drawn beside it. */
export const SIZE_TABLE_KEYS = new Set(['sizes', 'measurements', 'unitCode']);
