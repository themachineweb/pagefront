import type { Rule } from "@pagefront/lint-core";
import { inlinePrefixWithoutContext } from "./context-prefix.js";

/**
 * ORG-W-011 — Inline prefix without the context document.
 * Transcribed from commerce/spec/rules.md (normative): the
 * organization-sheet counterpart of PDP-W-048, with the same check
 * (context-prefix.ts). Applies from release 0.7.0.
 */
export const orgW011: Rule = {
  id: "ORG-W-011",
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
