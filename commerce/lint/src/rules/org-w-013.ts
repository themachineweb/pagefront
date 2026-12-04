import type { CheckHit, Rule } from "@pagefront/lint-core";
import { answers, asNode } from "./absent.js";
import { organizationNodesWithSets } from "./absent-walk.js";
import { commerceRoles } from "./org-shared.js";

/**
 * ORG-W-013 — Silence on an answerable property.
 * Transcribed from commerce/spec/rules.md (normative); the reading of
 * `pagefront:absent` is shared (absent.ts). The answerable properties are
 * the list under "Declared absence" in organization.md: on the data block,
 * returns, shipping and payment where the sheet declares the seller role,
 * a contact channel and the address under any role; on each location
 * entry, the opening hours. Registration identifiers and
 * `pagefront:liveState` are outside the rule.
 */
const CONTACT = ["contactPoint", "email", "telephone"] as const;

export const orgW013: Rule = {
  id: "ORG-W-013",
  title: "Silence on an answerable property",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asNode(match.value);
    if (data === null) return null;
    const hits: CheckHit[] = [];
    const silent = (node: Record<string, unknown>, path: string, nodeName: string, label: string, group: readonly string[]) => {
      if (!answers(node, group)) hits.push({ path, values: { node: nodeName, property: label } });
    };
    const seller = commerceRoles(data).includes("seller");
    for (const [node, path, , nodeName] of organizationNodesWithSets(data, match.path)) {
      if (nodeName === "the data block") {
        if (seller) {
          silent(node, path, "Organization", "hasMerchantReturnPolicy", ["hasMerchantReturnPolicy"]);
          silent(node, path, "Organization", "pagefront:fulfillmentTerms", ["pagefront:fulfillmentTerms"]);
          silent(node, path, "Organization", "paymentAccepted", ["paymentAccepted"]);
        }
        silent(node, path, "Organization", "contactPoint", CONTACT);
        silent(node, path, "Organization", "address", ["address"]);
      } else {
        silent(node, path, "Location", "openingHoursSpecification", ["openingHoursSpecification"]);
      }
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "{node} at `{path}` is silent on `{property}`: no value and no declaration.",
  remediation: "State the fact, or declare its absence in `pagefront:absent` with the reason that holds.",
  introduced: "release 0.7.0",
  appliesFrom: "0.7.0",
  specReference: "organization.md#declared-absence",
};
