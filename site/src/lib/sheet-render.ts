/**
 * Draws a SheetView (sheet-view.ts) into the reader page. Every element
 * is built with createElement and textContent: no text from the sheet is
 * parsed as HTML. A link is made only from a value sheet-view classified
 * as an absolute http(s) URL; a picture only from an https one under an
 * image key, loaded lazily and without a referrer. A `pagefront:sheetUrl`
 * value gets a "Read this sheet" link that opens it in the reader. The
 * fields come in the groups of sheet-view.ts's groupView, put in words
 * for a merchant by merchant-view.ts; variants, members and offers are
 * tables. The styles are the `.sheet-view` rules
 * of read.astro.
 */
import { el } from './report-view';
import { isTable, mediaOf, SIZE_TABLE_KEYS, sizeTableOf, tableOf, webUrl } from './sheet-view';
import { collectionSummary, linkPlaces, merchantGroups, productSummary, UNITS } from './merchant-view';
import type { CollectionSummary, ListingEntry } from './merchant-view';
import type { AbsenceView, FieldView, GroupItem, GroupedSheet, ItemView, LaidOutType, ListView, MediaView, NodeView, SheetLink, SheetView, SizeTable } from './sheet-view';


export const READER_PATH = '/pagefront/commerce/read';

export function readerHref(sheetUrl: string): string {
  return `${READER_PATH}?url=${encodeURIComponent(sheetUrl)}`;
}

function link(href: string, text: string): HTMLAnchorElement {
  const a = el('a', null, text) as HTMLAnchorElement;
  a.href = href;
  a.rel = 'nofollow noopener';
  return a;
}


/** A card's members without the one its title already says. */
function shown(node: NodeView, titled = false): ItemView[] {
  return node.children.filter((c) => c.key !== '@type' && !(titled && c.kind === 'field' && (c.text ?? c.value) === node.label));
}

/** A thumbnail linked to the picture or the video, with its roles under it. */
function mediaFigure(media: MediaView): HTMLElement {
  const figure = el('figure', 'media');
  const a = link(media.href, '');
  const img = el('img', null) as HTMLImageElement;
  img.src = media.thumb;
  img.alt = media.caption ?? '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  if (media.caption) a.title = media.caption;
  a.append(img);
  figure.append(a);
  if (media.roles.length > 0) {
    const roles = el('figcaption', null);
    for (const role of media.roles) roles.append(el('span', 'role', role));
    figure.append(roles);
  }
  return figure;
}

/** A size chart's measurements: a row per measurement, a column per size. */
function sizeTable(chart: SizeTable): HTMLElement {
  const wrap = el('div', 'table-wrap');
  const t = el('table', 'sizes');
  const head = el('tr', null);
  const corner = el('th', null, chart.unit ? `In ${UNITS[chart.unit] ?? chart.unit}` : '');
  corner.scope = 'col';
  head.append(corner);
  for (const size of chart.sizes) {
    const th = el('th', null, size);
    th.scope = 'col';
    head.append(th);
  }
  const thead = el('thead', null);
  thead.append(head);
  const tbody = el('tbody', null);
  for (const row of chart.rows) {
    const tr = el('tr', null);
    const th = el('th', null, row.name);
    th.scope = 'row';
    tr.append(th);
    for (const value of row.values) tr.append(el('td', null, value));
    tbody.append(tr);
  }
  t.append(thead, tbody);
  wrap.append(t);
  return wrap;
}

function labelCell(item: ItemView | AbsenceView): HTMLElement {
  return el('dt', null, item.label);
}

function valueCell(item: ItemView): HTMLElement {
  const dd = el('dd', null);
  if (item.kind === 'field') {
    if (item.valueKind === 'image') {
      dd.append(mediaFigure(mediaOf(item)!));
    } else if (item.valueKind === 'url') {
      // A language sibling is a sheet: it opens in the reader.
      const href = item.key === 'pagefront:availableLanguages' ? readerHref(item.value) : item.value;
      dd.append(link(href, item.text ?? shortUrl(item.value)));
    } else {
      dd.append(el('span', 'value', item.value));
    }
  } else if (item.kind === 'node') {
    const media = mediaOf(item);
    const chart = media ? null : sizeTableOf(item);
    if (media) dd.append(mediaFigure(media));
    else if (chart) {
      const rest = shown(item).filter((c) => !SIZE_TABLE_KEYS.has(c.key));
      if (rest.length > 0) dd.append(fields(rest));
      dd.append(sizeTable(chart));
    } else dd.append(fields(shown(item)));
  } else if (item.items.length > 0 && item.items.every((e) => mediaOf(e))) {
    const gallery = el('div', 'gallery');
    for (const entry of item.items) gallery.append(mediaFigure(mediaOf(entry)!));
    dd.append(gallery);
  } else {
    // Entries side by side as cards; one per row when an entry holds a table, so its columns fit.
    const holdsTable = item.items.some((e) => e.kind === 'node' && e.children.some((c) => (c.kind === 'list' && isTable(c)) || (c.kind === 'node' && sizeTableOf(c))));
    const lines = item.items.every((e) => e.kind === 'field');
    const list = el('ol', lines ? 'items lines' : item.items.every((e) => e.kind !== 'field') && !holdsTable ? 'items cards' : 'items');
    for (const entry of item.items) {
      const li = el('li', null);
      if (entry.kind === 'field') {
        li.append(valueCell(entry));
      } else {
        const box = el('details', null) as HTMLDetailsElement;
        box.open = true;
        const summary = el('summary', null, entry.label);
        const named = entry.kind === 'node';
        box.append(summary, entry.kind === 'node' ? valueOf(entry, named) : valueCell(entry));
        li.append(box);
      }
      list.append(li);
    }
    dd.append(list);
  }
  return dd;
}

function fields(items: GroupItem[]): HTMLElement {
  const dl = el('dl', null);
  for (const item of items) {
    if (item.kind === 'absence') dl.append(labelCell(item), absenceCell(item));
    else if (item.kind === 'list' && isTable(item)) {
      const dt = labelCell(item);
      dt.classList.add('full');
      const dd = el('dd', 'full');
      dd.append(table(item));
      if (item.common && item.common.length > 0) {
        dd.append(el('p', 'common', item.key === 'offers' ? 'Same for every offer' : 'Same for all'), fields(item.common));
      }
      dl.append(dt, dd);
    } else if (item.kind === 'node' && sizeTableOf(item)) {
      // A size chart takes the width of its group, so every size fits.
      const dt = labelCell(item);
      dt.classList.add('full');
      const dd = valueCell(item);
      dd.classList.add('full');
      dl.append(dt, dd);
    } else dl.append(labelCell(item), valueCell(item));
  }
  return dl;
}

/** A list entry's body: its media, its size table, or its members. */
function valueOf(node: NodeView, nameShown: boolean): HTMLElement {
  if (mediaOf(node) || sizeTableOf(node)) {
    const holder = valueCell(node);
    const div = el('div', null);
    div.append(...Array.from(holder.childNodes));
    return div;
  }
  return fields(shown(node, nameShown));
}


/** A declared absence: the reason the publisher gives, then the entry's other members. */
function absenceCell(item: AbsenceView): HTMLElement {
  const dd = el('dd', 'absence');
  dd.append(el('span', 'declared', 'Declared absent'));
  if (item.reason) dd.append(el('span', 'value', item.reason));
  if (item.details.length > 0) dd.append(fields(item.details));
  return dd;
}


function cellValue(item: FieldView): HTMLElement {
  const td = el('td', null);
  if (item.valueKind === 'url' || item.valueKind === 'image') {
    // In a table a page is "View"; a named link keeps its name.
    const href = item.key === 'pagefront:availableLanguages' ? readerHref(item.value) : item.value;
    const a = link(href, item.text ?? 'View');
    a.title = item.value;
    td.append(a);
  } else {
    td.textContent = item.value;
  }
  return td;
}

/** A URL without its scheme and trailing slash: www.merchant.com/products/anorak. */
function shortUrl(value: string): string {
  return value.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/** A list as a table: a row per entry, a column per plain field, nested members under the row. */
function table(list: ListView): HTMLElement {
  const { columns, rest } = tableOf(list);
  const wrap = el('div', 'table-wrap');
  const t = el('table', null);
  const head = el('tr', null);
  for (const column of columns) {
    const th = el('th', null);
    th.scope = 'col';
    th.textContent = column.label;
    head.append(th);
  }
  const thead = el('thead', null);
  thead.append(head);
  const tbody = el('tbody', null);
  for (const entry of list.items) {
    const row = el('tr', null);
    if (entry.kind === 'node') {
      for (const column of columns) {
        const field = entry.children.find((c) => c.key === column.key);
        row.append(field?.kind === 'field' ? cellValue(field) : el('td', 'none'));
      }
      tbody.append(row);
      const nested = entry.children.filter((c) => c.kind !== 'field');
      if (rest && nested.length > 0) {
        const more = el('tr', 'more');
        const td = el('td', null);
        td.colSpan = Math.max(columns.length, 1);
        const box = el('details', null) as HTMLDetailsElement;
        box.append(el('summary', null, `${entry.label}: ${nested.map((c) => c.label.toLowerCase()).join(', ')}`), fields(nested));
        td.append(box);
        more.append(td);
        tbody.append(more);
      }
    } else {
      const td = el('td', null);
      td.colSpan = Math.max(columns.length, 1);
      td.append(valueCell(entry));
      row.append(td);
      tbody.append(row);
    }
  }
  t.append(thead, tbody);
  wrap.append(t);
  return wrap;
}

/** The pictures of the sheet, in order: the product's images, or the organization's logo. */
function pictures(view: SheetView, type: LaidOutType): MediaView[] {
  const item = view.data?.children.find((c) => c.key === (type === 'organization' ? 'logo' : 'image'));
  if (!item) return [];
  const entries = item.kind === 'list' ? item.items : [item];
  return entries.map((e) => mediaOf(e)).filter((m): m is MediaView => m !== null);
}

/**
 * A gallery: the first picture large, the others as thumbnails that bring
 * it up. The large one opens the full picture; its roles are under it.
 */
function gallery(media: MediaView[]): HTMLElement {
  const box = el('div', 'gallery-hero');
  const main = link(media[0].href, '');
  main.className = 'main';
  const img = el('img', null) as HTMLImageElement;
  img.referrerPolicy = 'no-referrer';
  main.append(img);
  const roles = el('p', 'roles');
  const show = (m: MediaView): void => {
    img.src = m.thumb;
    img.alt = m.caption ?? '';
    main.href = m.href;
    main.title = m.caption ?? '';
    roles.textContent = m.roles.length > 0 ? m.roles.map((r, i) => (i === 0 ? r.charAt(0).toUpperCase() + r.slice(1) : r)).join(', ') : '';
  };
  show(media[0]);
  box.append(main);
  if (media.length > 1) {
    const strip = el('div', 'thumbs');
    const buttons: HTMLButtonElement[] = [];
    media.forEach((m, i) => {
      const b = el('button', null) as HTMLButtonElement;
      b.type = 'button';
      b.setAttribute('aria-label', `Show picture ${i + 1} of ${media.length}`);
      b.setAttribute('aria-pressed', String(i === 0));
      const t = el('img', null) as HTMLImageElement;
      t.src = m.thumb;
      t.alt = '';
      t.loading = 'lazy';
      t.referrerPolicy = 'no-referrer';
      b.append(t);
      b.addEventListener('click', () => {
        show(m);
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
      });
      buttons.push(b);
      strip.append(b);
    });
    box.append(strip);
  }
  box.append(roles);
  return box;
}

/** "brand and seller", "brand, seller and manufacturer". */
function andList(words: string[]): string {
  return words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** "Good deals", "Good deals and Outlet": each parent linked to its sheet when it has one. */
function parentLine(parents: ListingEntry[]): HTMLElement {
  const p = el('p', 'in', 'In ');
  parents.forEach((parent, i) => {
    if (i > 0) p.append(i === parents.length - 1 ? ' and ' : ', ');
    p.append(parent.sheetUrl ? link(readerHref(parent.sheetUrl), parent.name) : parent.url ? link(parent.url, parent.name) : parent.name);
  });
  return p;
}

/** One member of the listing: its name, linked to its page, and its sheet when it has one. */
function shelfEntry(entry: ListingEntry): HTMLElement {
  const li = el('li', null);
  li.append(entry.url ? link(entry.url, entry.name) : el('span', null, entry.name));
  if (entry.sheetUrl) {
    const read = link(readerHref(entry.sheetUrl), 'Read its sheet');
    read.className = 'sheet-link';
    li.append(read);
  }
  return li;
}

/**
 * The listing as the page shows it: its subcategories first, then its
 * products numbered in the page's order, since the order is part of what
 * the sheet states.
 */
function shelf(summary: CollectionSummary): HTMLElement {
  const section = el('section', 'shelf');
  section.append(el('h3', null, 'In the page’s order'));
  if (summary.sets.length > 0) {
    const sets = el('div', 'sets');
    sets.append(el('p', 'label', summary.setsLabel));
    const list = el('ul', null);
    for (const s of summary.sets) list.append(shelfEntry(s));
    sets.append(list);
    section.append(sets);
  }
  if (summary.products.length > 0) {
    const list = el('ol', 'products');
    for (const p of summary.products) list.append(shelfEntry(p));
    section.append(list);
  } else if (summary.sets.length === 0) {
    section.append(el('p', 'note', 'The sheet lists no members.'));
  }
  return section;
}

/** The rendered sheet: its picture, name and what matters first, its links to other sheets, then its fields in groups. */
export function renderSheetView(view: SheetView, grouped: GroupedSheet, links: SheetLink[], type: LaidOutType, typeLabel: string | undefined, record: Record<string, unknown>, into: HTMLElement): void {
  const { hero } = grouped;
  const merchant = merchantGroups(grouped);
  const media = pictures(view, type);

  const head = el('header', media.length === 0 ? 'sheet-hero' : type === 'organization' ? 'sheet-hero with-image logo' : type === 'collection' ? 'sheet-hero with-image banner' : 'sheet-hero with-image');
  if (media.length > 0) head.append(gallery(media));
  const text = el('div', 'hero-text');
  if (typeLabel) text.append(el('p', 'kicker', typeLabel));
  text.append(el('h2', null, hero.name ?? 'Unnamed sheet'));

  const data = record.data !== null && typeof record.data === 'object' ? (record.data as Record<string, unknown>) : {};
  if (type === 'product') {
    const summary = productSummary(data);
    if (summary.brand) {
      const by = el('p', 'by', 'by ');
      by.append(summary.brand.sheetUrl ? link(readerHref(summary.brand.sheetUrl), summary.brand.name) : summary.brand.name);
      text.append(by);
    }
    if (summary.price) {
      const price = el('p', 'price');
      const vat = / (incl|excl)\. VAT$/.exec(summary.price);
      price.append(vat ? summary.price.slice(0, vat.index) : summary.price);
      if (vat) price.append(el('span', null, vat[0].trim()));
      text.append(price);
    }
    if (summary.options.length > 0) {
      const list = el('ul', 'options');
      list.setAttribute('aria-label', 'Options');
      for (const o of summary.options) {
        const li = el('li', o.available ? null : 'unavailable', o.label);
        if (o.status) li.title = o.status;
        list.append(li);
      }
      text.append(list);
    }
    if (summary.stock) text.append(el('p', 'stock', summary.stock));
  }
  const listing = type === 'collection' ? collectionSummary(data) : undefined;
  if (listing) {
    if (listing.parents.length > 0) text.insertBefore(parentLine(listing.parents), text.querySelector('h2'));
    if (listing.kind) text.querySelector('.kicker')!.textContent = listing.kind;
    const count = el('p', 'count', listing.count);
    if (listing.page) {
      count.append(', on ');
      count.append(link(listing.page, shortUrl(listing.page)));
    }
    text.append(count);
  }
  if (hero.description) {
    // The merchant's own prose, its paragraphs kept.
    const description = el('div', 'description');
    for (const paragraph of hero.description.split(/\n+/).map((p) => p.trim()).filter(Boolean)) description.append(el('p', null, paragraph));
    text.append(description);
  }
  head.append(text);
  into.append(head);

  if (listing) into.append(shelf(listing));

  // A listing's links are its parents and its members, shown above.
  if (links.length > 0 && !listing) {
    const section = el('section', 'linked');
    section.append(el('h3', null, 'Linked sheets'));
    // One entry per sheet, with the places in this sheet that link to it.
    const list = el('ul', null);
    for (const l of linkPlaces(links)) {
      const li = el('li', null);
      li.append(link(readerHref(l.url), l.name ?? shortUrl(l.url)));
      li.append(el('span', 'where', ` linked as ${andList(l.places.map((p) => p.toLowerCase()))}`));
      list.append(li);
    }
    section.append(list);
    into.append(section);
  }

  // The pictures are in the hero; their row in the groups would repeat them.
  const shown = new Set(media.length > 0 ? [type === 'organization' ? 'logo' : 'image'] : []);
  // A listing's name, kind, parents and members are in its header and its shelf.
  if (listing) for (const key of ['name', 'url', 'pagefront:collectionKind', 'isPartOf', 'hasPart']) shown.add(key);
  const grid = el('div', 'groups');
  for (const group of merchant.groups) {
    const items = group.items.filter((i) => !shown.has(i.key));
    if (items.length === 0) continue;
    const section = el('section', group.wide ? 'group span' : 'group');
    section.id = `group-${group.id}`;
    section.append(el('h3', null, group.title), fields(items));
    grid.append(section);
  }
  into.append(grid);
}
