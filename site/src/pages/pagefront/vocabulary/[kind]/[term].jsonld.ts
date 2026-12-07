/**
 * One JSON-LD document per vocabulary term, served at
 * /pagefront/vocabulary/types/<Type>.jsonld and
 * /pagefront/vocabulary/properties/<property>.jsonld (two folders, since a
 * type and a property may share a name up to case). The term IRI itself,
 * /pagefront/vocabulary/<term>, is the Worker's (worker/vocabulary.ts): it
 * answers this document to a client asking for JSON-LD and redirects a
 * browser to the term's entry on the vocabulary page. The documents are
 * built from commerce/spec/context-terms.json and vocabulary.md by
 * src/lib/vocabulary-terms.mjs.
 *
 * In production the files are static assets: the media type and the open
 * CORS header come from public/_headers. The headers below are what the
 * dev server sends.
 */
import { termAssets } from '../../../../lib/vocabulary-terms.mjs';

export function getStaticPaths() {
  return termAssets().map(({ kind, term, body }) => ({ params: { kind, term }, props: { body } }));
}

export function GET({ props }: { props: { body: string } }) {
  return new Response(props.body, {
    headers: {
      'Content-Type': 'application/ld+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
