/**
 * The Schema.org JSON-LD in each page's head, for search engines. Derived
 * from the page's canonical URL and title alone, so a page needs nothing
 * passed in to get it:
 *
 * - the home page carries a WebSite node, the data Google reads for the
 *   site name it shows in results; Google requires it on the home page
 *   and only there (developers.google.com/search/docs/appearance/site-names);
 * - the manifesto and the agentic commerce explainer carry an Article with
 *   its author;
 * - every page under /pagefront/ carries a BreadcrumbList from the home
 *   page through the section pages above it to the page itself
 *   (developers.google.com/search/docs/appearance/structured-data/breadcrumb).
 *   A crumb links only a path that is a page: /pagefront/spec/commerce, for
 *   one, is a folder and has no crumb. The last crumb has no `item`, which
 *   Google reads as the page's own URL.
 *
 * A crumb's name is the page's title without the " — Pagefront…" suffix
 * the titles carry. Plain .mjs so the tests can import it.
 */
export const ORIGIN = 'https://themachineweb.org';
export const SITE_NAME = 'The Machine Web';

/** Section pages a breadcrumb passes through, with their crumb names. */
export const SECTION_CRUMBS = new Map([
  ['/pagefront', 'Pagefront'],
  ['/pagefront/spec', 'Specification'],
  ['/pagefront/publish', 'Publish a sheet'],
  ['/pagefront/publish/code-assistant', 'Publish with a code assistant'],
  ['/pagefront/commerce/case-studies', 'Case studies'],
]);

/** The root pages that are articles, with the headline and author their Article node states. */
const ARTICLES = new Map([
  ['/manifesto', { headline: 'Authoring, or being inferred', author: 'Stephane Lee' }],
  ['/agentic-commerce', { headline: 'Agentic commerce: what it means for your shop', author: 'Stephane Lee' }],
]);

/** A page title without the site suffix: "Product sheet — Pagefront Spec" → "Product sheet". */
export function crumbName(title) {
  return title.replace(/ — Pagefront(?: Spec| Case Study)?$/, '');
}

export function breadcrumbs(pathname, title) {
  if (!pathname.startsWith('/pagefront/')) return undefined;
  const items = [{ name: SITE_NAME, item: `${ORIGIN}/` }];
  const parts = pathname.split('/').filter(Boolean);
  for (let i = 1; i < parts.length; i++) {
    const ancestor = '/' + parts.slice(0, i).join('/');
    const name = SECTION_CRUMBS.get(ancestor);
    if (name) items.push({ name, item: `${ORIGIN}${ancestor}` });
  }
  items.push({ name: crumbName(title) });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb })),
  };
}

/** The JSON-LD nodes for a page, one script each; empty when none apply. */
export function structuredData(canonical, title) {
  if (!canonical) return [];
  const { pathname } = new URL(canonical);
  const nodes = [];
  if (pathname === '/') {
    nodes.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${ORIGIN}/` });
  }
  const article = ARTICLES.get(pathname);
  if (article) {
    nodes.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.headline,
      author: { '@type': 'Person', name: article.author },
      url: canonical,
    });
  }
  const trail = breadcrumbs(pathname, title);
  if (trail) nodes.push(trail);
  return nodes;
}

/** JSON for a <script> element: "<" escaped so no value can close the element. */
export function scriptJson(node) {
  return JSON.stringify(node).replace(/</g, '\\u003c');
}
