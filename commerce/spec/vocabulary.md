# Pagefront Vocabulary

Namespace: `https://themachineweb.org/pagefront/vocabulary/`
Prefix: `pagefront:`
Vocabulary version: 0.8.0 (the vocabulary carries the commerce release version; see [`releases.md`](releases.md))
Schema.org version targeted: 30.0

This document defines the **pagefront vocabulary**, a small set of typed extensions to Schema.org used in pagefront product sheets. The vocabulary fills gaps in Schema.org's coverage for commerce-specific concerns: structured size charts, multi-stage manufacturing provenance, configurable products, made-to-order economics, gemstone grading, videos with structured role classification, typed product documents, typed product relationships, consumer review provenance and subject declarations, and a few others.

The vocabulary follows Schema.org's conventions wherever possible. Where Schema.org has no native vocabulary for something a pagefront sheet needs to express, this document defines the term.

## How to use this vocabulary

A pagefront sheet references this vocabulary through its JSON-LD `@context`. The recommended form names Schema.org, the inline `pagefront` prefix and the vocabulary's context document:

```json
{
  "@context": [
    "https://schema.org",
    { "pagefront": "https://themachineweb.org/pagefront/vocabulary/" },
    "https://themachineweb.org/pagefront/vocabulary/context.jsonld"
  ],
  "@type": "Product",
  ...
  "pagefront:sizeChart": { ... }
}
```

The two pagefront entries do different work and do not conflict. The inline prefix object is what every shipped tool recognises: it expands the compact IRIs (`pagefront:sizeChart`, `pagefront:SizeChart`) to IRIs under `https://themachineweb.org/pagefront/vocabulary/`. The context document maps every pagefront term, the compact IRIs and the properties inside pagefront objects (`colorGrade`, `purity`, `productionLeadTime`) alike, so a JSON-LD processor that loads it expands those properties into the same namespace; it declares the same prefix, so the two entries agree. A consumer that knows only one of them gets what it knows how to use. Consumers that don't dereference the context still parse the sheet correctly because the property names are self-describing.

A sheet that declares the inline prefix alone, `["https://schema.org", {"pagefront": "https://themachineweb.org/pagefront/vocabulary/"}]`, remains valid: its `pagefront:` compact IRIs expand, but the properties inside pagefront objects expand under Schema.org's vocabulary, so consumers that process JSON-LD SHOULD load the context document when expanding such a sheet. A sheet that references the context document alone is valid for every sheet type: each schema requires the array form carrying the prefix object or the context document wherever the data block uses a `pagefront:` term at its top level (the Product Sheet schema when such a key is present, the other schemas always, since their required fields are `pagefront:` terms). Checks: PDP-E-003 and ORG-E-001 (a `pagefront:` term with neither entry in `@context`), PDP-W-048 and ORG-W-011 (the inline prefix without the context document).

The context document is the block under "JSON-LD Context" below, served at the address above as `application/ld+json`. Its scoped contexts and JSON literals are JSON-LD 1.1 features (`"@version": 1.1`): a JSON-LD 1.0 processor ignores them and expands the properties inside pagefront objects under Schema.org, the behaviour before the context document existed. That is a limit of the processor and no error in the sheet.

Every term IRI resolves, the six values of "Experience levels" and "Engagement levels" included. `https://themachineweb.org/pagefront/vocabulary/<term>` answers a JSON-LD description of the term (its kind, its label, the first paragraph of its entry below as `rdfs:comment`, the objects that hold it and the type of its value where this document gives one) to a client whose `Accept` header names `application/ld+json` or `application/json`, and redirects any other client to the term's entry on the published page of this document. The namespace IRI, `https://themachineweb.org/pagefront/vocabulary/`, answers the whole vocabulary as one graph the same way. The descriptions are built from this document and the context's source, so they say what the entries say.

## Design principles

- **Schema.org first.** Every concept that has a Schema.org type or property is expressed using Schema.org. The pagefront vocabulary covers only what Schema.org doesn't.
- **Closed enums where the set is bounded.** Image roles, material provenance categories, gemstone origins, promotion scopes, and review provenance declarations are closed enums. Stages and aftermarket services are open vocabularies because they vary by category.
- **Composition over inheritance.** Pagefront types are flat objects with properties; they do not subclass Schema.org types. This keeps the vocabulary easy to read and easy to validate.
- **Stable IRIs.** Once a term is published in this vocabulary, its IRI does not change. Deprecation is preferred over renaming.
- **Provenance is declared, never implied.** Every value a sheet carries has a source, and the source is part of the statement. Two rules hold across every Pagefront sheet.
  - **A value is a merchant statement only when it comes from the merchant.** Either the merchant authored it (its page, its dashboard, a sheet it wrote) or the merchant's own storefront serves it through a feed or protocol the merchant has enabled or accepted, including one its platform turns on by default. A value inferred from a pattern, taken from another domain, or composed by a producer is not a merchant statement and MUST NOT be published as one. The Product Sheet states this rule in full under "Merchant statements" in [`product.md`](product.md#merchant-statements).
  - **Where a sheet carries a source declaration, it is a closed enum with `undisclosed` as a member, and absence is an error.** `undisclosed` means the publisher does not know or will not say. Absence means the publisher said nothing, and a linter flags it. The two are never equivalent: silence can never be read as "none". A producer MUST NOT emit `undisclosed` where it holds the fact. The Commerce Review Sheet applies this to `pagefront:reviewSource.kind`, `pagefront:purchaseVerification` and `pagefront:reviewIncentive`; see "Undisclosed and unclassified are statements" in [`review.md`](review.md#undisclosed-and-unclassified-are-statements). New sheets that declare a source follow the same shape.

  Pagefront certifies nothing. It makes the publisher say what it knows, and makes the absence of a declaration the worst state a value can be in.

## Declared absence

A sheet says what the merchant states, and a consumer reads a property of a node in one of three states:

- **Present**: the node carries the property with a value. The publisher asserts it.
- **Declared absent**: the node carries no value for the property, and its `pagefront:absent` array names the property with a reason. The publisher said this much: the thing does not exist, does not apply, is not disclosed, is given on request, or varies by parameters the sheet does not carry.
- **Silent**: neither. The publisher said nothing. Silence stays conformant.

The consumer rule: silence means the publisher said nothing; a declaration means the publisher said this much. A consumer MUST NOT read silence as `none`, and MUST NOT read a declaration as more than its reason states. Each sheet spec points here from its own "Declared absence" section, which names the nodes that admit the term and the properties whose silence costs a consumer most.

**`pagefront:absent`** is an array on a node that carries properties: the `Product` or `ProductGroup` data block, a `hasVariant` entry and an `Offer` ([`product.md`](product.md#declared-absence)); the `Organization` data block and a `location` entry ([`organization.md`](organization.md#declared-absence)); the `Collection` data block and its member entries ([`collection.md`](collection.md#declared-absence)). Each entry is an object:

- `property` *(required)*: the name of the property as it is used on that node (`warranty`, `gtin`, `pagefront:careInstructions`), one the sheet spec defines for that node.
- `reason` *(required)*: one of the closed enum "Absence reasons" under "Enumerated values":
  - `none`: the thing does not exist (no warranty is offered). A consumer reads it as a fact and may aggregate on it.
  - `notApplicable`: the property makes no sense for this product. A consumer skips it without penalty.
  - `undisclosed`: the fact may exist; the publisher does not know or will not say. A consumer discounts and does not infer.
  - `onRequest`: the fact exists, is not published, and is obtainable through the given route.
  - `varies`: the fact exists and takes different values by parameters the sheet does not carry; the publisher states no single value. A consumer infers no value and reads the parameters in `note`.
- `note` *(optional; recommended with `varies`)*: short text. With `varies` it names the parameters in plain words ("Depends on width, height and wood").
- `method` *(required when `reason` is `onRequest`)*: how the fact is obtained, one of the closed enum "Absence request methods".
- `contact` *(required when `reason` is `onRequest`)*: the route, an object carrying `url`, `email` and `telephone`, at least one of them.

**`varies` beside its neighbours.** Under `undisclosed` the publisher does not know the fact or withholds it; under `varies` the publisher states that the fact depends on something and withholds nothing. Under `onRequest` a route leads to the fact; `varies` implies no route. A fact that varies by something the sheet does carry (a variant, a configurator option, a region) is stated on that node and is no case for `varies`. The reason is admitted on any property an entry may name. Its first use is the ceiling of a price band the page leaves open ("From prices" in [`product.md`](product.md#from-prices)). Schema.org has no way to say that a bound is open. Added for release 0.9.0.

Declarations are node-scoped: an entry names a property of the node it sits on, never of a parent, child or sibling node. A declaration about an Offer's price sits on that Offer; one about a product's GTIN sits on that Product; one about a variant's GTIN sits on that variant entry. There is no sheet-level block and no path expression. A node MUST NOT both carry a property and declare it absent, and a `reason` outside the enum does not validate.

An offer the page shows as unavailable with no price is the one case the availability value itself declares: `price` is read as `notApplicable` with no entry ("Unavailable offers without a price" in [`product.md`](product.md)). The Review Sheet's `undisclosed` and `unclassified` values ("Undisclosed and unclassified are statements" in [`review.md`](review.md)) are that sheet's value-level form of the same distinction: its provenance declarations are required, so their unknown is a value and never an absence, and `pagefront:absent` is not used for the review provenance fields.

Checks, per sheet type: a property both present and declared absent (PDP-E-023, ORG-E-007, COL-E-006); `onRequest` without `method` or `contact` (PDP-E-024, ORG-E-008, COL-E-007); a reason outside the enum (PDP-E-025, ORG-E-009, COL-E-008); an entry naming a property the sheet spec does not define for that node (PDP-W-049, ORG-W-012, COL-W-008); silence on an answerable property (PDP-W-050, ORG-W-013).

## Types

### pagefront:AftermarketService

A service offered to the customer after delivery.

**Properties:**
- `service` *(required)*: service identifier. Open vocabulary; common values: `free_resizing`, `lifetime_warranty`, `repair_credit`, `free_engraving`, `cleaning_service`.
- `limit` *(optional)*: free-text constraint on the service (e.g., `"±2 EU sizes"`, `"first year only"`).
- `description` *(optional)*: free-text description.

### pagefront:AuthorizedResellers

The brand's statement of which sellers it authorizes to sell its products: an **authorization claim**. Added in v0.9. Schema.org has no authorization relation between a brand and a seller: `member` / `memberOf` is membership, `seller` / `offeredBy` are offer-level, and `availableAtOrFrom` is a place. This type carries the one outbound organization→organization edge on the Commerce Organization Sheet. It is admitted on that sheet, as the one exception to its no-enumeration rule, because it is the brand exercising authority over its own distribution, answering a question only the brand can answer ("is this listing grey-market or counterfeit?"), and because brands already publish and maintain this list (a "Revendeurs" / "Stockists" / "Where to buy" page). The grounds, the direction-of-trust rule, and the consumer resolution steps are in "Authorized resellers" in [`organization.md`](organization.md). It is not a catalog of what anyone sells and sets no precedent for enumeration.

**Properties:**
- `exhaustive` *(optional, boolean, default `false`)*: when `true`, the list is complete and a seller absent from it is NOT authorized. When `false` or absent, absence is no statement.
- `reseller` *(required, array, one or more entries)*: the authorized sellers. Each entry is an object with:
  - `organization` *(required)*: the reseller, in one of two forms. A **reference stub** `{"@type": "Organization", "@id": "…"}` whose `@id` resolves to the reseller's own Commerce Organization Sheet; or an **inline** Schema.org `Organization` for a reseller without a sheet, carrying `name` *(required)* plus at least one locating key: `url` *(required for a reseller that sells online; it is the key consumers match an `Offer.seller` against)* and/or `address` *(a `PostalAddress`; a physical point of sale is identified by its address, and many stockist lists publish nothing else)*. An inline entry with neither is not an identifiable reseller and does not validate.
  - `areaServed` *(optional)*: territory-scoped authorization, Schema.org-native: a `Country`, `DefinedRegion`, or `AdministrativeArea` (or an array of them). Absent means the authorization is not scoped to a territory. A physical reseller's location is its `address`; `areaServed` is a different fact.

The brand does NOT list itself; its own selling is declared by the `seller` value of `pagefront:commerceRole`. Publisher-stated only: entries MUST come from the brand's own published reseller / where-to-buy pages; guessed or searched-up resellers are non-conformant. Only the brand's sheet is authoritative for who it authorizes; a reseller's own claim of authorization carries no weight, and no reciprocal field exists.

Used via the `pagefront:authorizedResellers` property on the `Organization` data block of a Commerce Organization Sheet whose `commerceRole` includes `brand_owner`, whose value is a single `pagefront:AuthorizedResellers` object.

### pagefront:Configurator

The option space of a product whose configuration is determined by user choice across multiple dimensions. Used when the variant space is too large to enumerate as separate Schema.org `Product` instances under a `ProductGroup`. A configurator carries no prices: the prices for its option space are stated by an offer, in `pagefront:ConfiguratorPricing`. A dimension's options are the values a product can be ordered in. Services offered around the order (a sizing kit, a sample, a consultation) are not options of a dimension and MUST NOT appear in `options`; they belong in a dimension's `note` or in `pagefront:madeToOrderTerms.aftermarketServices`. (Until 2026-10-01 the type carried `basePrice`, `basePriceCurrency` and `priceFormula`; they are removed.)

**Properties:**
- `@id` *(optional; required when any offer prices this configurator)*: same-document identifier, e.g. the Sheet's `@id` with `#configurator` appended. It is what a pricing block's `configurator` reference points at.
- `dimensions` *(required)*: array of `pagefront:ConfiguratorDimension` objects.
- `exclusions` *(optional)*: array of partial configurations that cannot be ordered together. Each entry is an object mapping dimension names to option values. A configuration that matches every pair in an entry is excluded, and its total price is undefined. From release 0.4.0, every pair MUST name a declared dimension and, where that dimension lists `options`, one of their values, written as the option writes it.

Used via the `pagefront:configurator` property on `Product`. The rules are in "Configurator pricing and price bands" in the Pagefront Spec.

### pagefront:ConfiguratorDimension

A single dimension of a configurator (e.g., diamond carat, band style, ring size).

**Properties:**
- `name` *(required)*: dimension identifier (e.g., `diamond_carat`, `band_style`, `ring_size`).
- `options` *(optional)*: array of option objects, each with a `value` *(required)* and optionally a `description`. Omitted when the dimension is continuous, system-defined (e.g., ring sizes in a known sizing system), or free text. Options carry no price; `priceModifier` and `currency` on an option, permitted until 2026-10-01, are removed.
  - `value` is a stable identifier for the option, and the human label goes in `description`. A value SHOULD be lowercase with no spaces, and stable across languages and editions of the same product (`yellow_gold`, `three_quarter_pave`, `0.5`). A numeric option uses the number as a string, with no unit (`"0.5"`, and never `"0.5ct"`); the unit belongs in the dimension's `note`. The reason: option values are the keys that `pagefront:configuratorPricing.modifiers` and `baseConfiguration` are compared against, literally, and that two Sheets for the same product in different languages must share. The identifier form does not apply to a dimension that declares a `system`: sizing dimensions follow the declared system's notation instead (`52` in EU, `L½` in UK), without the system's name.
  - `description` is the label a buyer sees for the option, in the Sheet's `inLanguage`.
- `inputType` *(optional)*: closed enum: `select`, `text`; default `select`. `text` declares a free-text dimension (engraving, monogram, custom inscription). A `text` dimension has no `options`.
- `maxLength` *(optional, integer)*: for `text` dimensions, the maximum number of characters accepted.
- `affectsPrice` *(optional, boolean, default `true`)*: `false` declares that no option in this dimension changes the price. Typical for size, free personalisation, delivery slot. A dimension whose `affectsPrice` is not `false` is a *priced dimension*.
- `system` *(optional)*: sizing system if applicable (e.g., `EU`, `US`, `UK`, `JP`).
- `note` *(optional)*: a factual statement about the dimension, written for a machine: in the third person, with no address to the reader and no call to action ("A free ring sizer can be ordered before the size is confirmed", where the page says "Not sure about your size? Just select the ring sizer"). It is restated from the page and is never page copy.

### pagefront:ConfiguratorPricing

A market's price list for a configurator's option space, carried by the offer that sells the configured product. Added 2026-10-01. The configurator describes what can be ordered; the offer states what it costs in one currency under one tax basis, and names the configurator it prices. Schema.org has no vocabulary for a parametric price list attached to an offer.

**Properties:**
- `@type` *(required)*: const `pagefront:ConfiguratorPricing`.
- `configurator` *(required)*: a reference `{ "@id": … }` to a `pagefront:Configurator` declared in the same Sheet. This is the link between an offer and the option space it prices.
- `baseConfiguration` *(required)*: object mapping every priced dimension name to exactly one of that dimension's option values. It is a complete, orderable configuration. A `text` dimension has no key: the base configuration leaves it empty.
- `basePrice` *(required)*: the total price of `baseConfiguration`, as an amount, in the offer's `priceCurrency`, under the offer's tax-inclusion statement. A component price (one part of a product assembled from several priced parts) is never a base price.
- `modifiers` *(required)*: object keyed by priced dimension name; each value is an object keyed by option value giving that option's modifier as an amount. A modifier MAY be negative. The option named in `baseConfiguration` MUST have a modifier of zero. A dimension declared `affectsPrice: false` has no entry. A `text` dimension whose `affectsPrice` is left at its default of `true` MUST have a single modifier under its name, keyed `"*"`, meaning any non-empty input.
- `adjustments` *(optional)*: array of `{ "when": { dimension: value, … }, "priceModifier": … }`, the `priceModifier` an amount. An adjustment applies when the configuration matches every pair in `when`. From release 0.4.0, every pair in `when` MUST name a dimension of the configurator and, where that dimension lists `options`, one of their values, written as the option writes it. Use an adjustment when one option's price depends on another dimension. Any price grid can be expressed with adjustments; producers MUST verify that prices are additive before omitting them.
- `pricing` *(optional)*: closed enum: `complete`, `partial`; default `complete`. `partial` declares that at least one priced option has no modifier. A missing modifier states nothing about the option's price and is never read as zero. Consumers MUST NOT compute totals from a `partial` pricing.

The total price of a configuration is `basePrice`, plus the modifier of each selected option, plus the `"*"` modifier of each priced `text` dimension given a non-empty input, plus the `priceModifier` of every applicable adjustment. Totals for configurations excluded by the configurator's `exclusions` are undefined. Currency and tax inclusion come only from the enclosing offer (`priceCurrency`, `priceSpecification.valueAddedTaxIncluded`); the pricing block carries no currency of its own. An amount is a JSON number or a decimal string; a Sheet uses one of the two for all its amounts, and amounts are compared numerically whatever the carrier ("Amounts" in the Pagefront Spec).

Option values are matched literally, by their string form, with no case folding and no trimming: a string value is its own key, and a number or boolean value is keyed by its JSON serialization (`0.5`, `1`, `true`). The same comparison applies to the values in `baseConfiguration`, in `when`, and in `exclusions`.

Used via the `pagefront:configuratorPricing` property on `Offer` and `AggregateOffer`, whose value is a single `pagefront:ConfiguratorPricing` object. A configurator is priced by at most one offer per Sheet. The rules are in "Configurator pricing and price bands" in the Pagefront Spec.

### pagefront:Construction

Construction details: stitch type, gauge, machine, distinctive assembly notes. Generalizable beyond knitwear to furniture, leather goods, watches, and other constructed products.

**Properties:**
- `stitch` *(optional)*: stitch or weave type (e.g., `"waffle knit"`, `"twill"`).
- `gauge` *(optional)*: numeric gauge or thread count.
- `machine` *(optional)*: machine or technique used (e.g., `"circular"`, `"flat bed"`, `"hand-loomed"`).
- `constructionNotes` *(optional)*: free-text notes for distinctive assembly characteristics.

Additional properties are permitted for category-specific construction signatures (watch movements, joinery types, etc.).

### pagefront:DeliveryEstimate

An estimated delivery window, used on offers.

**Properties:**
- `earliest` *(optional)*: earliest expected delivery date (ISO 8601 date).
- `latest` *(optional)*: latest expected delivery date.
- `description` *(optional)*: human-readable description.

### pagefront:Document

A typed product-related document: manual, spec sheet, compatibility list, assembly instructions, care guide, warranty, certificate, environmental declaration, audit report, lab test, safety data sheet, installation or user guide, quick-start card, brochure. Schema.org under-specifies document types on `Product`; this type surfaces them.

**Properties:**
- `url` *(required)*: direct URL to the document, typically PDF.
- `role` *(required)*: closed enum: `manual`, `assembly`, `care_guide`, `spec_sheet`, `compatibility`, `warranty`, `certificate`, `environmental_declaration`, `audit_report`, `lab_test`, `safety_data_sheet`, `installation_guide`, `user_guide`, `quick_start`, `brochure`, `repairability_index`, `recall_notice`, `declaration_of_conformity`.
- `name` *(recommended)*: human-readable title of the document.
- `inLanguage` *(recommended)*: BCP 47 language tag. MAY differ from the parent sheet's `inLanguage` when the document is multilingual or in a different language than the sheet (common for safety data sheets and certification PDFs).
- `description` *(optional)*: short prose describing what the document contains.
- `encodingFormat` *(optional)*: MIME type; defaults to `application/pdf` when omitted.

Where a `compatibility` document's compatible products are identifiable, publishers SHOULD also emit `pagefront:relatedProduct` entries with `relationship: compatible_with`, so consumers can answer compatibility questions from structured data without parsing a PDF. The `compatibility` role links the human-readable artifact; it does not replace those relationships where they can be expressed.

Used via the `pagefront:document` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:Document` objects.

### pagefront:Duration

A duration in days, used in `pagefront:MadeToOrderTerms.productionLeadTime` and similar fields.

**Properties:**
- `minDays` *(optional)*: minimum duration in days (integer, ≥ 0).
- `maxDays` *(optional)*: maximum duration in days (integer, ≥ 0).
- `description` *(optional)*: human-readable description (e.g., `"6-8 weeks from order"`).

### pagefront:FeatureGroup

A named, ordered group of technical specifications: one section of the "Specifications" table a product page renders ("Audio," "Battery," "Connectivity"). Schema.org's `additionalProperty` carries the rows but has no grouping, no ordering, and no raw/display value split; this type supplies the grouping shell. The rows themselves stay Schema.org-native `PropertyValue` objects (composition over inheritance); only the shell is a Pagefront term.

**Properties:**
- `name` *(required)*: the group's display name, in the sheet's `inLanguage`.
- `sortOrder` *(optional)*: integer position of the group among its siblings, lowest first. When absent, array order is the display order.
- `feature` *(required)*: array of Schema.org `PropertyValue` rows. Each row carries `name` *(required)*, `value` *(required: the raw comparable value, a number, string, or boolean)*, and optionally `propertyID` (a stable measure identifier, producer-defined), `unitCode` (UN/CEFACT, for numeric values), `description` (clarifying nuance), and `pagefront:presentationValue` (the merchant's display-formatted rendering, when it differs from the raw value).

Used via the `pagefront:featureGroup` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:FeatureGroup` objects.

### pagefront:Gemstone

Typed gemstone grading for jewelry products. Captures shape, origin, the four C grades, and certifying body.

**Properties:**
- `type` *(required)*: gemstone type. Open vocabulary; common values: `diamond`, `ruby`, `sapphire`, `emerald`, `pearl`, `opal`.
- `origin` *(optional)*: closed enum: `natural_mined`, `lab_grown`, `treated`, `synthetic`.
- `shape` *(optional)*: cut shape (e.g., `pear`, `round`, `oval`, `marquise`, `cushion`).
- `caratWeight` *(optional)*: weight in carats.
- `colorGrade` *(optional)*: color grade (e.g., `D`, `DEF`, `G`).
- `clarityGrade` *(optional)*: clarity grade (e.g., `VS1`, `VS+`, `SI1`).
- `cutGrade` *(optional)*: cut quality grade (e.g., `Excellent`, `Very Good`).
- `certifyingBody` *(optional)*: certifying authority (e.g., `GIA`, `IGI`, `HRD`).

### pagefront:LegalEntity

A role-typed legal entity behind a product: the declarations regulation requires (EU GPSR responsible persons and similar) and licensed goods make necessary. Schema.org's `manufacturer` names one organization in one fixed role, with no typing for licensees, importers, or authorized representatives; this type supplies the roles.

**Properties:**
- `role` *(required)*: closed enum: `brand_owner`, `licensee`, `authorized_representative`, `importer`, `manufacturer`.
- `organization` *(required)*: a Schema.org `Organization` with `name` *(required, unless the entry is a reference stub carrying `@id`)*; `address` (a `PostalAddress`), `url`, `email` *(optional; address recommended for compliance-grade declarations)*.

Note (v0.9, not a new term): the v0.9 JSON Schema relaxes `organization.name` to optional when an `@id` is present, so an entry can be a reference stub (`{"@type": "Organization", "@id": "…"}`) resolving to a Commerce Organization Sheet; see the schema delta. The vocabulary terms are unchanged by that.

Schema.org's native `manufacturer` field remains valid alongside; when both are present and an entry has `role: "manufacturer"`, the two SHOULD name the same organization.

Used via the `pagefront:legalEntity` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:LegalEntity` objects.

### pagefront:LiveState

Where a seller publishes current availability and price for its offers: the two feed URLs a consumer reads in place of a sheet's dated values ([`live-state.md`](live-state.md)). Schema.org has no property for a feed of current offer state.

**Properties:**
- `availabilityFeed` *(optional)*: the absolute `https` URL of the feed carrying current availability, on the sheet's host. An IRI reference (`pagefront:availabilityFeed`).
- `pricingFeed` *(optional)*: the absolute `https` URL of the feed carrying the current price and its VAT basis, on the sheet's host. An IRI reference (`pagefront:pricingFeed`).

At least one of the two is present; one URL may serve both. Used via the `pagefront:liveState` property on the `Organization` data block of a seller sheet, whose value is one `pagefront:LiveState` object.

### pagefront:MadeToOrderTerms

For products with `availability: MadeToOrder`, the terms that follow from custom production. Consolidates lead time, cancellation policy, returns nuances, and aftermarket services.

**Properties:**
- `productionLeadTime` *(optional)*: a `pagefront:Duration` object expressing how long production takes after order placement.
- `cancellationPolicy` *(optional)*: free-text description of cancellation rules.
- `returnsExceptions` *(optional)*: array of strings naming circumstances under which returns are permitted for an otherwise non-returnable product (e.g., `"Defects in manufacturing"`, `"Item does not match description"`).
- `aftermarketServices` *(optional)*: array of `pagefront:AftermarketService` objects describing services offered after delivery.

### pagefront:ManufacturingStage

A single stage in a product's manufacturing chain. Used in `pagefront:manufacturingChain`, an ordered array of stages from raw material to finished product.

**Properties:**
- `stage` *(required)*: stage identifier. Open vocabulary; common values include `yarn_spinning`, `weaving`, `knitting`, `dyeing`, `cutting`, `assembly`, `finishing`, `polishing`, `plating`.
- `country` *(required)*: ISO 3166-1 alpha-2 country code where this stage occurs.
- `facility` *(optional)*: facility or workshop name.
- `facilityCountry` *(optional)*: country code of the facility, if different from the country attribute (rare; usually omitted).

### pagefront:Material

A structured material entry, used in `pagefront:materialComposition` (or its textile-restricted alias `pagefront:fabricComposition`).

**Properties:**
- `material` *(required)*: material name (e.g., `"combed cotton"`, `"gold"`, `"merino wool"`). Open vocabulary.
- `percentage` *(optional)*: percentage of the total composition this material represents (0–100).
- `purity` *(optional)*: free-text purity expression (e.g., `"18ct"`, `"925"`).
- `purityPercentage` *(optional)*: numeric purity as a percentage (e.g., `75` for 18ct gold).
- `provenance` *(optional)*: closed enum: `virgin`, `recycled`, `fair_mined`, `lab_grown`, `reclaimed`, `deadstock`.
- `weightGrams` *(optional)*: weight of this material in grams (useful for jewelry where total weight is distributed across materials).

### pagefront:Measurement

A single named measurement across all sizes in a size chart.

**Properties:**
- `name` *(required)*: human-readable measurement name (e.g., `"Half chest"`, `"Sleeve length, shoulder point"`).
- `values` *(required)*: object mapping size labels to numeric values. Keys must match entries in the parent `SizeChart.sizes` array; values are numbers expressed in the parent's `unitCode`.

### pagefront:ModelReference

A reference to a model wearing the product, for fit context.

**Properties:**
- `name` *(required)*: model name as displayed.
- `heightCm` *(optional)*: model height in centimetres.
- `wearsSize` *(optional)*: which size of the product the model is wearing; should match an entry in `SizeChart.sizes`.

### pagefront:PricingCondition

A condition that must be satisfied for a price or offer to apply. Currently used on `OfferShippingDetails` via `pagefront:appliesWhen`.

**Properties:**
- `minimumOrderValue` *(optional)*: a Schema.org `MonetaryAmount` representing the minimum order subtotal that triggers this pricing rule.

### pagefront:RelatedProduct

A typed relationship between this product and another product. Surfaces relationships that Schema.org's loose relations (`isRelatedTo`, `isSimilarTo`, `isAccessoryOrSparePartFor`, `isConsumableFor`) do not carry the typed semantics for.

**Properties:**
- `relationship` *(required)*: closed enum: `accessory`, `consumable`, `required_part`, `spare_part`, `often_bought_with`, `recommended_with`, `replaces`, `replaced_by`, `bundle_component`, `compatible_with`, `service`. `spare_part` is distinct from `required_part`: a required part is needed for the product to function at all (a purchase-time necessity), whereas a spare part replaces a component the product already has (an aftermarket replacement, ordered when the original wears out or fails). `service` targets a purchasable service attached to the product (installation, extended warranty, maintenance plan); it is distinct from `accessory` (a physical add-on) and from the warranty *document* role on `pagefront:Document`.
- A target identifier, in one of two forms:
  - `@id` *(preferred for same-publisher products)*: reference to another Pagefront Sheet.
  - One of `sku`, `gtin`, `gtin13`, `mpn` *(for cross-merchant or non-Pagefront-published references)*: Schema.org identifier on the target object.
- `name` *(recommended)*: human-readable name of the related product.
- `url` *(recommended)*: canonical URL of the related product page.

Relationships are qualitative. Quantitative weighting (e.g., co-purchase percentages on `often_bought_with`) is not modeled; see "New design questions surfaced in v0.7" in the Product Sheet design notes, [`product-notes.md`](product-notes.md#new-design-questions-surfaced-in-v07).

Used via the `pagefront:relatedProduct` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:RelatedProduct` objects.

### pagefront:Promotion

A promotional code or discount applicable to an offer.

**Properties:**
- `scope` *(required)*: closed enum: `product`, `category`, `site_wide`. Consumers use this to distinguish product-specific promos from inherited site-level offers.
- `code` *(optional)*: promo code the customer enters at checkout.
- `discountPercentage` *(optional)*: discount as a percentage (0–100).
- `discountAmount` *(optional)*: discount as a fixed amount (string-encoded number).
- `discountCurrency` *(optional)*: ISO 4217 currency code for `discountAmount`.
- `occasion` *(optional)*: free-text occasion (e.g., `"Mother's Day"`, `"Black Friday"`).
- `validUntil` *(optional)*: expiration timestamp (ISO 8601).

### pagefront:ReviewAspect

One thing a consumer review addresses, and optionally the author's rating of it alone, used in `pagefront:aspect` on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)).

**Properties:**
- `aspect` *(required)*: closed enum, see "Review aspects" under "Enumerated values".
- `ratingValue` *(optional)*: the author's rating of that aspect alone, on the scale of the review's `reviewRating`.

### pagefront:ReviewPolicy

The publisher's statement about a review set: how reviews reach the published set and how they are invited. Used in `pagefront:reviewPolicy` on the `ItemList` data block of a Commerce Review Sheet (see [`review.md`](review.md)).

**Properties:**
- `collection` *(required)*: closed enum, see "Review policy: collection" under "Enumerated values".
- `url` *(recommended)*: the human-readable policy page. A `curated` policy SHOULD carry it.
- `solicitation` *(optional)*: closed enum, see "Review policy: solicitation" under "Enumerated values".

### pagefront:ReviewSource

Where a consumer review entered the publisher's possession, used in `pagefront:reviewSource` on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)).

**Properties:**
- `kind` *(required)*: closed enum, see "Review sources" under "Enumerated values"; `undisclosed` among its values.
- `name` *(recommended for `third_party` and `marketplace`)*: the platform's name; a source of those two kinds SHOULD carry it.
- `url` *(recommended for `third_party` and `marketplace`)*: the review on the source platform, the one address a consumer can follow to check the review exists outside the publisher's control.

### pagefront:SafetyNotice

A structured recall or safety notice for a product subject to a corrective measure (GPSR Arts. 35–37 and equivalent regimes). Schema.org has no recall vocabulary, and `availability: Discontinued` means "no longer sold" and does not mean "dangerous — return it." A `recall` notice overrides commercial signals: consumers SHOULD NOT recommend purchase while one is present and SHOULD surface the remedy.

**Properties:**
- `noticeType` *(required)*: closed enum: `recall`, `warning`.
- `hazard` *(optional)*: free-text hazard description.
- `remedy` *(optional)*: closed enum: `repair`, `replacement`, `refund` (the GPSR Art. 37 remedy set).
- `description` *(optional)*: free-text remedy or instruction detail.
- `reference` *(optional)*: URL of the official alert (e.g. the EU Safety Gate entry).
- `datePublished` *(optional)*: ISO 8601 date the notice was published.
- `url` *(optional)*: the publisher's own notice page.

Used via the `pagefront:safetyNotice` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:SafetyNotice` objects. The human-readable notice artifact links via the `recall_notice` document role, which does not replace the structured notice.

### pagefront:SafetyWarning

A typed product safety warning: the safety information GPSR Art. 19 requires distance-selling listings to display, and equivalents elsewhere. Schema.org has no product-safety-warning vocabulary.

**Properties:**
- `text` *(required)*: the warning, in the parent sheet's `inLanguage`. Producers SHOULD emit the page's published wording, unparaphrased.
- `pictogram` *(optional)*: URL of the warning pictogram image.
- `hazardCategory` *(optional)*: open vocabulary; common values: `choking_hazard`, `suffocation`, `fire`, `electrical`, `chemical`, `entanglement`. Consumers treat unknown values as opaque categories.

Warnings are language-scoped like all prose fields; per-language sibling sheets are what satisfy GPSR's language-of-member-state requirement.

Used via the `pagefront:safetyWarning` property on `Product` (or `ProductGroup`), whose value is an array of `pagefront:SafetyWarning` objects.

### pagefront:SizeAdjustment

A recommended size offset from the customer's usual size, used in `pagefront:SizeRecommendation`.

**Properties:**
- `direction` *(required)*: closed enum: `up`, `down`.
- `magnitude` *(required)*: numeric size offset (e.g., `0.5`, `1`, `2`).
- `sizeSystem` *(optional)*: the size system the magnitude is expressed in. Use Schema.org `SizeSystemEnumeration` values (e.g., `WearableSizeSystemEU`, `WearableSizeSystemUS`, `WearableSizeSystemUK`), so the offset is unambiguous; free text is not used here.

### pagefront:SizeChart

A structured size chart with named measurements and size columns. Typically used for apparel but applicable to any product with size variants.

**Properties:**
- `unitCode` *(required)*: UN/CEFACT unit code for all measurements (e.g., `CMT` for centimetres, `INH` for inches, `MMT` for millimetres).
- `sizes` *(required)*: array of size labels (e.g., `["S", "M", "L", "XL", "XXL"]`).
- `measurements` *(required)*: array of `pagefront:Measurement` objects.
- `modelReferences` *(optional)*: array of `pagefront:ModelReference` objects for fit context.

### pagefront:SizeRecommendation

Fit guidance relative to a product's labeled size: how the product fits compared to its size label, and any recommended adjustment. Schema.org models size specifications and measurements (`SizeSpecification`, `hasMeasurement`, `sizeSystem`) but has no fit-advisory concept. Use Schema.org's size vocabulary for measurements and size charts; use this only for fit-relative-to-size advice.

**Properties:**
- `fitProfile` *(optional)*: how the product fits relative to its labeled size. Closed enum: `runs_small`, `true_to_size`, `runs_large`.
- `sizeAdjustment` *(optional)*: a `pagefront:SizeAdjustment` object expressing a recommended offset from the customer's usual size.
- `description` *(optional)*: human-readable rationale for the recommendation (e.g., `"the wavy band sits differently, so we recommend half a size down"`). Carries the product-specific reasoning that the structured fields cannot.
- `appliesTo` *(optional)*: `@id` or axis identifier indicating which variant or configuration the guidance applies to, for products where fit guidance differs across variants.

When the Sheet also carries a sizing dimension in `pagefront:configurator` (a dimension that declares a `system`), `sizeAdjustment.sizeSystem` MUST be the same system as that dimension's `system`: `WearableSizeSystemEU` for `EU`, `WearableSizeSystemUK` for `UK`, `WearableSizeSystemUS` for `US`, `WearableSizeSystemJP` for `JP`. An adjustment that omits `sizeSystem` is read in the sizing dimension's system. If the merchant's advice is stated in another system, the producer keeps the merchant's wording in `description` and omits `sizeAdjustment`, because converting between systems is an inference.

Used via the `pagefront:sizeRecommendation` property on `Product` (or `ProductGroup`), whose value is a single `pagefront:SizeRecommendation` object.

### pagefront:SocialAccount

An official account the organization operates on a social platform. Added in v0.9, together with the `sameAs` tightening on the Commerce Organization Sheet: `sameAs` carries identity authority records only, and a handle is platform presence, so social profiles leave `sameAs` and get this typed home.

**Properties:**
- `platform` *(required)*: the platform, lowercase. Open vocabulary, because platforms outlive spec cadence; conventional values: `instagram`, `facebook`, `tiktok`, `youtube`, `x`, `pinterest`, `linkedin`, `snapchat`, `twitch`, `weibo`, `wechat`.
- `url` *(required)*: the profile URL, the resolvable key.
- `handle` *(recommended)*: the platform-native handle, without the leading `@`.

Publisher-stated only: entries MUST be accounts the publisher links from its own pages; guessed or searched-up handles are non-conformant. A social profile is NOT a `sameAs` entry, and it is NOT automatically a contact channel; an account the organization also offers for support additionally appears in `contactPoint`.

Used via the `pagefront:socialAccount` property on the `Organization` data block of a Commerce Organization Sheet (any `commerceRole`), whose value is an array of `pagefront:SocialAccount` objects.

### pagefront:Suitability

The merchant's statement of whom a product is for: the skill it assumes, how it expects to be used, the activities it is for, the outcomes claimed for it and the audience the page names. Schema.org's `PeopleAudience` has age, gender, `audienceType` and `healthCondition`, and nothing for skill, intensity of use, activity or claimed outcome; age and gender stay on `audience`. Added in release 0.8.0.

**Properties** (at least one present):
- `experienceLevel` *(optional)*: array, what the product assumes the user can already do. Closed enum, "Experience levels" below.
- `engagementLevel` *(optional)*: array, how the product expects to be used. Closed enum, "Engagement levels" below.
- `intendedUse` *(optional)*: array of short strings in the sheet's `inLanguage`, the activities the product is for.
- `benefit` *(optional)*: array of short strings in the sheet's `inLanguage`, the outcomes claimed or concerns addressed. A benefit is an outcome claim; an intended use is an activity.
- `audienceType` *(optional)*: Schema.org's own property, one short string in the sheet's `inLanguage`, the audience as the page names it.

Merchant-stated only: a producer never infers a field and never derives one from price, category, reviews or specification values. The producer, consumer and variant rules are in "Who it's for" in [`product.md`](product.md#who-its-for).

Used via the `pagefront:suitability` property on `Product` (or `ProductGroup`, or a `hasVariant` entry), whose value is a single `pagefront:Suitability` object.

## Properties

In addition to the types above, the vocabulary defines a small number of properties used on Schema.org types.

### pagefront:absent

Used on a node that carries properties, to state which of that node's properties are deliberately absent and why: the `Product` or `ProductGroup` data block, a `hasVariant` entry and an `Offer` of a Product Sheet; the `Organization` data block and a `location` entry of a Commerce Organization Sheet; the `Collection` data block and a member entry of a Commerce Collection Sheet. Value is an array of entries, each with `property`, `reason` (the closed enum "Absence reasons"), an optional `note`, and `method` (the closed enum "Absence request methods") with `contact` where the reason is `onRequest`; the states, the meanings and the node scoping are under "Declared absence". Not used for the review provenance fields, whose `undisclosed` and `unclassified` values carry the distinction. Added for release 0.7.0, replacing the price-on-request term of earlier releases (its name is in the changelog): a price on request is an entry with `property` `price` and `reason` `onRequest` on the Offer.

### pagefront:adultContent

Used on `Product` to state that the product is adult content, sexually suggestive in the sense the advertising platforms give the term. Value is a boolean; `false` is the default and is never emitted. The merchant states it, on the page or in the platform's product model; a producer never infers it and never derives it from `audience`, since an age recommendation is a different fact ("Adult content" in [`product.md`](product.md#adult-content)). Schema.org's `isFamilyFriendly` is defined on `CreativeWork`, so `Product` has no native carrier.

### pagefront:appliesWhen

Used on `OfferShippingDetails` to express conditions under which the shipping rate applies. Value is a `pagefront:PricingCondition`.

### pagefront:aspect

Used on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)) to list the things the review addresses, each with the author's rating of it where the author gave one. Value is an array of `pagefront:ReviewAspect`. Optional; where present, `pagefront:aspectSource` is required beside it. Not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:aspectSource

Used on a `Review` entry of a Commerce Review Sheet beside `pagefront:aspect` to say who assigned the aspects. Value is a single string from the closed Aspect sources enum (see "Enumerated values"). Required when `pagefront:aspect` is present; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:authorizedResellers

Used on the `Organization` data block of a Commerce Organization Sheet whose `commerceRole` includes `brand_owner`, and only there, to state which sellers the brand authorizes to sell its products. Value is a single `pagefront:AuthorizedResellers` object; the rules are on that type. Added in v0.9. Linter rule ORG-W-006 warns when the property appears on a sheet not declaring `brand_owner`; no rule warns on its absence.

### pagefront:availabilityFeed

Used on a `pagefront:LiveState` object to declare the absolute `https` URL of the feed carrying current availability for the seller's offers ([`live-state.md`](live-state.md)). Value is an IRI reference (`"@type": "@id"` in the context). Added in release 0.7.0.

### pagefront:availableFeeds

Used on a Commerce Catalog Feed ([`feed.md`](feed.md)) to list the sibling Feeds of the same storefront: the other markets, the other languages and the splits of a large catalogue, each a feed entry (`@type` `DataFeed`, `url`, `inLanguage`, `pagefront:market`, all four required). The Feed-level analogue of `pagefront:availableLanguages`. Schema.org's `workTranslation` carries language alone, and `hasPart` would make a split Feed look like membership; the siblings are peers.

### pagefront:availableLanguages

Used on `Product` (or `ProductGroup`) to list the URLs of sibling sheets in other languages, when the publisher publishes the same resource in multiple languages. It is the language-variant mechanism: a publisher with more than one language variant of a sheet SHOULD declare it on each of them, listing every sibling. The discovery link carries no language attribute; each sibling is declared by its own page, and its `inLanguage` states its language.

Value is an array of objects, each with:
- `lang` *(required)*: BCP 47 language tag matching the sibling sheet's `inLanguage`.
- `url` *(required)*: absolute URL of the sibling sheet.

Each `url` is a traversal hint under "Traversal hints" in Pagefront Discovery ([`../../core/spec/discovery.md`](../../core/spec/discovery.md#traversal-hints-normative)): it MAY be stale, since a sibling's address can change between updates of this sheet. A consumer MUST be able to reach a sibling through the sibling's own page, the language variant of this sheet's canonical page, and the sheet that page declares with `alternate`; it SHOULD treat the entry as an optimisation over that path, and MUST NOT cache a sibling's URL across the page's changes.

```json
"pagefront:availableLanguages": [
  { "lang": "fr", "url": "https://merchant.com/api/sheets/widget.fr.json" },
  { "lang": "en", "url": "https://merchant.com/api/sheets/widget.en.json" }
]
```

### pagefront:careInstructions

Used on `Product` to express care instructions. Value is an array of strings, each a single care instruction.

### pagefront:catalogFeed

Used on the `Organization` data block of a Commerce Organization Sheet to reference the storefront's Commerce Catalog Feeds ([`feed.md`](feed.md); "Catalog feeds" in [`organization.md`](organization.md#catalog-feeds-any-role)). Value is an array of feed entries (`@type` `DataFeed`, `url`, `inLanguage`, `pagefront:market`, all four required), one per market and language, each on the sheet's host. It is the sheet's admitted outbound edge to its Feeds, beside `hasOfferCatalog`, and the only pointer a Feed has: no page declares a Feed. Schema.org's `Organization` has no property pointing at a `DataFeed`; `includedInDataCatalog` runs the other way.

### pagefront:checkoutHosts

Used on the `Organization` data block of a Commerce Organization Sheet whose `commerceRole` includes `seller` (see [`organization.md`](organization.md)) to list the hosts outside the sheet's canonical host on which the seller's offers are bought or checked out. Value is an array of bare host names, with no scheme, path or port; publisher-stated only, as `pagefront:socialAccount` is. A consumer reads it on the seller sheet reached through the linking contract to tell an on-host purchase URL from an off-host one ("Where to buy" in [`product.md`](product.md)). Not used on Product Sheets. Added in release 0.6.0.

### pagefront:collectionKind

Used on the `Collection` data block of a Commerce Collection Sheet (see [`collection.md`](collection.md)) as the sheet's kind discriminator, and on `Collection` member entries (`hasPart`, `isPartOf`, the `itemListElement` of an organization sheet's `hasOfferCatalog`, a product sheet's `isPartOf`) so a consumer can tell a subcategory from a nested collection before fetching it. Value is a single string from the closed Collection kinds enum (see "Enumerated values"). Required on the data block of that sheet type; recommended on a `Collection` entry; not used elsewhere. Added in release 0.5.0, with the Commerce Collection Sheet.

### pagefront:commerceRole

Used on the `Organization` data block of a Commerce Organization Sheet (see [`organization.md`](organization.md)) as the sheet's role discriminator. Value is an array of one or more values from the closed Commerce roles enum (see "Enumerated values"). Required on that sheet type; not used on Product Sheets. Added in v0.9.

### pagefront:configurator

Used on `Product` to express a configurable option space. Value is a `pagefront:Configurator`. It carries no prices; see `pagefront:configuratorPricing`.

### pagefront:configuratorPricing

Used on `Offer` and on `AggregateOffer` to state the prices of a configurator's option space in that offer's currency and tax basis. Value is a single `pagefront:ConfiguratorPricing` object, which names the configurator it prices; the rules are on that type. Added 2026-10-01.

### pagefront:construction

Used on `Product` to express construction details. Value is a `pagefront:Construction`.

### pagefront:coverage

Used on a Commerce Catalog Feed ([`feed.md`](feed.md)) to state whether the Feed lists every sellable offer of its `provider` in its `pagefront:market` and `inLanguage`. Value is `complete` or `partial`, with no default; `partial` comes with a `description` saying which offers are left out ("Completeness" in [`feed.md`](feed.md#completeness)). On a `complete` Feed an offer that is not an element is not offered in that market, which lets a consumer retire what a later `complete` Feed omits; a `partial` Feed retires nothing. Schema.org's `Dataset` has no property stating whether the data covers its population; `spatialCoverage` and `temporalCoverage` describe the data's subject.

### pagefront:document

Used on `Product` (or `ProductGroup`) to surface typed product-related documents. Value is an array of `pagefront:Document` objects.

### pagefront:dutiesIncludedRegions

Used on `OfferShippingDetails` to declare regions for which duties and import taxes are included in the offer price. Value is an array of ISO 3166-1 alpha-2 country codes.

### pagefront:estimatedDelivery

Used on `Offer` to express an estimated delivery window. Value is a `pagefront:DeliveryEstimate`.

### pagefront:fabricComposition

Alias for `pagefront:materialComposition`, restricted by convention to textile cases. Same value shape.

### pagefront:featureGroup

Used on `Product` (or `ProductGroup`) to express grouped, ordered technical specifications. Value is an array of `pagefront:FeatureGroup` objects.

### pagefront:fulfillmentTerms

Used on the `Organization` data block of a Commerce Organization Sheet carrying the `seller` commerce role, to express the store-wide shipping defaults: destinations, rates, and delivery timeframes. Value is an array of Schema.org-native `OfferShippingDetails` objects; free-shipping thresholds ride on the existing `pagefront:appliesWhen` / `pagefront:PricingCondition` machinery, as they do on an Offer. Added in v0.9.

Composition over inheritance, per house pattern: Schema.org scopes `OfferShippingDetails` to the Offer (via `shippingDetails`), so the Pagefront term is only the org-level attachment point Schema.org lacks. The payload stays plain Schema.org, and no parallel shipping vocabulary is minted. Offer-level `shippingDetails` remains valid as the per-product override for products that deviate from the store defaults; consumers resolve product-else-seller along the `Offer.seller` edge, mirroring return policy (see "Return policy" in the Pagefront Spec). The Nitto organization sheet (`../case-studies/nitto/nitto-knitwear.fr.json`) is a worked example: the full ten-entry store shipping policy, with two free-shipping-threshold tiers across Colissimo point-relais and home delivery, plus five export zones.

### pagefront:gemstone

Used on `Product` to express typed gemstone grading. Value is a `pagefront:Gemstone`.

### pagefront:isBundle

Used on a Commerce Catalog Feed element only, never on a Product Sheet. Value is a boolean: `true` when the element is a set sold as one item. The Feed producer derives it from the Product Sheet, `true` where the sheet carries a `pagefront:relatedProduct` whose `relationship` is `bundle_component`, or where the page states the product is a set and the producer could not extract the components, and omits it otherwise: an absent flag means the element is no bundle. A platform mapping reads the flag, present or absent, and infers nothing from the sheet. Schema.org has no bundle flag on `Product`, and the Product Sheet states bundling as a relationship, which a feed row cannot carry ("Element" in [`feed.md`](feed.md#element)).

### pagefront:legalEntity

Used on `Product` (or `ProductGroup`) to declare the role-typed legal entities behind the product. Value is an array of `pagefront:LegalEntity` objects.

### pagefront:liveState

Used on the `Organization` data block of a Commerce Organization Sheet whose `commerceRole` includes `seller` (see "Seller block" in [`organization.md`](organization.md)) to declare where the seller publishes current availability and price for its offers. Value is one `pagefront:LiveState` object carrying `availabilityFeed` and `pricingFeed`, at least one of them, each the absolute `https` URL of a live-state feed ([`live-state.md`](live-state.md)) on the sheet's host; one URL may serve both. In the JSON-LD context the property is an embedded object, as `pagefront:gemstone` is, and the two feed terms, `pagefront:availabilityFeed` and `pagefront:pricingFeed`, are IRI references (`"@type": "@id"`). Publisher-stated only, as `pagefront:checkoutHosts` is: a producer MUST NOT construct one from a platform's URL pattern. A consumer reads it on the seller sheet reached through the linking contract and applies the feed's records under "Live state" in [`product.md`](product.md). Not used on Product Sheets. Added in release 0.7.0.

### pagefront:madeToOrderTerms

Used on `Product` to express terms that follow from made-to-order production. Value is a `pagefront:MadeToOrderTerms`.

### pagefront:manufacturerWarranty

Used on `Product` (or `ProductGroup`) to state a warranty given by the product's manufacturer. Value is a Schema.org `WarrantyPromise`, the same shape as `warranty` on the Offer (`durationOfWarranty`, `description`, optional `name` and `warrantyScope`). Added in v0.9.

Schema.org defines `warranty` on `Offer` and `Demand` only, so a manufacturer's warranty has no product-level home, and a manufacturer's own sheet, which may carry no Offer, has no place to state it. The term is only that attachment point; the payload stays plain Schema.org. It is distinct from the seller's `warranty` on the Offer by guarantor, claim path and portability: a manufacturer's warranty follows the product across every retailer and is claimed against the manufacturer. When the page does not name the manufacturer as the guarantor, the statement stays on the Offer. The rules are in "Warranty" in the Pagefront Spec.

### pagefront:manufacturingChain

Used on `Product` to express an ordered manufacturing chain. Value is an array of `pagefront:ManufacturingStage` objects, ordered from raw material to finished product.

### pagefront:market

Used on a Commerce Catalog Feed and on each feed entry (`pagefront:catalogFeed`, `pagefront:availableFeeds`) to state the market the Feed's offers are for. Value is one object with two required members, `addressCountry`, an ISO 3166-1 alpha-2 code, and `priceCurrency`, an ISO 4217 code, and nothing else; it carries no `@type`. One market per Feed: every element's offer is the offer for that country, priced in that currency ("Data block" in [`feed.md`](feed.md#data-block)). Schema.org's `spatialCoverage` covers the country on a `DataFeed`, and nothing on a `Dataset` carries a currency; the pair is one fact.

```json
"pagefront:market": { "addressCountry": "FR", "priceCurrency": "EUR" }
```

### pagefront:materialComposition

Used on `Product` to express decomposed material composition with optional purity and provenance. Value is an array of `pagefront:Material` objects.

### pagefront:packQuantity

Used on `Product`, including a `hasVariant` entry, to state the number of identical units sold as one item (a 6-pack of socks, a 3-pack of filters). Value is an integer of 2 or more; absent means a single unit, and `1` is never emitted. Read from the page's statement of the pack and never from the product title. Schema.org's `Offer.eligibleQuantity` is the quantity a buyer may purchase, and no Schema.org property carries the pack's contents ("Pack quantity" in [`product.md`](product.md#pack-quantity)). A pack is a property of the sellable unit: on a `ProductGroup` it goes on each variant.

### pagefront:presentationValue

Used on a Schema.org `PropertyValue` inside a `pagefront:FeatureGroup.feature` row to carry the merchant's display-formatted rendering of the row's value ("Up to 30 h (ANC on)") when it differs from the raw comparable `value` (`30` with `unitCode: "HUR"`). Value is a string. Omitted when the raw value renders acceptably as-is.

### pagefront:pricingFeed

Used on a `pagefront:LiveState` object to declare the absolute `https` URL of the feed carrying the current price and its VAT basis for the seller's offers ([`live-state.md`](live-state.md)). Value is an IRI reference (`"@type": "@id"` in the context). Added in release 0.7.0.

### pagefront:productHighlights

Used on `Product` (or `ProductGroup`) to carry the merchant's ranked selling points. Value is an ordered array of short, publisher-authored strings in the sheet's `inLanguage`; 3–10 entries recommended. Publisher-authored only; auto-generated bullets are excluded. The term is marked `@container: @list` in the JSON-LD context so ordering survives JSON-LD processing.

### pagefront:purchaseVerification

Used on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)) to declare how the review was tied to a transaction. Value is a single string from the closed Purchase verification enum (see "Enumerated values"), `undisclosed` among them. Required on every entry; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:relatedProduct

Used on `Product` (or `ProductGroup`) to express typed relationships to other products. Value is an array of `pagefront:RelatedProduct` objects.

### pagefront:promotions

Used on `Offer` to express promotional codes and discounts. Value is an array of `pagefront:Promotion` objects.

### pagefront:reviewIncentive

Used on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)) to declare what the author received for the review. Value is a single string from the closed Review incentives enum (see "Enumerated values"), `undisclosed` among them. Required on every entry; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:reviewPolicy

Used on the `ItemList` data block of a Commerce Review Sheet (see [`review.md`](review.md)) as the publisher's statement about the set. Value is one `pagefront:ReviewPolicy`. Required on that sheet type; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:reviewSource

Used on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)) to declare where the review entered the publisher's possession. Value is one `pagefront:ReviewSource`. Required on every entry; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:reviewSubject

Used on a `Review` entry of a Commerce Review Sheet (see [`review.md`](review.md)) to declare what the author is writing about. Value is a single string from the closed Review subjects enum (see "Enumerated values"), `unclassified` where the publisher has not determined it. Required on every entry; not used elsewhere. Added in release 0.6.0, with the Commerce Review Sheet ([`review.md`](review.md)).

### pagefront:safetyNotice

Used on `Product` (or `ProductGroup`) to declare recall or safety notices for a product under a corrective measure. Value is an array of `pagefront:SafetyNotice` objects. Absent on virtually all sheets.

### pagefront:safetyWarning

Used on `Product` (or `ProductGroup`) to carry the product's safety warnings, language-scoped to the sheet. Value is an array of `pagefront:SafetyWarning` objects.

### pagefront:sheetUrl

Used on a reference to an entity to declare the URL of the Pagefront sheet describing that entity. Value is an absolute URL (string). In v0.9 it applies to organization references: `Offer.seller`, `Product.brand`, and the `organization` of a reference-form `pagefront:legalEntity` entry. Added in v0.9. With the Commerce Collection Sheet ([`collection.md`](collection.md)) it also applies to collection references: the member entries of a collection sheet's `hasPart` and `isPartOf`, of a product sheet's `isPartOf` and of an organization sheet's `hasOfferCatalog`, which reference a product, product-group or collection sheet, and the `brand` reference of a brand collection. With the Commerce Review Sheet ([`review.md`](review.md)) it also applies to the `subjectOf` entries of a Product, ProductGroup or Organization sheet, which reference a Review Sheet.

`@id` identifies an entity and does not locate its sheet, and the discovery rule forbids constructing sheet URLs, so a sheet reached by reference is located by the publisher's declaration. The URL's host is checked per edge: the product sheet's host for seller references, the `@id`'s host for brand references, either for legal-entity references; the canonical host of the referencing sheet for the members and parents of a collection sheet, the entries of `hasOfferCatalog` and the entries of `subjectOf`. The fetched sheet must declare the referenced `@id` at the node the edge points at: the data block for organization, collection and review references, `data.brand` for brand references. The rules are the linking contract in [`organization.md`](organization.md#linking-contract-identity-only), "Identity" in [`collection.md`](collection.md#identity) and "Discovery" in [`review.md`](review.md#discovery).

It plays the role `sheet_url` plays on variant entries (`hasVariant[]`, `isVariantOf`) in the Pagefront Spec, in a different position: `sheet_url` is a Pagefront structural field on product-family entries, and `pagefront:sheetUrl` is a vocabulary term that can sit inside any Schema.org-typed reference.

Like `sheet_url`, it is a traversal hint under "Traversal hints" in Pagefront Discovery ([`../../core/spec/discovery.md`](../../core/spec/discovery.md#traversal-hints-normative)). It MAY be stale: the organization sheet's address can change between updates of the sheet carrying the reference. A consumer MUST be able to reach the organization sheet through the entity's page, the reference's `url` and then the Sheet that page declares, SHOULD treat the hint as an optimisation over that path, and MUST NOT cache the organization sheet's URL across the page's changes. The linking contract applies its host and identity checks to whichever URL is followed.

### pagefront:sizeChart

Used on `Product` to express a structured size chart. Value is a `pagefront:SizeChart`.

### pagefront:sizeRecommendation

Used on `Product` (or `ProductGroup`) to express fit guidance relative to the product's labeled size. Value is a single `pagefront:SizeRecommendation` object.

### pagefront:socialAccount

Used on the `Organization` data block of a Commerce Organization Sheet (any `commerceRole`) to list the official social accounts the organization operates. Value is an array of `pagefront:SocialAccount` objects; the rules are on that type. Added in v0.9.

### pagefront:suitability

Used on `Product` (or `ProductGroup`, or a `hasVariant` entry) to state whom the product is for, as the merchant says it. Value is a single `pagefront:Suitability` object. It supersedes the Property Registry entries `intended_use` and `benefit`. Added in release 0.8.0.

## Enumerated values

### Image roles

The `role` value in an `ImageObject.additionalProperty` of name `"role"` is a closed enum:

- `hero`: primary image, typically lifestyle or evocative.
- `packshot`: product on neutral background, isolation shot.
- `lifestyle`: product in use or in context.
- `detail`: close-up of construction, fabric, finish, or distinguishing feature.
- `flatlay`: top-down product layout, common in apparel.
- `swatch`: colour or material sample.
- `size_chart`: measurement diagram.
- `context`: environmental or scale-reference shot.

A single `ImageObject` may declare multiple roles.

### Video roles

The `role` value in a `VideoObject.additionalProperty` of name `"role"` is a closed enum, mirroring the image-role pattern:

- `overview`: primary product video, typically short (30–90 seconds), showing the product itself. The video equivalent of a hero image.
- `tutorial`: how-to-use, how-to-install, how-to-assemble, how-to-care-for content. Typically longer (2–10 minutes), instructional in voice.
- `lifestyle`: atmospheric, product-in-context footage, often without explicit narration.
- `construction`: manufacturing footage, behind-the-scenes, how-it's-made. Carries provenance/transparency value similar to `pagefront:manufacturingChain`.
- `demonstration`: product in functional use (instrument played, tool operating, audio sample). For products where motion or sound is part of the value proposition.
- `comparison`: A/B with another product or alternative configuration.
- `unboxing`: packaging-opening footage, merchant- or partner-produced. Distinct from user-generated unboxing content.
- `spin`: 360° product rotation, typically generated from photogrammetry. Uses video format for delivery.

A single `VideoObject` may declare multiple roles.

The Pagefront Spec recommends `caption` and `transcript` on every VideoObject, especially for `overview` and `tutorial` roles. The validator's linter (PDP-W-012) warns when accessibility metadata is absent on those roles.

Note: Pagefront does not define a `pagefront:` type for video. Schema.org's native `VideoObject` carries the video; the role enum above is the only Pagefront-defined addition. Consequently, `video` does not appear in the JSON-LD context block below.

### Certification scope

The `scope` value in a `Certification.additionalProperty` of name `"scope"` is currently free-text but follows conventional values per category:

- `yarn`, `fabric`, `finished_product`: apparel/textile.
- `diamond`, `gemstone`, `metal`: jewelry.
- `ingredient`, `packaging`, `final_product`: food/cosmetics.
- `organization`: entity-level, cross-category: the certification attaches to the organization itself (B-Corp, ISO 14001, company-wide Fair Trade). Used on a Commerce Organization Sheet's `hasCertification`. Added in v0.9.

A future version may close this enum once conventions stabilize across categories.

### Commerce roles

The closed enum for `pagefront:commerceRole` on a Commerce Organization Sheet (added in v0.9):

- `brand_owner`: owns the brand under which products are sold; the entity a `Product.brand` link resolves to.
- `manufacturer`: makes the products.
- `seller`: sells products directly to end customers; the entity an `Offer.seller` link resolves to.

The values reuse the `pagefront:LegalEntity` role names, adding `seller`, which the legalEntity enum lacks. `licensee`, `authorized_representative`, and `importer` remain legalEntity-only: they are per-product compliance declarations. Additional values require a spec amendment.

### Collection kinds

The closed enum for `pagefront:collectionKind` on a Commerce Collection Sheet and on `Collection` member entries (added in release 0.5.0, with [`collection.md`](collection.md)):

- `category`: a node of the storefront's navigation tree. A root category has no `isPartOf`; every other category has at least one, each resolving to another `category` sheet on the same host.
- `collection`: a set outside the tree that the merchant assembles by hand (a capsule, a lookbook, an edit). A set filled by a rule has no sheet ("Listing pages without a Sheet" in [`collection.md`](collection.md)). It MAY nest in another `collection` and MUST NOT point at a `category`.
- `brand`: the products a store sells under one label. The sheet carries `brand`, a reference to the `Brand` node it is keyed on, and has no `isPartOf`.

What separates a category from a collection is the tree. Additional values require a spec amendment.

### Review policy: collection

The closed enum for `collection` on `pagefront:ReviewPolicy` (added in release 0.6.0, with the Commerce Review Sheet, [`review.md`](review.md)): how reviews reach the published set.

- `all`: every review received is published, subject only to legal removal.
- `moderated`: reviews are screened against stated criteria (abuse, off-topic, personal data) and otherwise published regardless of rating.
- `curated`: the publisher selects which reviews to show. Rating-based selection is curation.
- `undisclosed`: the publisher does not state its practice.

### Review policy: solicitation

The closed enum for `solicitation` on `pagefront:ReviewPolicy`: how reviews are invited.

- `post_purchase`: invited after a completed order.
- `on_page`: a form on the product page, open to anyone.
- `third_party_program`: a platform's own invitation scheme.
- `none`: reviews are not invited.
- `undisclosed`: the publisher does not state its practice.

### Review subjects

The closed enum for `pagefront:reviewSubject` on a `Review` entry: what the author is writing about.

- `product`: the product's intrinsic qualities.
- `seller`: the transaction: delivery, service, returns, packaging, payment.
- `mixed`: both, in one text.
- `unclassified`: the publisher has not determined the subject. Distinct from `undisclosed`: the text is in the publisher's hands and the fact is knowable; `unclassified` says no one, human or classifier, has read it for this purpose. A consumer treats it as `mixed` for every aggregate. A producer MUST NOT emit it on a review it has classified, and MUST NOT emit it alongside `pagefront:aspect` entries (aspects are a classification).

### Review sources

The closed enum for `kind` in `pagefront:reviewSource`: where the review entered the publisher's possession.

- `first_party`: collected by the publisher on its own surface.
- `third_party`: a review platform the publisher uses: collection and hosting by another party.
- `marketplace`: collected on a marketplace listing of the same product.
- `imported`: origin not retained.
- `undisclosed`.

### Purchase verification

The closed enum for `pagefront:purchaseVerification`: how the review was tied to a transaction.

- `none`: no link to a purchase was established.
- `order_matched`: the publisher matched the author to an order for the subject in its own records.
- `post_purchase_invitation`: the review was written in response to an invitation sent after a purchase; the invitation establishes the purchase.
- `platform_verified`: a third-party platform asserts the purchase under its own scheme; `pagefront:reviewSource.kind` is then `third_party` or `marketplace`.
- `undisclosed`.

### Review incentives

The closed enum for `pagefront:reviewIncentive`: what the author received for the review.

- `none`
- `discount`: a voucher, coupon or future credit.
- `free_product`: the subject, or another product, at no charge.
- `sample_program`: membership of a scheme that supplies products for review.
- `undisclosed`.

### Review aspects

The closed enum for `aspect` on `pagefront:ReviewAspect`, split along the subject line:

- product: `quality`, `fit`, `durability`, `value`, `ease_of_use`, `appearance`, `as_described`, `performance`, `comfort`, `taste`
- seller: `delivery`, `customer_service`, `returns`, `packaging`, `payment`, `communication`

The list is closed and final for this version. A publisher with finer aspects (`scent`, `battery_life`, `noise`) carries them in Schema.org's free-text `reviewAspect` beside the closed list, and a consumer treats those as opaque strings. Additional values require a spec amendment.

### Aspect sources

The closed enum for `pagefront:aspectSource`: who assigned the aspects.

- `author`: the author chose or rated them on a form.
- `publisher`: the publisher tagged them by hand.
- `inferred`: a classifier.

### Absence reasons

The closed enum for the `reason` of a `pagefront:absent` entry ("Declared absence"):

- `none`: the thing does not exist. A consumer reads it as a fact and may aggregate on it.
- `notApplicable`: the property makes no sense for this product. A consumer skips it without penalty.
- `undisclosed`: the fact may exist; the publisher does not know or will not say. A consumer discounts and does not infer.
- `onRequest`: the fact exists, is not published, and is obtainable through the route the entry's `method` and `contact` give.
- `varies`: the fact exists and takes different values by parameters the sheet does not carry; the publisher states no single value. A consumer infers no value and reads the parameters in `note`. Added for release 0.9.0.

### Absence request methods

The closed enum for the `method` of a `pagefront:absent` entry whose reason is `onRequest`; the values of the former price-on-request `method`, unchanged:

- `authorized_retailer`: the merchant routes buyers to brand-authorized retailers.
- `dealer_network`: regional dealer coverage, industrial and commercial products.
- `quote_form`: a structured intake form that produces a quote.
- `email`, `phone`: the merchant directs buyers to an address or a number.
- `unspecified`: no structured inquiry channel; `contact` then gives the merchant's general channel.

### Experience levels

The closed enum for `experienceLevel` on `pagefront:Suitability`: what the product assumes the user can already do. The values are identifiers, the same in every language sheet, and expand to IRIs in this vocabulary under the context document.

- `beginner`: no prior skill assumed.
- `intermediate`: the basics assumed.
- `advanced`: full command of the category assumed; the product trades ease for capability.

### Engagement levels

The closed enum for `engagementLevel` on `pagefront:Suitability`: how the product expects to be used, independent of the experience level. The values are identifiers, as above.

- `casual`: occasional use, no investment beyond the purchase.
- `enthusiast`: regular use; the user knows the category's vocabulary and compares on specifications.
- `professional`: used for a living, or to a standard set by someone other than the user.

## Schema.org-native patterns

Some affordances Pagefront Sheets need are already well-covered by Schema.org's native vocabulary. For these, Pagefront does not mint a `pagefront:` term; the recommendation is to use Schema.org's existing types and properties. This section catalogues such patterns so implementers know where to look when something appears absent from the `pagefront:` namespace. None of the patterns below mints a term. (The section began as the v0.7 pattern catalogue; entries added in later versions are marked.)

**Q&A.** FAQ-style content scoped to a product is expressed with Schema.org's `Question` and `Answer` types in a `question` array on the `Product` (or `ProductGroup`) data block. Each entry carries `@type: Question`, a `name` holding the question, and either an `acceptedAnswer` of `@type: Answer` whose `text` holds the answer, a `suggestedAnswer` array of such entries, or both. `acceptedAnswer` is publisher-authored by rule; `suggestedAnswer` entries are community-contributed and each carries `author`. Recommended optional properties: `url` and `keywords` on `Question`, `dateModified` on `Answer`. Q&A prose is language-scoped to the parent sheet's `inLanguage`. Site-wide FAQs are out of scope for a Product Sheet; see "What's not in `question`" in [`product.md`](product.md). The same `question` array MAY appear on the `Organization` data block of a Commerce Organization Sheet for store-scoped questions, subject to the structure-first rule in "Store Q&A" in [`organization.md`](organization.md). *(provenance rule, recommended properties and the organization sheet's array added in release 0.7.0, with Product Sheet spec 0.13.0 and Organization Sheet spec 0.7.0)*

**Variant family title.** The human-readable title of a variant family is expressed via the Schema.org-native `name` property on `ProductGroup`. This is the Pagefront equivalent of Google Merchant Center's `item_group_title` attribute.

**Variant axes named by Schema.org-native properties.** Where Schema.org has a native property for a variant axis (`color`, `size`, `material`), variants SHOULD use that property directly. The `variesBy` array on the parent `ProductGroup` references the property names so consumers discover variant axes without scanning variants. For dimensions Schema.org doesn't model natively, `additionalProperty` with a `propertyID` drawn from the Pagefront Spec's suggested registry is recommended.

**Aggregate rating.** A product's review summary is expressed with Schema.org's native `AggregateRating` on the `Product` (or `ProductGroup`) data block, via the `aggregateRating` property. Producers SHOULD emit:
- `ratingValue`: the average rating.
- `bestRating` / `worstRating`: the rating scale bounds. RECOMMENDED whenever the scale is not the Schema.org default of 1–5, so consumers can normalise; a non-5 scale without these is silently misread.
- `ratingCount`: the number of ratings contributing to the average.
- `reviewCount`: the number of written reviews.

`ratingCount` and `reviewCount` are distinct and SHOULD NOT be conflated: many consumers leave a star rating without writing a review, so the two counts commonly differ. `ratingCount` conveys how many ratings the average is based on (the average's reliability); `reviewCount` conveys how much written review content exists. When a source exposes only one count, emit the one it provides and leave the other field absent.

An aggregate rating may blend product-quality signals with seller/fulfilment experience (some review platforms mix product and merchant reviews). Where a producer can distinguish them it SHOULD scope the product's `aggregateRating` to product reviews; where it cannot, the blend is a known limitation consumers should be aware of. Where the publisher emits a Commerce Review Sheet ([`review.md`](review.md)) for the subject, the product's `aggregateRating` is scoped to the reviews whose `pagefront:reviewSubject` is `product` (`unclassified` and `seller` entries are excluded; `mixed` entries enter only through a product-side aspect rating), and the seller's reputation is the `aggregateRating` on the Organization Sheet, computed over its own review sheet; see "Scoping the aggregate" there.

**Product lifecycle.** Market availability is expressed with Schema.org's `releaseDate` on the `Product`; end-of-life with Offer `availability: "https://schema.org/Discontinued"`, paired with a `pagefront:relatedProduct` entry of `relationship: "replaced_by"` pointing at the successor (whose own Sheet carries the inverse `replaces`). Schema.org carries the lifecycle facts and the existing relationship enum carries the succession link. See "Product lifecycle" in the Pagefront Spec.

**Cross-merchant canonical reference.** A reseller's Sheet SHOULD carry Schema.org's `sameAs` pointing at the brand's own canonical product page, connecting the reseller's listing to the manufacturer's authoritative presentation. `sameAs` is a deduplication hint. `@id` remains the exact-string identity key, with secondary-identifier fallback, per "Product identity and deduplication" in the Pagefront Spec.

**EU energy efficiency.** The efficiency class of products regulated under the EU energy-labelling framework is expressed with Schema.org's `hasEnergyConsumptionDetails`, carrying an `EnergyConsumptionDetails` whose `hasEnergyEfficiencyCategory` is an `EUEnergyEfficiencyEnumeration` URI (rescaled A–G classes, or the legacy A+/A++/A+++ classes where still in force), with `energyEfficiencyScaleMin`/`energyEfficiencyScaleMax` bounding sub-scale labels. The label graphic itself rides as an image or a `pagefront:document` entry with `role: "certificate"`. See "Energy efficiency" in the Pagefront Spec.

**Age suitability.** Age recommendations are expressed with Schema.org's `audience` on the `Product`, carrying a `PeopleAudience` with `suggestedMinAge`/`suggestedMaxAge` in years (`suggestedGender` MAY be added where the merchant declares it). Regulatory age warnings ("Not suitable for children under 36 months") are carried as an `additionalProperty` convention with `name: "age_warning"` and the warning text as `value`. See "Age suitability" in the Pagefront Spec.

**Family and series membership.** A brand → family → series hierarchy is expressed by nesting Schema.org's `isPartOf`: the product declares `isPartOf` its series, and the series entity declares `isPartOf` the family, each level a `Collection` or `ProductGroup`. Sibling enumeration stays on the family/series entity's `hasPart`. This is Pattern 3 of the relationship patterns; see "Five patterns for product-to-product relationships" in the Pagefront Spec.

**Country of origin.** The country a product (or manufacturing stage) originates from is expressed with Schema.org's native `countryOfOrigin` on `Product`, an ISO 3166-1 alpha-2 code, already typed in the schema. For multi-country, multi-stage provenance beyond a single origin country, see `pagefront:manufacturingChain`.

**Company registration identity** *(added in v0.9)*. Schema.org has no dedicated property for a company registration number and its register, and machine-key coverage of national registers is uneven. Commerce Organization Sheets therefore carry registration identity as a ladder of Schema.org-native machine keys (`leiCode` when the entity has an LEI, `iso6523Code` where the register has an ISO 6523 ICD, e.g. `"0002:808641435"` for a French SIREN) plus a generic `identifier` `PropertyValue` for the jurisdiction-flavored display form, every rung conditional on the data existing. The ladder, its authority order, its floor, and the publisher-stated-only rule are normative in "Company registration identity" in [`organization.md`](organization.md); no linter rule warns on absent registration identifiers. `vatID` remains separately recommended where applicable.

The corpus illustrates each rung. Nitto (MBTJM SAS) carries `iso6523Code` on ICD 0002 plus the RCS display form (`../case-studies/nitto/nitto-knitwear.fr.json`). Zalando SE illustrates the LEI rung, `leiCode` `529900YRFFGH5AXU4S86` plus the Handelsregister display form, that register having no ICD. Reformation (LYMI Inc.) illustrates the floor: `legalName` and address only, with nothing else published.

**Consumer reviews** *(added in release 0.6.0)*. The Commerce Review Sheet ([`review.md`](review.md)) adopts Schema.org's own shapes for everything but the provenance and subject declarations: the sheet roots on `ItemList`, each entry is a `Review` with a `Rating` in `reviewRating`, and the subject's sheet, a Product, ProductGroup or Organization Sheet, points at its review sheet through `subjectOf`, in the member entry shape. Author-submitted photos and video ride on the `Review` as `associatedMedia`, which closes open question #18 of the Product Sheet spec: user-generated media travels with the review that carries its trust declarations and never in the product's `image` or `video`. The publisher's reply is a `comment` whose `author` is an `Organization`; helpfulness counts are an `interactionStatistic` with `interactionType` `LikeAction`. The rules for each are in `review.md`.

**Feed element count** *(Catalog Feed spec 0.2.0)*. A Commerce Catalog Feed ([`feed.md`](feed.md)) states how many elements its file holds with Schema.org's `numberOfItems`, a non-negative integer equal to the length of `dataFeedElement`, as a Commerce Review Sheet counts its `itemListElement`. Schema.org declares the property's domain as `ItemList`; the Feed uses it on `DataFeed`, since the count is the same fact and the term is in every consumer's vocabulary, and a Schema.org domain states where a property is expected and stops no processor from reading it elsewhere. An entry of `pagefront:availableFeeds` MAY carry the same property for the Feed it names. No term is minted for it ("Completeness" in [`feed.md`](feed.md#completeness)).

**Feed license** *(Catalog Feed spec 0.2.0)*. A Commerce Catalog Feed ([`feed.md`](feed.md)) states the license under which the merchant publishes its data and text with Schema.org's `license` on the `DataFeed`, a property of `CreativeWork`: an SPDX license identifier (`CDLA-Permissive-2.0`, the recommended value) or an absolute `https` URL to a license text, and no free text. The grant is explicit, the field is required, and "License" in `feed.md` names the four identifiers that permit indexing and redistribution; any other value means a consumer reads the Feed and redistributes none of it. No term is minted.

## JSON-LD Context

The following is the machine-readable JSON-LD context for the pagefront vocabulary, served at `https://themachineweb.org/pagefront/vocabulary/context.jsonld` as `application/ld+json`; sheets reference it in `@context`, beside the inline prefix ("How to use this vocabulary"). The block and the served document are one generated artifact: `scripts/build-context.mjs` in the repository builds both from `context-terms.json`, one definition per type and per property, and a test fails when either differs. Each type alias (`Gemstone`) carries a type-scoped context over the type's pagefront-minted members, and each property holding a pagefront object (`gemstone`) carries the same members as a property-scoped context, which applies to the value whatever `@type` string the sheet wrote; both appear under the alias spelling and under the compact IRI spelling sheets write (`pagefront:Gemstone`, `pagefront:gemstone`), since a scoped context attaches to the term a processor finds under the string as written. A member holding a pagefront object carries that type's scoped context in turn (`productionLeadTime` under `MadeToOrderTerms` carries `Duration`'s). Schema.org-native members (`name`, `url`, `description`, `material`, `sizeSystem`, `organization`, `areaServed`) are not mapped and expand under Schema.org. A member holding a map with free keys (`baseConfiguration`, `modifiers`, a measurement's `values`, an exclusion) is a JSON literal (`"@type": "@json"`), so its keys are read as data and not as terms. `sheetUrl`, `availabilityFeed` and `pricingFeed` are IRI references.

```json
{
  "@context": {
    "@version": 1.1,
    "pagefront": "https://themachineweb.org/pagefront/vocabulary/",
    "AftermarketService": {
      "@id": "pagefront:AftermarketService",
      "@context": {
        "service": {
          "@id": "pagefront:service"
        },
        "limit": {
          "@id": "pagefront:limit"
        }
      }
    },
    "pagefront:AftermarketService": {
      "@id": "pagefront:AftermarketService",
      "@context": {
        "service": {
          "@id": "pagefront:service"
        },
        "limit": {
          "@id": "pagefront:limit"
        }
      }
    },
    "AuthorizedResellers": {
      "@id": "pagefront:AuthorizedResellers",
      "@context": {
        "exhaustive": {
          "@id": "pagefront:exhaustive"
        },
        "reseller": {
          "@id": "pagefront:reseller",
          "@container": "@list"
        }
      }
    },
    "pagefront:AuthorizedResellers": {
      "@id": "pagefront:AuthorizedResellers",
      "@context": {
        "exhaustive": {
          "@id": "pagefront:exhaustive"
        },
        "reseller": {
          "@id": "pagefront:reseller",
          "@container": "@list"
        }
      }
    },
    "Configurator": {
      "@id": "pagefront:Configurator",
      "@context": {
        "dimensions": {
          "@id": "pagefront:dimensions",
          "@container": "@list",
          "@context": {
            "options": {
              "@id": "pagefront:options",
              "@container": "@list"
            },
            "inputType": {
              "@id": "pagefront:inputType"
            },
            "maxLength": {
              "@id": "pagefront:maxLength"
            },
            "affectsPrice": {
              "@id": "pagefront:affectsPrice"
            },
            "system": {
              "@id": "pagefront:system"
            },
            "note": {
              "@id": "pagefront:note"
            }
          }
        },
        "exclusions": {
          "@id": "pagefront:exclusions",
          "@type": "@json"
        }
      }
    },
    "pagefront:Configurator": {
      "@id": "pagefront:Configurator",
      "@context": {
        "dimensions": {
          "@id": "pagefront:dimensions",
          "@container": "@list",
          "@context": {
            "options": {
              "@id": "pagefront:options",
              "@container": "@list"
            },
            "inputType": {
              "@id": "pagefront:inputType"
            },
            "maxLength": {
              "@id": "pagefront:maxLength"
            },
            "affectsPrice": {
              "@id": "pagefront:affectsPrice"
            },
            "system": {
              "@id": "pagefront:system"
            },
            "note": {
              "@id": "pagefront:note"
            }
          }
        },
        "exclusions": {
          "@id": "pagefront:exclusions",
          "@type": "@json"
        }
      }
    },
    "ConfiguratorDimension": {
      "@id": "pagefront:ConfiguratorDimension",
      "@context": {
        "options": {
          "@id": "pagefront:options",
          "@container": "@list"
        },
        "inputType": {
          "@id": "pagefront:inputType"
        },
        "maxLength": {
          "@id": "pagefront:maxLength"
        },
        "affectsPrice": {
          "@id": "pagefront:affectsPrice"
        },
        "system": {
          "@id": "pagefront:system"
        },
        "note": {
          "@id": "pagefront:note"
        }
      }
    },
    "pagefront:ConfiguratorDimension": {
      "@id": "pagefront:ConfiguratorDimension",
      "@context": {
        "options": {
          "@id": "pagefront:options",
          "@container": "@list"
        },
        "inputType": {
          "@id": "pagefront:inputType"
        },
        "maxLength": {
          "@id": "pagefront:maxLength"
        },
        "affectsPrice": {
          "@id": "pagefront:affectsPrice"
        },
        "system": {
          "@id": "pagefront:system"
        },
        "note": {
          "@id": "pagefront:note"
        }
      }
    },
    "ConfiguratorPricing": {
      "@id": "pagefront:ConfiguratorPricing",
      "@context": {
        "configurator": {
          "@id": "pagefront:configurator"
        },
        "baseConfiguration": {
          "@id": "pagefront:baseConfiguration",
          "@type": "@json"
        },
        "basePrice": {
          "@id": "pagefront:basePrice"
        },
        "modifiers": {
          "@id": "pagefront:modifiers",
          "@type": "@json"
        },
        "adjustments": {
          "@id": "pagefront:adjustments",
          "@container": "@list",
          "@context": {
            "when": {
              "@id": "pagefront:when",
              "@type": "@json"
            },
            "priceModifier": {
              "@id": "pagefront:priceModifier"
            }
          }
        },
        "pricing": {
          "@id": "pagefront:pricing"
        }
      }
    },
    "pagefront:ConfiguratorPricing": {
      "@id": "pagefront:ConfiguratorPricing",
      "@context": {
        "configurator": {
          "@id": "pagefront:configurator"
        },
        "baseConfiguration": {
          "@id": "pagefront:baseConfiguration",
          "@type": "@json"
        },
        "basePrice": {
          "@id": "pagefront:basePrice"
        },
        "modifiers": {
          "@id": "pagefront:modifiers",
          "@type": "@json"
        },
        "adjustments": {
          "@id": "pagefront:adjustments",
          "@container": "@list",
          "@context": {
            "when": {
              "@id": "pagefront:when",
              "@type": "@json"
            },
            "priceModifier": {
              "@id": "pagefront:priceModifier"
            }
          }
        },
        "pricing": {
          "@id": "pagefront:pricing"
        }
      }
    },
    "Construction": {
      "@id": "pagefront:Construction",
      "@context": {
        "stitch": {
          "@id": "pagefront:stitch"
        },
        "gauge": {
          "@id": "pagefront:gauge"
        },
        "machine": {
          "@id": "pagefront:machine"
        },
        "constructionNotes": {
          "@id": "pagefront:constructionNotes"
        }
      }
    },
    "pagefront:Construction": {
      "@id": "pagefront:Construction",
      "@context": {
        "stitch": {
          "@id": "pagefront:stitch"
        },
        "gauge": {
          "@id": "pagefront:gauge"
        },
        "machine": {
          "@id": "pagefront:machine"
        },
        "constructionNotes": {
          "@id": "pagefront:constructionNotes"
        }
      }
    },
    "DeliveryEstimate": {
      "@id": "pagefront:DeliveryEstimate",
      "@context": {
        "earliest": {
          "@id": "pagefront:earliest"
        },
        "latest": {
          "@id": "pagefront:latest"
        }
      }
    },
    "pagefront:DeliveryEstimate": {
      "@id": "pagefront:DeliveryEstimate",
      "@context": {
        "earliest": {
          "@id": "pagefront:earliest"
        },
        "latest": {
          "@id": "pagefront:latest"
        }
      }
    },
    "Document": {
      "@id": "pagefront:Document",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "pagefront:Document": {
      "@id": "pagefront:Document",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "Duration": {
      "@id": "pagefront:Duration",
      "@context": {
        "minDays": {
          "@id": "pagefront:minDays"
        },
        "maxDays": {
          "@id": "pagefront:maxDays"
        }
      }
    },
    "pagefront:Duration": {
      "@id": "pagefront:Duration",
      "@context": {
        "minDays": {
          "@id": "pagefront:minDays"
        },
        "maxDays": {
          "@id": "pagefront:maxDays"
        }
      }
    },
    "FeatureGroup": {
      "@id": "pagefront:FeatureGroup",
      "@context": {
        "sortOrder": {
          "@id": "pagefront:sortOrder"
        },
        "feature": {
          "@id": "pagefront:feature",
          "@container": "@list"
        }
      }
    },
    "pagefront:FeatureGroup": {
      "@id": "pagefront:FeatureGroup",
      "@context": {
        "sortOrder": {
          "@id": "pagefront:sortOrder"
        },
        "feature": {
          "@id": "pagefront:feature",
          "@container": "@list"
        }
      }
    },
    "Gemstone": {
      "@id": "pagefront:Gemstone",
      "@context": {
        "type": {
          "@id": "pagefront:type"
        },
        "origin": {
          "@id": "pagefront:origin"
        },
        "shape": {
          "@id": "pagefront:shape"
        },
        "caratWeight": {
          "@id": "pagefront:caratWeight"
        },
        "colorGrade": {
          "@id": "pagefront:colorGrade"
        },
        "clarityGrade": {
          "@id": "pagefront:clarityGrade"
        },
        "cutGrade": {
          "@id": "pagefront:cutGrade"
        },
        "certifyingBody": {
          "@id": "pagefront:certifyingBody"
        }
      }
    },
    "pagefront:Gemstone": {
      "@id": "pagefront:Gemstone",
      "@context": {
        "type": {
          "@id": "pagefront:type"
        },
        "origin": {
          "@id": "pagefront:origin"
        },
        "shape": {
          "@id": "pagefront:shape"
        },
        "caratWeight": {
          "@id": "pagefront:caratWeight"
        },
        "colorGrade": {
          "@id": "pagefront:colorGrade"
        },
        "clarityGrade": {
          "@id": "pagefront:clarityGrade"
        },
        "cutGrade": {
          "@id": "pagefront:cutGrade"
        },
        "certifyingBody": {
          "@id": "pagefront:certifyingBody"
        }
      }
    },
    "LegalEntity": {
      "@id": "pagefront:LegalEntity",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "pagefront:LegalEntity": {
      "@id": "pagefront:LegalEntity",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "LiveState": {
      "@id": "pagefront:LiveState",
      "@context": {
        "availabilityFeed": {
          "@id": "pagefront:availabilityFeed",
          "@type": "@id"
        },
        "pricingFeed": {
          "@id": "pagefront:pricingFeed",
          "@type": "@id"
        }
      }
    },
    "pagefront:LiveState": {
      "@id": "pagefront:LiveState",
      "@context": {
        "availabilityFeed": {
          "@id": "pagefront:availabilityFeed",
          "@type": "@id"
        },
        "pricingFeed": {
          "@id": "pagefront:pricingFeed",
          "@type": "@id"
        }
      }
    },
    "MadeToOrderTerms": {
      "@id": "pagefront:MadeToOrderTerms",
      "@context": {
        "productionLeadTime": {
          "@id": "pagefront:productionLeadTime",
          "@context": {
            "minDays": {
              "@id": "pagefront:minDays"
            },
            "maxDays": {
              "@id": "pagefront:maxDays"
            }
          }
        },
        "cancellationPolicy": {
          "@id": "pagefront:cancellationPolicy"
        },
        "returnsExceptions": {
          "@id": "pagefront:returnsExceptions",
          "@container": "@list"
        },
        "aftermarketServices": {
          "@id": "pagefront:aftermarketServices",
          "@container": "@list",
          "@context": {
            "service": {
              "@id": "pagefront:service"
            },
            "limit": {
              "@id": "pagefront:limit"
            }
          }
        }
      }
    },
    "pagefront:MadeToOrderTerms": {
      "@id": "pagefront:MadeToOrderTerms",
      "@context": {
        "productionLeadTime": {
          "@id": "pagefront:productionLeadTime",
          "@context": {
            "minDays": {
              "@id": "pagefront:minDays"
            },
            "maxDays": {
              "@id": "pagefront:maxDays"
            }
          }
        },
        "cancellationPolicy": {
          "@id": "pagefront:cancellationPolicy"
        },
        "returnsExceptions": {
          "@id": "pagefront:returnsExceptions",
          "@container": "@list"
        },
        "aftermarketServices": {
          "@id": "pagefront:aftermarketServices",
          "@container": "@list",
          "@context": {
            "service": {
              "@id": "pagefront:service"
            },
            "limit": {
              "@id": "pagefront:limit"
            }
          }
        }
      }
    },
    "ManufacturingStage": {
      "@id": "pagefront:ManufacturingStage",
      "@context": {
        "stage": {
          "@id": "pagefront:stage"
        },
        "country": {
          "@id": "pagefront:country"
        },
        "facility": {
          "@id": "pagefront:facility"
        },
        "facilityCountry": {
          "@id": "pagefront:facilityCountry"
        }
      }
    },
    "pagefront:ManufacturingStage": {
      "@id": "pagefront:ManufacturingStage",
      "@context": {
        "stage": {
          "@id": "pagefront:stage"
        },
        "country": {
          "@id": "pagefront:country"
        },
        "facility": {
          "@id": "pagefront:facility"
        },
        "facilityCountry": {
          "@id": "pagefront:facilityCountry"
        }
      }
    },
    "Material": {
      "@id": "pagefront:Material",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "pagefront:Material": {
      "@id": "pagefront:Material",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "Measurement": {
      "@id": "pagefront:Measurement",
      "@context": {
        "values": {
          "@id": "pagefront:values",
          "@type": "@json"
        }
      }
    },
    "pagefront:Measurement": {
      "@id": "pagefront:Measurement",
      "@context": {
        "values": {
          "@id": "pagefront:values",
          "@type": "@json"
        }
      }
    },
    "ModelReference": {
      "@id": "pagefront:ModelReference",
      "@context": {
        "heightCm": {
          "@id": "pagefront:heightCm"
        },
        "wearsSize": {
          "@id": "pagefront:wearsSize"
        }
      }
    },
    "pagefront:ModelReference": {
      "@id": "pagefront:ModelReference",
      "@context": {
        "heightCm": {
          "@id": "pagefront:heightCm"
        },
        "wearsSize": {
          "@id": "pagefront:wearsSize"
        }
      }
    },
    "PricingCondition": {
      "@id": "pagefront:PricingCondition",
      "@context": {
        "minimumOrderValue": {
          "@id": "pagefront:minimumOrderValue"
        }
      }
    },
    "pagefront:PricingCondition": {
      "@id": "pagefront:PricingCondition",
      "@context": {
        "minimumOrderValue": {
          "@id": "pagefront:minimumOrderValue"
        }
      }
    },
    "Promotion": {
      "@id": "pagefront:Promotion",
      "@context": {
        "scope": {
          "@id": "pagefront:scope"
        },
        "code": {
          "@id": "pagefront:code"
        },
        "discountPercentage": {
          "@id": "pagefront:discountPercentage"
        },
        "discountAmount": {
          "@id": "pagefront:discountAmount"
        },
        "discountCurrency": {
          "@id": "pagefront:discountCurrency"
        },
        "occasion": {
          "@id": "pagefront:occasion"
        },
        "validUntil": {
          "@id": "pagefront:validUntil"
        }
      }
    },
    "pagefront:Promotion": {
      "@id": "pagefront:Promotion",
      "@context": {
        "scope": {
          "@id": "pagefront:scope"
        },
        "code": {
          "@id": "pagefront:code"
        },
        "discountPercentage": {
          "@id": "pagefront:discountPercentage"
        },
        "discountAmount": {
          "@id": "pagefront:discountAmount"
        },
        "discountCurrency": {
          "@id": "pagefront:discountCurrency"
        },
        "occasion": {
          "@id": "pagefront:occasion"
        },
        "validUntil": {
          "@id": "pagefront:validUntil"
        }
      }
    },
    "RelatedProduct": {
      "@id": "pagefront:RelatedProduct",
      "@context": {
        "relationship": {
          "@id": "pagefront:relationship"
        }
      }
    },
    "pagefront:RelatedProduct": {
      "@id": "pagefront:RelatedProduct",
      "@context": {
        "relationship": {
          "@id": "pagefront:relationship"
        }
      }
    },
    "ReviewAspect": {
      "@id": "pagefront:ReviewAspect",
      "@context": {
        "aspect": {
          "@id": "pagefront:aspect"
        }
      }
    },
    "pagefront:ReviewAspect": {
      "@id": "pagefront:ReviewAspect",
      "@context": {
        "aspect": {
          "@id": "pagefront:aspect"
        }
      }
    },
    "ReviewPolicy": {
      "@id": "pagefront:ReviewPolicy",
      "@context": {
        "collection": {
          "@id": "pagefront:collection"
        },
        "solicitation": {
          "@id": "pagefront:solicitation"
        }
      }
    },
    "pagefront:ReviewPolicy": {
      "@id": "pagefront:ReviewPolicy",
      "@context": {
        "collection": {
          "@id": "pagefront:collection"
        },
        "solicitation": {
          "@id": "pagefront:solicitation"
        }
      }
    },
    "ReviewSource": {
      "@id": "pagefront:ReviewSource",
      "@context": {
        "kind": {
          "@id": "pagefront:kind"
        }
      }
    },
    "pagefront:ReviewSource": {
      "@id": "pagefront:ReviewSource",
      "@context": {
        "kind": {
          "@id": "pagefront:kind"
        }
      }
    },
    "SafetyNotice": {
      "@id": "pagefront:SafetyNotice",
      "@context": {
        "noticeType": {
          "@id": "pagefront:noticeType"
        },
        "hazard": {
          "@id": "pagefront:hazard"
        },
        "remedy": {
          "@id": "pagefront:remedy"
        },
        "reference": {
          "@id": "pagefront:reference"
        }
      }
    },
    "pagefront:SafetyNotice": {
      "@id": "pagefront:SafetyNotice",
      "@context": {
        "noticeType": {
          "@id": "pagefront:noticeType"
        },
        "hazard": {
          "@id": "pagefront:hazard"
        },
        "remedy": {
          "@id": "pagefront:remedy"
        },
        "reference": {
          "@id": "pagefront:reference"
        }
      }
    },
    "SafetyWarning": {
      "@id": "pagefront:SafetyWarning",
      "@context": {
        "pictogram": {
          "@id": "pagefront:pictogram"
        },
        "hazardCategory": {
          "@id": "pagefront:hazardCategory"
        }
      }
    },
    "pagefront:SafetyWarning": {
      "@id": "pagefront:SafetyWarning",
      "@context": {
        "pictogram": {
          "@id": "pagefront:pictogram"
        },
        "hazardCategory": {
          "@id": "pagefront:hazardCategory"
        }
      }
    },
    "SizeAdjustment": {
      "@id": "pagefront:SizeAdjustment",
      "@context": {
        "direction": {
          "@id": "pagefront:direction"
        },
        "magnitude": {
          "@id": "pagefront:magnitude"
        }
      }
    },
    "pagefront:SizeAdjustment": {
      "@id": "pagefront:SizeAdjustment",
      "@context": {
        "direction": {
          "@id": "pagefront:direction"
        },
        "magnitude": {
          "@id": "pagefront:magnitude"
        }
      }
    },
    "SizeChart": {
      "@id": "pagefront:SizeChart",
      "@context": {
        "sizes": {
          "@id": "pagefront:sizes",
          "@container": "@list"
        },
        "measurements": {
          "@id": "pagefront:measurements",
          "@container": "@list",
          "@context": {
            "values": {
              "@id": "pagefront:values",
              "@type": "@json"
            }
          }
        },
        "modelReferences": {
          "@id": "pagefront:modelReferences",
          "@container": "@list",
          "@context": {
            "heightCm": {
              "@id": "pagefront:heightCm"
            },
            "wearsSize": {
              "@id": "pagefront:wearsSize"
            }
          }
        }
      }
    },
    "pagefront:SizeChart": {
      "@id": "pagefront:SizeChart",
      "@context": {
        "sizes": {
          "@id": "pagefront:sizes",
          "@container": "@list"
        },
        "measurements": {
          "@id": "pagefront:measurements",
          "@container": "@list",
          "@context": {
            "values": {
              "@id": "pagefront:values",
              "@type": "@json"
            }
          }
        },
        "modelReferences": {
          "@id": "pagefront:modelReferences",
          "@container": "@list",
          "@context": {
            "heightCm": {
              "@id": "pagefront:heightCm"
            },
            "wearsSize": {
              "@id": "pagefront:wearsSize"
            }
          }
        }
      }
    },
    "SizeRecommendation": {
      "@id": "pagefront:SizeRecommendation",
      "@context": {
        "fitProfile": {
          "@id": "pagefront:fitProfile"
        },
        "sizeAdjustment": {
          "@id": "pagefront:sizeAdjustment",
          "@context": {
            "direction": {
              "@id": "pagefront:direction"
            },
            "magnitude": {
              "@id": "pagefront:magnitude"
            }
          }
        },
        "appliesTo": {
          "@id": "pagefront:appliesTo"
        }
      }
    },
    "pagefront:SizeRecommendation": {
      "@id": "pagefront:SizeRecommendation",
      "@context": {
        "fitProfile": {
          "@id": "pagefront:fitProfile"
        },
        "sizeAdjustment": {
          "@id": "pagefront:sizeAdjustment",
          "@context": {
            "direction": {
              "@id": "pagefront:direction"
            },
            "magnitude": {
              "@id": "pagefront:magnitude"
            }
          }
        },
        "appliesTo": {
          "@id": "pagefront:appliesTo"
        }
      }
    },
    "SocialAccount": {
      "@id": "pagefront:SocialAccount",
      "@context": {
        "platform": {
          "@id": "pagefront:platform"
        },
        "handle": {
          "@id": "pagefront:handle"
        }
      }
    },
    "pagefront:SocialAccount": {
      "@id": "pagefront:SocialAccount",
      "@context": {
        "platform": {
          "@id": "pagefront:platform"
        },
        "handle": {
          "@id": "pagefront:handle"
        }
      }
    },
    "Suitability": {
      "@id": "pagefront:Suitability",
      "@context": {
        "experienceLevel": {
          "@id": "pagefront:experienceLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "engagementLevel": {
          "@id": "pagefront:engagementLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "intendedUse": {
          "@id": "pagefront:intendedUse",
          "@container": "@set"
        },
        "benefit": {
          "@id": "pagefront:benefit",
          "@container": "@set"
        }
      }
    },
    "pagefront:Suitability": {
      "@id": "pagefront:Suitability",
      "@context": {
        "experienceLevel": {
          "@id": "pagefront:experienceLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "engagementLevel": {
          "@id": "pagefront:engagementLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "intendedUse": {
          "@id": "pagefront:intendedUse",
          "@container": "@set"
        },
        "benefit": {
          "@id": "pagefront:benefit",
          "@container": "@set"
        }
      }
    },
    "absent": {
      "@id": "pagefront:absent",
      "@container": "@set",
      "@context": {
        "property": {
          "@id": "pagefront:property"
        },
        "reason": {
          "@id": "pagefront:reason"
        },
        "note": {
          "@id": "pagefront:note"
        },
        "method": {
          "@id": "pagefront:method"
        },
        "contact": {
          "@id": "pagefront:contact"
        }
      }
    },
    "pagefront:absent": {
      "@id": "pagefront:absent",
      "@container": "@set",
      "@context": {
        "property": {
          "@id": "pagefront:property"
        },
        "reason": {
          "@id": "pagefront:reason"
        },
        "note": {
          "@id": "pagefront:note"
        },
        "method": {
          "@id": "pagefront:method"
        },
        "contact": {
          "@id": "pagefront:contact"
        }
      }
    },
    "adultContent": {
      "@id": "pagefront:adultContent"
    },
    "pagefront:adultContent": {
      "@id": "pagefront:adultContent"
    },
    "appliesWhen": {
      "@id": "pagefront:appliesWhen",
      "@context": {
        "minimumOrderValue": {
          "@id": "pagefront:minimumOrderValue"
        }
      }
    },
    "pagefront:appliesWhen": {
      "@id": "pagefront:appliesWhen",
      "@context": {
        "minimumOrderValue": {
          "@id": "pagefront:minimumOrderValue"
        }
      }
    },
    "aspect": {
      "@id": "pagefront:aspect",
      "@container": "@set",
      "@context": {
        "aspect": {
          "@id": "pagefront:aspect"
        }
      }
    },
    "pagefront:aspect": {
      "@id": "pagefront:aspect",
      "@container": "@set",
      "@context": {
        "aspect": {
          "@id": "pagefront:aspect"
        }
      }
    },
    "aspectSource": {
      "@id": "pagefront:aspectSource"
    },
    "pagefront:aspectSource": {
      "@id": "pagefront:aspectSource"
    },
    "authorizedResellers": {
      "@id": "pagefront:authorizedResellers",
      "@context": {
        "exhaustive": {
          "@id": "pagefront:exhaustive"
        },
        "reseller": {
          "@id": "pagefront:reseller",
          "@container": "@list"
        }
      }
    },
    "pagefront:authorizedResellers": {
      "@id": "pagefront:authorizedResellers",
      "@context": {
        "exhaustive": {
          "@id": "pagefront:exhaustive"
        },
        "reseller": {
          "@id": "pagefront:reseller",
          "@container": "@list"
        }
      }
    },
    "availabilityFeed": {
      "@id": "pagefront:availabilityFeed",
      "@type": "@id"
    },
    "pagefront:availabilityFeed": {
      "@id": "pagefront:availabilityFeed",
      "@type": "@id"
    },
    "availableFeeds": {
      "@id": "pagefront:availableFeeds",
      "@container": "@set"
    },
    "pagefront:availableFeeds": {
      "@id": "pagefront:availableFeeds",
      "@container": "@set"
    },
    "availableLanguages": {
      "@id": "pagefront:availableLanguages",
      "@container": "@list",
      "@context": {
        "lang": {
          "@id": "pagefront:lang"
        }
      }
    },
    "pagefront:availableLanguages": {
      "@id": "pagefront:availableLanguages",
      "@container": "@list",
      "@context": {
        "lang": {
          "@id": "pagefront:lang"
        }
      }
    },
    "careInstructions": {
      "@id": "pagefront:careInstructions",
      "@container": "@list"
    },
    "pagefront:careInstructions": {
      "@id": "pagefront:careInstructions",
      "@container": "@list"
    },
    "catalogFeed": {
      "@id": "pagefront:catalogFeed",
      "@container": "@set"
    },
    "pagefront:catalogFeed": {
      "@id": "pagefront:catalogFeed",
      "@container": "@set"
    },
    "checkoutHosts": {
      "@id": "pagefront:checkoutHosts",
      "@container": "@set"
    },
    "pagefront:checkoutHosts": {
      "@id": "pagefront:checkoutHosts",
      "@container": "@set"
    },
    "collectionKind": {
      "@id": "pagefront:collectionKind"
    },
    "pagefront:collectionKind": {
      "@id": "pagefront:collectionKind"
    },
    "commerceRole": {
      "@id": "pagefront:commerceRole",
      "@container": "@set"
    },
    "pagefront:commerceRole": {
      "@id": "pagefront:commerceRole",
      "@container": "@set"
    },
    "configurator": {
      "@id": "pagefront:configurator",
      "@context": {
        "dimensions": {
          "@id": "pagefront:dimensions",
          "@container": "@list",
          "@context": {
            "options": {
              "@id": "pagefront:options",
              "@container": "@list"
            },
            "inputType": {
              "@id": "pagefront:inputType"
            },
            "maxLength": {
              "@id": "pagefront:maxLength"
            },
            "affectsPrice": {
              "@id": "pagefront:affectsPrice"
            },
            "system": {
              "@id": "pagefront:system"
            },
            "note": {
              "@id": "pagefront:note"
            }
          }
        },
        "exclusions": {
          "@id": "pagefront:exclusions",
          "@type": "@json"
        }
      }
    },
    "pagefront:configurator": {
      "@id": "pagefront:configurator",
      "@context": {
        "dimensions": {
          "@id": "pagefront:dimensions",
          "@container": "@list",
          "@context": {
            "options": {
              "@id": "pagefront:options",
              "@container": "@list"
            },
            "inputType": {
              "@id": "pagefront:inputType"
            },
            "maxLength": {
              "@id": "pagefront:maxLength"
            },
            "affectsPrice": {
              "@id": "pagefront:affectsPrice"
            },
            "system": {
              "@id": "pagefront:system"
            },
            "note": {
              "@id": "pagefront:note"
            }
          }
        },
        "exclusions": {
          "@id": "pagefront:exclusions",
          "@type": "@json"
        }
      }
    },
    "configuratorPricing": {
      "@id": "pagefront:configuratorPricing",
      "@context": {
        "configurator": {
          "@id": "pagefront:configurator"
        },
        "baseConfiguration": {
          "@id": "pagefront:baseConfiguration",
          "@type": "@json"
        },
        "basePrice": {
          "@id": "pagefront:basePrice"
        },
        "modifiers": {
          "@id": "pagefront:modifiers",
          "@type": "@json"
        },
        "adjustments": {
          "@id": "pagefront:adjustments",
          "@container": "@list",
          "@context": {
            "when": {
              "@id": "pagefront:when",
              "@type": "@json"
            },
            "priceModifier": {
              "@id": "pagefront:priceModifier"
            }
          }
        },
        "pricing": {
          "@id": "pagefront:pricing"
        }
      }
    },
    "pagefront:configuratorPricing": {
      "@id": "pagefront:configuratorPricing",
      "@context": {
        "configurator": {
          "@id": "pagefront:configurator"
        },
        "baseConfiguration": {
          "@id": "pagefront:baseConfiguration",
          "@type": "@json"
        },
        "basePrice": {
          "@id": "pagefront:basePrice"
        },
        "modifiers": {
          "@id": "pagefront:modifiers",
          "@type": "@json"
        },
        "adjustments": {
          "@id": "pagefront:adjustments",
          "@container": "@list",
          "@context": {
            "when": {
              "@id": "pagefront:when",
              "@type": "@json"
            },
            "priceModifier": {
              "@id": "pagefront:priceModifier"
            }
          }
        },
        "pricing": {
          "@id": "pagefront:pricing"
        }
      }
    },
    "construction": {
      "@id": "pagefront:construction",
      "@context": {
        "stitch": {
          "@id": "pagefront:stitch"
        },
        "gauge": {
          "@id": "pagefront:gauge"
        },
        "machine": {
          "@id": "pagefront:machine"
        },
        "constructionNotes": {
          "@id": "pagefront:constructionNotes"
        }
      }
    },
    "pagefront:construction": {
      "@id": "pagefront:construction",
      "@context": {
        "stitch": {
          "@id": "pagefront:stitch"
        },
        "gauge": {
          "@id": "pagefront:gauge"
        },
        "machine": {
          "@id": "pagefront:machine"
        },
        "constructionNotes": {
          "@id": "pagefront:constructionNotes"
        }
      }
    },
    "coverage": {
      "@id": "pagefront:coverage"
    },
    "pagefront:coverage": {
      "@id": "pagefront:coverage"
    },
    "document": {
      "@id": "pagefront:document",
      "@container": "@list",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "pagefront:document": {
      "@id": "pagefront:document",
      "@container": "@list",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "dutiesIncludedRegions": {
      "@id": "pagefront:dutiesIncludedRegions",
      "@container": "@list"
    },
    "pagefront:dutiesIncludedRegions": {
      "@id": "pagefront:dutiesIncludedRegions",
      "@container": "@list"
    },
    "estimatedDelivery": {
      "@id": "pagefront:estimatedDelivery",
      "@context": {
        "earliest": {
          "@id": "pagefront:earliest"
        },
        "latest": {
          "@id": "pagefront:latest"
        }
      }
    },
    "pagefront:estimatedDelivery": {
      "@id": "pagefront:estimatedDelivery",
      "@context": {
        "earliest": {
          "@id": "pagefront:earliest"
        },
        "latest": {
          "@id": "pagefront:latest"
        }
      }
    },
    "fabricComposition": {
      "@id": "pagefront:fabricComposition",
      "@container": "@list",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "pagefront:fabricComposition": {
      "@id": "pagefront:fabricComposition",
      "@container": "@list",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "feature": {
      "@id": "pagefront:feature",
      "@container": "@list"
    },
    "pagefront:feature": {
      "@id": "pagefront:feature",
      "@container": "@list"
    },
    "featureGroup": {
      "@id": "pagefront:featureGroup",
      "@container": "@list",
      "@context": {
        "sortOrder": {
          "@id": "pagefront:sortOrder"
        },
        "feature": {
          "@id": "pagefront:feature",
          "@container": "@list"
        }
      }
    },
    "pagefront:featureGroup": {
      "@id": "pagefront:featureGroup",
      "@container": "@list",
      "@context": {
        "sortOrder": {
          "@id": "pagefront:sortOrder"
        },
        "feature": {
          "@id": "pagefront:feature",
          "@container": "@list"
        }
      }
    },
    "fulfillmentTerms": {
      "@id": "pagefront:fulfillmentTerms",
      "@container": "@list"
    },
    "pagefront:fulfillmentTerms": {
      "@id": "pagefront:fulfillmentTerms",
      "@container": "@list"
    },
    "gemstone": {
      "@id": "pagefront:gemstone",
      "@context": {
        "type": {
          "@id": "pagefront:type"
        },
        "origin": {
          "@id": "pagefront:origin"
        },
        "shape": {
          "@id": "pagefront:shape"
        },
        "caratWeight": {
          "@id": "pagefront:caratWeight"
        },
        "colorGrade": {
          "@id": "pagefront:colorGrade"
        },
        "clarityGrade": {
          "@id": "pagefront:clarityGrade"
        },
        "cutGrade": {
          "@id": "pagefront:cutGrade"
        },
        "certifyingBody": {
          "@id": "pagefront:certifyingBody"
        }
      }
    },
    "pagefront:gemstone": {
      "@id": "pagefront:gemstone",
      "@context": {
        "type": {
          "@id": "pagefront:type"
        },
        "origin": {
          "@id": "pagefront:origin"
        },
        "shape": {
          "@id": "pagefront:shape"
        },
        "caratWeight": {
          "@id": "pagefront:caratWeight"
        },
        "colorGrade": {
          "@id": "pagefront:colorGrade"
        },
        "clarityGrade": {
          "@id": "pagefront:clarityGrade"
        },
        "cutGrade": {
          "@id": "pagefront:cutGrade"
        },
        "certifyingBody": {
          "@id": "pagefront:certifyingBody"
        }
      }
    },
    "isBundle": {
      "@id": "pagefront:isBundle"
    },
    "pagefront:isBundle": {
      "@id": "pagefront:isBundle"
    },
    "legalEntity": {
      "@id": "pagefront:legalEntity",
      "@container": "@list",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "pagefront:legalEntity": {
      "@id": "pagefront:legalEntity",
      "@container": "@list",
      "@context": {
        "role": {
          "@id": "pagefront:role"
        }
      }
    },
    "liveState": {
      "@id": "pagefront:liveState",
      "@context": {
        "availabilityFeed": {
          "@id": "pagefront:availabilityFeed",
          "@type": "@id"
        },
        "pricingFeed": {
          "@id": "pagefront:pricingFeed",
          "@type": "@id"
        }
      }
    },
    "pagefront:liveState": {
      "@id": "pagefront:liveState",
      "@context": {
        "availabilityFeed": {
          "@id": "pagefront:availabilityFeed",
          "@type": "@id"
        },
        "pricingFeed": {
          "@id": "pagefront:pricingFeed",
          "@type": "@id"
        }
      }
    },
    "madeToOrderTerms": {
      "@id": "pagefront:madeToOrderTerms",
      "@context": {
        "productionLeadTime": {
          "@id": "pagefront:productionLeadTime",
          "@context": {
            "minDays": {
              "@id": "pagefront:minDays"
            },
            "maxDays": {
              "@id": "pagefront:maxDays"
            }
          }
        },
        "cancellationPolicy": {
          "@id": "pagefront:cancellationPolicy"
        },
        "returnsExceptions": {
          "@id": "pagefront:returnsExceptions",
          "@container": "@list"
        },
        "aftermarketServices": {
          "@id": "pagefront:aftermarketServices",
          "@container": "@list",
          "@context": {
            "service": {
              "@id": "pagefront:service"
            },
            "limit": {
              "@id": "pagefront:limit"
            }
          }
        }
      }
    },
    "pagefront:madeToOrderTerms": {
      "@id": "pagefront:madeToOrderTerms",
      "@context": {
        "productionLeadTime": {
          "@id": "pagefront:productionLeadTime",
          "@context": {
            "minDays": {
              "@id": "pagefront:minDays"
            },
            "maxDays": {
              "@id": "pagefront:maxDays"
            }
          }
        },
        "cancellationPolicy": {
          "@id": "pagefront:cancellationPolicy"
        },
        "returnsExceptions": {
          "@id": "pagefront:returnsExceptions",
          "@container": "@list"
        },
        "aftermarketServices": {
          "@id": "pagefront:aftermarketServices",
          "@container": "@list",
          "@context": {
            "service": {
              "@id": "pagefront:service"
            },
            "limit": {
              "@id": "pagefront:limit"
            }
          }
        }
      }
    },
    "manufacturerWarranty": {
      "@id": "pagefront:manufacturerWarranty"
    },
    "pagefront:manufacturerWarranty": {
      "@id": "pagefront:manufacturerWarranty"
    },
    "manufacturingChain": {
      "@id": "pagefront:manufacturingChain",
      "@container": "@list",
      "@context": {
        "stage": {
          "@id": "pagefront:stage"
        },
        "country": {
          "@id": "pagefront:country"
        },
        "facility": {
          "@id": "pagefront:facility"
        },
        "facilityCountry": {
          "@id": "pagefront:facilityCountry"
        }
      }
    },
    "pagefront:manufacturingChain": {
      "@id": "pagefront:manufacturingChain",
      "@container": "@list",
      "@context": {
        "stage": {
          "@id": "pagefront:stage"
        },
        "country": {
          "@id": "pagefront:country"
        },
        "facility": {
          "@id": "pagefront:facility"
        },
        "facilityCountry": {
          "@id": "pagefront:facilityCountry"
        }
      }
    },
    "market": {
      "@id": "pagefront:market"
    },
    "pagefront:market": {
      "@id": "pagefront:market"
    },
    "materialComposition": {
      "@id": "pagefront:materialComposition",
      "@container": "@list",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "pagefront:materialComposition": {
      "@id": "pagefront:materialComposition",
      "@container": "@list",
      "@context": {
        "percentage": {
          "@id": "pagefront:percentage"
        },
        "purity": {
          "@id": "pagefront:purity"
        },
        "purityPercentage": {
          "@id": "pagefront:purityPercentage"
        },
        "provenance": {
          "@id": "pagefront:provenance"
        },
        "weightGrams": {
          "@id": "pagefront:weightGrams"
        }
      }
    },
    "packQuantity": {
      "@id": "pagefront:packQuantity"
    },
    "pagefront:packQuantity": {
      "@id": "pagefront:packQuantity"
    },
    "presentationValue": {
      "@id": "pagefront:presentationValue"
    },
    "pagefront:presentationValue": {
      "@id": "pagefront:presentationValue"
    },
    "pricingFeed": {
      "@id": "pagefront:pricingFeed",
      "@type": "@id"
    },
    "pagefront:pricingFeed": {
      "@id": "pagefront:pricingFeed",
      "@type": "@id"
    },
    "productHighlights": {
      "@id": "pagefront:productHighlights",
      "@container": "@list"
    },
    "pagefront:productHighlights": {
      "@id": "pagefront:productHighlights",
      "@container": "@list"
    },
    "promotions": {
      "@id": "pagefront:promotions",
      "@container": "@list",
      "@context": {
        "scope": {
          "@id": "pagefront:scope"
        },
        "code": {
          "@id": "pagefront:code"
        },
        "discountPercentage": {
          "@id": "pagefront:discountPercentage"
        },
        "discountAmount": {
          "@id": "pagefront:discountAmount"
        },
        "discountCurrency": {
          "@id": "pagefront:discountCurrency"
        },
        "occasion": {
          "@id": "pagefront:occasion"
        },
        "validUntil": {
          "@id": "pagefront:validUntil"
        }
      }
    },
    "pagefront:promotions": {
      "@id": "pagefront:promotions",
      "@container": "@list",
      "@context": {
        "scope": {
          "@id": "pagefront:scope"
        },
        "code": {
          "@id": "pagefront:code"
        },
        "discountPercentage": {
          "@id": "pagefront:discountPercentage"
        },
        "discountAmount": {
          "@id": "pagefront:discountAmount"
        },
        "discountCurrency": {
          "@id": "pagefront:discountCurrency"
        },
        "occasion": {
          "@id": "pagefront:occasion"
        },
        "validUntil": {
          "@id": "pagefront:validUntil"
        }
      }
    },
    "purchaseVerification": {
      "@id": "pagefront:purchaseVerification"
    },
    "pagefront:purchaseVerification": {
      "@id": "pagefront:purchaseVerification"
    },
    "relatedProduct": {
      "@id": "pagefront:relatedProduct",
      "@container": "@list",
      "@context": {
        "relationship": {
          "@id": "pagefront:relationship"
        }
      }
    },
    "pagefront:relatedProduct": {
      "@id": "pagefront:relatedProduct",
      "@container": "@list",
      "@context": {
        "relationship": {
          "@id": "pagefront:relationship"
        }
      }
    },
    "reseller": {
      "@id": "pagefront:reseller",
      "@container": "@list"
    },
    "pagefront:reseller": {
      "@id": "pagefront:reseller",
      "@container": "@list"
    },
    "reviewIncentive": {
      "@id": "pagefront:reviewIncentive"
    },
    "pagefront:reviewIncentive": {
      "@id": "pagefront:reviewIncentive"
    },
    "reviewPolicy": {
      "@id": "pagefront:reviewPolicy",
      "@context": {
        "collection": {
          "@id": "pagefront:collection"
        },
        "solicitation": {
          "@id": "pagefront:solicitation"
        }
      }
    },
    "pagefront:reviewPolicy": {
      "@id": "pagefront:reviewPolicy",
      "@context": {
        "collection": {
          "@id": "pagefront:collection"
        },
        "solicitation": {
          "@id": "pagefront:solicitation"
        }
      }
    },
    "reviewSource": {
      "@id": "pagefront:reviewSource",
      "@context": {
        "kind": {
          "@id": "pagefront:kind"
        }
      }
    },
    "pagefront:reviewSource": {
      "@id": "pagefront:reviewSource",
      "@context": {
        "kind": {
          "@id": "pagefront:kind"
        }
      }
    },
    "reviewSubject": {
      "@id": "pagefront:reviewSubject"
    },
    "pagefront:reviewSubject": {
      "@id": "pagefront:reviewSubject"
    },
    "safetyNotice": {
      "@id": "pagefront:safetyNotice",
      "@container": "@list",
      "@context": {
        "noticeType": {
          "@id": "pagefront:noticeType"
        },
        "hazard": {
          "@id": "pagefront:hazard"
        },
        "remedy": {
          "@id": "pagefront:remedy"
        },
        "reference": {
          "@id": "pagefront:reference"
        }
      }
    },
    "pagefront:safetyNotice": {
      "@id": "pagefront:safetyNotice",
      "@container": "@list",
      "@context": {
        "noticeType": {
          "@id": "pagefront:noticeType"
        },
        "hazard": {
          "@id": "pagefront:hazard"
        },
        "remedy": {
          "@id": "pagefront:remedy"
        },
        "reference": {
          "@id": "pagefront:reference"
        }
      }
    },
    "safetyWarning": {
      "@id": "pagefront:safetyWarning",
      "@container": "@list",
      "@context": {
        "pictogram": {
          "@id": "pagefront:pictogram"
        },
        "hazardCategory": {
          "@id": "pagefront:hazardCategory"
        }
      }
    },
    "pagefront:safetyWarning": {
      "@id": "pagefront:safetyWarning",
      "@container": "@list",
      "@context": {
        "pictogram": {
          "@id": "pagefront:pictogram"
        },
        "hazardCategory": {
          "@id": "pagefront:hazardCategory"
        }
      }
    },
    "sheetUrl": {
      "@id": "pagefront:sheetUrl",
      "@type": "@id"
    },
    "pagefront:sheetUrl": {
      "@id": "pagefront:sheetUrl",
      "@type": "@id"
    },
    "sizeChart": {
      "@id": "pagefront:sizeChart",
      "@context": {
        "sizes": {
          "@id": "pagefront:sizes",
          "@container": "@list"
        },
        "measurements": {
          "@id": "pagefront:measurements",
          "@container": "@list",
          "@context": {
            "values": {
              "@id": "pagefront:values",
              "@type": "@json"
            }
          }
        },
        "modelReferences": {
          "@id": "pagefront:modelReferences",
          "@container": "@list",
          "@context": {
            "heightCm": {
              "@id": "pagefront:heightCm"
            },
            "wearsSize": {
              "@id": "pagefront:wearsSize"
            }
          }
        }
      }
    },
    "pagefront:sizeChart": {
      "@id": "pagefront:sizeChart",
      "@context": {
        "sizes": {
          "@id": "pagefront:sizes",
          "@container": "@list"
        },
        "measurements": {
          "@id": "pagefront:measurements",
          "@container": "@list",
          "@context": {
            "values": {
              "@id": "pagefront:values",
              "@type": "@json"
            }
          }
        },
        "modelReferences": {
          "@id": "pagefront:modelReferences",
          "@container": "@list",
          "@context": {
            "heightCm": {
              "@id": "pagefront:heightCm"
            },
            "wearsSize": {
              "@id": "pagefront:wearsSize"
            }
          }
        }
      }
    },
    "sizeRecommendation": {
      "@id": "pagefront:sizeRecommendation",
      "@context": {
        "fitProfile": {
          "@id": "pagefront:fitProfile"
        },
        "sizeAdjustment": {
          "@id": "pagefront:sizeAdjustment",
          "@context": {
            "direction": {
              "@id": "pagefront:direction"
            },
            "magnitude": {
              "@id": "pagefront:magnitude"
            }
          }
        },
        "appliesTo": {
          "@id": "pagefront:appliesTo"
        }
      }
    },
    "pagefront:sizeRecommendation": {
      "@id": "pagefront:sizeRecommendation",
      "@context": {
        "fitProfile": {
          "@id": "pagefront:fitProfile"
        },
        "sizeAdjustment": {
          "@id": "pagefront:sizeAdjustment",
          "@context": {
            "direction": {
              "@id": "pagefront:direction"
            },
            "magnitude": {
              "@id": "pagefront:magnitude"
            }
          }
        },
        "appliesTo": {
          "@id": "pagefront:appliesTo"
        }
      }
    },
    "socialAccount": {
      "@id": "pagefront:socialAccount",
      "@container": "@list",
      "@context": {
        "platform": {
          "@id": "pagefront:platform"
        },
        "handle": {
          "@id": "pagefront:handle"
        }
      }
    },
    "pagefront:socialAccount": {
      "@id": "pagefront:socialAccount",
      "@container": "@list",
      "@context": {
        "platform": {
          "@id": "pagefront:platform"
        },
        "handle": {
          "@id": "pagefront:handle"
        }
      }
    },
    "suitability": {
      "@id": "pagefront:suitability",
      "@context": {
        "experienceLevel": {
          "@id": "pagefront:experienceLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "engagementLevel": {
          "@id": "pagefront:engagementLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "intendedUse": {
          "@id": "pagefront:intendedUse",
          "@container": "@set"
        },
        "benefit": {
          "@id": "pagefront:benefit",
          "@container": "@set"
        }
      }
    },
    "pagefront:suitability": {
      "@id": "pagefront:suitability",
      "@context": {
        "experienceLevel": {
          "@id": "pagefront:experienceLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "engagementLevel": {
          "@id": "pagefront:engagementLevel",
          "@container": "@set",
          "@type": "@vocab",
          "@context": {
            "@vocab": "https://themachineweb.org/pagefront/vocabulary/"
          }
        },
        "intendedUse": {
          "@id": "pagefront:intendedUse",
          "@container": "@set"
        },
        "benefit": {
          "@id": "pagefront:benefit",
          "@container": "@set"
        }
      }
    }
  }
}
```

## Versioning and stability

The versioning scheme, the release table and the release notes are in [`releases.md`](releases.md). In short:

- **Sheet specs.** Each sheet spec (product, organization, and future ones) has its own semver and evolves independently. Before 1.0, a breaking or an additive change bumps the minor and a fix or clarification bumps the patch.
- **Releases.** A commerce release is a named, versioned bundle of member versions: each sheet spec and this vocabulary. Its bump follows its members: major if any member bumps major, else minor if any member bumps minor, else patch. A new sheet type joining is a minor. 1.0.0 is a release like any other.
- **This vocabulary.** It has no independent version and carries the release version: this is vocabulary 0.8.0, the vocabulary of commerce release 0.8.0.
- **On the wire.** A sheet's envelope carries `release`, and its `$schema` names the sheet-spec version that release bundles for the sheet's type. Sheets carrying `format_version` belong to the legacy draft line (format versions 0.9 and earlier), which stays valid against the legacy schemas.
- **Rule catalogue and linter.** Each has its own semver, independent of the release and of the sheet specs.

**Annotations.** The "added in v0.7", "added in v0.9" and similar annotations throughout this document name legacy format versions, the scheme in use before 2026-10-01. They are kept as history. New annotations name the release: "added in release 0.3.0".

**Breaking changes.** A change that would make a conforming sheet non-conforming follows semver: it ships in a new minor of its sheet spec before 1.0.0 and in a new major from 1.0.0, and the release bumps with it. The breaking changes each sheet spec plans are listed in that spec under "Planned breaking changes."

### Stability from release 1.0.0

Pagefront commits to predictable change in place of a frozen vocabulary. From release 1.0.0:

- An existing term never changes meaning. A changed meaning takes a new term.
- A term, value or rule to be removed is first deprecated. A deprecated term is marked as such, remains valid and resolvable for at least twelve months, and its removal is announced in the changelog before it happens.
- Sheets conforming at the start of a deprecation window remain conforming until it ends.

Before release 1.0.0, terms may still change. Every change is recorded in the changelog and versioned by semver as above. Consumers should pin to the release their tooling reads and treat unknown future releases as opaque.

### Term history

This is vocabulary 0.8.0. The versions named in this section are legacy format versions. `pagefront:Document` and `pagefront:RelatedProduct` were added in v0.7. `pagefront:FeatureGroup`, `pagefront:LegalEntity`, `pagefront:SafetyWarning`, `pagefront:SafetyNotice`, `pagefront:featureGroup`, `pagefront:feature`, `pagefront:presentationValue`, `pagefront:productHighlights`, `pagefront:legalEntity`, `pagefront:safetyWarning`, and `pagefront:safetyNotice` were added in v0.8. `pagefront:commerceRole`, `pagefront:fulfillmentTerms`, `pagefront:SocialAccount`, `pagefront:socialAccount`, `pagefront:AuthorizedResellers`, `pagefront:authorizedResellers`, (2026-09-24) `pagefront:manufacturerWarranty`, (2026-09-30) `pagefront:sheetUrl`, and (2026-10-01) `pagefront:ConfiguratorPricing` and `pagefront:configuratorPricing` were added in v0.9. No term is added in release 0.3.0 or in release 0.4.0. `pagefront:collectionKind` was added in release 0.5.0. `pagefront:checkoutHosts`, and with the Commerce Review Sheet `pagefront:ReviewPolicy`, `pagefront:ReviewSource`, `pagefront:ReviewAspect`, `pagefront:reviewPolicy`, `pagefront:reviewSubject`, `pagefront:reviewSource`, `pagefront:purchaseVerification`, `pagefront:reviewIncentive`, `pagefront:aspect` and `pagefront:aspectSource`, are added in release 0.6.0. From release 1.0.0 the stability policy above applies to every term.

Note: v0.5 made envelope/structural changes (the `sheet_url` rename, internationalization model, and URL convention) without adding new vocabulary terms, which is why the vocabulary jumped from 0.4 to 0.6. v0.7 adds two new types (`pagefront:Document`, `pagefront:RelatedProduct`) and adopts Schema.org-native vocabulary for product Q&A without minting a parallel `pagefront:` term. v0.8 adds four new types (`pagefront:FeatureGroup`, `pagefront:LegalEntity`, `pagefront:SafetyWarning`, `pagefront:SafetyNotice`) and five new data-block properties (`pagefront:featureGroup`, `pagefront:productHighlights`, `pagefront:legalEntity`, `pagefront:safetyWarning`, `pagefront:safetyNotice`), and adopts Schema.org-native vocabulary for machine-readable categories (`CategoryCode`) and multiple GTINs without minting parallel terms. v0.9 adds four new properties: `pagefront:commerceRole`, the role discriminator on the Commerce Organization Sheet, with its closed Commerce roles enum; `pagefront:fulfillmentTerms`, the org-level attachment point for store-wide shipping defaults carried as Schema.org-native `OfferShippingDetails`; `pagefront:socialAccount`, the typed home for official social accounts, with the `pagefront:SocialAccount` type, landed together with the tightening of `sameAs` on that sheet to identity authority records only; and `pagefront:authorizedResellers`, the brand's authorization claim over its distribution, with the `pagefront:AuthorizedResellers` type, added 2026-08-31 within the 0.9 draft. v0.9 also adds one certification scope value (`organization`), adopts Schema.org-native vocabulary for company registration identity (a ladder of machine keys, `leiCode` when the entity has an LEI, else `iso6523Code` where the register has an ICD, plus an `identifier` `PropertyValue` for the display form) without minting a term, and relaxes the `pagefront:LegalEntity` `organization.name` requirement in the JSON Schema so reference stubs (`@type` + `@id`) validate. All of this is additive: no term is renamed or removed, and existing v0.8 sheets stay valid. The 2026-10-01 revision is the exception: it removes the price properties of `pagefront:Configurator` and of its options, and a sheet that carried them needs re-emission.

## Changelog

The changelog, with its Unreleased entries, is [`vocabulary-changelog.md`](vocabulary-changelog.md).
