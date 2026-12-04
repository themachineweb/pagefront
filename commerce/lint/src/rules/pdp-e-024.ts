import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asNode, onRequestWithoutRoute } from "./absent.js";
import { productNodes } from "./absent-walk.js";
/**
 * PDP-E-024 — Absence on request without a route.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). Supersedes the retired PDP-W-015. The nodes are the data block, each hasVariant entry and each offer.
 */
export const pdpE024: Rule = {
  id: "PDP-E-024",
  title: "Absence on request without a route",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [node, path] of productNodes(match.value, match.path)) hits.push(...onRequestWithoutRoute(node, path));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{property}` at `{path}` is on request but the entry gives no {missing}.",
  remediation: "Give the entry its `method` and its `contact` (`url`, `email` or `telephone`), or change the reason to the one that holds.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#declared-absence",
};
