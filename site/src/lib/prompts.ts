/**
 * The prompts collections (commerce/prompts/chat-route/*.md and
 * commerce/prompts/code-route/*.md, see content.config.ts):
 * one entry per file, looked up by file stem. The body is the repository
 * file's text, served verbatim by the markdown twins and shown in the
 * prompt box of the pages.
 */
import { getCollection, type CollectionEntry } from 'astro:content';

/**
 * The platforms with a write page, in the order the pages list them. The
 * generic prompt (write-generic-chat.md) reads a shop from its pages alone
 * and is the page for a shop on any other platform.
 */
export const WRITE_PLATFORMS = {
  shopify: { titleSuffix: 'Shopify', shop: 'Shopify shop' },
  woocommerce: { titleSuffix: 'WooCommerce', shop: 'WooCommerce shop' },
  generic: { titleSuffix: 'any other platform', shop: 'shop on any other platform' },
} as const;

export type WritePlatform = keyof typeof WRITE_PLATFORMS;

/**
 * The platforms with a serve page (commerce/prompts/README.md): the two
 * whose serve path has been walked end to end, and the generic prompt for a
 * shop on any other platform, which hands the forwarding to whoever runs
 * the site. The pages are /pagefront/publish/serve/<platform>, chat route
 * only.
 */
export const SERVE_PLATFORMS = {
  shopify: { label: 'Shopify', titleSuffix: 'Shopify', generic: false },
  woocommerce: { label: 'WooCommerce', titleSuffix: 'WooCommerce', generic: false },
  generic: { label: 'any other platform', titleSuffix: 'any other platform', generic: true },
} as const;

export type ServePlatform = keyof typeof SERVE_PLATFORMS;

/**
 * The platforms with a link page: those with a link section in the prompt
 * set (commerce/prompts/README.md), and the generic prompt for a shop on
 * any other platform, which hands the field and the code to whoever runs
 * the site. The pages are /pagefront/publish/link/<platform>, chat route
 * only. `codeHome` names, in the merchant's words, where the one piece of
 * code goes.
 */
export const LINK_PLATFORMS = {
  shopify: { label: 'Shopify', titleSuffix: 'Shopify', codeHome: 'theme', generic: false },
  woocommerce: { label: 'WooCommerce', titleSuffix: 'WooCommerce', codeHome: 'WordPress admin, as a Code Snippets snippet', generic: false },
  generic: { label: 'any other platform', titleSuffix: 'any other platform', codeHome: '', generic: true },
} as const;

export type LinkPlatform = keyof typeof LINK_PLATFORMS;

/**
 * The platforms with a check page: those with a check section in the
 * prompt set (commerce/prompts/README.md). The pages are
 * /pagefront/publish/check/<platform>, chat route only.
 */
export const CHECK_PLATFORMS = {
  shopify: { titleSuffix: 'Shopify', shop: 'Shopify shop', generic: false },
  woocommerce: { titleSuffix: 'WooCommerce', shop: 'WooCommerce shop', generic: false },
  generic: { titleSuffix: 'any other platform', shop: 'shop on any other platform', generic: true },
} as const;

export type CheckPlatform = keyof typeof CHECK_PLATFORMS;

/**
 * The platforms with a code prompt, each on
 * /pagefront/publish/code-assistant/<platform> with a markdown twin at the
 * same path plus .md; /pagefront/publish/code-assistant is the brief.
 */
export const CODE_PLATFORMS = {
  shopify: { titleSuffix: 'Shopify' },
  woocommerce: { titleSuffix: 'WooCommerce' },
} as const;

export type CodePlatform = keyof typeof CODE_PLATFORMS;

/** The prompt whose file is commerce/prompts/chat-route/<stem>.md; throws when absent. */
export function promptBody(stem: string): Promise<string> {
  return bodyOf('prompts', 'chat-route', stem);
}

/** The code prompt whose file is commerce/prompts/code-route/<stem>.md; throws when absent. */
export function codePromptBody(stem: string): Promise<string> {
  return bodyOf('codePrompts', 'code-route', stem);
}

async function bodyOf(collection: 'prompts' | 'codePrompts', folder: string, stem: string): Promise<string> {
  const entries: CollectionEntry<'prompts' | 'codePrompts'>[] = await getCollection(collection);
  const entry = entries.find((e) => e.id === stem || e.id.endsWith(`/${stem}`));
  if (!entry) throw new Error(`prompt not found in commerce/prompts/${folder}/: ${stem}.md`);
  if (entry.body === undefined) throw new Error(`prompt has no body: ${stem}.md`);
  // The glob loader drops the file's final newline; every prompt file ends
  // with one, and the markdown twins promise the repository file byte for
  // byte, so it is put back here.
  return entry.body.endsWith('\n') ? entry.body : `${entry.body}\n`;
}

/** The prompt set version line, the second line of a prompt's header block. */
export function promptSetLine(body: string): string {
  const line = body.split('\n').filter((l) => l.trim() !== '')[1] ?? '';
  if (!/^- Prompt set \d+\.\d+\.\d+, for commerce release \d+\.\d+\.\d+\.$/.test(line)) {
    throw new Error(`prompt set line missing or malformed: ${JSON.stringify(line)}`);
  }
  return line.replace(/^- /, '').replace(/\.$/, '');
}
