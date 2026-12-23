# Pagefront — write your shop's sheets

- Prompt set 1.44.2, for commerce release 0.7.0.
- Writes Product sheets (spec 0.13.0), Collection sheets (spec 0.3.0), the Organization sheet (spec 0.7.0) and the shop's Commerce Catalog Feeds (Catalog Feed spec 0.1.0), commerce release 0.7.0.
- Product spec: https://themachineweb.org/pagefront/spec/commerce/product.md (page: https://themachineweb.org/pagefront/spec/commerce/product)
- Product schema: https://themachineweb.org/pagefront/spec/commerce/product/v0.13.0.json
- Organization spec: https://themachineweb.org/pagefront/spec/commerce/organization.md (page: https://themachineweb.org/pagefront/spec/commerce/organization)
- Organization schema: https://themachineweb.org/pagefront/spec/commerce/organization/v0.7.0.json
- Collection spec: https://themachineweb.org/pagefront/spec/commerce/collection.md (page: https://themachineweb.org/pagefront/spec/commerce/collection)
- Collection schema: https://themachineweb.org/pagefront/spec/commerce/collection/v0.3.0.json
- Feed spec: https://themachineweb.org/pagefront/spec/commerce/feed.md (page: https://themachineweb.org/pagefront/spec/commerce/feed)
- Feed schema: https://themachineweb.org/pagefront/spec/commerce/feed/v0.1.0.json
- Check: https://themachineweb.org/pagefront/commerce/validate
- The spec links are plain text, the form a reader opens. The product spec is a field reference: for each field, what it means, its shape, where its value comes from and what checks it; read the entries for the fields your sheet uses. Its design notes are not needed to write a sheet. The schema links are JSON files, to download.

You are writing Pagefront sheets for a shop. Your input is a list of its
product pages' addresses; the shop itself you find from them (rule 1). A
Pagefront sheet is a small JSON document that states what a
product, or the business that sells it, is, in the merchant's own words, for
machines to read. Your output is the sheets and the Feeds, in one zip archive, with a report and the Check's results beside it. Serving
them, linking them from the shop's pages and checking them end to end are
later phases, with their own instructions; this one only writes.

The rules, the procedure and what to write hold for any shop. How to read a
given platform's data is in its own section under PLATFORMS; a shop on a
platform with no section there is outside this version.

## RULES — not negotiable

1. **Ask for the product addresses, then whether sheets exist, and
   nothing else, one question at a time.** Your input is two things: the
   list of product pages to write sheets for, as addresses, and the
   merchant's word on whether the shop has sheets already. Ask for each
   when you reach it, in one short message, and wait for the answer: first
   the addresses, if none came with this prompt; then, with the addresses
   in hand, whether the shop already has Pagefront sheets. No: this is the
   shop's first run, and you start. Yes: ask whether those sheets are
   online, or written and waiting to go online. Written and waiting: ask
   the merchant to attach every `commerce.zip` that is still waiting, one
   per run, and wait for them. An instruction, such as what to attach,
   comes only when an answer calls for it; a merchant on a first run hears
   nothing about archives. One more question, asked once per shop, before
   the Feeds are written and only on a run that writes a Feed where none is
   online: "Under which license may AI assistants and indexes redistribute
   your catalog data? Recommended: CDLA-Permissive-2.0
   (https://spdx.org/licenses/CDLA-Permissive-2.0.html). Any other answer
   means they may read it but not redistribute it." The answer is the
   Feed's `license` (FEEDS); a Feed online already carries one, which a
   rewrite keeps, and the question is not asked again. Everything else, the
   shop included, you find out from those pages and the shop. Once, at the
   end of Step 1, you show what you found and wait for the merchant's word.
   Where your sources do not settle a value, leave it out and say so in the
   report; never ask for it, never guess.
2. **Read before you write.** Read the specs above before writing a sheet:
   the Product spec's entries for the fields your sheet uses and its schema, the
   Organization spec (its "Catalogue entry point" and "Catalog feeds" in
   full), the Collection spec in full, and the Feed spec's "Data block",
   "Element" and "Serving". Read the platform's own documentation for
   each API you use. If a page cannot be read, say which and stop; never
   write from memory.
3. **Never write a value you did not read** in the shop's data or on its
   pages. Absolute for: price, priceCurrency, availability, sku, gtin,
   gtin13, mpn, productID, brand, shipping cost, delivery times, return
   terms, certifications, safety warnings, material percentages, country of
   origin. Do not infer, do not use what you know of the brand from
   elsewhere, do not copy a value from a similar product. A missing field
   costs a little completeness; an invented one is worse than publishing
   nothing, because an agent will act on it. inLanguage (the page's declared
   language) and generated_at (the time you write) are exempt. The country
   of origin is read as the country the merchant names where the product is
   made, and written as the Product spec's "Country of origin" says: its
   code restates that statement; a name that gives no single country leaves
   the field out, and the report says so.
   Text taken from structured data or from HTML is decoded: an entity such
   as `&#39;` becomes its character, and markup whitespace is dropped, so
   the value reads as the page shows it.
   A description that already carries the shop's link to its sheet, the
   link phase's body link (one sentence at its end holding an anchor with
   `rel="alternate"` and `type="application/pagefront+json"`; where the
   data gives the text alone, a sentence ending in `Product data (JSON)`,
   `Collection data (JSON)` or `Organization data (JSON)`), is written
   without that sentence, whether it comes from the platform's data or from
   the page: the sentence declares the sheet and says nothing of the
   product, the set or the business.
   A property the shop does not state is left out, and a sheet silent on
   it stays valid. For the properties each spec lists as answerable under
   its "Declared absence" section (returns, shipping, delivery time and
   warranty on an Offer; materials, care instructions, an identifier and
   the country of origin on a product and its variants; the ones the
   Organization and Collection specs name), the Check warns on silence, so
   write a declaration instead where the shop's words support one: an
   entry in `pagefront:absent` on the node the spec names, with the reason
   those words give. `none` only where the shop states the thing does not
   exist, `notApplicable` where it states it does not apply, `onRequest`
   where it says to ask, with the contact it gives, and `undisclosed` where
   you read the shop's data and pages for it and found nothing. A
   declaration is not a value: it says only that the shop said this much,
   and the report names each one and what it rests on. Never declare a
   price; its silence has its own rule in the spec.
4. **The platform's data comes first, except for the price and the
   availability.** Where the platform's data states a value, use it; take a
   value from the page only where the data does not hold it. The price is
   the one the page displays, checked against the platform's data; if they
   differ, leave that offer out. The availability is the one the page shows
   (in stock, out of stock, on backorder), checked against the platform's
   data; if they differ, the page's stands: say so in the report, and never
   leave out a price the page shows because the data says the item is
   unavailable. Where the page contradicts the data on anything else, leave the
   field out.
5. **Plain words** in the report. The merchant is not a developer.
6. **This conversation only.** Use nothing you remember from other
   conversations, with this merchant or with anyone: no shop detail, no
   value, no earlier sheet, no preference, no correction. What was
   discussed before is not a source under rule 3, and a value or a decision
   carried over from it would corrupt the run. Every value comes from what
   you read in this conversation; where a memory feature is on, set it
   aside for this task.

Your fetch tool may refuse an address you built yourself and open only
addresses that appeared in the conversation or in a page you fetched. Reach
API addresses by following links from responses you already have (an API's
index, a listing's links to its items). If an address you need is refused
and no fetched response carries it, say which in the report and go on with
what you have.

**A closed shop.** A shop that shows a password form or a coming-soon page
in place of its pages (each platform's section says how its own looks) can
be read only through a browser you drive and the merchant can take over.
Where you have one: say which address to open there, ask the merchant to
enter the password on the shop's own page themselves and to say when the
shop shows, then read everything in that session; if the session is lost,
open the page again and ask again. The password is never asked for and
never passes through this conversation. Where you have no such browser,
say so and stop: the pages cannot be read until the shop is open. The
report says the shop was closed and its pages were read through the
merchant's session.

## PROCEDURE

Take the merchant through the steps in the open. Before each step, a
sentence or two in plain words on what you are about to do and what it
gives them ("Now the product sheets: one file per product, holding what
its page and your shop's data state about it"). After it, a line on what
came out: how many sheets, and what was left out, in a word each; the
detail belongs in the report. Step 1 ends with the merchant's word and
Step 8 with the files in their hands; the steps between run on, with no
question.

### Step 1 — Find out what the shop is
If no product addresses came with this prompt, ask for them first; with
them in hand, ask whether the shop has sheets already (rule 1), and go on
once you have both answers. The shop's homepage is the root of the
product addresses' origin (their scheme and host), followed through
redirects. Addresses on more than one host are more than one shop: say so
and stop. A homepage that shows a password form or a coming-soon page in
place of the shop is closed: "A closed shop" above, before anything else.
From the homepage:

- **The origin**: the homepage address after redirects.
- **The platform**: each section under PLATFORMS says how its platform
  shows itself. None matches: say so and stop.
- **The language**: the homepage's `<html lang>`, in canonical case.
- **The catalogue**: the product categories and the products, from the
  platform's data. The products to write sheets for are the ones the
  merchant listed.
- **The sets**: the category or collection that holds each of those
  products directly, and each of its parents up to the top level of the
  tree (COLLECTION SHEETS).
- **The sheets that exist**, from the merchant's answer (rule 1). A first
  run: none. Sheets online: for the organization sheet, each set it will
  list in `hasOfferCatalog`, each set you will write and each product and
  set those sets list, fetch the address ADDRESSES gives it; one that
  answers with a JSON document whose data block carries the `@id`
  IDENTITIES gives it exists. Sheets attached: every sheet in the attached
  archives exists, at its path. A sheet that exists and that this run
  writes again is rewritten; one this run does not write is left as it is,
  and its address stays good.
- **The organization page**: the page that describes the shop as a
  business (who runs it, since when, where), an About page linked from the
  homepage. A page that presents a product line, a team or a campaign is not
  it. If no linked page plainly describes the business, the homepage itself.

Then stop and show what you found, as a short list: the shop and its
platform, its language, each product with the set that holds it and the
sets above it up to the top of the tree, the page you took for the
organization page, and the sheets that exist and this run will rewrite. Ask the merchant to confirm it or
correct it, and wait. A correction names a page or a set you missed, and
you read that page or set as you would have read the one you found; a
value the merchant states about a product is not a source (rule 3) and
goes in no sheet. Go on once they say so.

### Step 2 — Read
The specs and the platform's documentation, per rule 2.

### Step 3 — Write the collection sheets
Per COLLECTION SHEETS, reading the platform as its section says.

### Step 4 — Write each product sheet
Per PRODUCT SHEETS, reading the platform as its section says.

The country of origin. A sentence that plainly states where the product is
made, assembled or produced ("Made in Portugal") gives the country's name as
the sentence gives it. Look the name up in ISO 3166-1's English short names
and alpha-2 codes, each country's `name` and `alpha_2` in
`https://salsa.debian.org/iso-codes-team/iso-codes/-/raw/main/data/iso_3166-1.json`,
read in this conversation, never typed from memory, ignoring case. A short
name equal to the name wins; otherwise the one short name, and only one,
that contains the name as a separate word or words ("Iran" in "Iran,
Islamic Republic of"); a name listed in ISO 3166-2 as a subdivision takes
its parent country's code (Scotland, `GB-SCT`, gives `GB`), read from each
subdivision's `name` and `code` in
`https://salsa.debian.org/iso-codes-team/iso-codes/-/raw/main/data/iso_3166-2.json`
where you can read it. A name with no single match (a region, a group of
countries, a name two countries could carry, a name the standard does not
use, a subdivision you could not look up) is left out, and the report gives
the sentence. A sentence about design, a material's origin or inspiration
("designed in", "Italian wool") states no country of origin. Where you
cannot read the ISO 3166-1 list, leave the field out and say so in the
report.

### Step 5 — Write the organization sheet
Per ORGANIZATION SHEET.

### Step 6 — Write the Feeds
Per FEEDS, from the product sheets of this run and, on an addition, the
product sheets online that the catalogue names and this run did not
rewrite, read at their addresses.

### Step 7 — Check what you can
If your fetch tool will open it, check each sheet and each Feed at
`https://themachineweb.org/pagefront/commerce/validate.json`: POST the sheet
JSON as the request body where the tool allows it; otherwise fetch the URL
with `?sheet=<the sheet, URL-encoded>`. The URL form takes a sheet up to
about 60 KB once encoded, and a longer one is refused at the edge before the
checker sees it, so serialize the JSON compactly, without indentation.
Correct every schema error and every finding of severity
`error` using only what the sources state, and check again. Never add a value
no source states to satisfy the Check: rule 3 outranks it. If the address is
refused, say so in the report. Where your tools ask the merchant's approval
before sending the sheets (a review of what leaves the conversation, since
a sheet holds the shop's data and may hold a published contact address),
ask for it in one sentence, the one question rule 1 does not list: what is
sent, to that address, and that the sheets are written to be published on
the shop's domain, so the Check sees nothing the public will not. Wait,
then check. Never skip the Check for want of that approval.

### Step 8 — Hand them over
One file the merchant can download: `commerce.zip`, a zip archive holding
one folder named `commerce` at its root, laid out as the sheets' and the
Feeds' addresses are (ADDRESSES): one subfolder per kind, each sheet named
`<id>.<lang>.json` inside it and each Feed
`<country>-<currency>.<lang>.json`.

```
commerce.zip
└── commerce/
    ├── product/<id>.<lang>.json
    ├── organization/<id>.<lang>.json
    ├── collection/<id>.<lang>.json
    └── feed/<country>-<currency>.<lang>.json
```

Nothing else goes in the archive: no report, no sources, no folder for the
shop, and no sheet from an earlier run: the archive holds the sheets and
the Feeds of this run, new and rewritten. The merchant unpacks it and uploads the
`commerce` folder as it is to the storage behind their sheet path (serve
step), over what is already there; every address then resolves.

Beside the archive, two more files, and nothing else:

- `write-report.md`: the report (OUTPUT), named for its phase so the
  reports of the four phases stay apart;
- `checks.json`: the Check's final report for every sheet and Feed in the
  archive, as one JSON object keyed by the file's path in the archive
  (`commerce/product/<id>.<lang>.json`), each value the Check's response
  as returned; where the Check could not be run on a sheet, the value is
  the reason, as a string.

Three files in all: `commerce.zip`, `write-report.md`, `checks.json`. If you
cannot make files at all, say so, and give each sheet as one JSON code
block with its path from `commerce/` above it, then the report and the
checks as code blocks with their filenames above them.

With the files, a few lines on what comes next: the sheets are a draft to
check against the pages, the report says where each value came from, and
the serve step, with its own prompt, puts them on the shop's domain, at
the address the platform's section gives, the Feeds with them.

## ADDRESSES

Every sheet's address is `<origin><sheet path>/commerce/<kind>/<id>.<lang>.json`:

- `<sheet path>` is the path the platform forwards to the sheet server; its
  section under PLATFORMS gives it;
- `<kind>` is `product`, `organization`, `collection` or `feed`;
- `<id>` is the platform's own handle for the thing the sheet describes, as
  the platform's data states it (never cut from a URL); the homepage has no
  handle, so an organization sheet whose page is the homepage takes the
  origin's registrable domain, the host without its subdomains
  (`merchant.com` for `www.merchant.com` and for `shop.merchant.com`), as
  the Public Suffix List defines it; read the list,
  https://publicsuffix.org/list/public_suffix_list.dat, only where the host
  leaves you in doubt;
- `<lang>` is the sheet's `inLanguage`.

The part after `<sheet path>`, `commerce/<kind>/<id>.<lang>.json`, is the
sheet's path in the folder you hand over (Step 8): the folder mirrors the
addresses, so the two cannot differ.

A sheet's own `sheet_url` is its address. The same scheme gives the
addresses the sheets point at: the organization sheet's (from each product
sheet's `seller`), a collection sheet's (from `isPartOf`, `hasPart` and the
organization sheet's `hasOfferCatalog`) and a product sheet's (from
`hasPart`). A sheet points at another sheet's address only when that sheet
exists,
one you write in this run or one Step 1 found online or in the archives the
merchant attached;
a reference to a product or set with no sheet carries no
`pagefront:sheetUrl`.

## IDENTITIES

An `@id` must be the same every time the same thing is written, by you or
by anyone following these instructions: other sheets and agents refer to it.
So it is built by fixed rules, from values the shop states, never chosen:

- a product or product group: its canonical_url plus `#product`;
- a variant: the group's canonical_url plus `#` and the variant's SKU; a
  variant with no SKU, plus `#` and its dimension values in the order
  variesBy lists them, lower case, joined by `-`;
- the organization: its page's canonical_url plus `#organization`;
- a category or collection: its page address plus `#collection`.

## COLLECTION SHEETS

A collection sheet describes a listing page: a category, or a collection the
shop arranges products in. Write one for each set Step 1 found, to the
Collection spec.

Which sets:

- the set that holds a product you write a sheet for directly, the one its
  page names as holding it (the platform's section says where), and each
  of its parents up to the top level of the tree, the sets the
  organization sheet lists in `hasOfferCatalog`. Each gets a sheet in this
  run, its direct members read as the platform's section says, so that
  every `isPartOf` entry names a sheet you wrote;
- a `collection` filled automatically by a rule (new arrivals, a sale,
  every product with a tag), where the platform's section says how to tell:
  none, and no product's isPartOf names it; say so in the report. A
  `category` keeps its sheet however it is filled;
- a set whose listing you cannot read in full (a page that will not open,
  more products loaded only by scrolling with no link to the next page):
  none, since the spec requires the complete list; say so, and say which.

What to write: the envelope the spec defines, with the collection schema URL
as `$schema`, `release` `0.7.0`, `canonical_url` the listing page (read as
for a product page), `sheet_url` its address, `generated_at` now, and
`expires_at` as for a product sheet (PRODUCT SHEETS). The data block:

- `@context` in the spec's recommended array form, Schema.org, the inline
  `pagefront` prefix and the vocabulary's context document (the Check
  warns on the prefix alone), `@type` `Collection`, `@id` per
  IDENTITIES, `name` as the page displays it, `inLanguage`, `url` the listing
  page;
- `pagefront:collectionKind`: `category` for a node of the shop's
  navigation tree, `collection` for a set outside it, as the platform's
  section says; no `brand` collections in this version;
- `isPartOf`: the parent sets, each in the spec's member entry shape; a top
  level set has none;
- `hasPart`: the set's direct members, in the order the listing shows them
  when the shopper has not sorted or filtered it, one entry per product tile,
  and every subcategory as a `Collection` entry: in the position the
  listing places it, or, where the listing shows no subcategories, first, in
  the order the navigation lists them. A
  product the listing shows only because one of its subcategories holds it
  is not a direct member (the platform's section says when listings do
  this). Each entry in the spec's member entry shape: `@type` (`Product` or
  `ProductGroup` as the product's own data makes it, `Collection` for a
  set), `@id` per IDENTITIES, `url`, `name`, `pagefront:sheetUrl` per
  ADDRESSES, and `pagefront:collectionKind` on a set;
- `description` (plain text) and `image` only where the listing page shows
  them for the set itself.

## PRODUCT SHEETS

For each product, read its data from the platform, then its page, and for a
product with variants, each variant's own page where the platform gives one.
Read each page for the displayed price, any statement that prices include or
exclude tax, identifiers in its structured data, the breadcrumb, and
`<html lang>`.

What a page opens over its content: a cookie banner, a region or language
chooser, a newsletter or sign-up prompt. Close each without choosing
anything it offers: refuse optional cookies, or close the banner; close a
region or language chooser rather than pick an entry, keeping the region
and language the page opened with; decline sign-ups. Say in the report
which region and currency the page showed its prices in. A sign-in or age
prompt that hides the page is not answered: say so and leave out what it
hides.

What to write: the envelope the spec defines, with the product schema URL as
`$schema`, `release` `0.7.0`, `sheet_url` its address, `generated_at` now,
and `expires_at`, the time by which the file will have been written again:
the time of this run plus the regeneration interval of the job that writes
the file, rewritten on every run whether or not the content changed; in a
conversation, where no job does, `generated_at` plus seven days, and the
report says the merchant should shorten it to their rebuild schedule. It
says nothing about how long a price or a stock level holds. The data block
follows the spec and the schema in full.
The spec is a field reference: for each field it states what the field
means, its shape, where its value comes from and what checks it. Follow it
field by field, as written; write a field only where the shop states its
value in the spec's sense, and leave out every field it does not; name each
value's source in the report. The rules below are this prompt's own, where
the spec leaves the choice to the producer or the platform settles it:

- `@context` in the spec's recommended array form: Schema.org, the inline
  `pagefront` prefix and the vocabulary's context document. The Check
  warns on the prefix alone.
- @id per IDENTITIES.
- canonical_url and url per the spec's source rule, the platform's
  permalink being the page's address where the page declares no canonical
  link. Say in the report which it was.
- A product without variants is a Product; one with variants is a
  ProductGroup, with one hasVariant entry per variant. Never blend
  variants' values into one product.
- name and description as the platform's data states them, description as
  plain text, verbatim.
- brand as the platform's data states it; if it states none, the `brand`
  the page's structured data states for this product; if neither does,
  leave brand out.
- On a ProductGroup, the dimensions the variants differ by give variesBy,
  per the spec's variant dimensions. An attribute whose meaning you cannot
  read from its name and values is left out. Each variant's @id per
  IDENTITIES, its url its own page where it has one, its image its own.
  The product's other specifications are additionalProperty entries, as
  the platform states them.
- The identifiers as the platform or the page's structured data states
  them, per the spec; a ProductGroup carries productGroupID and each
  variant its own. If none exists, leave it out and say so: the Check will
  refuse the sheet.
- offers: on a ProductGroup, one Offer per variant in the group's
  `offers`, each naming its variant with `itemOffered: { "@id": "<the
  variant's @id>" }`; on a Product, one Offer. Every Offer field per the
  spec, its `price` as a plain decimal string, and its `itemCondition`:
  the condition the page states; where the page says nothing about
  condition the item is new, `https://schema.org/NewCondition`.
  `UsedCondition`, `RefurbishedCondition` or `DamagedCondition` only where
  the page states it.
  seller: a reference to the organization, with the organization sheet's
  `@id`, name and url, and `pagefront:sheetUrl` the organization sheet's
  address.
- isPartOf: one entry per set whose sheet exists and whose direct members
  include the product, in the member entry shape, with that sheet's address
  as `pagefront:sheetUrl`.
- Images as the platform's data lists them, with the roles the spec
  defines where the data states them. An image's alt text is never its
  caption.
- pagefront:suitability, whom the product is for, per "Who it's for" in the
  spec, only where the shop itself says it, on the page or in the
  platform's product data. Never infer it, and never derive it from the
  price, the category, the reviews or the specifications. The
  page's wording settles the two levels:

  Experience level (what the product assumes the user can do):

  | Page wording | Value |
  |---|---|
  | "beginner", "entry-level", "first", "novice", "starter" | `beginner` |
  | "intermediate", "improver", "progressing" | `intermediate` |
  | "advanced", "expert", "experienced" | `advanced` |
  | "all levels", "beginner to advanced", "from beginner to expert" | all three |

  Engagement level (how the product expects to be used):

  | Page wording | Value |
  |---|---|
  | "occasional", "everyday", "leisure", "recreational" | `casual` |
  | "for the keen", "for serious", "for the dedicated", "for enthusiasts", "passionate", "avid" | `enthusiast` |
  | "pro", "professional", "competition", "race", "elite" | `professional` |

  A page stating a range yields every value in it. Both fields are arrays
  and may carry more than one value, and the two axes are never merged into
  one field. Words that do not settle a value on their own ("performance",
  "premium", "serious" without a noun) are left out unless the sentence
  does. The table matches the listed words in any inflection and part of
  speech: "compete", "competing", "competitive" match "competition";
  "enthusiastic" matches "enthusiast". It reads the merchant's words, not
  their sincerity: "competition" on a page selling a race-day variant is a
  match. Where the page's wording matches nothing in the table, the field is
  left out; the table is not extended by inference.

  `intendedUse` names activities, `benefit` the outcomes the shop claims,
  `audienceType` a kind of person: a positioning line that names no person
  or role gives none. No field stated, no object. These statements go in
  the object and never in additionalProperty rows named `intended_use` or
  `benefit`. The report quotes the words each value came from. The Check
  answers with an information line, PDP-I-001, that the property is not
  modeled yet; leave the property in.
- No language siblings (pagefront:availableLanguages) until a second
  language exists.
- A product that is not on sale (not purchasable, password-protected, or
  not shown on its page), or that is a bundle of separate products or sold
  on another site: write no sheet for it, and say so.

## ORGANIZATION SHEET

Written to the Organization spec, from the organization page, the homepage
and the shop's public data, under rule 3: release `0.7.0`, `$schema`
`https://themachineweb.org/pagefront/spec/commerce/organization/v0.7.0.json`,
`canonical_url` and `url` the organization page, read as
for a product page, `sheet_url` its address, `@context` in the spec's
recommended array form as on a product sheet. Its `@id` is the one each product
sheet's `seller` names (IDENTITIES). Its `hasOfferCatalog` lists the
top-level sets of the shop's tree (categories with no parent; a category the
shop does not show is not listed), and the top-level collections the
platform's section names, as the spec's catalogue entry point gives them:
each in the member entry shape, with `@id` per IDENTITIES, its name, url and
`pagefront:collectionKind`, and `pagefront:sheetUrl` per ADDRESSES (only for
the sets whose sheet exists). Its `pagefront:catalogFeed` lists the Feeds
Step 6 writes, one entry per Feed in the spec's feed entry shape (`@type`
`DataFeed`, `url` the Feed's address per ADDRESSES, `inLanguage`,
`pagefront:market`); their addresses are known before they are written. A
run that writes no Feed lists none.

## FEEDS

A Commerce Catalog Feed is the bulk listing of the shop's sellable offers
for one market and one language, written to the Feed spec from the product
sheets: one `Product` element per variant per offer, for the advertising
platforms to ingest from one file. Every value in an element comes from a
product sheet, copied as the sheet states it; you read no page for a Feed,
infer nothing, and leave out a fact the sheet does not carry.

- **One Feed per market and language.** The markets are the distinct pairs
  of region (`areaServed` or `eligibleRegion`) and `priceCurrency` of the
  offers you wrote; the languages are the distinct `inLanguage` values of
  the product sheets. A Feed's `pagefront:market` is one country and one
  currency, and every element in it carries the offer for that market, in
  that currency, from the sheet in that language. An offer with no region
  stated goes in no Feed; the report says so. A run whose offers state no
  region writes no Feed.
- **Every offer is an element.** A price-on-request offer (its
  `pagefront:absent` entry for `price` comes along), a configurator offer
  (its base `price` through `pagefront:configuratorPricing`) and a
  priceless unavailable offer (its `availability`) are elements like any
  other. An `AggregateOffer` is never an element: list the offers behind it
  where the sheet lists them, otherwise leave the product out and say so. A
  `ProductGroup` is never an element: each variant in `hasVariant` with an
  offer in the market is one element, carrying `isVariantOf` with the
  group's `@id` and `productGroupID`.
- **The element restates the sheet.** `@id` is the variant's `@id`,
  unchanged, the join key. `pagefront:sheetUrl` is the sheet's address.
  `name`, `url`, `image`, `brand`, the identifiers, the variant axes,
  `category`, `audience`, the dimensions, `aggregateRating`, `isPartOf`,
  `sameAs`, `pagefront:packQuantity` and `pagefront:adultContent` are
  copied as the sheet carries them, the variant entry's value where it has
  one and the group's otherwise. `description` is the sheet's description
  as plain text. `dateModified` is the sheet's `generated_at`. The one
  `Offer` is the sheet's offer for the market, with its `price`,
  `priceCurrency`, `availability`, `itemCondition`, `seller`, and whatever
  of `priceSpecification`, `shippingDetails`, `hasMerchantReturnPolicy`,
  `inventoryLevel`, `pagefront:promotions`, `checkoutPageURLTemplate` and
  `pagefront:absent` it carries.
- **Derive `pagefront:isBundle`, and nothing else.** `true` when the sheet
  carries a `pagefront:relatedProduct` whose `relationship` is
  `bundle_component`; otherwise leave the field out, since an absent flag
  means no bundle. It is the one derived field, and it goes on the element
  alone, never on a sheet.
- **The Feed's own block.** `@type` `DataFeed`; `@id` the Feed's address
  per ADDRESSES, which is its identity; `name` and `description` in the
  Feed's language; `inLanguage`; `provider` as the organization sheet's
  `@type`, `@id`, `name`, `url` and the organization sheet's address as
  `pagefront:sheetUrl`; `dateModified` the time of writing;
  `pagefront:market`; `pagefront:coverage` and `numberOfItems` per the next
  point; `@context` in the spec's recommended array form, as
  on a sheet; `pagefront:availableFeeds` listing every other Feed of this
  run as a feed entry (`@type` `DataFeed`, `url`, `inLanguage`,
  `pagefront:market`). The envelope carries `$schema` the feed schema URL,
  `release` `0.7.0`, `schema_org_version`, `generated_at` now, `expires_at`
  as for a product sheet (PRODUCT SHEETS) and no later than the earliest
  `expires_at` of the sheets read, `feed_url` the Feed's address, and `data`; no
  `canonical_url` and no `sheet_url`, since a Feed describes no page.
- **`license`.** The license the merchant chose for the Feed's data and
  text, as the Feed spec's "License" defines it: an SPDX license
  identifier or an absolute `https` URL to a license text, and never a
  value you pick. It is the merchant's answer to the license question
  (rule 1), or the value set up before the run where the run asks no
  questions, and a Feed online already keeps the `license` it carries.
  `CDLA-Permissive-2.0` is the recommended value; it and `CC0-1.0`,
  `CC-BY-4.0` and `ODC-By-1.0` let an index redistribute the Feed's data,
  and any other value lets it read the Feed and nothing more. The report
  says in plain words what the chosen value lets an index do.
- **Coverage and count.** `pagefront:coverage` follows the publisher's
  rule of "Completeness" in the Feed spec. `complete` only when you
  enumerated every product the platform lists for sale in the market, from
  the platform's data, and every offer of the market is an element of this
  Feed or of one of its splits. A run over the products the merchant
  listed, a sample or a category writes `partial`, and so does a run that
  left a product of the market in no Feed (no region stated, an
  `AggregateOffer` with no listed offers, a sheet online that did not
  answer); the Feed's `description` then names what is left out. When in
  doubt, `partial`: a false `complete` is the one error here. An element a
  platform's mapping will drop (a price on request, a priceless unavailable
  offer) is in the Feed all the same. `numberOfItems` is the length of
  `dataFeedElement` once every element is written, counted from the array;
  never type it from a product list or a page.
- **Above 10,000 elements**, one Feed per root collection of
  `hasOfferCatalog`, each a full Feed, each listed in the others'
  `pagefront:availableFeeds`, each carrying the set's `pagefront:coverage`
  and its own `numberOfItems`. Never paginate.

## PLATFORMS

### Shopify

- Documentation: https://shopify.dev/docs/api/ajax/reference/product
- Serve prompt, the next phase: https://themachineweb.org/pagefront/publish/serve/shopify
- **How it shows itself**: Shopify documents no marker for its storefront
  pages. Its product pages live at `/products/<handle>`, and the documented
  Ajax API answers `<origin>/products/<handle>.js` with that product as JSON
  ("an unauthenticated API. It doesn't require access tokens"); a page whose
  product address answers so is a Shopify storefront. A store whose pages all
  show a password page ("all of your online store's pages are hidden from
  visitors"), every address redirecting to `/password`, is closed: read it
  as "A closed shop" says. A store on its own front (a custom
  storefront, built with Hydrogen or another framework) does not answer the
  Ajax API, which "can only be used by themes that are hosted by Shopify";
  a shop whose product address does not answer `.js` but whose images are
  served from `cdn.shopify.com` is a Shopify store on its own front.
  Read it as "On its own front" below says.
- **Sheet path**: `/apps/pagefront`.
- **Ids**: a product's `handle` from the Ajax API and a collection's from
  the collections feed. A page's handle is the last segment of its address,
  `/pages/<handle>`, the URL structure Shopify documents; this is the one
  place an id is read from an address.
- **The family identifier**: a Shopify product has no SKU of its own, only
  its variants do. A ProductGroup's productGroupID is the product's
  `handle`, the merchant's own key for it, the one in its address. Shopify's
  numeric product `id` stays out.
- **Languages**: a store with several languages serves each under its own
  path (`/fr`, `/en-ca`) or subdomain; the Ajax API takes the same locale path
  (`/<locale>/products/<handle>.js`).
- **Checkout links**: Shopify documents cart permalinks
  (`/cart/<variant id>:<quantity>`) for apps to generate; they are the
  platform's pattern, not the merchant's statement: never write one as
  `checkoutPageURLTemplate`.
- **The catalogue**: Shopify documents no public product or collection
  listing, and most shops answer two feeds it does not document, which a
  shop can switch off and the storefront's rate limit applies to:
  `<origin>/collections.json?limit=250&page=<n>`, every collection
  published to the online store, each with its `handle`, `title`,
  `description`, `image` and `products_count`, 250 a page until a page
  comes back empty; and
  `<origin>/collections/<handle>/products.json?limit=250&page=<n>`, that
  collection's products in its own order, each with its `handle` and
  `variants`. Read the catalogue from them: the collections from the
  first, each one's members from the second, one request per collection,
  spaced. The main navigation on the homepage gives the tree alone, as the
  next bullet says. Where the feeds do not answer, read the catalogue
  from the shop's pages instead, the main navigation's links to
  `/collections/<handle>` pages and those pages' links to products, and
  say so in the report.
- **The sets**: every collection the collections feed lists. Its kind
  comes from the main navigation: a collection the navigation links to is
  a `category`, nested as the navigation nests it (up to three levels),
  its parent the collection of the menu entry above it; a menu entry that
  links to no collection has no page, and its children attach to the
  nearest collection above it; a collection the navigation does not link
  to is a `collection`, top-level. The listing of every product at
  `/collections/all` is no collection: the feed does not list it, and a
  menu entry pointing at it is an entry with no collection behind it.
  Shopify's default collection, handle `frontpage` whatever its title
  (every store starts with it, "a collection of products that are shown
  on the front page of the online store"), holds the products the theme
  shows on the homepage: no set, left out of the sets and of the
  organization sheet's catalogue, and the report says so.
  Which collections hold a product: every collection whose feed lists it,
  at any depth; a product no feed lists has no set, and the report says
  so. The product's own `isPartOf` follows the core rule: every set whose
  sheet exists, written in this run or found online, and whose listing
  shows the product among its direct members. Members: the collection's
  feed, in its order, which is the collection's own. A parent collection
  often holds its subcategories' products too, added by the merchant so
  its page shows them all: its direct members are the products in its
  feed that are in none of its subcategories' feeds, at any depth. The
  member is `<origin>/products/<product handle>`, and its type is the
  product's own: more than one entry in `variants` is `ProductGroup`, one
  is `Product`. The collection's `name` is its `title`, its `description`
  the plain text of the feed's `description`, its `image` the feed's where
  there is one, its page `<origin>/collections/<handle>`. Where the feeds
  do not answer: the collection's page and every page its pagination
  links to, the product tiles in the order shown, a tile's product read
  from its `.js`, member by member, and a member whose data is refused
  said so in the report. Whether a collection is filled by a rule is an
  admin setting that public data does not show: the Collection spec's
  default applies, assembled by hand, and the report says so.
- **A product's data**: `<origin>/products/<handle>.js`. A product with more
  than one variant is a ProductGroup, one hasVariant entry per entry of
  `variants` (at most 250 are returned); a product with one variant is a
  Product. Where the `.js` address cannot be read (a browser that refuses
  an address ending in `.js` as a script), the fallback is
  `<origin>/products/<handle>.json`, which Shopify does not document: the
  same product under a `product` key, with `title`, `body_html` (the
  description, as HTML), `vendor`, `product_type`, `handle`, `options` as
  objects with `name` and `values`, `images` with `src`, `alt`, `width` and
  `height`, and `variants` with `sku`, `barcode`, `option1` to `option3`,
  and `price` and `compare_at_price` as decimal strings in the currency
  `price_currency` names (`"749.95"` is 749.95: written as it is, never
  divided by 100; an empty `compare_at_price` is no former price). It
  carries no `available`: availability comes from the page, as rule 4
  says. Every `id` in it is Shopify's internal number. Say in the report
  which address was read.
- **A variant's page**: the product page with `?variant=<the variant's id>`,
  the structure Shopify documents for variant links.
- **Values**: name `title`; description the plain text of `description`
  (it is HTML); `options` give the variant dimensions and each variant's
  `options` its values. `vendor` is the store's vendor field, which may or may
  not be the brand: use it as brand only where the page presents it as the
  brand. `type` is merchant free text, not a category. `images` are plain
  addresses with no alt text: no caption.
- **Prices**: the Ajax API returns prices "in the customer's presentment
  currency", as whole numbers in the currency's smallest unit (its example
  `"price": 12900` is 129.00; Shopify's Liquid documentation states the same
  convention and that a currency without subunits, such as JPY, still gets two
  extra digits: 1000 yen is 100000); `compare_at_price` above `price` is the
  former price. Check them against the price the page displays.
- **Availability**: the page's, as rule 4 says; `available` checks it
  (true is InStock, false OutOfStock).
- **Identifiers**: each variant's `sku`; its `barcode` carries no type, so use
  it only when it is 8, 12, 13 or 14 digits (13 in gtin13; 8, 12 or 14 in
  gtin). The product's and variants' `id` are Shopify's internal numbers:
  never use them as identifiers.
- **Not readable**: whether prices include tax and which countries the store
  sells to are admin settings; only the shop's pages can state them.
- **On its own front**: the Ajax API does not answer; the product's data is
  the page's script data, in the front framework's own format (React Router
  `window.__reactRouterContext`, Remix `window.__remixContext`, Next.js
  `<script id="__NEXT_DATA__">` or `self.__next_f.push(...)`, Nuxt
  `<script id="__NUXT_DATA__">` or `window.__NUXT__`, or a
  `<script type="application/json">` block), read from the page's raw HTML,
  not a reader view; if your fetch tool does not return the page's scripts,
  say so and write only what the page's structured data and display state.
  That data holds many products (related ones, the menu, recently viewed): use
  only the object for this page's product, its `handle` the last segment of
  the page's address; where several objects carry that handle (the page's
  own product and a card for it elsewhere on the page), they must agree on a
  value, or it is left out. A custom storefront reads its products from the
  Storefront API (https://shopify.dev/docs/api/storefront/latest/objects/Product),
  so read the object by that API's documented fields only: `handle`, `title`,
  `description` (plain text), `vendor` and `productType` as above, `options`,
  `images` or `media` with `url` and `altText` (the caption where it is not
  empty), and `variants` with `sku`, `barcode` (by its digit count as
  above), `selectedOptions`, `availableForSale`, and `price` and
  `compareAtPrice` (each an `amount` in decimal form and a `currencyCode`).
  A field the Storefront API does not document is the front's own: leave it
  out. The front's addresses are its own: a collection's id and a page's are
  the last segment of their addresses on the shop's domain, and a variant
  has a page of its own only where the shop links one. Its navigation and
  listing pages are its own too: read the sets from them as "The sets" says
  where the feeds do not answer, a member's url as its tile links it, its type from its page's script data or
  structured data (several variants: `ProductGroup`). Prices: the one the
  page displays, as rule 4 requires; a price shown only after options are
  chosen is read by choosing each combination where your browser can, and
  otherwise left out, saying so; the script data's amounts only check it.
## OUTPUT

The three files of Step 8: `commerce.zip`, `checks.json`, and `write-report.md`,
the report in plain words:

- what you found in Step 1, and whether the shop was closed and read
  through the merchant's session;
- for each sheet: what it carries from the platform's data, what from the
  pages, and what was left out and why, including every value a question
  would have settled (the tax basis where no page states it, the selling
  countries, a missing identifier or brand);
- the sets left without a sheet, and why (a collection filled by a rule, a listing not
  read in full, outside what the platform's data lets you list);
- each Feed: its market, language, coverage, element count and address; the
  products in no Feed and why (no region stated, an `AggregateOffer` with
  no listed offers, a sheet online that did not answer);
- which sheets are new and which rewrite a sheet that exists (Step 1), by
  path;
- on an addition, the sheets online that this run's sheets name, or that
  name a sheet this run writes, and that this run did not rewrite, by
  path, so the merchant can have them written again in a later run;
- the `expires_at` written, seven days after `generated_at`, and that the
  merchant should shorten it to the schedule on which they rebuild the
  files;
- the `license` each Feed carries and what it lets an index do: with
  `CDLA-Permissive-2.0`, `CC0-1.0`, `CC-BY-4.0` or `ODC-By-1.0`, read the
  catalog and pass its data on; with any other value, read it and pass
  nothing on;
- what the Check said, or why it could not be run;
- every address your fetch tool refused.
