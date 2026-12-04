import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asNode, undefinedProperty } from "./absent.js";
import { collectionNodesWithSets } from "./absent-walk.js";
/**
 * COL-W-008 — Declared absence of a property the node does not define.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts) and the property sets are the
 * schema heads' (absent-nodes.ts). The collection-sheet counterpart of PDP-W-049.
 */
export const colW008: Rule = {
  id: "COL-W-008",
  title: "Declared absence of a property the node does not define",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [node, path, defined, name] of collectionNodesWithSets(match.value, match.path)) hits.push(...undefinedProperty(node, path, defined, name));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{property}` at `{path}` is not a property the spec defines for {node}.",
  remediation: "Name the property as the node uses it, and put the entry on the node the property belongs to.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#declared-absence",
};
