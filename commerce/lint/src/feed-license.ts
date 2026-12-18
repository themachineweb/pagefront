/**
 * The Feed license, "License" in commerce/spec/feed.md (normative). A
 * Commerce Catalog Feed carries `license` on its data block: an SPDX
 * license identifier or an absolute https URL to a license text. The
 * recognized set is the identifiers under which a consumer MAY index and
 * redistribute the Feed's data and text; any other value, identifier or
 * URL, means a consumer MAY read the Feed and MUST NOT redistribute its
 * content. The set is stated once in feed.md and changes by pull request;
 * this module is its one executable copy, read by FEED-W-004 and by the
 * harvester.
 */

/** The value the spec recommends: Community Data License Agreement Permissive 2.0. */
export const RECOMMENDED_FEED_LICENSE = "CDLA-Permissive-2.0";

/** The identifiers that permit indexing and redistribution, in the order feed.md lists them. */
export const RECOGNIZED_FEED_LICENSES: readonly string[] = Object.freeze([
  "CDLA-Permissive-2.0",
  "CC0-1.0",
  "CC-BY-4.0",
  "ODC-By-1.0",
]);

/** True when `value` is one of the recognized identifiers, by exact string. */
export function isRecognizedFeedLicense(value: unknown): boolean {
  return typeof value === "string" && RECOGNIZED_FEED_LICENSES.includes(value);
}

/** The SPDX idstring: one or more ASCII letters, digits, hyphens or periods. */
const SPDX_IDSTRING = /^[A-Za-z0-9.-]+$/;

/** True when `value` has the form of an SPDX license identifier. */
export function isSpdxIdentifierForm(value: unknown): value is string {
  return typeof value === "string" && SPDX_IDSTRING.test(value);
}

/** True when `value` is an absolute https URL, the other form `license` admits. */
export function isLicenseUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
