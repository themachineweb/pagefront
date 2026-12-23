import type { CheckHit, Rule } from "@pagefront/lint-core";
import { asObject } from "./configurator-pricing.js";
import { suitabilityNodes, suitabilityObjects } from "./suitability.js";

/**
 * PDP-W-055 — Suitability beside a superseded registry row.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * The registry entries `intended_use` and `benefit` are deprecated in favour
 * of the object. Where the sheet carries the object, on the data block or on
 * a variant entry, each `additionalProperty` or feature-group row of those
 * nodes naming either entry states the same thing twice. A sheet carrying the
 * rows alone stays conformant and draws no finding.
 */
const SUPERSEDED: Record<string, string> = { intended_use: "intendedUse", benefit: "benefit" };

export const pdpW055: Rule = {
  id: "PDP-W-055",
  title: "Suitability beside a superseded registry row",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    if (suitabilityObjects(match.value, match.path).length === 0) return null;
    const hits: CheckHit[] = [];
    const scan = (rows: unknown, path: string) => {
      const list = Array.isArray(rows) ? rows : [rows];
      list.forEach((item, i) => {
        const id = asObject(item)?.["propertyID"];
        if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(SUPERSEDED, id)) return;
        hits.push({ path: Array.isArray(rows) ? `${path}[${i}]` : path, values: { propertyID: id, field: SUPERSEDED[id] } });
      });
    };
    for (const [node, path] of suitabilityNodes(match.value, match.path)) {
      scan(node["additionalProperty"], `${path}['additionalProperty']`);
      const groups = node["pagefront:featureGroup"];
      if (!Array.isArray(groups)) continue;
      groups.forEach((group, i) => scan(asObject(group)?.["feature"], `${path}['pagefront:featureGroup'][${i}]['feature']`));
    }
    return hits.length > 0 ? hits : null;
  },
  messageTemplate: "The row at `{path}` carries `propertyID` `{propertyID}` beside `pagefront:suitability`, which supersedes it.",
  remediation: "Move the row's value to `{field}` in `pagefront:suitability` and remove the row.",
  introduced: "release 0.8.0",
  // The term is admitted by release 0.8.0 (Product Sheet spec 0.14.0).
  appliesFrom: "0.8.0",
  specReference: "product.md#who-its-for",
};
