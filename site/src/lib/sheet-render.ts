/**
 * Draws a SheetView (sheet-view.ts) into the reader page. Every element
 * is built with createElement and textContent: no text from the sheet is
 * parsed as HTML. A link is made only from a value sheet-view classified
 * as an absolute http(s) URL; a picture only from an https one under an
 * image key, loaded lazily and without a referrer. A `pagefront:sheetUrl`
 * value gets a "Read this sheet" link that opens it in the reader. The
 * fields come in the groups of sheet-view.ts's groupView; variants and
 * collection members are tables. The styles are the `.sheet-view` rules
 * of read.astro.
 */
import { el } from './report-view';
import { isTable, tableOf, webUrl } from './sheet-view';
import type { AbsenceView, FieldView, GroupItem, GroupedSheet, ItemView, ListView, SheetLink, SheetView } from './sheet-view';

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

function labelCell(item: ItemView | AbsenceView): HTMLElement {
  const dt = el('dt', null);
  if (item.termHref) {
    const a = link(item.termHref, item.label);
    a.className = 'term';
    a.title = item.key;
    dt.append(a);
  } else {
    dt.append(el('span', 'term', item.label));
  }
  if (item.kind === 'node' && item.type) dt.append(el('span', 'type', item.type));
  if (item.kind === 'absence') dt.title = `${item.property}, declared in pagefront:absent`;
  return dt;
}

function valueCell(item: ItemView): HTMLElement {
  const dd = el('dd', null);
  if (item.kind === 'field') {
    if (item.valueKind === 'image') {
      const img = el('img', null) as HTMLImageElement;
      img.src = item.value;
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      dd.append(img, link(item.value, item.value));
    } else if (item.valueKind === 'url') {
      dd.append(link(item.value, item.value));
      if (item.key === 'pagefront:sheetUrl') {
        const read = link(readerHref(item.value), 'Read this sheet');
        read.className = 'read-link';
        dd.append(read);
      }
    } else {
      dd.append(el('span', 'value', item.value));
    }
  } else if (item.kind === 'node') {
    dd.append(fields(item.children));
  } else {
    const list = el('ol', item.items.every((e) => e.kind !== 'field') ? 'items cards' : 'items');
    for (const entry of item.items) {
      const li = el('li', null);
      if (entry.kind === 'field') {
        li.append(valueCell(entry));
      } else {
        const box = el('details', null) as HTMLDetailsElement;
        box.open = true;
        const summary = el('summary', null, entry.label);
        if (entry.kind === 'node' && entry.type && entry.type !== entry.label) summary.append(el('span', 'type', entry.type));
        box.append(summary, entry.kind === 'node' ? fields(entry.children) : valueCell(entry));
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
      dl.append(dt, dd);
    } else dl.append(labelCell(item), valueCell(item));
  }
  return dl;
}

/** A declared absence: the reason the publisher gives, then the entry's other members. */
function absenceCell(item: AbsenceView): HTMLElement {
  const dd = el('dd', 'absence');
  dd.append(el('span', 'declared', 'Declared absent'));
  if (item.reason) dd.append(el('span', 'value', item.reason));
  if (item.details.length > 0) dd.append(fields(item.details));
  return dd;
}

/** The sheet's own host: a URL on it shows as its path in a table cell. */
let home: string | undefined;

function cellValue(item: FieldView): HTMLElement {
  const td = el('td', null);
  if (item.valueKind === 'url' || item.valueKind === 'image') {
    const url = webUrl(item.value)!;
    const text = url.host === home ? `${url.pathname}${url.search}${url.hash}` : item.value;
    const a = link(item.value, text);
    a.title = item.value;
    td.append(a);
    if (item.key === 'pagefront:sheetUrl') {
      const read = link(readerHref(item.value), 'Read');
      read.className = 'read-link';
      td.append(read);
    }
  } else {
    td.textContent = item.value;
  }
  return td;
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
    if (column.termHref) {
      const a = link(column.termHref, column.label);
      a.className = 'term';
      a.title = column.key;
      th.append(a);
    } else th.append(el('span', 'term', column.label));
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

/** The rendered sheet: its name, picture and description, its links to other sheets, then its fields in groups. */
export function renderSheetView(view: SheetView, grouped: GroupedSheet, links: SheetLink[], typeLabel: string | undefined, into: HTMLElement): void {
  const canonical = [...view.envelope, ...(view.data?.children ?? [])].find((i) => (i.key === 'canonical_url' || i.key === 'url') && i.kind === 'field');
  home = canonical?.kind === 'field' ? webUrl(canonical.value)?.host : undefined;

  const { hero } = grouped;
  const head = el('header', hero.image ? 'sheet-hero with-image' : 'sheet-hero');
  if (hero.image) {
    const img = el('img', null) as HTMLImageElement;
    img.src = hero.image;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    head.append(img);
  }
  const text = el('div', 'hero-text');
  if (typeLabel) text.append(el('p', 'kicker', typeLabel));
  text.append(el('h2', null, hero.name ?? 'Unnamed sheet'));
  if (hero.description) text.append(el('p', 'description', hero.description));
  head.append(text);
  into.append(head);

  if (links.length > 0) {
    const section = el('section', 'linked');
    section.append(el('h3', null, 'Linked sheets'));
    // One entry per sheet, with every place in this sheet that links to it.
    const bySheet = new Map<string, SheetLink[]>();
    for (const l of links) bySheet.set(l.url, [...(bySheet.get(l.url) ?? []), l]);
    const list = el('ul', null);
    for (const [url, all] of bySheet) {
      const li = el('li', null);
      li.append(link(readerHref(url), all.find((l) => l.name)?.name ?? url));
      li.append(el('span', 'where', all.map((l) => l.path).join(' · ')));
      list.append(li);
    }
    section.append(list);
    into.append(section);
  }

  const grid = el('div', 'groups');
  for (const group of grouped.groups) {
    const section = el('section', group.wide ? 'group span' : 'group');
    section.id = `group-${group.id}`;
    section.append(el('h3', null, group.title), fields(group.items));
    grid.append(section);
  }
  into.append(grid);
}
