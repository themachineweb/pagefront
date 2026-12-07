/**
 * The published specification documents: which repository files are
 * rendered under /pagefront/spec, at what route, with what index metadata.
 * Keyed by content-collection entry id (repo-relative path minus `.md`).
 *
 * A document not listed here is not published, however complete it may be
 * in the repository. Plain .mjs so astro.config.mjs can import it too (the
 * relative-link rewriter needs the source→route map).
 */
import fs from 'node:fs';
import path from 'node:path';
import { CURRENT_RELEASE, currentSheetSpec } from './releases.mjs';

export const SPEC_BASE = '/pagefront/spec';

/**
 * The Discovery spec's version, read from its header line at build time
 * ("Discovery spec version: x.y.z"), so no version is written here by hand.
 * The path is resolved from the site folder, where the build runs, as the
 * content loaders resolve the repository's documents (`base: '..'`).
 */
const DISCOVERY_VERSION = (() => {
  const text = fs.readFileSync(path.resolve(process.cwd(), '..', 'core/spec/discovery.md'), 'utf8');
  const m = text.match(/^Discovery spec version: (\d+\.\d+\.\d+)$/m);
  if (!m) throw new Error('core/spec/discovery.md has no "Discovery spec version:" line');
  return m[1];
})();

/** The line every versioned document's status ends with. */
const MATURITY = 'suitable for experimentation and feedback; the stability policy applies from release 1.0.0.';

export const SPEC_DOCS = {
  'commerce/spec/product': {
    route: 'commerce/product',
    source: 'commerce/spec/product.md',
    schemaType: 'product',
    title: 'Product sheet',
    status: 'normative',
    statusLine:
      `Normative. Product Sheet spec ${currentSheetSpec('product')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'The product sheet: envelope, data block, identifiers, variants, offers, media, discovery.',
    /**
     * The document's design notes: a sibling file of non-normative
     * rationale, rendered as numbered footnotes at the bottom of this
     * page (see renderDesignNotes in astro.config.mjs). It has no page
     * of its own; `route` is its markdown twin, /pagefront/spec/{route}.md.
     */
    notes: {
      id: 'commerce/spec/product-notes',
      source: 'commerce/spec/product-notes.md',
      route: 'commerce/product-notes',
    },
  },
  'commerce/spec/organization': {
    route: 'commerce/organization',
    source: 'commerce/spec/organization.md',
    schemaType: 'organization',
    title: 'Organization sheet',
    status: 'normative',
    statusLine:
      `Normative. Organization Sheet spec ${currentSheetSpec('organization')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'The publisher’s own statement of who they are — the entity behind the products.',
    notes: {
      id: 'commerce/spec/organization-notes',
      source: 'commerce/spec/organization-notes.md',
      route: 'commerce/organization-notes',
    },
  },
  'commerce/spec/collection': {
    route: 'commerce/collection',
    source: 'commerce/spec/collection.md',
    schemaType: 'collection',
    title: 'Collection sheet',
    status: 'normative',
    statusLine:
      `Normative. Collection Sheet spec ${currentSheetSpec('collection')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'The listing page: categories, curated collections and brand collections, with their members, their parents and the catalogue entry point.',
    notes: {
      id: 'commerce/spec/collection-notes',
      source: 'commerce/spec/collection-notes.md',
      route: 'commerce/collection-notes',
    },
  },
  'commerce/spec/review': {
    route: 'commerce/review',
    source: 'commerce/spec/review.md',
    schemaType: 'review',
    title: 'Review sheet',
    status: 'normative',
    statusLine:
      `Normative. Review Sheet spec ${currentSheetSpec('review')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'The consumer reviews shown for a product, a variant family or the seller: each with its provenance and subject declared, the policy behind the set, and the link from the subject\'s sheet.',
    notes: {
      id: 'commerce/spec/review-notes',
      source: 'commerce/spec/review-notes.md',
      route: 'commerce/review-notes',
    },
  },
  'commerce/spec/live-state': {
    route: 'commerce/live-state',
    source: 'commerce/spec/live-state.md',
    title: 'Live-state feed',
    status: 'normative',
    statusLine:
      `Normative. Live State feed spec ${currentSheetSpec('live-state')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'Where a seller publishes current availability and price for its offers: the feed a sheet is a snapshot of, declared on the organization sheet and read by consumers in place of the sheet\'s values.',
  },
  'commerce/spec/feed': {
    route: 'commerce/feed',
    source: 'commerce/spec/feed.md',
    title: 'Catalog feed',
    status: 'normative',
    statusLine:
      `Normative. Catalog Feed spec ${currentSheetSpec('feed')}, in commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'A bulk listing of a storefront\'s sellable offers for one market and one language, one element per variant per offer, derived from the product sheets so the platforms\' product feeds come from one file. A Feed, reached only from the organization sheet.',
  },
  'commerce/spec/vocabulary': {
    route: 'commerce/vocabulary',
    source: 'commerce/spec/vocabulary.md',
    title: 'Pagefront Vocabulary',
    status: 'normative',
    statusLine:
      `Normative. Vocabulary ${CURRENT_RELEASE}, the vocabulary of commerce release ${CURRENT_RELEASE}: ${MATURITY}`,
    blurb:
      'Every term Pagefront adds on top of Schema.org, what it means, and why Schema.org could not carry it.',
  },
  'commerce/spec/releases': {
    route: 'commerce/releases',
    source: 'commerce/spec/releases.md',
    title: 'Releases and versioning',
    status: 'normative',
    statusLine: `Normative. Current commerce release: ${CURRENT_RELEASE}.`,
    blurb:
      'How the commerce vertical is versioned: sheet-spec versions, releases, the release table and the legacy draft line.',
  },
  'commerce/spec/rules': {
    route: 'commerce/rules',
    source: 'commerce/spec/rules.md',
    title: 'Rule catalogue',
    status: 'normative',
    statusLine:
      'Normative for the commerce linter. The catalogue has its own semver and states the releases it supports.',
    blurb:
      'Every semantic check the linter applies, with stable rule IDs, severities and fixes.',
  },
  'commerce/spec/scoring': {
    route: 'commerce/scoring',
    source: 'commerce/spec/scoring.md',
    title: 'Completeness dimensions',
    status: 'non-normative',
    statusLine: 'Non-normative. Defines no conformance requirement.',
    blurb:
      'A shared vocabulary for discussing how complete a sheet is. Dimensions only — no weights, no score.',
  },
  'core/spec/discovery': {
    route: 'core/discovery',
    source: 'core/spec/discovery.md',
    title: 'Discovery',
    status: 'normative',
    statusLine: `Normative. Discovery spec ${DISCOVERY_VERSION}; ${MATURITY}`,
    blurb:
      'How a consumer locates a sheet: the page-based carriers, the entry point for an origin, the traversal-hint rule and the filename convention. Every sheet type, every vertical.',
  },
  'core/spec/linter': {
    route: 'core/linter',
    source: 'core/spec/linter.md',
    title: 'Linter design',
    status: 'design',
    statusLine:
      'Design document — the vertical-agnostic contract the page-type catalogues implement.',
    blurb:
      'Rule structure, severity levels, report format, and the conformance contract. Vertical-agnostic.',
  },
};
