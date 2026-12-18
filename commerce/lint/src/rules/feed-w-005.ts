import type { Rule } from "@pagefront/lint-core";
import { asRecord } from "./feed-shared.js";
import { isSpdxIdentifierForm } from "../feed-license.js";
import { SPDX_LICENSE_IDS, SPDX_LICENSE_LIST_VERSION } from "./spdx-license-ids.js";

/**
 * FEED-W-005 — Unregistered SPDX identifier.
 * Transcribed from commerce/spec/rules.md (normative).
 *
 * `license` is an SPDX license identifier or an absolute https URL
 * ("License" in feed.md). A value with the form of an identifier that
 * the SPDX License List does not register is a typo, a version that
 * does not exist, or a name of the merchant's own, and names no license
 * a consumer can read. The list is vendored in this package at the
 * version the message names; identifiers are compared without regard to
 * case, as SPDX matches them. A URL is never checked here.
 */
const REGISTERED = new Set([...SPDX_LICENSE_IDS].map((id) => id.toLowerCase()));

export const feedW005: Rule = {
  id: "FEED-W-005",
  title: "Unregistered SPDX identifier",
  severity: "warning",
  target: "$.data",
  check: (match) => {
    const data = asRecord(match.value);
    if (data === null) return null;
    const license = data["license"];
    if (!isSpdxIdentifierForm(license) || REGISTERED.has(license.toLowerCase())) return null;
    return { path: `${match.path}['license']`, values: { license, version: SPDX_LICENSE_LIST_VERSION } };
  },
  messageTemplate: "License `{license}` at `{path}` has the form of an SPDX identifier and is not in the SPDX License List ({version}).",
  remediation: "Use the identifier as the SPDX License List spells it (https://spdx.org/licenses/), or an absolute https URL to the license text.",
  introduced: "catalogue 0.30.0",
  appliesFrom: "0.7.0",
  specReference: "feed.md#license",
};
