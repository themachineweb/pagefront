import type { Catalogue } from "@pagefront/lint-core";
import { KNOWN_RELEASES } from "./releases.js";
import { feedE001 } from "./rules/feed-e-001.js";
import { feedE002 } from "./rules/feed-e-002.js";
import { feedE003 } from "./rules/feed-e-003.js";
import { feedE004 } from "./rules/feed-e-004.js";
import { feedE005 } from "./rules/feed-e-005.js";
import { feedE006 } from "./rules/feed-e-006.js";
import { feedE008 } from "./rules/feed-e-008.js";
import { feedW001 } from "./rules/feed-w-001.js";
import { feedW003 } from "./rules/feed-w-003.js";
import { feedW004 } from "./rules/feed-w-004.js";
import { feedW005 } from "./rules/feed-w-005.js";

/**
 * The Commerce Catalog Feed rule catalogue — the executable form of the
 * "Commerce Catalog Feed rules" section of commerce/spec/rules.md
 * (normative). It shares rules.md's catalogue version with the product,
 * organization, collection and review catalogues: one normative
 * document, one version, five page-type rule sets dispatched by sheet
 * type (see sheet-type.ts). No page type's rules run on another page
 * type's documents. A Feed is no Sheet: it has no page and no
 * `canonical_url`, and its host is the host of the data block's `@id`.
 */
export const feedCatalogue: Catalogue = {
  vertical: "commerce",
  releases: KNOWN_RELEASES,
  catalogueVersion: "0.30.0",
  rules: [feedE001, feedE002, feedE003, feedE004, feedE005, feedE006, feedE008, feedW001, feedW003, feedW004, feedW005],
};
