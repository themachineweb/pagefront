/**
 * Draws a SheetView (sheet-view.ts) into the reader page. Every element
 * is built with createElement and textContent: no text from the sheet is
 * parsed as HTML. A link is made only from a value sheet-view classified
 * as an absolute http(s) URL; a picture only from an https one under an
 * image key, loaded lazily and without a referrer. A `pagefront:sheetUrl`
 * value gets a "Read this sheet" link that opens it in the reader. The
 * styles are the `.sheet-view` rules of read.astro.
 */
import { el } from './report-view';
import type { ItemView, NodeView, SheetLink, SheetView } from './sheet-view';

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

function labelCell(item: ItemView): HTMLElement {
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
    const list = el('ol', 'items');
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

function fields(items: ItemView[]): HTMLElement {
  const dl = el('dl', null);
  for (const item of items) dl.append(labelCell(item), valueCell(item));
  return dl;
}

/** The rendered sheet: its name and type, its links to other sheets, the envelope, then the data block. */
export function renderSheetView(view: SheetView, links: SheetLink[], typeLabel: string | undefined, into: HTMLElement): void {
  const head = el('header', 'sheet-head');
  if (typeLabel) head.append(el('p', 'kicker', typeLabel));
  head.append(el('h2', null, view.name ?? 'Unnamed sheet'));
  into.append(head);

  if (links.length > 0) {
    const section = el('section', 'linked');
    section.append(el('h3', null, 'Linked sheets'));
    const list = el('ul', null);
    for (const l of links) {
      const li = el('li', null);
      li.append(link(readerHref(l.url), l.name ?? l.url));
      li.append(el('span', 'where', l.path));
      list.append(li);
    }
    section.append(list);
    into.append(section);
  }

  const envelope = el('section', 'envelope');
  envelope.append(el('h3', null, 'Envelope'));
  envelope.append(fields(view.envelope));
  into.append(envelope);

  if (view.data) {
    const data = el('section', 'data');
    data.append(el('h3', null, 'Data'));
    data.append(fields((view.data as NodeView).children));
    into.append(data);
  }
}
