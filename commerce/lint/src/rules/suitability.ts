import { asObject } from "./configurator-pricing.js";

/**
 * The reading of `pagefront:suitability` ("Who it's for" in product.md)
 * shared by PDP-E-027 to PDP-E-029 and PDP-W-053 to PDP-W-055: the object is
 * admitted on the data block and on each `hasVariant` entry, and each object
 * is judged on its own, since a variant's replaces the group's whole.
 */
export type Obj = Record<string, unknown>;

export const SUITABILITY = "pagefront:suitability";
export const EXPERIENCE_LEVELS: readonly string[] = ["beginner", "intermediate", "advanced"];
export const ENGAGEMENT_LEVELS: readonly string[] = ["casual", "enthusiast", "professional"];

/** The nodes that admit the object, with their JSONPaths: the data block, then each variant entry. */
export function suitabilityNodes(value: unknown, dataPath: string): [Obj, string][] {
  const data = asObject(value);
  if (data === null) return [];
  const out: [Obj, string][] = [[data, dataPath]];
  const variants = data["hasVariant"];
  if (Array.isArray(variants)) {
    variants.forEach((entry, i) => {
      const variant = asObject(entry);
      if (variant !== null) out.push([variant, `${dataPath}['hasVariant'][${i}]`]);
    });
  }
  return out;
}

/** Every suitability object of the sheet, with its JSONPath. */
export function suitabilityObjects(value: unknown, dataPath: string): [Obj, string][] {
  const out: [Obj, string][] = [];
  for (const [node, path] of suitabilityNodes(value, dataPath)) {
    const object = asObject(node[SUITABILITY]);
    if (object !== null) out.push([object, `${path}['${SUITABILITY}']`]);
  }
  return out;
}

/** The entries of a field with their JSONPaths: an array's items, or a bare value read as one entry. */
export function entriesOf(object: Obj, field: string, path: string): [unknown, string][] {
  const value = object[field];
  if (value === undefined) return [];
  if (!Array.isArray(value)) return [[value, `${path}['${field}']`]];
  return value.map((item, i): [unknown, string] => [item, `${path}['${field}'][${i}]`]);
}

/** One hit per entry of a level field that is not one of the enum's values. */
export function outsideEnum(value: unknown, dataPath: string, field: string, allowed: readonly string[]) {
  const hits: { path: string; values: Record<string, string> }[] = [];
  for (const [object, path] of suitabilityObjects(value, dataPath)) {
    for (const [entry, entryPath] of entriesOf(object, field, path)) {
      if (typeof entry === "string" && allowed.includes(entry)) continue;
      hits.push({ path: entryPath, values: { value: JSON.stringify(entry) } });
    }
  }
  return hits.length > 0 ? hits : null;
}
