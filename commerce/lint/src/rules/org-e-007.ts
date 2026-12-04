import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asNode, presentAndDeclaredAbsent } from "./absent.js";
import { organizationNodes } from "./absent-walk.js";
/**
 * ORG-E-007 — Property both present and declared absent.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). The organization-sheet counterpart of PDP-E-023; the nodes are the data block and each location entry.
 */
export const orgE007: Rule = {
  id: "ORG-E-007",
  title: "Property both present and declared absent",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [node, path] of organizationNodes(match.value, match.path)) hits.push(...presentAndDeclaredAbsent(node, path));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{property}` at `{path}` is declared absent and the node carries it.",
  remediation: "Remove the entry, or remove the value: the node states the fact or declares its absence, never both.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#declared-absence",
};
