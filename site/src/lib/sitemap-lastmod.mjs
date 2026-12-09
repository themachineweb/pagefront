/**
 * The sitemap's <lastmod>: for each page, the date of the last commit that
 * touched the files its content comes from. Google uses <lastmod> only
 * when it is "consistently and verifiably accurate" and when it reflects
 * "the last significant update to the page"
 * (developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap),
 * so a page's sources are the files that hold its words: the markdown it
 * renders, or the .astro file where the words are written in the page.
 * Layouts, styles and scripts are left out on purpose: a change to the
 * chrome is not an update to the page.
 *
 * A page this module has no sources for gets no <lastmod>, and so does
 * every page when the build runs in a shallow clone or without git: a
 * shallow history dates every file to the clone, which is the inaccurate
 * value Google ignores. Plain .mjs so astro.config.mjs can import it.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SPEC_DOCS, SPEC_BASE } from './spec-routes.mjs';
import { CASE_STUDIES, CASE_STUDIES_BASE } from './case-study-routes.mjs';

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const PAGES = 'site/src/pages';
const CONTENT = 'site/src/content';
const STEPS = ['write', 'serve', 'link', 'check'];

/** Repository-relative source files for each page path, built once. */
function buildSources() {
  const map = new Map([
    ['/', [`${PAGES}/index.astro`]],
    ['/manifesto', ['manifesto.md']],
    ['/pagefront', [`${PAGES}/pagefront.astro`]],
    ['/pagefront/spec', [`${PAGES}/pagefront/spec/index.astro`, 'site/src/lib/spec-routes.mjs']],
    ['/pagefront/governance', ['GOVERNANCE.md']],
    ['/pagefront/contributing', ['CONTRIBUTING.md']],
    ['/pagefront/faq', [`${CONTENT}/faq.md`]],
    ['/pagefront/publish', [`${CONTENT}/publish.md`]],
    ['/pagefront/consume', [`${CONTENT}/consume.md`]],
    ['/pagefront/commerce/validate', [`${PAGES}/pagefront/commerce/validate.astro`]],
    [CASE_STUDIES_BASE, [`${PAGES}/pagefront/commerce/case-studies/index.astro`, 'site/src/lib/case-study-routes.mjs']],
    ['/pagefront/publish/code-assistant', [`${PAGES}/pagefront/publish/code-assistant.astro`]],
  ]);
  for (const d of Object.values(SPEC_DOCS)) {
    map.set(`${SPEC_BASE}/${d.route}`, d.notes ? [d.source, d.notes.source] : [d.source]);
  }
  for (const c of Object.values(CASE_STUDIES)) {
    map.set(`${CASE_STUDIES_BASE}/${c.route}`, [c.source]);
  }
  // The publish steps: the brief written in the page, around the built
  // prompt the page shows. A platform without a built prompt has no page.
  for (const step of STEPS) {
    for (const platform of ['generic', 'shopify', 'woocommerce']) {
      map.set(`/pagefront/publish/${step}/${platform}`, [
        `${PAGES}/pagefront/publish/${step}/[platform].astro`,
        `commerce/prompts/chat-route/${step}-${platform}-chat.md`,
      ]);
    }
  }
  for (const platform of ['shopify', 'woocommerce']) {
    map.set(`/pagefront/publish/code-assistant/${platform}`, [
      `${PAGES}/pagefront/publish/code-assistant/[platform].astro`,
      `commerce/prompts/code-route/code-${platform}.md`,
    ]);
  }
  return map;
}

let sources;
let historyUsable;

function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

/** True when the repository has its full history; false when shallow or git is missing. */
export function hasFullHistory() {
  if (historyUsable === undefined) {
    try {
      historyUsable = git(['rev-parse', '--is-shallow-repository']) === 'false';
    } catch {
      historyUsable = false;
    }
    if (!historyUsable) {
      console.warn('[sitemap-lastmod] no full git history (shallow clone or no git): the sitemap carries no <lastmod>');
    }
  }
  return historyUsable;
}

/** The repository-relative source files of a page path, or undefined when none are known. */
export function sourcesOf(pathname) {
  sources ??= buildSources();
  return sources.get(pathname);
}

/**
 * The ISO 8601 date, with its offset, of the last commit touching a page's
 * sources; undefined when the page has no known sources, the history is
 * unusable, or no commit touches them.
 */
export function lastmodOf(pathname) {
  const files = sourcesOf(pathname);
  if (!files || !hasFullHistory()) return undefined;
  const date = git(['log', '-1', '--format=%cI', '--', ...files]);
  return date || undefined;
}
