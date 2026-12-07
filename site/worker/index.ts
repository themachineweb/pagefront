/**
 * The site's Worker entry: the vocabulary's term IRIs (vocabulary.ts), the
 * validator endpoint and the assets fallback (validate.ts). Nothing else is
 * exported here, since the runtime treats named exports of this module as
 * entrypoints.
 */
import { handle, type Env } from './validate.ts';
import { handleVocabulary } from './vocabulary.ts';

export default {
  fetch: (request: Request, env: Env) => handleVocabulary(request, env) ?? handle(request, env),
};
