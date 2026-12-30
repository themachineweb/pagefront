# Changelog: Collection Sheet spec

The history of [`collection.md`](collection.md). Changes land under "Unreleased" and are versioned at the next release, when the heading becomes `### <version> — <date>`; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

### Unreleased

Changes land here and are versioned at the next release; see "Releasing" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

- **Addition (minor): the absence reason `varies`.** The reason enum of a `pagefront:absent` entry gains `varies` ("Declared absence" in [`vocabulary.md`](vocabulary.md#declared-absence)). **(schema)** The head `collection.json` moves to 0.5.0. No valid document becomes invalid.
- **Clarification (patch).** Member-choice guidance stays in the collection's `description` in full.

### 0.4.0 — 2026-12-23

Minor. Released in commerce release 0.8.0; the schema is frozen as `collection/v0.4.0.json`.

- **Clarification: `expires_at` follows the Pagefront Spec's definition.** The envelope entry said a rule-filled category SHOULD carry a window within a day and a stable one MAY sit further out, a reading of the field as content validity; it now points at the definition under "The envelope" in `product.md`, the time by which the publisher will have regenerated the sheet, set from its rebuild schedule, and keeps the consumer's re-fetch of `hasPart` past it. No schema change.
- **Addition (minor): the schema accepts the context document in place of the prefix object.** `@context` MUST be an array carrying the object mapping `pagefront` to `https://themachineweb.org/pagefront/vocabulary/` or the string `https://themachineweb.org/pagefront/vocabulary/context.jsonld`; the frozen schemas up to 0.3.0 required the object. The head `collection.json` is 0.4.0. "Required core fields" says so.
- **Editorial: "References" lists every frozen schema.** The section named the 0.1.0 schema alone; it now names 0.3.0 as the current schema, with the head, and 0.2.0 and 0.1.0 with the release whose sheets declare them. "Releasing" in `CONTRIBUTING.md` lists the entry among the places a release moves.

### 0.3.0 — 2026-12-04

Minor. Released in commerce release 0.7.0; the schema head gains `pagefront:absent` and is frozen as `collection/v0.3.0.json`.

- **Editorial: the Catalog Feed is no Sheet.** The "no separate catalog sheet" sentence under "Entry point" stays and gains that a Commerce Catalog Feed ([`feed.md`](feed.md)) describes no page and is reached from the organization sheet through `pagefront:catalogFeed`, beside `hasOfferCatalog`.

- **Addition (minor): declared absence.** A new section, "Declared absence", under the data block: `pagefront:absent` is admitted on the `Collection` data block and on each member entry of `hasPart` and `isPartOf`, under the three states and the consumer rule stated once in [`vocabulary.md`](vocabulary.md) ("Declared absence"), each entry speaking for its own node; the spec names no answerable properties. **(schema)** The head moves to Collection Sheet spec 0.3.0: `absentEntry` added, `pagefront:absent` on the data block and on member entries. No valid sheet becomes invalid. **(linter)** COL-E-006, COL-E-007, COL-E-008 and COL-W-008, catalogue 0.25.0, from release 0.7.0; "Linter rules" lists them, and gains the COL-W-007 line it lacked.
- **Recommended `@context` references the served context document beside the prefix.** "Required core fields" and the worked example give `["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}, "https://themachineweb.org/pagefront/vocabulary/context.jsonld"]`: the inline prefix every shipped tool recognises, and the vocabulary's context document, which maps the properties inside pagefront objects as well as the compact IRIs ("How to use this vocabulary" in [`vocabulary.md`](vocabulary.md)). The schema requires the inline prefix object in the array and accepts the document beside it; relaxing the requirement to either entry is logged under "Planned breaking changes" in [`product.md`](product.md). The inline prefix alone remains valid as the accepted minimal form. No schema change and no rule change: the collection catalogue has no prefix rule.

### 0.2.0 — 2026-11-17

Released in commerce release 0.6.0. The text changes alone; the schema is frozen again as `collection/v0.2.0.json`, identical in content to 0.1.0 with the new `$id`.

- **Editorial: the changelog moves to this file.** `collection.md` keeps a one-line Changelog section that points here; the entries are unchanged.
- **Editorial: "Hierarchy" and "Kind discriminator" name COL-W-007.** The linter rule catalogue 0.20.0 adds a warning on a parent entry without `pagefront:sheetUrl`; the two sections point at it. No requirement changes.
- **Editorial: the document becomes a field reference; its rationale moves to design notes.** Every section is restyled into one entry per field, with its meaning, shape, source and linter check, and the reasoning behind the fields moves verbatim to [`collection-notes.md`](collection-notes.md), non-normative, one note per heading, each linked from the field it explains with a `why` link; the site renders the notes as footnotes under the spec. "Decisions and their grounds" is folded into the notes on the sections it concerns; "Companion changes", the ratification clause of the status line and the "Worked examples" placeholder move to a history note; "Linter rules (proposed)" becomes "Linter rules", since the catalogue has defined them since 0.17.0. Every requirement, every rule ID and every anchor the rule catalogue, the linter and the vocabulary link are kept. No rule, field, shape or source changes; no schema change. The notes carry this document's version line and log their changes here.
- **Change (minor): collections filled by a rule have no sheet.** Producers MUST NOT emit one, determine rule-filled membership from the platform's model, and do not infer it. The `collection` kind covers sets assembled by hand. Categories are unaffected and keep their sheets however they are filled. See "One sheet type, three kinds", "Listing pages without a Sheet" and "Producer guidance"; the product side is in [`product.md`](product.md).

### 0.1.0 — 2026-10-18

Released in commerce release 0.5.0, the first release that bundles this sheet spec.

- **Editorial: resolution rule.** "Resolution" under "Identity" points at the traversal-hint rule in Pagefront Discovery ([`../../core/spec/discovery.md`](../../core/spec/discovery.md)), which now states the exact-string `@id` confirmation for every reference; this document keeps the host rule. "Discovery" points at the same document.
- **Clarification: blank hints.** An empty or whitespace-only `pagefront:sheetUrl` on a member entry is treated as absent ("Members"). Linter rule COL-W-002 reports it, and COL-E-005 skips a hint with no host.
- **New sheet type.** The Commerce Collection Sheet, 0.1.0: a `Collection`-rooted sheet for category, collection and brand listing pages, with direct exhaustive membership in `hasPart`, parents in `isPartOf`, the `pagefront:collectionKind` discriminator, and the tree's roots on the Organization Sheet in `hasOfferCatalog`. The catalog sheet type is withdrawn.
