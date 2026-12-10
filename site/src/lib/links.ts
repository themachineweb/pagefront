/**
 * Pagefront section destinations, shared by the section landing
 * (/pagefront) and the pages that carry its masthead (Check).
 *
 * Every destination is on this domain, except the repository and the
 * journal, which the footer links out to.
 */
export const REPO = 'https://github.com/themachineweb/pagefront';
export const JOURNAL = 'https://journal.themachineweb.org';

/** The site's top menu, on the home page and the root articles; the Pagefront section carries its own. */
export const TOP_NAV = [
  { label: 'Agentic commerce', href: '/agentic-commerce' },
  { label: 'Manifesto', href: '/manifesto' },
  { label: 'Pagefront', href: '/pagefront' },
];

export const LINKS = {
  // Live on this domain today.
  landing: '/pagefront',
  validator: '/pagefront/commerce/validate',
  reader: '/pagefront/commerce/read',

  spec: '/pagefront/spec',
  publish: '/pagefront/publish',
  codeAssistant: '/pagefront/publish/code-assistant',
  consume: '/pagefront/consume',

  governance: '/pagefront/governance',
  contributing: '/pagefront/contributing',

  caseStudies: '/pagefront/commerce/case-studies',
  faq: '/pagefront/faq',

  repo: REPO,
  journal: JOURNAL,
} as const;

/** The Pagefront section nav; `current` marks the page rendering it. */
export const pagefrontNav = (current?: 'spec' | 'validator' | 'reader' | 'caseStudies' | 'faq') => [
  { label: 'Spec', href: LINKS.spec, current: current === 'spec' },
  { label: 'Check', href: LINKS.validator, current: current === 'validator' },
  { label: 'Read', href: LINKS.reader, current: current === 'reader' },
  { label: 'Case studies', href: LINKS.caseStudies, current: current === 'caseStudies' },
  { label: 'FAQ', href: LINKS.faq, current: current === 'faq' },
];
