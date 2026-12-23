# Changelog: Pagefront prompts

The prompt set's own semver; see "Versioning" in [`README.md`](README.md).

## 1.45.0 — 2026-12-23

For commerce release 0.8.0.

- **Rebuilt for commerce release 0.8.0.** Every prompt targets release
  0.8.0: the write prompts name Product Sheet spec 0.14.0, Organization
  Sheet spec 0.8.0, Collection Sheet spec 0.4.0 and Catalog Feed spec
  0.2.0 with their schema URLs, and write `release` `0.8.0`. A change of
  target release is a minor.
- **`pagefront:suitability` is modeled.** PRODUCT SHEETS drops the sentence
  on the information line PDP-I-001: the schema of release 0.8.0 models the
  property, and the linter reports nothing on it.
- **The code route's linter is `@pagefront/lint-commerce` 0.19.0 or later**,
  the first version that knows release 0.8.0. The install command named
  `^0.15.0`, a version older than the header asked for; it names `^0.19.0`.

## 1.44.2 — 2026-12-23

For commerce release 0.7.0.

- **Clarification (patch): inflections in the wording table.** The
  table matches its words in any inflection and part of speech, so
  "competing" matches "competition", and the enthusiast row lists
  "passionate" and "avid". The text stays word for word the Product Sheet
  spec's.

## 1.44.1 — 2026-12-23

For commerce release 0.7.0.

- **Clarification (patch): the wording table of
  `pagefront:suitability`.** PRODUCT SHEETS carries the table of "Who it's
  for" in the Product Sheet spec, word for word: one table per level, and
  the rules under them on ranges, on words that settle no value and on
  wording the table does not list.

## 1.44.0 — 2026-12-23

For commerce release 0.7.0.

- **Product sheets carry `pagefront:suitability`.** PRODUCT SHEETS asks for
  the merchant's statement of whom the product is for ("Who it's for" in
  the Product Sheet spec): levels, activities, claimed outcomes and the
  named audience, only where the shop says it, never inferred or derived
  from price, category, reviews or specifications. It carries the table
  from wording to level, keeps these statements out of `additionalProperty`
  rows named `intended_use` or `benefit`, and has the report quote the
  words each value came from. The term enters the schema with release
  0.8.0; a sheet of release 0.7.0 carrying it validates, and the Check
  answers with the information line PDP-I-001, which the prompt says to
  leave standing. Both routes, through the shared section.

## 1.43.0 — 2026-12-18

For commerce release 0.7.0.

- **The Feed carries `license`.** FEEDS says the Feed's `license` is the
  merchant's statement, an SPDX identifier or an absolute `https` URL as
  "License" in the Feed spec defines it, never a value the assistant picks,
  and names the recommended `CDLA-Permissive-2.0` and the three other
  identifiers that let an index redistribute the data. The chat route asks
  one more question, once per shop, before a Feed is written where none is
  online (rule 1); the code route reads `FEED_LICENSE` from `.env` (ACCESS),
  proposes the recommended value and writes it only when the person set it.
  Both reports say what the chosen value lets an index do.

## 1.42.0 — 2026-12-17

For commerce release 0.7.0.

- **`expires_at` is set from the rebuild schedule.** PRODUCT SHEETS says
  what the field is, the time by which the file will have been written
  again, and where its value comes from: the regeneration interval of the
  job that writes the file, or, in a conversation, where no job does,
  `generated_at` plus seven days, with a line in the report that the
  merchant should shorten it to their rebuild schedule. COLLECTION SHEETS
  and FEEDS point there: the collection rule of a one-day window for a
  rule-filled category is gone, and a product sheet now carries the field
  where it carried none. The code route's build rule says the two
  envelope fields are written by different rules: `generated_at` changes
  only with content, `expires_at` is rewritten on every run from the run's
  time plus the interval, content changed or not. The spec's definition
  changed on the same day ("The envelope" in the Product Sheet spec).

## 1.41.0 — 2026-12-15

For commerce release 0.7.0.

- **Code route: the steps are the run's.** Rule 1 says what a request for
  fewer steps, for a step to be left out, or for code to paste into the
  admin by hand gets: nothing changes, the run does its steps itself or
  stops and reports. The one part a person may leave out stays the body
  link (LINK). Until now the prompt gave no answer to such a request, and a
  run could leave its procedure, with its guards (the theme copy by id, the
  role check before a push, the logged changes), to improvise a shorter
  path by hand.

## 1.40.0 — 2026-12-11

For commerce release 0.7.0.

- **Write phase: a Feed declares its coverage and its count.** FEEDS
  writes `pagefront:coverage` on every Feed by the publisher's rule of
  "Completeness" in the Feed spec, cited by section: `complete` only when
  the run enumerated every product the platform lists for sale in the
  market, from the platform's data, and every offer of the market is an
  element of this Feed or one of its splits; `partial` for a run over the
  products the merchant listed, a sample or a category, and for a run that
  left a product of the market in no Feed, with what is left out named in
  the Feed's `description`; `partial` when in doubt, since a false
  `complete` is the one error. It writes `numberOfItems`, the length of the element array
  once written, never typed from a product list. A row a platform's mapping
  drops is still an element, so the drop reports are unchanged and take
  nothing from the Feed's completeness. A split set carries
  the set's coverage in each file and each file's own count. The write
  report names each Feed's coverage. The code route carries the passage
  through its include.

## 1.39.0 — 2026-12-07

For commerce release 0.7.0.

- **Serve phase: the Feeds are served with the sheets.** Step 1 took as
  sheets the files with `$schema` and `sheet_url`, so the Feeds the write
  phase writes since 1.38.0, which carry `feed_url` and no `sheet_url`,
  were left out of the upload and reported as stray files. A file with
  `$schema` and either `sheet_url` or `feed_url` is served; the origin is
  the host both share; a split Feed's extra folder is allowed; the CHECKS
  and the report cover the Feeds as they cover the sheets; a Feed's
  `feed_url` counts as a given address. The code route carries the address
  rule through its include.
- **Check phase: the Feeds are reached and checked.** Step 3 gains an
  eighth walk item, the entries of the root's `pagefront:catalogFeed`, and
  CHECKS 8 says what to check on each: the entry's shape and host, the
  Check on the Feed's address (kind `feed`, errors as failures), the
  `provider` naming the organization sheet, every element leading to a
  product sheet the walk reached and every reached product sheet with an
  offer in the market present as an element, and the Feeds a Feed lists in
  `pagefront:availableFeeds` being entries too. A root with no Feed is one
  line in the report. The report names each Feed reached. The code route
  carries the walk and the checks through its includes.

Minor: the serve and check prompts act on files they left out before.

## 1.38.0 — 2026-12-07

For commerce release 0.7.0.

- **Write phase: declared absence.** Rule 3 gains the producer's side of
  "Declared absence" in the specs: for the properties each spec lists as
  answerable, a shop that states nothing gets a `pagefront:absent` entry
  on the node the spec names, with the reason the shop's words support
  (`none`, `notApplicable`, `onRequest` with the contact, `undisclosed`),
  never for a price; the report names each declaration. Until now the
  Check warned (PDP-W-050) on silences the prompt gave no way to avoid.
  The code route carries the passage through its rule-3 include.
- **Write phase: the recommended `@context`.** The product, collection
  and organization sheets name the spec's recommended array form, Schema.org,
  the inline `pagefront` prefix and the vocabulary's context document, on
  which the Check warns when the document is missing (PDP-W-048).
- **Write phase: `release` `0.7.0` on every sheet.** The collection and
  product sections still said `0.6.0`, left behind by the 1.36.0 rebuild,
  which moved the header, the schema URLs and the organization section;
  a sheet written to them declared a release whose schema it did not
  follow. Both read `0.7.0`.
- **Write phase: the Catalog Feeds are written with the sheets.** A new
  Step 6, "Write the Feeds", and a FEEDS section carrying the rules the
  standalone feed prompt stated (one Feed per market and language, every
  offer an element, the element restates the sheet, `pagefront:isBundle`
  the one derived field, the Feed's own block, the split above 10,000
  elements), from the product sheets of the run and, on an addition, the
  ones online the catalogue names. The organization sheet lists the Feeds
  in `pagefront:catalogFeed` as it is written; the archive gains
  `feed/<country>-<currency>.<lang>.json`; the Check covers the Feeds;
  the report names each Feed and the products in no Feed. The Check and
  hand-over steps become Steps 7 and 8. The code route includes FEEDS and
  lints the Feeds; the serve prompt's kinds gain `feed`, so the serve
  phase puts the Feeds online with the sheets.
- **The standalone feed prompt is retired.** `write-feed-from-sheets.md`
  (1.35.0 to 1.37.0) leaves the set: a Feed is written where the sheets
  are, and nothing stands outside the two routes. The hand-off a draft of
  this version added to Step 7 is not needed.

Minor: the write prompts produce the Feeds and a different organization
sheet.

## 1.37.0 — 2026-12-07

For commerce release 0.7.0.

- **The feed prompt omits `pagefront:isBundle` on an element that is no
  bundle.** Rule 5 wrote `false` on every such element; the Catalog Feed
  spec reads an absent flag as no bundle ("Element" in
  [`../spec/feed.md`](../spec/feed.md)), so the prompt writes the field
  only where it is `true`. Minor: the prompt produces a different
  element.

## 1.36.0 — 2026-12-04

For commerce release 0.7.0.

- **Rebuilt for commerce release 0.7.0.** Every prompt targets release
  0.7.0: the write prompts name Product Sheet spec 0.13.0, Organization
  Sheet spec 0.7.0 and Collection Sheet spec 0.3.0 with their schema URLs
  and write `release` `0.7.0`; the feed prompt names the Catalog Feed spec
  and schema at their served addresses. A change of target release is a
  minor; nothing else in what the prompts ask for changes.

## 1.35.0 — 2026-12-04

For commerce release 0.6.0.

- **A producer prompt for Commerce Catalog Feeds.** `write-feed-from-sheets.md`,
  at the folder root, outside both routes: given a shop's Organization
  sheet, walk `hasOfferCatalog`, the collection sheets and the product
  sheets, and emit one Feed per market and language per the Catalog Feed
  spec ([`../spec/feed.md`](../spec/feed.md)), every value copied from the
  sheets, `pagefront:isBundle` the one derived field, with a report naming
  the Feeds, the products left out and the `pagefront:catalogFeed` entries
  the Organization sheet needs. The Feed spec is unreleased; the prompt
  names it by its repository address until the site serves it.

## 1.34.0 — 2026-12-04

For commerce release 0.6.0.

- **Write phase: every Offer states its condition.** The offers bullet of
  the product sheet asks for `itemCondition` on every Offer, with the
  producer rule the Product Sheet spec states under "Offers": the
  condition the page states; where the page says nothing about condition
  the item is new, `https://schema.org/NewCondition`; `UsedCondition`,
  `RefurbishedCondition` or `DamagedCondition` only where the page states
  it. The code route carries the passage through its include.

## 1.33.0 — 2026-12-03

For commerce release 0.6.0.

- **Write phase: a description that carries the body link.** On a shop
  whose sheets are already linked, a page's description can end with the
  link phase's body link, the sentence that names the sheet (pasted there
  by the merchant on any other platform, or printed into the description
  by the platform). Rule 3 of the write prompts now says that a
  description is written without that sentence, whether it comes from the
  platform's data or from the page, since the sentence declares the sheet
  and describes nothing. The rule reaches the code prompts through their
  include of rule 3. Minor: what the write prompts produce changes.

## 1.32.0 — 2026-12-03

For commerce release 0.6.0.

- **The one-product prompt retires.** `draft-product-from-page-chat.md`,
  which drafted one Product sheet from one page in the chat, leaves the
  set, and its page, `/pagefront/publish/assistant`, with its markdown
  twin, leaves the site. The write prompt for any other platform reads a
  shop from its pages alone and takes one address as well as many, and the
  four phases now have a prompt for a shop on any platform, so the
  one-product prompt had become a second page-only write prompt behind the
  set: last changed in substance at 1.21.0, it still told the merchant to
  serve the sheet as `application/pagefront+json` and knew nothing of the
  body link or the entry point. Minor: a prompt leaves the set.

## 1.31.0 — 2026-12-02

For commerce release 0.6.0.

- **Serve phase, any other platform.** A third serve prompt,
  `serve-generic-chat.md`, for a shop on a platform with no section of its
  own. The core's steps hold. The section asks one more question, which
  platform or software serves the shop's pages, reads that platform's
  documentation on forwarding a path, and makes step 8 a brief for whoever
  runs the site, `pagefront-forwarding-brief.md` in the kit: the forwarding
  contract the WooCommerce snippet meets, the documentation read, the
  setting as the documentation writes it with the path and the Worker's
  address filled in, and the checks as addresses to open. The assistant
  guides no one through the platform's admin. The write prompt for any
  other platform names it as the next phase. Untested on a shop. Minor: a
  new prompt.
- **Link phase, any other platform.** A third link prompt,
  `link-generic-chat.md`. The section asks which platform serves the
  shop's pages and who makes changes to the site. With someone to hand a
  brief to, the setup is `pagefront-linking-brief.md` in the kit: the list
  of pages and their sheet addresses, what each page prints (the head
  `<link>`, the body sentence, the `Link` header where headers can be set),
  a field per page where it can be done, the entry point as the `303` or
  the `robots.txt` line, what the platform's documentation says, and the
  checks as addresses to open. With no one, the merchant pastes the body
  sentence at the end of each page's description, and CHECKS 1 reads the
  body link as the declaration. The entry point falls back to a DNS TXT
  record at `_pagefront.<host>`, set by the merchant, when neither carrier
  is available to anyone, checked over DNS-over-HTTPS. The serve prompt
  for any other platform names it as the next phase. Untested on a shop.
  Minor: a new prompt.
- **Check phase, any other platform.** A third check prompt,
  `check-generic-chat.md`. Its section expects nothing of the platform and
  records what the Check finds: the `Link` header as found, a page whose
  only declaration is the body link graded as the Check grades it (one
  warning for all such pages, the head `<link>` named as what someone
  running the site adds), a redirect that carries the header a failure,
  the entry point by any of Discovery's three carriers with the TXT record
  alone a pass said once in the report. The link prompt for any other
  platform names it as the next phase. Untested on a shop. Minor: a new
  prompt.
- **Write, serve, link and check, any other platform: a recognised
  platform stops the run.** A shop on Shopify or WooCommerce, by the
  merchant's answer in the serve and link prompts or by the homepage's
  signs at Step 1 in all four, is sent to that platform's own prompt, with
  the same addresses, the same archive or the same homepage address. The write prompt for any other platform had gone on
  with its page-only reading after naming the platform in the report.
  Minor: what the prompt does changes.

## 1.30.0 — 2026-12-02

For commerce release 0.6.0.

- **The code route.** Two prompts, `code-route/code-shopify.md` and `code-route/code-woocommerce.md`, that a developer hands to a code assistant with a terminal: one run takes a whole catalogue through the four phases (LOOK, then one approval of a PLAN, then WRITE, SERVE, LINK, CHECK and CLOSE), through the platforms' APIs and command-line tools, with state kept in a working folder so a stopped run resumes and a later run is an addition that moves only what changed. Each change it may make is on a closed list and logged with its undo. Every passage it shares with the chat route is copied from the chat sources at build time. Where it replaces a chat rule, it says so at that place: a key with write access within the closed list, one approval, a closed Shopify store's password read from `.env`, and variants' price and availability read from the platform's data and checked against the page. Its build script looks up the country of origin's code in ISO 3166-1, from a name the text states. They replace the write-only snapshot from prompt set 1.13.0, and the site does not serve them. Minor: a new prompt.
- **Write and the one-product prompt: the country of origin.** Rule 3 keeps the country of origin among the values never inferred, and says how it is written: the country the merchant names where the product is made, as the Product spec's new "Country of origin" entry says, its ISO 3166-1 code restating that statement; a name that gives no single country leaves the field out, and the write report says so. Step 4 of the write prompt and rule 1 of the one-product prompt give the lookup the code route's build script makes: the name as the sentence gives it, matched against ISO 3166-1's English short names in the Debian iso-codes project's published list, whose address the prompts name, read in the conversation and never from memory, a subdivision taking its country's code, a name with no single match left out and reported. The one-product prompt's header moves from 1.21.0 to the set's version. Minor: what the prompts produce changes.
- **Layout.** The chat prompts, sources and built files, move to `chat-route/`; the code route's sources and built files are in `code-route/`. `build.py` builds both. The site reads the chat prompts from their new place and serves them at the same addresses.

## 1.29.0 — 2026-12-01

- **Check: the placement line.** The Check's hop line "Body link survives main-content extraction" is now "Body link placement": the Check reads where the body link sits, in one pass over the page's markup, and warns when the link is in the page's footer or navigation or stands in a paragraph of its own, with no running text around it. The former line ran Mozilla's Readability over a DOM built in the Worker, which cost more CPU per page than the Worker's plan allows and failed checks with Cloudflare error 1102 on 2026-12-01. CHECKS 2 reads the new line by its name and grade, as before. Minor: what the prompt asks for changes.

## 1.28.0 — 2026-11-25

For commerce release 0.6.0.

- **Link: the body link on an addition.** A shop linked under a set before 1.23.0 carries the head link alone. On an addition, when CHECKS 1 finds a page whose head declares its sheet and whose body does not, the body link part of the code step is given once, before that kind's step, without asking: on Shopify the theme editor part of step 2; on WooCommerce the earlier run's snippet with its code replaced by the new file (Snippets › All Snippets › the snippet › "Snippet Content" › "Save Snippet", labels from the plugin's source at 4.1.0, not yet walked). Such a page needs no field step and is checked again after that part. A merchant who leaves the body link out there: CHECKS 1 expects none. The report names the pages found linked in the head alone. Minor: what the prompt asks for changes.

## 1.27.0 — 2026-11-24

For commerce release 0.6.0.

- **Link, Shopify: the homepage declares its sheet.** An organization sheet whose page is the homepage gets its page link from a Shop metafield: a fourth "Pagefront sheet" definition under Shop, its value entered on the "Shop metafields" screen. `pagefront-theme-link.txt` reads `shop.metafields.custom.pagefront_sheet.value` on `index`; `pagefront-body.txt` prints the organization sentence from it, in a "Custom liquid" section at the end of the home template, and one file serves all four page types. The "Custom liquid" field refuses the `liquid` tag, so the file uses plain tags. The rule that the homepage has no field is gone from the link and check sections. Walked on 2026-11-24 on a Dawn development store, where the Check's extraction keeps the sentence; the way back to the "Shop metafields" screen from Settings is not yet walked. Minor: what the prompt asks for changes.

## 1.26.0 — 2026-11-24

For commerce release 0.6.0.

- **Link: a sentence per kind of page.** The body link's sentence and anchor text follow the kind of page: a product keeps `Full specifications, materials and care for this product are published as … Product data (JSON).`; a category or collection gets `The full list of products in this collection is published as … Collection data (JSON).`; the organization page gets `Details of the business behind this shop are published as … Organization data (JSON).` Shopify: three sentence lines and three anchor-text lines at the top of `pagefront-body.txt`, the `case` on `request.page_type` picking the pair. WooCommerce: the pairs as constants in the snippet. The merchant's words for changing the sentence name the three. The publish guide says the same. Minor: what the prompt produces changes.

## 1.25.0 — 2026-11-23

For commerce release 0.6.0.

- **Link, Shopify: the body link goes in through the theme editor.** `pagefront-body.txt` is pasted into a "Custom Liquid" block placed right below the description on the product template, and into a "Custom Liquid" section placed right below the section that prints the description on the collection and page templates, instead of into three section files found in the code editor. The theme editor's work carries over a theme update, where a code edit can be dropped; a theme with no "Custom Liquid" block or section gets the head link alone, said in the report. The code editor is still opened once, for the head link in `theme.liquid`. CHECKS 1 looks for the anchor in the page's main content, in a sentence at the end of the description. The product part of the theme editor step was walked on 2026-11-23 on Dawn (the template drop-down, "Product information" unfolded, the "Custom liquid" block and its field, "Exit"); the collection and page parts are from the documentation and Dawn's labels. The step says what the merchant should see and that the editor's preview is no check, and tells a merchant whose theme has no "Custom liquid" block or section to stop there. **Link: the sentence, in the merchant's words.** The step that gives the code and the report say how to change the body link's sentence in fixed plain words, the anchor's place marked. Minor: what the prompt asks for changes.

## 1.24.0 — 2026-11-19

For commerce release 0.6.0.

- **Link: the body link moves into the description.** The link phase prints the body link as one sentence closing the page's description, `Full specifications, materials and care for this product are published as <a rel="alternate" type="application/pagefront+json" href="…">Product data (JSON)</a>.`: readers that extract a page's main content keep anchors in running text and drop footers, navigation and link-only paragraphs (the placement note under "Body link" in Pagefront Discovery). WooCommerce: a `the_content` filter on singular pages in the main loop appends the sentence inside the description's container, the stored description untouched; a product category gets it through `woocommerce_archive_description` right after the term's description; the footer hook is gone. Shopify: one file, `pagefront-body.txt`, pasted after the line that prints the description in each section file that does, under the same metafield guard; the block before `</body>` is gone. The sentence, with the anchor's place marked, replaces the bare text as what the merchant may change; CHECKS 1 looks for the anchor inside the description, in a sentence. Minor: what the prompt produces changes.
- **Check: the extraction line.** CHECKS 2 reads the Check's new hop line "Body link survives main-content extraction" as the Check grades it: a warning (link) when main-content extraction drops the body link, reported with the Check's remediation; a pass needs no mention.

## 1.23.0 — 2026-11-18

For commerce release 0.6.0.

- **Link: the body link.** The link phase prints a visible `<a rel="alternate" type="application/pagefront+json">` in the page body beside the head `<link>`, from the same field ("Body link" in Pagefront Discovery, an optional carrier for readers that see only a page's text, followed by search crawlers): on WooCommerce a footer hook printing `<p class="pagefront-data">…</p>` after the theme's footer, with the text and an on/off switch in the snippet's constants; on Shopify a second block, `pagefront-theme-body.txt`, pasted before `</body>` under the same metafield guard, with the text in an `assign`. Default text "Product data"; the merchant may change the text or leave the body link out. CHECKS 1 expects the body link where it was kept; the report says whether it is printed. Minor: what the prompt produces changes.
- **Check: the body link.** CHECKS 2 reports the Check's new "Body link" hop line as the Check grades it: present or absent is information, another address than the head's or no text a warning (link). The closed-shop list reads the body link in the browser with the `<link>` element.

## 1.22.0 — 2026-11-18

For commerce release 0.6.0.

- **Serve: the sheet server sends `Content-Type: application/json`.** The Worker the serve prompt writes answered with `application/pagefront+json`; it now answers with `application/json`, and CHECKS item 1 expects it. The response carries the plain JSON type because some JSON readers accept only that one; the sheet media type `application/pagefront+json` stays in the page's link, which the link prompt writes unchanged. "Serving" in Pagefront Discovery says the same. Minor: the served header changes.

## 1.21.0 — 2026-11-17

For commerce release 0.6.0.

- Rebuilt for commerce release 0.6.0: the release line in every header,
  the schema URLs (product 0.12.0, organization 0.6.0, collection 0.2.0)
  and the `release` value the write phase puts in every sheet. The
  prompts write no Review Sheet yet; that is a later set. No step
  changes.

## 1.20.0 — 2026-11-16

For commerce release 0.5.0.

- A fourth phase, check: a one-off audit, from the shop's homepage, of
  how an agent finds the sheets the write, serve and link phases put
  online. It follows the entry point to the organization sheet, walks
  down `hasOfferCatalog` and `hasPart` and up `isPartOf` and `seller`,
  runs the hosted Check on the origin and on each sheet's page, checks
  every product is reached from the root, that a page without a sheet
  declares none, and that the sheets lead from the organization to each
  product and back on their own. It checks how the sheets are found;
  what they say is the write phase's question, and the Check's content
  warnings are counted for it. Three outcomes, as the Check grades its own: a failure, a
  warning, a pass, each failure and warning naming the phase that fixes
  it. It changes nothing and needs no file; its report is
  `check-report.md`. Shopify and WooCommerce sections. Against the draft
  the runs used: a check the assistant cannot run goes to the merchant as
  an address to open and what to see, never a command, as in serve and
  link; the closed-shop procedure is in the core, each platform section
  giving its sign, WooCommerce's included; the Check's calls are spaced 2
  seconds apart, and a rate-limit answer is run again after a minute; a
  `conformance` that is `null` or not a `report` is a failure; the Check
  runs on the bare origin; the Shopify section no longer exempts the
  Check's header lines, which the Check now gives as information on a page
  that declares its sheet with the `<link>` element alone.
- Link: after the last check, a few lines on what comes next point at the
  check prompt at the platform's address, as serve points at link. The
  link sections carry that address.
- Write: on an addition the report names, by path, the sheets online that
  this run's sheets name or that name a sheet this run writes and that the
  run did not rewrite, so the merchant can have them written again. Seen
  on two stores: a child set's `isPartOf` without its new parent's
  address, a product with no `isPartOf` while its sets list it, and a
  product sheet from an earlier set that new sets cannot name.
- The other phases' report lines say four phases.

## 1.19.0 — 2026-11-16

For commerce release 0.5.0.

- Serve and link phases: no kit on an addition. The kit held the report
  alone, and a draft of it, so the merchant downloaded and unzipped a
  file for nothing. On an addition the steps begin with the work, the
  upload or the fields, and the report comes at the end as a file on its
  own. In the link phase, where the code step is given after all because
  its check failed, the code file is offered in that step. A first setup
  keeps the kit.

## 1.18.0 — 2026-11-14

For commerce release 0.5.0.

- Closed shops, all three phases: a shop that shows a password form or a
  coming-soon page in place of its pages is read through a browser the
  assistant drives and the merchant can take over, where it has one; the
  merchant enters the password on the shop's own page, and it never passes
  through the conversation. Without such a browser the write phase says so
  and stops, and the serve and link phases set up all the same and let the
  checks wait. A check that waits is given to no one: the report lists it
  and says that running the prompt again as an addition, once the shop is
  open, runs it. The Shopify sections point at the rule from their
  password sign; the WooCommerce sections gain the sign.
- Merchant checks, serve and link phases: a check the assistant cannot run
  goes to the merchant only as an address to open and what to see. The
  `curl` option is gone, and code to run in a browser's console or
  anywhere else is ruled out. A check an address cannot show is listed in
  the report as not run.
- Shopify, write: the catalogue is read from the store's feeds, which
  Shopify does not document: `/collections.json` for every collection
  published to the online store, and each collection's `products.json`
  for its members, in its own order. A product's sets are every
  collection whose feed lists it, at any depth, whatever the theme prints
  on the product page; the main navigation gives the tree alone, a
  collection it links being a `category` and one it does not a
  `collection`. The listing of every product at `/collections/all` is no
  collection: the feed does not list it. Shopify's default collection,
  handle `frontpage`, the products the theme shows on the homepage, is no
  set either. The pages are the fallback where
  the feeds do not answer. Before this, a product's sets came from its
  page's breadcrumb, which most themes do not print.
- Shopify, link: a URL redirect edited in the admin can keep answering its
  old target for some hours; a check right after an edit is run again
  later before it counts as failed.
- Write, Step 6: an assistant whose tools ask the merchant's approval
  before sending the sheets to the Check asks for it in one sentence and
  goes on; the Check is never skipped for want of it.

## 1.17.0 — 2026-11-13

For commerce release 0.5.0.

- Each phase's report is named for its phase: `write-report.md` beside
  `commerce.zip` and `checks.json`, `serve-report.md` in the serving kit,
  `link-report.md` in the linking kit. A merchant who runs the three
  phases, and runs one again, no longer gets several reports under one
  name (`report.md`, then `pagefront-report.md` twice). `checks.json` and
  the kits keep their names.

## 1.16.0 — 2026-11-12

For commerce release 0.5.0.

- Write phase, Shopify: `/products/<handle>.json` is the fallback source
  for a product's data where the `.js` address cannot be read, as a
  browser that refuses a script address does (met on 2026-11-12, with a
  chat assistant reading a password-protected development store through
  its own browser). Shopify does not document it; the section gives its
  shape as read that day: the product under a `product` key, prices as
  decimal strings in the currency `price_currency` names, no `available`.
  The report says which address was read.
- Write phase, Shopify: a product's `isPartOf` follows the core rule, every
  set whose sheet exists and whose listing shows the product among its
  direct members. The breadcrumb and the collection path keep their role,
  which is to say which sets a product adds to the run; until now the
  section's sentence on a collection the product page does not name also
  kept it out of `isPartOf`, so a theme with no breadcrumb left the product
  sheet with no set while the set's sheet listed the product.

## 1.15.0 — 2026-11-10

For commerce release 0.5.0.

- Link phase, Shopify: the entry point. A URL redirect made in the admin
  (Content › Menus › "View URL Redirects") answers `/.well-known/pagefront`
  with a redirect to the root's address, the organization sheet's. Shopify
  answers it with `301`, which no setting changes, where Discovery says
  `303 See Other`; the Check warns on that line, and the report says so
  once. The step comes after the pages, only when the archive holds a
  root, and the merchant's notes say to edit the redirect when the root's
  address changes and that a `301` may be kept by clients without limit.
  The redirect was walked on 2026-11-10 on a password-protected
  development store, with the documentation's labels. What Shopify still
  cannot do: a `Link` header and a `Pagefront:` line in `robots.txt`.
- Link phase, Step 3: a fourth step, the entry point, where the platform's
  section gives an admin step for it; on an addition its check runs first
  and a passing one leaves the step out.
- Write phase, ADDRESSES: an organization sheet whose page is the homepage,
  which has no handle, takes the origin's registrable domain as its id
  (`merchant.com` for `www.merchant.com`), as the Public Suffix List
  defines it, the list read only in doubt. No rule gave that id before.

## 1.14.0 — 2026-11-10

For commerce release 0.5.0.

- The write phase's code route leaves the set. Its last builds, from 1.13.0,
  are kept in `code-route/` as the starting point of the developer version,
  unbuilt and unserved. The sources carry no route markers: `core.md` and
  the platform sections read as the chat prompt reads, and `build.py` builds
  one prompt per platform and phase, seven outputs. No chat prompt changes
  beyond the version line. The two routes will diverge, and a chat-only line
  in a shared section needed markers or the code builds moved; the chat set
  now carries nothing for the other route.

## 1.13.0 — 2026-11-09

For commerce release 0.5.0.

- Each chat prompt asks for its input one question at a time, and gives an
  instruction only when an answer calls for it. Write phase: the first
  reply asks for the product addresses alone; with them in hand, the
  assistant asks whether the shop has sheets already; a merchant who says
  no is on a first run and the run starts, one who says yes is asked
  whether those sheets are online or written and waiting, and only one
  with sheets waiting is told to attach the archives. Serve and link
  phases: the archive is asked for alone, then whether this is a first
  setup (first linking) or an addition. Until now each prompt's first
  reply asked for everything in one message, with the archive instruction
  in it, which a merchant on a first run had no use for. The code route is
  unchanged.
- WooCommerce section: the Store API's `weight` and `dimensions` are the
  measurements the merchant publishes on the product page's Additional
  information table, written as the product's `weight`, `depth`, `width`
  and `height` in the store's units. The section had called them the
  fields WooCommerce uses for shipping rates, and a run left a product's
  published weight and dimensions out of its sheet on the spec's rule that
  a shipping weight or a parcel size is never the product's own.
- Serve phase: the closing message, after the last step, ends with what
  comes next, as the write phase's handover does: the sheets answer and no
  page points at them yet, and the link phase, with its own prompt, makes
  each sheet findable from its page. Each platform's section carries the
  address of its link prompt. A run had closed on the checks alone.
- Write phase, chat route: the handover's lines on what comes next point at
  the serve prompt's address, which each platform's section carries; the
  generic section says no serve prompt exists for other platforms yet and
  points at the publishing page.
- Link phase, on an addition: the checks on a kind of page run before its
  step, and a page that already declares its sheet at the listed address
  is left out of the step and named as already linked; a kind whose every
  page is linked gets no step. The report names the pages found linked.
  A run had given the merchant the full field instructions for the
  organization page, whose field held the address from the earlier run,
  with a line saying to leave it as it was.

## 1.12.1 — 2026-11-09

For commerce release 0.5.0.

- Write phase, chat route, two gaps in the Step 1 rule on the sheets that
  exist. The top-level sets the organization sheet lists in
  `hasOfferCatalog` are fetched too, so a run under one root keeps the
  hints on the roots of earlier runs when it rewrites the organization
  sheet; until now only the sets of the run's own chain were fetched and
  the other roots lost their hint. And a merchant with more than one run
  written and not yet online attaches every archive, one per run, since
  each holds its own run's sheets alone.

## 1.12.0 — 2026-11-09

For commerce release 0.5.0.

- Each chat prompt asks the merchant one more thing with its input: whether
  this is the shop's first run or an addition. Write phase: with the
  product addresses, whether sheets exist already, online or written and
  not yet online (then the earlier run's `commerce.zip` is attached). Step 1
  finds the sheets that exist, by fetching the address of each sheet the
  run's sheets reference or by reading the attached archive, and the
  merchant sees in the Step 1 summary which of them the run will rewrite.
  A sheet points at another's address when that sheet exists, written in
  this run or found in Step 1, so a later run keeps the hints of earlier
  ones instead of dropping them when a shared parent or the organization
  sheet is rewritten. The archive holds the sheets of this run alone, new
  and rewritten, uploaded over what is there; the report lists which is
  which. Serve phase: on an addition, the steps are the kit and the upload
  into the merchant's existing bucket, then the checks on the sheets of
  this run. Link phase: on an addition the code step is left out, its
  check run before the first field step and the step given if the check
  fails. The code route is unchanged.

## 1.11.0 — 2026-11-09

For commerce release 0.5.0.

- Write phase, chat route: the assistant writes a sheet for the set that
  holds each product directly and for each of its parents up to the top
  level of the tree, the sets the organization sheet lists in
  `hasOfferCatalog`, each with its direct members read as the platform's
  section says. Every `isPartOf` entry of a category sheet then names a
  sheet written in the run, as the Collection spec's kind rule requires of
  a category's parents. Until now the route wrote the direct set alone and
  named its parents by page address with no sheet, which left those
  entries resolving to nothing. Step 1 shows the merchant each product's
  set and the sets above it; the report's line on sheetless parents goes.
  The code route and the platform sections are unchanged.

## 1.10.0 — 2026-11-06

For commerce release 0.5.0.

- The link phase joins the set: `link-core.md`, `link-platform-shopify.md`
  and `link-platform-woocommerce.md`, built as `link-shopify-chat.md` and
  `link-woocommerce-chat.md`, chat route only. The prompt takes the
  `commerce.zip` the write phase handed over and the serve phase put online,
  lists each sheet's page from its `canonical_url`, and walks the merchant
  through one piece of code pasted once (a block in the theme on Shopify,
  a Code Snippets snippet on WooCommerce) and one field per page holding
  the sheet's `sheet_url`, one step per message, each step's pages checked
  before the next. The code prints the declaration only where a field holds
  an address under the shop's sheet path. On WooCommerce the snippet also
  carries the `Link` header and the entry point (`/.well-known/pagefront`
  and the `Pagefront:` line in `robots.txt`); Shopify has neither, by
  decision, and the report says so once. The WooCommerce path was walked
  end to end on 2026-11-05; the Shopify path on 2026-11-06 for one product
  on a password-protected development store, so its collection and page
  definitions and the public checks on an open store are untested. The
  admin screens are described as seen on those dates.
- Serve phase, Step 3: each message opens by naming what the merchant is
  about to make or change, as their dashboard calls it, and what it does
  for the shop; and each step carries its check, run before the next
  step: none for the first six, one sheet fetched at the Worker's address
  after the seventh, the full checks after the eighth.
- `build.py` builds the link phase too; ten outputs.

## 1.9.0 — 2026-11-05

For commerce release 0.5.0.

- Chat route of the write phase: the assistant says, before each step,
  what it is about to do and what it gives the merchant, and after it what
  came out. At the end of Step 1 it shows what it found (the shop and its
  platform, the language, each product's set, the organization page) and
  waits for the merchant to confirm or correct it before writing a sheet;
  rule 1 names this one pause. A correction names a page or a set the
  assistant missed; a value the merchant states is still no source. The
  handover ends with what comes next.
- Serve phase: the eight setup steps go one per message. Each opens with
  what the step is for, says what to do and what the merchant should see,
  and waits for the merchant's word that it is done before the next. The
  first message says how many steps follow and what they lead to.

## 1.8.0 — 2026-11-02

For commerce release 0.5.0.

- The serve phase joins the set: `serve-core.md`, `serve-platform-shopify.md`
  and `serve-platform-woocommerce.md`, built as `serve-shopify-chat.md` and
  `serve-woocommerce-chat.md`, chat route only. The prompt takes the
  `commerce.zip` the write phase handed over and walks the merchant through
  Cloudflare R2, a Worker that serves the sheets (`pagefront-worker.js`) and
  the platform's forwarding of the sheet path (`/pagefront` on WooCommerce
  through a Code Snippets snippet, `/apps/pagefront` on Shopify through an
  app proxy on a custom app), then checks every sheet at its address. The
  WooCommerce path was walked end to end on 2026-10-29; the Shopify path on
  a password-protected development store on 2026-10-30, so serving on an
  open store and installing the app on a live store are untested. The
  dashboard screens are described as seen on those dates.
- `build.py` builds the write and the serve phase, together or one at a time.

## 1.7.0 — 2026-10-29

For commerce release 0.5.0.

- Chat route, Step 7: the handover is one file, `commerce.zip`, a zip
  archive with the `commerce` folder at its root and nothing else in it.
  The merchant unpacks it and uploads the folder as it is. Beside it,
  `report.md` (the report) and `checks.json` (the Check's final report per
  sheet, keyed by the sheet's path in the archive), and nothing else: three
  files in all. Code blocks with paths remain the fallback only where the
  assistant cannot make files at all, and it says so.
- Chat route, rule 6: the assistant uses nothing it remembers from other
  conversations, with the merchant or with anyone; every value comes from
  what it reads in this conversation. What a merchant discussed earlier is
  not a source, and a value or decision carried over would corrupt the run.

## 1.6.0 — 2026-10-29

For commerce release 0.5.0.

- Chat route, Step 7: the sheets are handed over as one folder named
  `commerce`, laid out as the addresses are (`commerce/<kind>/<id>.<lang>.json`),
  as an archive where the assistant can make files and otherwise as code
  blocks with their path above them. The merchant uploads the folder as it
  is to the storage behind their sheet path, so the serve step needs no
  renaming or placing; ADDRESSES states that the path after the sheet path
  is the file's path in the folder. The code route's folder is unchanged
  for now.
- One-product prompt: the placeholder `sheet_url` takes the same shape,
  `<origin>/pagefront/commerce/product/<id>.<lang>.json`, and the merchant
  is told where the file goes.

## 1.5.1 — 2026-10-29

For commerce release 0.5.0.

- How to call the Check: POST the sheet as the request body where the tool
  allows it; the URL form takes a sheet up to about 60 KB once encoded and
  a longer one is refused at the edge before the checker sees it, so the
  JSON is serialized compactly. A Shopify run had its first Check of an
  indented collection sheet fail at the edge and pass once compact; the
  core prompt's chat route offered only the URL form.

## 1.5.0 — 2026-10-29

For commerce release 0.5.0.

- The prompts point at the product spec as a field reference and stop
  restating its per-field source rules. The spec now states, for each
  field, where its value comes from and what checks it, so the rules on
  the price and its tax basis, the market, the availability, the former
  price, the category, the identifiers, the FAQ questions, the parcel
  weight, the related products and the general "any other field" clause
  leave `core.md` and the one-product prompt; what stays is the procedure
  and what the platform settles (identities, addresses, the platform's
  precedence over the page, the report).
- An image's alt text is never written as its caption; ratings follow the
  spec (`aggregateRating` as the page shows it, no reviews).
- The one-product prompt puts one Offer per variant on a ProductGroup, as
  the core prompt and the spec do; it no longer allows a group-level offer
  for a family with one price. Its trap on the market no longer names a
  country in the URL as a source, which the spec forbids.
- The header describes the spec as a field reference whose design notes
  are not needed to write a sheet.
- Text taken from structured data or from HTML is decoded, so a value
  reads as the page shows it. A Shopify run had copied sixteen FAQ answers
  with `&#39;` where the page shows an apostrophe, and a description with
  the HTML's indentation.

## 1.4.0 — 2026-10-28

For commerce release 0.5.0. One tag for the changes made as 1.2.0, 1.3.0
and 1.4.0.

- Product sheets carry `question` where the page shows a FAQ for the
  product, one entry per pair as the page writes it, from the page's text
  or its `FAQPage` structured data where the two agree; shop-level
  questions and composed pairs are left out (`core.md` and the one-product
  prompt). A Shopify product page with sixteen merchant-written questions
  in a `FAQPage` block had produced a sheet without them because no rule
  asked for them.
- A general clause closes the product field list: any other field the
  spec defines, where the page or the platform's data states the value in
  the spec's sense, as written and with its source in the report; nothing
  composed, nothing the shop does not state. The per-field rules stay for
  the fields whose source is a question of its own.
- Shopify, chat route: which collections hold a product is read from the
  product page's breadcrumb, the last entry the set that holds it and the
  others its ancestors, in place of reading every navigation collection's
  listing. A collection the page does not name is not listed for the
  product, and the report says so. A run on a Shopify shop with 23
  navigation collections had read 300 listing pages to place one product.
- Chat route: a collection sheet is written for the set that holds a
  product directly; its parents, up to the top level, are named in
  `isPartOf` by page address without a sheet, and the report says so. The
  code route keeps writing the parents' sheets. A root category with
  thousands of products no longer means reading its every listing page to
  place one product.
- Shopify: member types in bulk. Where the shop answers
  `/collections/<handle>/products.json`, a listing Shopify does not
  document, each member's type comes from its `variants` there, 250
  products a page, in place of one `.js` request per member; the listing
  page keeps membership and order, since the feed's order is the shop's
  own and differs from the listing's. Where the feed does not answer, the
  `.js` request per member stays. The same run had made 2,297 single
  requests and the storefront's rate limit refused every one.
- The header's spec links point at the specs' plain-text form (`.md`),
  with the page beside each, and a line says the schema links are JSON
  files to download and that the product spec is longer than a reader may
  hold. Chat assistants' page readers failed on the HTML pages and the
  schema files while a direct download succeeded; the text form is what a
  reader opens (`core.md` and the one-product prompt; the six built
  prompts rebuilt).

## 1.1.0 — 2026-10-21

For commerce release 0.5.0.

- The chat-route write prompts take a list of product page addresses as
  their input and find the shop from them. Pasted alone, the prompt's first
  reply asks for that list and nothing else; given the list with the prompt,
  it starts at once (rule 1 and Step 1 of `core.md`; the six built prompts
  rebuilt).
- The code-route prompts keep the homepage address as their input.
- The one-product prompt keeps its behaviour and carries the set's version.

## 1.0.0 — 2026-10-20

First versioned set, for commerce release 0.5.0.

- Write-phase prompts for a whole shop, built from `core.md` and a platform
  section: generic, Shopify and WooCommerce, each on the chat route and the
  code route (`write-<platform>-<route>.md`).
- The one-product page prompt, `draft-product-from-page-chat.md`, which
  drafts a Product sheet from a single product page; it was served from the
  site's own content folder before this set.
