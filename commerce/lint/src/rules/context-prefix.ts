/**
 * Shared by PDP-E-003 and ORG-E-001, and by PDP-W-048 and ORG-W-011: how
 * the data block resolves the `pagefront` namespace, and which `pagefront:`
 * term it uses first. A term is a property name or an `@type` value
 * beginning with `pagefront:`, anywhere in the block; the walk is
 * depth-first in document order, so the named term is the first one a
 * reader meets.
 *
 * Two forms of `@context` resolve the namespace ("How to use this
 * vocabulary" in vocabulary.md): the served context document,
 * `https://themachineweb.org/pagefront/vocabulary/context.jsonld`, as a
 * string entry of the array, which maps every pagefront term, the compact
 * IRIs and the properties inside pagefront objects alike; and the inline
 * prefix object `{"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}`,
 * which resolves the compact IRIs alone. Either satisfies the error rules;
 * the inline prefix without the context document is what the warning
 * rules report.
 */
export const VOCABULARY_IRI = "https://themachineweb.org/pagefront/vocabulary/";
export const CONTEXT_URL = "https://themachineweb.org/pagefront/vocabulary/context.jsonld";

/** True when `@context` is an array carrying the inline prefix object. */
export const declaresInlinePrefix = (context: unknown): boolean =>
  Array.isArray(context) &&
  context.some(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      !Array.isArray(entry) &&
      (entry as Record<string, unknown>)["pagefront"] === VOCABULARY_IRI
  );

/** True when `@context` is an array carrying the context document's URL. */
export const referencesContextDocument = (context: unknown): boolean =>
  Array.isArray(context) && context.includes(CONTEXT_URL);

/** True when `@context` resolves the namespace in either form. */
export const declaresPagefrontPrefix = (context: unknown): boolean =>
  declaresInlinePrefix(context) || referencesContextDocument(context);

export const firstPagefrontTerm = (value: unknown): string | undefined => {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstPagefrontTerm(item);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if (typeof value !== "object" || value === null) return undefined;
  for (const [key, child] of Object.entries(value)) {
    if (key.startsWith("pagefront:")) return key;
    if (key === "@type" && typeof child === "string" && child.startsWith("pagefront:")) return child;
    const found = firstPagefrontTerm(child);
    if (found !== undefined) return found;
  }
  return undefined;
};

/** The check the error rules share: null when the namespace resolves or no term is used. */
export const missingPrefixTerm = (data: unknown): { values: { term: string } } | null => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  if (declaresPagefrontPrefix((data as Record<string, unknown>)["@context"])) return null;
  const term = firstPagefrontTerm(data);
  return term === undefined ? null : { values: { term } };
};

/**
 * The check the warning rules share: the block uses a `pagefront:` term,
 * `@context` declares the inline prefix and does not reference the context
 * document. Null otherwise. The finding sits at `@context`.
 */
export const inlinePrefixWithoutContext = (data: unknown, dataPath: string): { path: string } | null => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const context = (data as Record<string, unknown>)["@context"];
  if (!declaresInlinePrefix(context) || referencesContextDocument(context)) return null;
  if (firstPagefrontTerm(data) === undefined) return null;
  return { path: `${dataPath}['@context']` };
};
