/**
 * The vocabulary's term IRIs. Every `pagefront:` term expands to
 * https://themachineweb.org/pagefront/vocabulary/<term>; this module makes
 * those IRIs answer. A client asking for JSON-LD (`Accept` naming
 * application/ld+json or application/json) gets the term's document, the
 * static asset built by src/lib/vocabulary-terms.mjs
 * (/pagefront/vocabulary/types/<Type>.jsonld for a type,
 * /pagefront/vocabulary/properties/<property>.jsonld for a property: two
 * folders because a type and a property may share a name up to case, and
 * a case-insensitive file system would fold them); anyone else is redirected to the term's
 * entry on the vocabulary page, the address the document carries as
 * rdfs:seeAlso. The namespace IRI, /pagefront/vocabulary/, answers the
 * whole vocabulary (terms.jsonld) or redirects to the page.
 *
 * The Worker negotiates and rewrites; it reads nothing at build time and
 * computes nothing per request beyond one asset fetch, so the CPU cost
 * stays far under the Workers Free limit. Paths with a dot
 * (context.jsonld, <term>.jsonld) are not handled here: they are the
 * assets themselves, served asset-first.
 */

/** The asset of a term: types are UpperCamelCase, properties lowerCamelCase, the vocabulary's convention. */
export function assetPathOf(term: string): string {
  if (term === '') return `${PREFIX}/${INDEX_ASSET}.jsonld`;
  return `${PREFIX}/${/^[A-Z]/.test(term) ? 'types' : 'properties'}/${term}.jsonld`;
}

const PREFIX = '/pagefront/vocabulary';
const PAGE = '/pagefront/spec/commerce/vocabulary';
const INDEX_ASSET = 'terms';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, OPTIONS',
  'access-control-allow-headers': 'accept',
};

export interface AssetsEnv {
  ASSETS: { fetch(request: Request | URL | string): Promise<Response> };
}

/** The term a path names: '' for the namespace itself, null when the path is not a term IRI. */
export function termOf(pathname: string): string | null {
  if (pathname === PREFIX || pathname === `${PREFIX}/`) return '';
  if (!pathname.startsWith(`${PREFIX}/`)) return null;
  const rest = pathname.slice(PREFIX.length + 1);
  return /^[A-Za-z][A-Za-z0-9]*$/.test(rest) ? rest : null;
}

/** Whether the client asked for JSON-LD: `Accept` names application/ld+json or application/json. A bare wildcard does not. */
export function wantsJsonLd(accept: string | null): boolean {
  if (accept === null) return false;
  return accept
    .split(',')
    .map((part) => part.split(';')[0].trim().toLowerCase())
    .some((type) => type === 'application/ld+json' || type === 'application/json');
}

/**
 * Answers a term IRI, or returns null for any other path so the caller
 * falls through to the next handler.
 */
export function handleVocabulary(request: Request, env: AssetsEnv): Promise<Response> | null {
  const url = new URL(request.url);
  const term = termOf(url.pathname);
  if (term === null) return null;
  return answer(request, url, term, env);
}

async function answer(request: Request, url: URL, term: string, env: AssetsEnv): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ kind: 'bad-request', detail: 'GET or HEAD only' }, 405);
  }
  const asset = assetPathOf(term);
  const found = await env.ASSETS.fetch(new URL(asset, url));
  if (found.status !== 200) {
    return json({ kind: 'not-found', detail: term === '' ? 'no vocabulary document' : `no term ${term} in the pagefront vocabulary` }, 404);
  }
  if (wantsJsonLd(request.headers.get('accept'))) {
    return new Response(request.method === 'HEAD' ? null : found.body, {
      status: 200,
      headers: {
        ...CORS,
        'content-type': 'application/ld+json; charset=utf-8',
        'content-location': asset,
        vary: 'Accept',
      },
    });
  }
  let location = `${url.origin}${PAGE}`;
  if (term !== '') {
    const doc = (await found.json()) as { 'rdfs:seeAlso'?: string };
    const seeAlso = doc['rdfs:seeAlso'];
    const hash = typeof seeAlso === 'string' ? new URL(seeAlso).hash : '';
    location += hash;
  }
  return new Response(null, { status: 302, headers: { ...CORS, location, vary: 'Accept' } });
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', vary: 'Accept' },
  });
}
