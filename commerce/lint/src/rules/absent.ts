/**
 * Shared reading of `pagefront:absent` ("Declared absence" in
 * vocabulary.md), used by every sheet type's declared-absence rules so that
 * they read the term the same way: PDP-E-023/024/025 and PDP-W-049/050,
 * ORG-E-007/008/009 and ORG-W-012/013, COL-E-006/007/008 and COL-W-008.
 *
 * A node's declarations are the entries of its own `pagefront:absent`
 * array, and speak for that node alone (node scoping). An entry names a
 * `property` with a `reason`; `onRequest` needs `method` and `contact`.
 * The helpers never throw on malformed input: a non-array, a non-object
 * entry or a non-string property is skipped where a rule reads the
 * entries, and reported where a rule judges their shape.
 */
import { isEmptyOrWhitespace } from "./org-shared.js";

export const ABSENT = "pagefront:absent";

/** The closed enum "Absence reasons" in vocabulary.md. */
export const ABSENCE_REASONS = ["none", "notApplicable", "undisclosed", "onRequest", "varies"] as const;
export type AbsenceReason = (typeof ABSENCE_REASONS)[number];

/** The closed enum "Absence request methods" in vocabulary.md. */
export const ABSENCE_METHODS = ["authorized_retailer", "dealer_network", "quote_form", "email", "phone", "unspecified"] as const;

export interface AbsentEntry {
  /** The entry's JSONPath, `<node path>['pagefront:absent'][i]`. */
  path: string;
  index: number;
  raw: Record<string, unknown>;
  property: string | undefined;
  reason: unknown;
}

export const asNode = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** The object entries of a node's `pagefront:absent`, in order; [] when the node carries none or it is not an array. */
export function absentEntries(node: Record<string, unknown>, nodePath: string): AbsentEntry[] {
  const raw = node[ABSENT];
  if (!Array.isArray(raw)) return [];
  const out: AbsentEntry[] = [];
  raw.forEach((item, index) => {
    const entry = asNode(item);
    if (entry === null) return;
    const property = entry["property"];
    out.push({
      path: `${nodePath}['${ABSENT}'][${index}]`,
      index,
      raw: entry,
      property: typeof property === "string" ? property : undefined,
      reason: entry["reason"],
    });
  });
  return out;
}

/** The properties a node declares absent, by name (entries with a string `property`). */
export function declaredAbsent(node: Record<string, unknown>, nodePath: string): Set<string> {
  const names = new Set<string>();
  for (const entry of absentEntries(node, nodePath)) if (entry.property !== undefined) names.add(entry.property);
  return names;
}

/** A node carries a property when the key exists with a value that is not empty or whitespace-only (Definitions). */
export const carries = (node: Record<string, unknown>, property: string): boolean =>
  Object.prototype.hasOwnProperty.call(node, property) && !isEmptyOrWhitespace(node[property]);

/** True when the node declares `property` absent, whatever the reason. */
export const declaresAbsent = (node: Record<string, unknown>, property: string): boolean =>
  absentEntries(node, "$").some((e) => e.property === property);

/** True when the node declares `property` absent with the given reason. */
export const declaresAbsentWith = (node: Record<string, unknown>, property: string, reason: AbsenceReason): boolean =>
  absentEntries(node, "$").some((e) => e.property === property && e.reason === reason);

/** A property group is answered when the node carries, or declares absent, any one of its names. */
export const answers = (node: Record<string, unknown>, group: readonly string[]): boolean =>
  group.some((p) => carries(node, p) || declaresAbsent(node, p));

/** Hits for the "present and declared absent" rules: one per entry whose property the node also carries. */
export function presentAndDeclaredAbsent(node: Record<string, unknown>, nodePath: string): { path: string; values: { property: string } }[] {
  return absentEntries(node, nodePath)
    .filter((e) => e.property !== undefined && carries(node, e.property))
    .map((e) => ({ path: e.path, values: { property: e.property as string } }));
}

/** Hits for the "onRequest without method or contact" rules: one per onRequest entry missing either. */
export function onRequestWithoutRoute(node: Record<string, unknown>, nodePath: string): { path: string; values: { property: string; missing: string } }[] {
  const hits: { path: string; values: { property: string; missing: string } }[] = [];
  for (const e of absentEntries(node, nodePath)) {
    if (e.reason !== "onRequest") continue;
    const missing: string[] = [];
    if (typeof e.raw["method"] !== "string" || e.raw["method"].trim() === "") missing.push("`method`");
    const contact = asNode(e.raw["contact"]);
    if (contact === null || !["url", "email", "telephone"].some((k) => typeof contact[k] === "string" && contact[k].trim() !== "")) missing.push("`contact`");
    if (missing.length > 0) hits.push({ path: e.path, values: { property: e.property ?? "(unnamed)", missing: missing.join(" and ") } });
  }
  return hits;
}

/** Hits for the "reason outside the enum" rules: one per entry whose reason is absent, not a string, or outside the enum. */
export function reasonOutsideEnum(node: Record<string, unknown>, nodePath: string): { path: string; values: { property: string; reason: string } }[] {
  return absentEntries(node, nodePath)
    .filter((e) => typeof e.reason !== "string" || !(ABSENCE_REASONS as readonly string[]).includes(e.reason))
    .map((e) => ({ path: e.path, values: { property: e.property ?? "(unnamed)", reason: e.reason === undefined ? "(absent)" : JSON.stringify(e.reason) } }));
}

/** Hits for the "property the spec does not define for the node" rules: one per entry naming a property outside `defined`. */
export function undefinedProperty(node: Record<string, unknown>, nodePath: string, defined: ReadonlySet<string>, nodeName: string): { path: string; values: { property: string; node: string } }[] {
  return absentEntries(node, nodePath)
    .filter((e) => e.property === undefined || !defined.has(e.property))
    .map((e) => ({ path: e.path, values: { property: e.property ?? "(unnamed)", node: nodeName } }));
}
