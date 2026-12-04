import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asNode, onRequestWithoutRoute } from "./absent.js";
import { organizationNodes } from "./absent-walk.js";
/**
 * ORG-E-008 — Absence on request without a route.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). The organization-sheet counterpart of PDP-E-024.
 */
export const orgE008: Rule = {
  id: "ORG-E-008",
  title: "Absence on request without a route",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [node, path] of organizationNodes(match.value, match.path)) hits.push(...onRequestWithoutRoute(node, path));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{property}` at `{path}` is on request but the entry gives no {missing}.",
  remediation: "Give the entry its `method` and its `contact` (`url`, `email` or `telephone`), or change the reason to the one that holds.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#declared-absence",
};
