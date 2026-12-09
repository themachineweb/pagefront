/**
 * The conformance report and its provenance line, drawn into the page.
 * Shared by the Check (/pagefront/commerce/validate) and the reader
 * (/pagefront/commerce/read), so a sheet's report looks the same in
 * both. Moved out of the Check's page script unchanged; the reader passes
 * its own wording for an unchecked publisher. The styles are the
 * `.report` rules in public/styles.css: the container carries that class.
 *
 * Everything is built with createElement and textContent. Nothing here
 * parses HTML, so no text from a sheet or a report can become markup.
 */
import { SHEET_LABEL } from './validate-model';
import type { Provenance, RenderModel } from './validate-model';
import { CURRENT_RELEASE, LEGACY_FORMATS } from './releases.mjs';

const SPECS = [
  { label: 'product.md', url: '/pagefront/spec/commerce/product' },
  { label: 'organization.md', url: '/pagefront/spec/commerce/organization' },
];

export function el(tag: string, className: string | null, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const UNCHECKED_PASTE = 'Publisher not checked — serve the sheet and check it by URL';

/** The one line of provenance, above the conformance report, in a treatment a clean report never shares. */
export function renderProvenance(p: Provenance | undefined, into: HTMLElement, unchecked: string = UNCHECKED_PASTE): void {
  if (!p) return;
  const origin = p.origin ?? 'an unknown origin';
  if (p.status === 'attributed') {
    into.append(el('p', 'provenance yes', `Published by ${origin}: yes`));
  } else if (p.status === 'unattributed') {
    into.append(el('p', 'provenance no', `Published by ${origin}: no — ${p.reason ?? 'the sheet could not be attributed'}`));
  } else {
    into.append(el('p', 'provenance unchecked', unchecked));
  }
}

export function renderSheet(model: RenderModel, into: HTMLElement): void {
  if (model.kind === 'invalid-json') {
    into.append(el('p', 'status problem', 'Not valid JSON.'));
    into.append(el('p', 'note', model.message));
    return;
  }

  if (model.kind === 'no-sheet') {
    into.append(el('p', 'status problem', 'No Pagefront sheet at this URL.'));
    const note = el('p', 'note', `(${model.detail}.) See the specs for how publishers add one: `);
    SPECS.forEach((spec, i) => {
      const link = el('a', null, spec.label) as HTMLAnchorElement;
      link.href = spec.url;
      note.append(link);
      if (i < SPECS.length - 1) note.append(', ');
    });
    into.append(note);
    return;
  }

  if (model.kind === 'fetch-error') {
    into.append(el('p', 'status problem', 'The URL could not be fetched.'));
    into.append(el('p', 'note', model.detail));
    return;
  }

  if (model.kind === 'scope-error') {
    into.append(el('p', 'status problem', 'Out of scope.'));
    into.append(el('p', 'note',
      `Check covers commerce release ${CURRENT_RELEASE} and legacy sheets at format ${LEGACY_FORMATS[LEGACY_FORMATS.length - 1]}; ` +
      `this sheet declares ${model.declared}.`));
    return;
  }

  if (model.kind === 'unknown-type') {
    into.append(el('p', 'status problem', 'This document does not say which sheet type it is.'));
    into.append(el('p', 'note',
      'A sheet names its type in $schema, or in the data block: @type Product or ProductGroup for a product sheet, ' +
      '@type Organization with pagefront:commerceRole for an organization sheet, @type Collection with pagefront:collectionKind for a collection sheet. Nothing was judged.'));
    return;
  }

  if (model.kind === 'unsupported-type') {
    into.append(el('p', 'judged', `Judged as: ${SHEET_LABEL[model.sheet_type]}`));
    into.append(el('p', 'status problem', `${SHEET_LABEL[model.sheet_type]}s cannot be checked yet.`));
    into.append(el('p', 'note',
      'The Collection Sheet spec is a draft; its schema and rules join the published linter with the next release. Nothing was judged.'));
    return;
  }

  const label = SHEET_LABEL[model.sheet_type];
  const catalogue = model.sheet_type;
  into.append(el('p', 'judged', `Judged as: ${label}`));

  if (model.kind === 'layer1') {
    const n = model.schemaErrors.length;
    into.append(el('p', 'status problem',
      `Layer 1 — structural validation failed (${n} error${n === 1 ? '' : 's'}).`));
    into.append(el('p', 'note',
      `The sheet does not conform to the ${catalogue} JSON Schema. The rule catalogue runs only against schema-valid sheets.`));
    const list = el('ol', null);
    for (const e of model.schemaErrors) {
      const item = el('li', 'sev-error');
      item.append(el('code', null, e.instancePath === '' ? '(root)' : e.instancePath));
      item.append(el('p', 'msg', e.message));
      list.append(item);
    }
    into.append(list);
    return;
  }

  const report = model.report;
  const { errors, warnings, info, rules_fired } = report.summary;
  if (report.findings.length === 0) {
    into.append(el('p', 'status clean', `✓ No findings — well-formed under the commerce ${catalogue} catalogue.`));
  } else {
    into.append(el('p', 'status',
      `${errors} error${errors === 1 ? '' : 's'} · ${warnings} warning${warnings === 1 ? '' : 's'} · ${info} info` +
      ` — rules fired: ${rules_fired.join(', ')}`));
    const list = el('ol', null);
    for (const f of report.findings) {
      const item = el('li', `sev-${f.severity}`);
      const head = el('p', null);
      head.append(el('span', 'sev', f.severity));
      head.append(el('span', 'rule-id', f.rule));
      head.append(el('code', null, f.path));
      item.append(head);
      item.append(el('p', 'msg', f.message));
      item.append(el('p', 'fix', `fix: ${f.remediation}`));
      list.append(item);
    }
    into.append(list);
  }

  const json = JSON.stringify(report, null, 2);
  const details = el('details', null);
  const summary = el('summary', null, 'Canonical JSON report');
  const copy = el('button', 'copy', 'Copy') as HTMLButtonElement;
  copy.type = 'button';
  copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(json);
    copy.textContent = 'Copied';
    setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
  });
  summary.append(copy);
  details.append(summary);
  details.append(el('pre', null, json));
  into.append(details);

  into.append(el('p', 'versions',
    `linter ${report.linter_version} · catalogue ${report.catalogue_version} · ` +
    `release ${report.release ?? 'none'} · sheet spec ${report.sheet_spec_version ?? 'none'} · checked ${report.checked_at}`));
}
