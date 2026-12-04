import type { Rule } from "@pagefront/lint-core";
import { inlinePrefixWithoutContext } from "./context-prefix.js";

/**
 * PDP-W-048 — Inline prefix without the context document.
 * Transcribed from commerce/spec/rules.md (normative). The check is
 * shared with ORG-W-011 (context-prefix.ts).
 *
 * The inline prefix resolves the `pagefront:` compact IRIs and nothing
 * else: the properties inside pagefront objects (`colorGrade`, `purity`,
 * `productionLeadTime`) are bare names, which a JSON-LD processor expands
 * under Schema.org's vocabulary unless the context document, which maps
 * them, is loaded. Fires once, at `@context`, when the block uses a
 * `pagefront:` term, declares the inline prefix and does not reference
 * the context document. Applies from release 0.7.0.
 */
export const pdpW048: Rule = {
  id: "PDP-W-048",
  title: "Inline prefix without the context document",
  severity: "warning",
  target: "$.data",
  check: (match) => inlinePrefixWithoutContext(match.value, match.path),
  messageTemplate:
    "`@context` at `{path}` declares the `pagefront` prefix inline and does not reference the context document, so the properties inside pagefront objects expand under Schema.org unless the context document is loaded.",
  remediation:
    'Add the context document beside the prefix: `"@context": ["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`.',
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#how-to-use-this-vocabulary",
};
