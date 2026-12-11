import type { Catalogue } from "@pagefront/lint-core";
import { KNOWN_RELEASES } from "./releases.js";
import { orgE001 } from "./rules/org-e-001.js";
import { orgE002 } from "./rules/org-e-002.js";
import { orgE003 } from "./rules/org-e-003.js";
import { orgE004 } from "./rules/org-e-004.js";
import { orgE005 } from "./rules/org-e-005.js";
import { orgE006 } from "./rules/org-e-006.js";
import { orgE007 } from "./rules/org-e-007.js";
import { orgE008 } from "./rules/org-e-008.js";
import { orgE009 } from "./rules/org-e-009.js";
import { orgW001 } from "./rules/org-w-001.js";
import { orgW002 } from "./rules/org-w-002.js";
import { orgW003 } from "./rules/org-w-003.js";
import { orgW004 } from "./rules/org-w-004.js";
import { orgW005 } from "./rules/org-w-005.js";
import { orgW006 } from "./rules/org-w-006.js";
import { orgW007 } from "./rules/org-w-007.js";
import { orgW008 } from "./rules/org-w-008.js";
import { orgW010 } from "./rules/org-w-010.js";
import { orgW011 } from "./rules/org-w-011.js";
import { orgW012 } from "./rules/org-w-012.js";
import { orgW013 } from "./rules/org-w-013.js";
import { orgW014 } from "./rules/org-w-014.js";

/**
 * The Commerce Organization Sheet rule catalogue — the executable form
 * of the "Commerce Organization Sheet rules" section of
 * commerce/spec/rules.md (normative). It shares rules.md's catalogue
 * version with the product, collection and review catalogues: one normative
 * document, one version, four page-type rule sets dispatched by sheet
 * type (see sheet-type.ts). No page type's rules run on another page
 * type's sheets.
 */
export const organizationCatalogue: Catalogue = {
  vertical: "commerce",
  releases: KNOWN_RELEASES,
  catalogueVersion: "0.28.0",
  rules: [orgE001, orgE002, orgE003, orgE004, orgE005, orgE006, orgE007, orgE008, orgE009, orgW001, orgW002, orgW003, orgW004, orgW005, orgW006, orgW007, orgW008, orgW010, orgW011, orgW012, orgW013, orgW014],
};
