import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asNode, reasonOutsideEnum } from "./absent.js";
import { organizationNodes } from "./absent-walk.js";
/**
 * ORG-E-009 — Absence reason outside the enum.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). The organization-sheet counterpart of PDP-E-025.
 */
export const orgE009: Rule = {
  id: "ORG-E-009",
  title: "Absence reason outside the enum",
  severity: "error",
  target: "$.data",
  check: (match) => {
    const hits: CheckHit[] = [];
    for (const [node, path] of organizationNodes(match.value, match.path)) hits.push(...reasonOutsideEnum(node, path));
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "`{property}` at `{path}` has reason {reason}, which is not `none`, `notApplicable`, `undisclosed`, `onRequest` or `varies`.",
  remediation: "Use one of the five reasons.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "vocabulary.md#declared-absence",
};
