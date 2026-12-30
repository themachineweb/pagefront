/**
 * The reader's merchant view (decided with the user, 2026-12-09): the
 * sheet as a merchant skims it, with nothing technical. groupView
 * (sheet-view.ts) sorts the fields; this module turns each group into
 * what a person reads:
 *
 * - JSON-LD and envelope machinery goes: types, identifiers, contexts,
 *   the envelope, sheet links (listed apart, under "Linked sheets").
 * - Values read as words: "In stock" for https://schema.org/InStock,
 *   "France" for FR, "French" for fr, "850 g" for a quantity, "€195.00
 *   incl. VAT" for a price, "Brand owner" for brand_owner, "Yes" for true.
 * - A reference to another node by @id reads as that node's name; a
 *   reference to a variant as the variant's name.
 * - Name/value properties (additionalProperty and the like) become fields
 *   of their own: "Fit: droite".
 * - A declared absence reads as the fact and what the publisher says of
 *   it, on whatever node it sits: "Estimated delivery: Not disclosed".
 * - What every offer shares is said once, under the offers.
 *
 * Pictures and size charts keep their shape: sheet-render.ts draws them.
 * DOM-free and unit-tested (test/merchant-view.test.mjs).
 */
import { absenceOf, labelOf, mediaOf, readerHref, SIZE_TABLE_KEYS, sizeTableOf, webUrl } from './sheet-view.ts';
import type { AbsenceView, FieldView, GroupedSheet, Hero, ItemView, ListView, NodeView, SheetLink } from './sheet-view.ts';

/** Keys a merchant has no use for. */
const HIDDEN = new Set(['@type', '@id', '@context', '$schema', 'pagefront:sheetUrl']);

/** Labels that read better to a merchant than the property's own name. */
const LABELS: Record<string, string> = {
  url: 'Page',
  inLanguage: 'Language',
  'pagefront:availableLanguages': 'Languages',
  hasVariant: 'Variants',
  isVariantOf: 'Family',
  itemOffered: 'Item',
  acceptedPaymentMethod: 'Payment methods',
  paymentAccepted: 'Payment methods',
  openingHoursSpecification: 'Opening hours',
  hasMerchantReturnPolicy: 'Returns',
  'pagefront:estimatedDelivery': 'Estimated delivery',
  'pagefront:commerceRole': 'Role',
  'pagefront:materialComposition': 'Composition',
  'pagefront:legalEntity': 'Legal entities',
  'pagefront:manufacturingChain': 'Made in',
  hasCertification: 'Certifications',
  iso6523Code: 'ISO 6523 code',
  provider: 'Published by',
  dateModified: 'Updated',
  'pagefront:market': 'Market',
  'pagefront:coverage': 'Coverage',
  numberOfItems: 'Offers listed',
  'pagefront:availableFeeds': 'Other feeds',
  'pagefront:catalogFeed': 'Catalog feeds',
  dataFeedElement: 'Offers',
};

/** UN/CEFACT unit codes, as people write them. */
export const UNITS: Record<string, string> = {
  GRM: 'g', KGM: 'kg', CMT: 'cm', MMT: 'mm', MTR: 'm', LTR: 'L', MLT: 'ml', INH: 'in', LBR: 'lb', ONZ: 'oz',
};

/** UN/CEFACT time units, singular and plural: "1 year", "2 years". */
const TIME_UNITS: Record<string, [string, string]> = {
  ANN: ['year', 'years'], MON: ['month', 'months'], WEE: ['week', 'weeks'], DAY: ['day', 'days'], HUR: ['hour', 'hours'],
};

/** A unit code in words for an amount: "kg", "years". */
export function unitWords(code: string, amount?: string): string {
  const time = TIME_UNITS[code];
  if (time) return Number(amount) === 1 ? time[0] : time[1];
  return UNITS[code] ?? code;
}

/** Schema.org return-policy terms, in the words a shopper reads. */
const TERMS_IN_WORDS: Record<string, string> = {
  MerchantReturnFiniteReturnWindow: 'Returns accepted within a set period',
  MerchantReturnUnlimitedWindow: 'Returns accepted at any time',
  MerchantReturnNotPermitted: 'No returns',
  MerchantReturnUnspecified: 'Not stated',
  FreeReturn: 'Free returns',
  ReturnShippingFees: 'The shopper pays the return shipping',
  ReturnFeesCustomerResponsibility: 'The shopper pays the return costs',
  RestockingFees: 'A restocking fee applies',
  ReturnByMail: 'Returned by mail',
  ReturnInStore: 'Returned in store',
  ReturnAtKiosk: 'Returned at a kiosk',
  ReturnLabelDownloadAndPrint: 'Return label to download and print',
  ReturnLabelInBox: 'Return label in the box',
  ReturnLabelCustomerResponsibility: 'The shopper provides the return label',
};

/** The five reasons of a declared absence, in words. */
const REASONS: Record<string, string> = {
  none: 'None',
  notApplicable: 'Not applicable',
  undisclosed: 'Not disclosed',
  onRequest: 'On request',
  varies: 'Varies',
};

/** How a fact given on request is obtained; `unspecified` adds nothing to the contact. */
const REQUEST_ROUTES: Record<string, string> = {
  authorized_retailer: 'from an authorized retailer',
  dealer_network: 'from the dealer network',
  quote_form: 'through a quote form',
  email: 'by email',
  phone: 'by phone',
};

const COUNTRY_KEYS = new Set(['countryOfOrigin', 'addressCountry', 'country', 'areaServed', 'applicableCountry', 'eligibleRegion']);
/** Fields whose values are words from a closed list, written in lower case: role, stage, platform. */
const ENUM_KEYS = new Set(['role', 'stage', 'platform', 'pagefront:commerceRole', 'variesBy', 'fitProfile', 'scope', 'pagefront:collectionKind', 'reason', 'method', 'pagefront:coverage']);
const LANGUAGE_KEYS = new Set(['inLanguage', 'lang']);

export function labelFor(key: string): string {
  return LABELS[key] ?? labelOf(key);
}

function displayName(kind: 'region' | 'language', code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: kind }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** A value as words: enumerations, codes, dates and booleans. */
export function valueText(key: string, value: string): string {
  const term = /^https?:\/\/schema\.org\/([A-Za-z]+)$/.exec(value);
  if (term && TERMS_IN_WORDS[term[1]]) return TERMS_IN_WORDS[term[1]];
  if (term) return labelOf(key === 'itemCondition' ? term[1].replace(/Condition$/, '') : term[1]);
  if (COUNTRY_KEYS.has(key) && /^[A-Z]{2}$/.test(value)) return displayName('region', value);
  if (LANGUAGE_KEYS.has(key) && /^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(value)) return displayName('language', value);
  if (value === 'true') return 'Yes';
  if (value === 'false') return 'No';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(date.getTime())) return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  // An enumerated word: brand_owner, true_to_size anywhere; knitting where the field is an enumeration.
  if (/^[a-z]+(_[a-z0-9]+)+$/.test(value) || (ENUM_KEYS.has(key) && /^[a-z]+$/.test(value))) return labelOf(value);
  return value;
}

export function priceText(price: string, currency: string | undefined): string {
  const amount = Number(price);
  if (!currency || Number.isNaN(amount)) return currency ? `${price} ${currency}` : price;
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount);
  } catch {
    return `${price} ${currency}`;
  }
}

function field(key: string, label: string, value: string, href?: string): FieldView {
  return href
    ? { kind: 'field', key, label, value: href, text: value, valueKind: 'url' }
    : { kind: 'field', key, label, value, valueKind: 'text' };
}

function child(node: NodeView, key: string): ItemView | undefined {
  return node.children.find((c) => c.key === key);
}

function text(node: NodeView, key: string): string | undefined {
  const c = child(node, key);
  return c?.kind === 'field' ? c.value : undefined;
}

function visible(node: NodeView): ItemView[] {
  return node.children.filter((c) => !HIDDEN.has(c.key));
}

interface Ctx {
  /** The name of every node the sheet names, by @id. */
  names: Map<string, string>;
}

/** Every @id in the sheet that comes with a name. */
function collectNames(items: ItemView[], names: Map<string, string>): void {
  for (const item of items) {
    if (item.kind === 'node') {
      const id = text(item, '@id');
      const name = text(item, 'name');
      if (id && name && !names.has(id)) names.set(id, name);
      collectNames(item.children, names);
    } else if (item.kind === 'list') collectNames(item.items, names);
  }
}

/** A quantity as one line: "850 g (En taille L)", "75–95 kg". */
function quantityText(node: NodeView): string | undefined {
  const keys = visible(node).map((c) => c.key);
  const allowed = new Set(['value', 'unitCode', 'unitText', 'description', 'minValue', 'maxValue', 'currency']);
  if (keys.length === 0 || keys.some((k) => !allowed.has(k))) return undefined;
  const value = text(node, 'value');
  const min = text(node, 'minValue');
  const max = text(node, 'maxValue');
  if (value === undefined && min === undefined && max === undefined) return undefined;
  const currency = text(node, 'currency');
  if (currency && value !== undefined) return priceText(value, currency);
  const code = text(node, 'unitCode');
  const unit = text(node, 'unitText') ?? (code ? unitWords(code, value ?? max ?? min) : undefined);
  const amount = value ?? (min !== undefined && max !== undefined ? `${min}–${max}` : min !== undefined ? `from ${min}` : `up to ${max}`);
  const description = text(node, 'description');
  // An option's code reads as words: "Three quarter pave (Pavé)".
  return `${valueText('value', amount)}${unit ? ` ${unit}` : ''}${description ? ` (${description})` : ''}`;
}

/** A composition entry as one line: "100% laine mérinos extra-fine". */
function shareText(node: NodeView): string | undefined {
  const keys = visible(node).map((c) => c.key);
  const material = text(node, 'material');
  const percentage = text(node, 'percentage');
  if (!material || keys.some((k) => k !== 'material' && k !== 'percentage')) return undefined;
  return percentage ? `${percentage}% ${material}` : material;
}

/** A delivery estimate as one line: the merchant's own sentence, else the dates. */
function deliveryText(node: NodeView): string | undefined {
  const keys = visible(node).map((c) => c.key);
  if (keys.length === 0 || keys.some((k) => !['earliest', 'latest', 'description'].includes(k))) return undefined;
  const description = text(node, 'description');
  if (description) return description;
  const earliest = text(node, 'earliest');
  const latest = text(node, 'latest');
  const day = (v: string | undefined) => (v ? valueText('date', v) : undefined);
  return [day(earliest), day(latest)].filter(Boolean).join(' – ') || undefined;
}

/** A postal address as one line. */
function addressText(node: NodeView): string | undefined {
  if (text(node, '@type') !== 'PostalAddress') return undefined;
  const country = text(node, 'addressCountry');
  const parts = [
    text(node, 'streetAddress'),
    [text(node, 'postalCode'), text(node, 'addressLocality')].filter(Boolean).join(' '),
    text(node, 'addressRegion'),
    country ? valueText('addressCountry', country) : undefined,
  ].filter((p): p is string => Boolean(p));
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/** A market as one line: "France, prices in EUR". */
function marketText(country: string | undefined, currency: string | undefined): string | undefined {
  const parts = [
    country ? valueText('addressCountry', country) : undefined,
    currency ? `prices in ${currency}` : undefined,
  ].filter((p): p is string => Boolean(p));
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/** A feed entry (a DataFeed with its address, language, market and, where given, its count) as one line: "France, prices in EUR, in French, 120 offers". */
function feedEntryText(node: NodeView): string | undefined {
  if (text(node, '@type') !== 'DataFeed') return undefined;
  if (visible(node).some((c) => !['url', 'inLanguage', 'pagefront:market', 'numberOfItems'].includes(c.key))) return undefined;
  const market = child(node, 'pagefront:market');
  const where = market?.kind === 'node' ? marketText(text(market, 'addressCountry'), text(market, 'priceCurrency')) : undefined;
  const lang = text(node, 'inLanguage');
  const count = text(node, 'numberOfItems');
  const counted = count !== undefined && /^\d+$/.test(count) ? plural(Number(count), 'offer', 'offers') : undefined;
  const parts = [where, lang ? `in ${valueText('inLanguage', lang)}` : undefined, counted].filter((p): p is string => Boolean(p));
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/** A name/value property: the label and the value as written. */
function propertyOf(node: NodeView): { label: string; value: string } | null {
  const type = text(node, '@type');
  if (type !== 'PropertyValue') return null;
  const name = text(node, 'name') ?? text(node, 'propertyID');
  const raw = text(node, 'pagefront:presentationValue') ?? text(node, 'presentationValue') ?? text(node, 'value');
  if (!name || raw === undefined) return null;
  const code = text(node, 'unitCode');
  const unit = text(node, 'unitText') ?? (code ? unitWords(code, raw) : undefined);
  const presented = text(node, 'pagefront:presentationValue') ?? text(node, 'presentationValue');
  return { label: labelOf(name), value: presented ? raw : `${valueText('value', raw)}${unit ? ` ${unit}` : ''}` };
}

/** Properties as fields, one per name: "Discipline: downwind, light wind wingfoiling". */
function propertyFields(list: ListView): FieldView[] | null {
  const props = list.items.map((e) => (e.kind === 'node' ? propertyOf(e) : null));
  if (props.length === 0 || props.some((p) => p === null)) return null;
  const merged = new Map<string, string[]>();
  for (const p of props as { label: string; value: string }[]) merged.set(p.label, [...(merged.get(p.label) ?? []), p.value]);
  return [...merged].map(([label, values]) => field(`property:${label}`, label, values.join(', ')));
}

/** The shared start of the names up to a separator: "Dimensions — " in "Dimensions — 7’6 x 18″". */
function sharedHead(names: string[]): string {
  if (names.length < 2) return '';
  let head = names[0];
  for (const n of names) while (!n.startsWith(head)) head = head.slice(0, -1);
  const cut = Math.max(...[' — ', ' – ', ' - ', ': '].map((sep) => (head.includes(sep) ? head.lastIndexOf(sep) + sep.length : -1)));
  return cut > 0 ? head.slice(0, cut) : '';
}

/**
 * Feature groups that each list properties (a size's dimensions, say) as
 * one table: a row per group, a column per property, what every group
 * states alike said once under it.
 */
function featureTable(list: ListView, ctx: Ctx): ListView | null {
  if (list.items.length < 2) return null;
  const rows: NodeView[] = [];
  for (const entry of list.items) {
    if (entry.kind !== 'node') return null;
    const feature = child(entry, 'feature');
    const props = feature?.kind === 'list' ? propertyFields(feature) : null;
    if (!props) return null;
    rows.push({ kind: 'node', key: entry.key, label: text(entry, 'name') ?? entry.label, children: props });
    const others = visible(entry).filter((c) => !['name', 'feature', 'sortOrder'].includes(c.key));
    rows[rows.length - 1].children.push(...others.map((c) => humanize(c, ctx)).filter((c): c is ItemView => c !== null));
  }
  const head = sharedHead(rows.map((r) => r.label));
  const items = rows.map((r) => {
    const name = r.label.slice(head.length);
    return { ...r, label: name, children: [field('name', '', name), ...r.children] };
  });
  const title = head.replace(/[\s—–:-]+$/, '');
  return shareCommon({ kind: 'list', key: list.key, label: title || labelFor(list.key), items });
}

/** Terms that read as a few statements, their values alone: a return policy, a warranty. */
const STATEMENT_TYPES = new Set(['MerchantReturnPolicy', 'WarrantyPromise']);

/**
 * A return policy or a warranty as its values, one line each, with no
 * keys: "Returns accepted within a set period", "Within 14 days". A value
 * that needs its key to be understood carries it in its words.
 */
function statementValues(node: NodeView, ctx: Ctx): FieldView[] | null {
  const type = text(node, '@type');
  if (!type || !STATEMENT_TYPES.has(type)) return null;
  const lines: FieldView[] = [];
  for (const c of visible(node)) {
    if (c.kind === 'field') {
      const v = c.value;
      if (c.key === 'merchantReturnDays') lines.push(field(c.key, '', `Within ${v} ${Number(v) === 1 ? 'day' : 'days'}`));
      else if (c.key === 'applicableCountry') lines.push(field(c.key, '', `Applies in ${valueText(c.key, v)}`));
      else if (c.valueKind === 'url' && valueText(c.key, v) === v) lines.push({ ...c, label: '' });
      else lines.push(field(c.key, '', valueText(c.key, v)));
      continue;
    }
    const h = humanize(c, ctx);
    if (!h) continue;
    if (h.kind === 'field') lines.push({ ...h, label: '' });
    else if (h.kind === 'list') for (const e of h.items) if (e.kind === 'field') lines.push({ ...e, label: '' });
  }
  return lines.length > 0 ? lines : null;
}

/** One item as the merchant reads it, or null when nothing of it is for a merchant. */
function humanize(item: ItemView, ctx: Ctx): ItemView | null {
  if (HIDDEN.has(item.key)) return null;
  const label = labelFor(item.key);

  if (item.kind === 'field') {
    if (item.valueKind === 'image') return { ...item, label };
    if (item.valueKind === 'url') {
      const words = valueText(item.key, item.value);
      return words !== item.value ? field(item.key, label, words) : { ...item, label };
    }
    return field(item.key, label, valueText(item.key, item.value));
  }

  if (item.kind === 'list') {
    if (item.items.length > 0 && item.items.every((e) => mediaOf(e))) return { ...item, label };
    const features = featureTable(item, ctx);
    if (features) return features;
    const props = propertyFields(item);
    if (props) return props.length === 1 ? { ...props[0], key: item.key } : { kind: 'node', key: item.key, label, children: props };
    const items = item.items.map((e) => humanizeEntry(e, ctx)).filter((e): e is ItemView => e !== null);
    if (items.length === 0) return null;
    const list: ListView = { kind: 'list', key: item.key, label, items };
    if (item.key === 'hasVariant') return shareCommon(list, (c) => c.key.startsWith(ABSENT));
    return item.key === 'offers' ? shareCommon(list) : list;
  }

  // A node.
  const values = statementValues(item, ctx);
  if (values) return { kind: 'list', key: item.key, label, items: values };
  if (mediaOf(item)) return { ...item, label };
  if (sizeTableOf(item)) {
    const rest = visible(item).filter((c) => !SIZE_TABLE_KEYS.has(c.key)).map((c) => humanize(c, ctx)).filter((c): c is ItemView => c !== null);
    return { ...item, label, type: undefined, children: [...rest, ...item.children.filter((c) => SIZE_TABLE_KEYS.has(c.key))] };
  }
  const line = quantityText(item) ?? addressText(item) ?? shareText(item) ?? deliveryText(item);
  if (line) return field(item.key, label, line);
  const property = propertyOf(item);
  if (property) return field(item.key, property.label, property.value);
  const id = text(item, '@id');
  const shown = visible(item);
  if (shown.length === 0) {
    const name = id ? ctx.names.get(id) : undefined;
    return name ? field(item.key, label, name) : null;
  }
  // A feed entry: its market and language, opened in the reader.
  const feed = feedEntryText(item);
  if (feed) {
    const address = text(item, 'url');
    return field(item.key, label, feed, address && webUrl(address)?.protocol === 'https:' ? readerHref(address) : undefined);
  }
  // A party or a page: its name, linked to its page when it has one.
  const name = text(item, 'name');
  const page = text(item, 'url');
  if (name && shown.every((c) => c.key === 'name' || c.key === 'url')) return field(item.key, label, name, page && webUrl(page) ? page : undefined);
  const lang = text(item, 'lang');
  if (lang && page && shown.every((c) => c.key === 'lang' || c.key === 'url')) return field(item.key, label, valueText('lang', lang), page);

  // A wrapper around one object reads as that object.
  if (shown.length === 1 && shown[0].kind === 'node') {
    const inner = humanize(shown[0], ctx);
    return inner ? { ...inner, key: item.key, label } : null;
  }
  const children = humanizeChildren(shown, ctx);
  return children.length > 0 ? { kind: 'node', key: item.key, label, children } : null;
}

/** A list entry: as an item, keeping its own title. */
function humanizeEntry(entry: ItemView, ctx: Ctx): ItemView | null {
  const out = humanize(entry, ctx);
  if (!out) return null;
  return out.kind === 'node' ? { ...out, label: entryTitle(entry, out) } : out;
}

/** An entry's title: its name, else the item it offers, else its first plain value ("Yarn spinning"). */
function entryTitle(entry: ItemView, out: NodeView): string {
  const name = entry.kind === 'node' ? text(entry, 'name') : undefined;
  if (name) return valueText('name', name);
  const item = out.children.find((c) => c.key === 'itemOffered');
  if (item?.kind === 'field') return item.text ?? item.value;
  const first = out.children.find((c): c is FieldView => c.kind === 'field' && c.valueKind === 'text');
  return first?.value ?? entry.label;
}

/** A node's members as the merchant reads them: properties spread out, prices in one line. */
function humanizeChildren(children: ItemView[], ctx: Ctx): ItemView[] {
  const out: ItemView[] = [];
  const byKey = new Map(children.map((c) => [c.key, c]));
  const price = byKey.get('price');
  const currency = byKey.get('priceCurrency');
  let vat: string | undefined;
  const spec = byKey.get('priceSpecification');
  const specs = spec?.kind === 'list' ? spec.items : spec ? [spec] : [];
  // A price specification that restates the price adds only its tax statement.
  const restates = price?.kind === 'field' && specs.length > 0 && specs.every((s) => s.kind === 'node' && text(s, 'price') === price.value && visible(s).every((c) => ['price', 'priceCurrency', 'valueAddedTaxIncluded'].includes(c.key)));
  if (restates) {
    const flags = new Set(specs.map((s) => text(s as NodeView, 'valueAddedTaxIncluded')));
    if (flags.size === 1) vat = flags.has('true') ? 'incl. VAT' : flags.has('false') ? 'excl. VAT' : undefined;
  }
  for (const c of children) {
    if (c.key === 'pagefront:absent') {
      const entries = c.kind === 'list' ? c.items : [c];
      out.push(...entries.map(absenceOf).filter((a): a is AbsenceView => a !== null).map(absenceLines));
      continue;
    }
    if (c.key === 'priceCurrency' && price?.kind === 'field') continue;
    if (c.key === 'priceSpecification' && restates) continue;
    if (c.key === 'price' && c.kind === 'field') {
      const amount = priceText(c.value, currency?.kind === 'field' ? currency.value : undefined);
      out.push(field('price', 'Price', vat ? `${amount} ${vat}` : amount));
      continue;
    }
    if (c.kind === 'list') {
      const props = propertyFields(c);
      // additionalProperty spreads into its parent: "Fit", "Season" beside "Color".
      if (props && c.key === 'additionalProperty') {
        out.push(...props);
        continue;
      }
    }
    const h = humanize(c, ctx);
    if (h) out.push(h);
  }
  return out;
}

/** What every entry states alike (every offer, every size), said once after the table; `among` narrows it to some members. */
function shareCommon(list: ListView, among: (c: ItemView) => boolean = () => true): ListView {
  const nodes = list.items.filter((e): e is NodeView => e.kind === 'node');
  if (nodes.length < 2 || nodes.length !== list.items.length) return list;
  const sig = (i: ItemView): string => JSON.stringify(i, (k, v) => (k === 'label' && typeof v === 'string' ? undefined : v));
  const first = nodes[0];
  const common = first.children.filter((c) => among(c) && nodes.every((n) => n.children.some((d) => d.key === c.key && sig(d) === sig(c))));
  if (common.length === 0) return list;
  const keys = new Set(common.map((c) => c.key));
  return {
    ...list,
    items: nodes.map((n) => ({ ...n, children: n.children.filter((c) => !keys.has(c.key)) })),
    common,
  };
}

/** The groups of the merchant view: every item in words, an absence included. */
export interface MerchantSheet {
  hero: Hero;
  groups: { id: string; title: string; items: ItemView[] }[];
}

/** The groups as the merchant reads them: the Sheet group goes, every other one is put in words. */
export function merchantGroups(grouped: GroupedSheet): MerchantSheet {
  // Every named node by @id: a seller, an organization, a variant offered.
  const names = new Map<string, string>();
  for (const g of grouped.groups) collectNames(g.items.filter((i): i is ItemView => i.kind !== 'absence'), names);
  const ctx: Ctx = { names };
  const groups: MerchantSheet['groups'] = [];
  for (const g of grouped.groups) {
    if (g.id === 'sheet') continue;
    const items = humanizeChildren(g.items.filter((i): i is ItemView => i.kind !== 'absence'), ctx);
    for (const i of g.items) if (i.kind === 'absence') items.push(absenceLines(i));
    if (items.length > 0) groups.push({ ...g, items });
  }
  return { hero: grouped.hero, groups };
}

/** The key of an absence in the merchant view: the property it is about, marked. */
const ABSENT = 'absent:';

/**
 * A declared absence under the plain name of the fact, its values alone:
 * the reason, the route when it is given on request, the note.
 */
function absenceLines(a: AbsenceView): ItemView {
  const key = `${ABSENT}${a.property}`;
  const label = labelFor(a.property);
  const detail = (k: string) => a.details.find((d) => d.key === k);
  const method = detail('method');
  const contact = detail('contact');
  const note = detail('note');
  const route = method?.kind === 'field' ? REQUEST_ROUTES[method.value] : undefined;
  const reason = a.reason ? REASONS[a.reason] ?? labelOf(a.reason) : 'Not given';
  const lines: FieldView[] = [field(key, '', route ? `${reason}, ${route}` : reason)];
  if (contact?.kind === 'node') for (const c of visible(contact)) if (c.kind === 'field') lines.push({ ...c, label: '' });
  if (note?.kind === 'field') lines.push(field(key, '', note.value));
  return lines.length === 1 ? { ...lines[0], label } : { kind: 'list', key, label, items: lines };
}

/** Linked sheets, one per sheet, with the places that link to it, by their last step ("Brand", "Seller"). */
export function linkPlaces(links: SheetLink[]): { url: string; name?: string; places: string[] }[] {
  const bySheet = new Map<string, { name?: string; places: Set<string> }>();
  for (const l of links) {
    const entry = bySheet.get(l.url) ?? { name: l.name, places: new Set<string>() };
    entry.name ??= l.name;
    const last = l.path.split(' › ').pop() ?? l.path;
    entry.places.add(last);
    bySheet.set(l.url, entry);
  }
  return [...bySheet].map(([url, e]) => ({ url, name: e.name, places: [...e.places] }));
}

/* ---- The product at a glance -------------------------------------------- */

/** One purchasable option: a size (or whatever the variants vary by) and its stock. */
export interface OptionView {
  label: string;
  status?: string;
  /** False when the offer says the option cannot be bought now. */
  available: boolean;
}

/** What the hero says about a product: its price, its options and their stock, its brand. */
export interface ProductSummary {
  price?: string;
  options: OptionView[];
  /** The stock in a sentence: "S, M, L, XL: limited availability. XXL: out of stock." */
  stock?: string;
  brand?: { name: string; sheetUrl?: string };
}

const UNAVAILABLE = /(OutOfStock|SoldOut|Discontinued)$/;

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function asList(value: unknown): Record<string, unknown>[] {
  const list = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return list.map(asRecord).filter((r): r is Record<string, unknown> => r !== undefined);
}

function scalar(value: unknown): string | undefined {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
}

/** The product's price, options and brand, from its offers and variants. */
export function productSummary(data: Record<string, unknown>): ProductSummary {
  const offers = asList(data.offers);
  const variants = new Map(asList(data.hasVariant).map((v) => [scalar(v['@id']), v]));
  const axes = (Array.isArray(data.variesBy) ? data.variesBy : [data.variesBy])
    .map((v) => (typeof v === 'string' ? v.replace(/^https?:\/\/schema\.org\//, '') : undefined))
    .filter((v): v is string => Boolean(v));

  // The price: one figure when every offer states the same, else "From" the lowest.
  // A band with no stated ceiling is a floor too ("From prices" in product.md).
  const priced = offers
    .map((o) => ({ amount: Number(scalar(o.price) ?? scalar(o.lowPrice)), currency: scalar(o.priceCurrency) }))
    .filter((p) => !Number.isNaN(p.amount) && p.currency);
  let price: string | undefined;
  if (priced.length > 0) {
    const lowest = priced.reduce((a, b) => (b.amount < a.amount ? b : a));
    const same = priced.every((p) => p.amount === lowest.amount && p.currency === lowest.currency);
    const ranged = offers.some((o) => o.lowPrice !== undefined && o.price === undefined && scalar(o.highPrice) !== scalar(o.lowPrice));
    const amount = priceText(String(lowest.amount), lowest.currency);
    price = same && !ranged ? amount : `From ${amount}`;
    const flags = new Set(offers.flatMap((o) => asList(o.priceSpecification).map((s) => s.valueAddedTaxIncluded)));
    if (flags.size === 1 && flags.has(true)) price += ' incl. VAT';
    if (flags.size === 1 && flags.has(false)) price += ' excl. VAT';
  }

  // The options: the variant each offer sells, named by what the variants vary by.
  const options: OptionView[] = [];
  for (const offer of offers) {
    const id = scalar(asRecord(offer.itemOffered)?.['@id']);
    const variant = id ? variants.get(id) : undefined;
    if (!variant) continue;
    const label = axes.map((a) => scalar(variant[a])).filter(Boolean).join(' / ') || scalar(variant.name);
    if (!label) continue;
    const availability = scalar(offer.availability);
    options.push({
      label,
      status: availability ? valueText('availability', availability) : undefined,
      available: !availability || !UNAVAILABLE.test(availability),
    });
  }

  // The stock in words, the options grouped by status in their order.
  let stock: string | undefined;
  const statuses = new Map<string, string[]>();
  for (const o of options) if (o.status) statuses.set(o.status, [...(statuses.get(o.status) ?? []), o.label]);
  if (options.length > 0 && statuses.size === 1) stock = `${[...statuses.keys()][0]}.`;
  else if (statuses.size > 1) {
    // The largest group is "the others", said last; the smaller ones are named.
    const groups = [...statuses];
    const largest = groups.reduce((a, b) => (b[1].length > a[1].length ? b : a));
    stock = [
      ...groups.filter((g) => g !== largest).map(([s, labels]) => `${labels.join(', ')}: ${s.toLowerCase()}.`),
      `The others: ${largest[0].toLowerCase()}.`,
    ].join(' ');
  }
  else if (options.length === 0 && offers.length > 0) {
    const all = new Set(offers.map((o) => scalar(o.availability)).filter(Boolean).map((a) => valueText('availability', a!)));
    if (all.size === 1) stock = `${[...all][0]}.`;
  }

  const brand = asRecord(data.brand);
  const brandName = scalar(brand?.name);
  const sheetUrl = scalar(brand?.['pagefront:sheetUrl']);
  return {
    price,
    options,
    stock,
    brand: brandName ? { name: brandName, sheetUrl: sheetUrl && webUrl(sheetUrl)?.protocol === 'https:' ? sheetUrl : undefined } : undefined,
  };
}

/* ---- A listing at a glance ---------------------------------------------- */

/** A set or a product a collection sheet points at: its name, its page and, when it has one, its sheet. */
export interface ListingEntry {
  name: string;
  url?: string;
  sheetUrl?: string;
}

/** A member of a listing, with the word for what it is when the listing mixes sets and products. */
export interface ListingMember extends ListingEntry {
  /** "Subcategory", "Collection", "Product". */
  kind?: string;
}

/** What a collection sheet says first: what kind of set it is, where it sits, and what it holds, in order. */
export interface CollectionSummary {
  /** "A category of the shop", "A collection", "A brand's products". */
  kind?: string;
  parents: ListingEntry[];
  /** Every member, sets and products alike, in the page's order. */
  members: ListingMember[];
  /** "19 products", "2 subcategories and 3 products". */
  count: string;
  page?: string;
}

const KINDS: Record<string, string> = {
  category: 'A category of the shop',
  collection: 'A collection',
  brand: 'A brand’s products',
};

function entryOf(value: Record<string, unknown>): ListingEntry {
  const url = scalar(value.url);
  const sheetUrl = scalar(value['pagefront:sheetUrl'])?.trim();
  return {
    name: scalar(value.name) ?? (url ? url.replace(/^https?:\/\//, '') : 'Unnamed'),
    url: url && webUrl(url) ? url : undefined,
    sheetUrl: sheetUrl && webUrl(sheetUrl)?.protocol === 'https:' ? sheetUrl : undefined,
  };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The listing's kind, parents and members, from the sheet's data block. */
export function collectionSummary(data: Record<string, unknown>): CollectionSummary {
  const members = asList(data.hasPart);
  const isSet = (m: Record<string, unknown>) => m['@type'] === 'Collection';
  const sets = members.filter(isSet).length;
  const products = members.length - sets;
  const mixed = sets > 0 && products > 0;
  const setWord = data['pagefront:collectionKind'] === 'category' ? ['subcategory', 'subcategories'] : ['collection', 'collections'];
  const parts = [
    ...(sets > 0 ? [plural(sets, setWord[0], setWord[1])] : []),
    ...(products > 0 || sets === 0 ? [plural(products, 'product', 'products')] : []),
  ];
  const kind = scalar(data['pagefront:collectionKind']);
  const page = scalar(data.url);
  return {
    kind: kind ? KINDS[kind] : undefined,
    parents: asList(data.isPartOf).map(entryOf),
    members: members.map((m) => ({ ...entryOf(m), kind: !mixed ? undefined : !isSet(m) ? 'Product' : kind === 'category' ? 'Subcategory' : 'Collection' })),
    count: parts.join(' and '),
    page: page && webUrl(page) ? page : undefined,
  };
}

/* ---- A feed at a glance --------------------------------------------------- */

/** One sellable offer of a feed: the size (or whatever the family varies by), its price, stock, reference and page. */
export interface FeedRow {
  label: string;
  price?: string;
  availability?: string;
  code?: string;
  url?: string;
}

/** A product of the feed: the family its elements belong to, with one row per element. */
export interface FeedProduct {
  name: string;
  image?: string;
  sheetUrl?: string;
  category?: string;
  collections: ListingEntry[];
  /** The column head of the rows: "Size", "Color / Size", or "Item" when the elements vary by nothing named. */
  axes: string;
  rows: FeedRow[];
}

/** What a feed says first: its market and language, who publishes it and when, and its offers by product. */
export interface FeedSummary {
  /** "France, prices in EUR". */
  market?: string;
  language?: string;
  provider?: ListingEntry;
  /** "4 Dec 2026". */
  updated?: string;
  /** "5 offers for 1 product", "12 offers". */
  count: string;
  products: FeedProduct[];
}

/** The variant axes a feed element carries, in the order the columns read. */
const FEED_AXES = ['color', 'size', 'material', 'pattern'];

/**
 * The start every name shares, cut back to a word boundary and trimmed of
 * separators: "Aurora Jumper" from "Aurora Jumper, XL" and "Aurora Jumper, XXL".
 */
function sharedName(names: string[]): string | undefined {
  if (names.length < 2) return undefined;
  let head = names[0];
  for (const n of names) while (head && !n.startsWith(head)) head = head.slice(0, -1);
  // Keep whole words: a shared "Aurora Jumper, X" ends after the comma.
  if (!names.every((n) => n.length === head.length || /[\s—–,:/|-]/.test(n.charAt(head.length)) || /[\s—–,:/|-]$/.test(head))) {
    const boundary = Math.max(...[...head.matchAll(/[\s—–,:/|-]/g)].map((m) => m.index ?? -1));
    head = boundary > 0 ? head.slice(0, boundary + 1) : '';
  }
  const trimmed = head.replace(/[\s—–,:/|-]+$/, '');
  return trimmed || undefined;
}

/** The first https picture of an element's `image`: a string, or an ImageObject's url. */
function firstPicture(image: unknown): string | undefined {
  for (const entry of Array.isArray(image) ? image : [image]) {
    const value = typeof entry === 'string' ? entry : scalar(asRecord(entry)?.url) ?? scalar(asRecord(entry)?.contentUrl);
    if (value && webUrl(value)?.protocol === 'https:') return value;
  }
  return undefined;
}

/** An element's offer as a row: its price (or why it has none), stock, reference and page. */
function feedRow(element: Record<string, unknown>, label: string): FeedRow {
  const offer = asList(element.offers)[0];
  let price: string | undefined;
  let availability: string | undefined;
  if (offer) {
    const amount = scalar(offer.price);
    const currency = scalar(offer.priceCurrency);
    if (amount !== undefined) {
      price = priceText(amount, currency);
      const flags = new Set(asList(offer.priceSpecification).map((s) => s.valueAddedTaxIncluded));
      if (flags.size === 1 && flags.has(true)) price += ' incl. VAT';
      if (flags.size === 1 && flags.has(false)) price += ' excl. VAT';
    } else {
      const absent = asList(offer['pagefront:absent']).find((a) => a.property === 'price');
      const reason = scalar(absent?.reason);
      if (absent) price = reason ? REASONS[reason] ?? labelOf(reason) : 'Not given';
    }
    const state = scalar(offer.availability);
    if (state) availability = valueText('availability', state);
  }
  const code = ['sku', 'gtin13', 'gtin', 'mpn', 'productID'].map((k) => scalar(Array.isArray(element[k]) ? (element[k] as unknown[])[0] : element[k])).find(Boolean);
  const page = scalar(offer?.url) ?? scalar(element.url);
  return { label, price, availability, code, url: page && webUrl(page) ? page : undefined };
}

/** The feed's market, language, publisher and date, and its elements grouped into products by family. */
export function feedSummary(data: Record<string, unknown>): FeedSummary {
  const elements = asList(data.dataFeedElement);
  const market = asRecord(data['pagefront:market']);
  const lang = scalar(data.inLanguage);
  const provider = asRecord(data.provider);
  const modified = scalar(data.dateModified);
  const day = modified && /^\d{4}-\d{2}-\d{2}/.test(modified) ? valueText('date', modified.slice(0, 10)) : undefined;

  // One family per isVariantOf, else per sheet, else per element.
  const families = new Map<string, Record<string, unknown>[]>();
  elements.forEach((e, i) => {
    const key = scalar(asRecord(e.isVariantOf)?.['@id']) ?? scalar(e['pagefront:sheetUrl']) ?? scalar(e['@id']) ?? `#${i}`;
    families.set(key, [...(families.get(key) ?? []), e]);
  });

  const products: FeedProduct[] = [...families.values()].map((members) => {
    const first = members[0];
    const names = members.map((m) => scalar(m.name)).filter((n): n is string => Boolean(n));
    const axisValues = (m: Record<string, unknown>, axis: string) => scalar(m[axis]);
    // The axes the family varies by; with one member, the axes it carries.
    let axes = FEED_AXES.filter((a) => new Set(members.map((m) => axisValues(m, a))).size > 1);
    if (axes.length === 0 && members.length === 1) axes = FEED_AXES.filter((a) => axisValues(first, a) !== undefined);
    const rows = members.map((m) => {
      const values = axes.map((a) => axisValues(m, a)).filter((v): v is string => v !== undefined).map((v) => valueText('value', v));
      return feedRow(m, values.length > 0 ? values.join(' / ') : scalar(m.name) ?? 'Unnamed');
    });
    const sheets = new Set(members.map((m) => scalar(m['pagefront:sheetUrl'])?.trim()));
    const sheetUrl = sheets.size === 1 ? [...sheets][0] : undefined;
    const seen = new Set<string>();
    const collections = asList(first.isPartOf).map(entryOf).filter((c) => !seen.has(c.name) && seen.add(c.name));
    return {
      name: scalar(asRecord(first.isVariantOf)?.name) ?? (names.length === members.length ? sharedName(names) : undefined) ?? names[0] ?? 'Unnamed',
      image: firstPicture(first.image),
      sheetUrl: sheetUrl && webUrl(sheetUrl)?.protocol === 'https:' ? sheetUrl : undefined,
      category: scalar(first.category),
      collections,
      axes: axes.length > 0 ? axes.map((a) => labelOf(a)).join(' / ') : 'Item',
      rows,
    };
  });

  const offers = plural(elements.length, 'offer', 'offers');
  return {
    market: marketText(scalar(market?.addressCountry), scalar(market?.priceCurrency)),
    language: lang ? valueText('inLanguage', lang) : undefined,
    provider: provider ? entryOf(provider) : undefined,
    updated: day,
    count: products.length < elements.length ? `${offers} for ${plural(products.length, 'product', 'products')}` : offers,
    products,
  };
}
