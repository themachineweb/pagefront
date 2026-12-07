/**
 * The vocabulary as one JSON-LD graph, served at
 * /pagefront/vocabulary/terms.jsonld and, through the Worker, at the
 * namespace IRI /pagefront/vocabulary/ to a client asking for JSON-LD.
 * Built by src/lib/vocabulary-terms.mjs; see [term].jsonld.ts.
 */
import { vocabularyDocument, render } from '../../../lib/vocabulary-terms.mjs';

export function GET() {
  return new Response(render(vocabularyDocument()), {
    headers: {
      'Content-Type': 'application/ld+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
