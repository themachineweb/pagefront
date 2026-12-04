/**
 * The nodes of each sheet type that admit `pagefront:absent`, with their
 * JSONPaths, for the declared-absence rules (absent.ts): the Product Sheet's
 * data block, `hasVariant` entries and `offers` entries; the Organization
 * Sheet's data block and `location` entries; the Collection Sheet's data
 * block and `hasPart` and `isPartOf` entries. Each is paired with the set of
 * properties the sheet spec defines for it (absent-nodes.ts) where a rule
 * needs that.
 */
import { asNode } from "./absent.js";
import {
  COLLECTION_DATA_BLOCK,
  COLLECTION_MEMBER_ENTRY,
  ORGANIZATION_DATA_BLOCK,
  ORGANIZATION_LOCATION,
  PRODUCT_AGGREGATE_OFFER,
  PRODUCT_DATA_BLOCK,
  PRODUCT_OFFER,
  PRODUCT_VARIANT_ENTRY,
} from "./absent-nodes.js";

export type Node = [Record<string, unknown>, string];
export type NodeWithSet = [Record<string, unknown>, string, ReadonlySet<string>, string];

function entries(data: Record<string, unknown>, field: string, dataPath: string): [Record<string, unknown>, string][] {
  const value = data[field];
  const list = Array.isArray(value) ? value : value === undefined ? [] : [value];
  const out: [Record<string, unknown>, string][] = [];
  list.forEach((item, i) => {
    const node = asNode(item);
    if (node !== null) out.push([node, Array.isArray(value) ? `${dataPath}['${field}'][${i}]` : `${dataPath}['${field}']`]);
  });
  return out;
}

export function productNodesWithSets(value: unknown, dataPath: string): NodeWithSet[] {
  const data = asNode(value);
  if (data === null) return [];
  const out: NodeWithSet[] = [[data, dataPath, PRODUCT_DATA_BLOCK, "the data block"]];
  for (const [n, p] of entries(data, "hasVariant", dataPath)) out.push([n, p, PRODUCT_VARIANT_ENTRY, "a variant entry"]);
  for (const [n, p] of entries(data, "offers", dataPath)) {
    out.push(n["@type"] === "AggregateOffer" ? [n, p, PRODUCT_AGGREGATE_OFFER, "an AggregateOffer"] : [n, p, PRODUCT_OFFER, "an Offer"]);
  }
  return out;
}
export const productNodes = (value: unknown, dataPath: string): Node[] => productNodesWithSets(value, dataPath).map(([n, p]) => [n, p]);

export function organizationNodesWithSets(value: unknown, dataPath: string): NodeWithSet[] {
  const data = asNode(value);
  if (data === null) return [];
  const out: NodeWithSet[] = [[data, dataPath, ORGANIZATION_DATA_BLOCK, "the data block"]];
  for (const [n, p] of entries(data, "location", dataPath)) out.push([n, p, ORGANIZATION_LOCATION, "a location entry"]);
  return out;
}
export const organizationNodes = (value: unknown, dataPath: string): Node[] => organizationNodesWithSets(value, dataPath).map(([n, p]) => [n, p]);

export function collectionNodesWithSets(value: unknown, dataPath: string): NodeWithSet[] {
  const data = asNode(value);
  if (data === null) return [];
  const out: NodeWithSet[] = [[data, dataPath, COLLECTION_DATA_BLOCK, "the data block"]];
  for (const field of ["hasPart", "isPartOf"]) {
    for (const [n, p] of entries(data, field, dataPath)) out.push([n, p, COLLECTION_MEMBER_ENTRY, "a member entry"]);
  }
  return out;
}
export const collectionNodes = (value: unknown, dataPath: string): Node[] => collectionNodesWithSets(value, dataPath).map(([n, p]) => [n, p]);
