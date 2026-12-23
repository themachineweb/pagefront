# Nitto Knitwear — Case Study

Commerce release 0.8.0. Sheets derived from the live site and verified against
it on 2026-09-30, and again on 2026-10-27; the product sheet verified again,
and the Catalog Feed derived from it again, on 2026-12-23. Two collection
sheets derived from the live listing pages on 2026-12-10.

## The merchant and the product

Nitto Knitwear is a French men's knitwear brand launched in 2022 by a family
workshop in Clamart, near Paris, that has been knitting since 1972. It
designs, makes and sells its own garments on a Shopify store, in French with
an English edition, and through 150 stockists it lists on its own site.

The product is the Youri turtleneck in orange, a 195 € extra-fine merino
jumper sold in five sizes. It is one of eight colours, and the page also
links the crew-neck and cardigan versions of the Youri:
https://www.nittoknitwear.com/products/pull-col-roule-youri-orange

## What the page says today, and what the sheet adds

The page carries Schema.org markup: a product group with the five sizes,
their SKUs, price and stock, and an organization block with a return policy
and shipping rates. That covers what the shop's database holds. What makes
the jumper worth buying is prose in accordion panels and a size-guide
pop-up: the yarn and where it was spun, two wool certifications, the size
table, the fit advice, the stitch, the care.

The markup and the page also disagree in three places. The markup lists M
and L in stock, and the page's size selector marks both "Peu d'unités", few
units left. The markup gives every size a weight of 0.77 kg;
the description says 850 grams in size L. The markup's category is "Col
roulé" alone, the shop's product type, and the menu files the jumper under
"Pulls", then "Col roulé".

The sheet turns the prose into answers an agent can act on, and follows the
page where the two disagree:

| Question an agent might be asked | From the page and its markup | From the sheet |
|---|---|---|
| Is a size M in stock? | In stock in the markup, few units on a badge | Limited availability, with the SKU; S, XL and XXL out of stock |
| Will it fit me? | Reads a table in a pop-up | Three measurements for five sizes, two model references, "choisir votre taille habituelle" |
| What is it made of, and where? | "Laine mérinos" and France in the markup, the rest in a panel | 100 % extra-fine merino, RWS and Woolmark yarn, spun in Italy, knitted and made up in the Clamart workshop |
| When would it arrive? | Reads that deliveries are processed from 4 January 2027 | No delivery date is given, declared as undisclosed with the page's statement beside it |
| How do I return it? | 14 days, free, in France, from the markup | The same, with the conditions and the prepaid label, on the seller's own sheet |
| Where can I see it in a shop? | Opens a map widget | 150 stockists with addresses, on the seller's sheet |
| What other colours and models are there? | Reads the swatches and the model switch | Ten pages declared as one family, by colour and model |
| Is there an English version? | Reads hreflang | Declared as a sibling |

Two sheets carry this. The product sheet describes the jumper; the
organization sheet describes Nitto Knitwear as brand, maker and seller, with
its legal identity, shipping tariff, return policy and stockist list, and
every product sheet points at it.

## Where it came from

Nothing in either sheet was written for it. Every value is on the site or
in the shop's own data:

- **Shopify product data** gave the five sizes, their SKUs and which can be
  ordered, the price, the images, the description and the season.
- **The product page** gave the size table, the model references, the
  certifications, the spinning country, the construction, the care
  instructions, the highlights, the stock badges and the fit advice, all quoted as written.
- **The legal notice, shipping page and terms of sale** gave the company
  identity, the tariff table and the return terms.
- **The stockist map's own data feed** gave the 150 shops.

The human decisions were small: which statement wins when two disagree,
which words become the category, and how to name identifiers.

## What Nitto would decide

- **Sizes as variants.** The markup already declares them. The sheet keeps
  the same SKUs and gives each size the stock level the page shows.
- **Colours and models as a family.** Each colour and each model
  (turtleneck, crew-neck, cardigan) is its own page. The sheet declares the
  ten pages the product page links as one family, so an agent can offer the
  navy turtleneck or the orange cardigan from this page.
- **One language per sheet.** The French edition is the default, so the
  sheet is French; the English edition would be a second file.
- **The category is the shop's own path.** "Pulls > Col roulé", from the
  menu.
- **Prices state their basis.** The price is the one the page displays,
  195 €, and the page's structured data gives the same figure. The terms
  of sale say prices are shown including VAT ("les prix sont indiqués
  ttc"), and the page's market selector shows "France - EUR €". Each offer
  says so with `valueAddedTaxIncluded` and declares France with
  `areaServed`. The shop
  also runs an EU storefront, which showed the same 195 € on 2026-09-30.
- **Store-wide terms live once.** Return policy and shipping tariff sit on
  the organization sheet; the product sheet inherits them.

Two statements on the site do not match each other:

- The weight, 0.77 kg in the markup and 850 grams in the description. The
  sheet follows the description.
- The street number. The legal notice gives 45-47 and the terms of sale
  45/47; the markup gives 45. The sheet follows the legal notice.

## What publishing would take

The markup the page carries today is a starting point: the sheet adds the
panels' content and takes stock and weight from what the page states. A
Shopify app or a small script that reads the product, writes the sheet,
serves it at a stable URL on nittoknitwear.com, and adds one link tag to the
product template: `rel="alternate"` with `type="application/pagefront+json"`,
the type being what tells the sheet apart from the page's other alternates. The organization sheet is one file, updated when the
tariff or the stockists change. Both sheets validate against the public
rule catalogue with no error; on the product sheet the linter notes that no
size states a GTIN and no offer a warranty.

## Weight

What a reader downloads to get the product data, measured on 2026-09-30
with one request each:

| | On the wire | Uncompressed |
|---|---|---|
| Product page, HTML document only | 67 KB | 498 KB |
| Product sheet | 3.7 KB | 23.1 KB |
| Organization sheet | 7.5 KB | 68.7 KB |

The document alone is eighteen times the sheet, and it is the small part:
it goes on to reference 14 scripts, 2 stylesheets and 32 images before the
page is what a person sees. The sheet is one request, and it needs no
script to be read.

## For implementers

The product sheet is a `ProductGroup` varying by size, with five variants
carrying SKU, per-variant offers linked by `itemOffered`, and the
colour-and-model family carried inline in `isVariantOf` since no family
page exists. It exercises the size chart, size recommendation,
construction, material composition, a manufacturing chain with a stage
abroad, two yarn-scoped certifications and product highlights, and legal
entities as reference stubs to the organization sheet. The organization
sheet exercises all three commerce roles, the registration identifier
ladder at the SIREN rung, store-wide fulfilment terms with conditional
pricing, an authorized-reseller list of physical shops with addresses
and no websites, and a catalog feed entry pointing at the storefront's
Commerce Catalog Feed for France, in euros, in French.

## Store Q&A

The organization sheet carries a `question` array derived from the FAQ
page, read on 2026-11-25, under the structure-first rule of "Store Q&A" in
the organization spec. The page had 31 questions in one list. Eight were
carried, the answer as the page writes it: collecting an order at the
workshop (with its weekday hours), whether there are shops, how to care
for the knitwear, where the yarns come from, where the pieces are made,
whether the models are unisex, whether the products are certified or
responsible, and why they cost what they cost.

23 were dropped: the shipping cost, the pick-up point, tracking, delivery
to another address and the undelivered or damaged parcel, whose home is
`pagefront:fulfillmentTerms`; the return and exchange terms, the return
procedure, the refund delay, the sale exchange, the wrong or defective
item and the online-versus-shop return, whose home is
`hasMerchantReturnPolicy`; the payment methods and payment security,
whose home is `paymentAccepted`; the two size-guide questions and the
out-of-stock alert, which are product-page matters; and the order
confirmation, the order change, the contact-details mistake and the site
problem, which are customer-service process with no store fact in them.

Where the FAQ and the structured fields disagree: the FAQ says returns are
free for orders from France and Belgium, where the terms of sale, which
the sheet carries, offer them from metropolitan France alone; the FAQ
lists Visa, Mastercard, American Express, PayPal and Apple Pay (from a
phone only), where the sheet's `paymentAccepted`, from the 2026-09-30
reading, also lists Google Pay; the FAQ's refund "generally within 1 to 5
working days" sits inside the terms' 14-day limit the sheet states. The
workshop pick-up answer gives weekday hours and no address; a `location`
entry would need the workshop's address from another page, so the hours
stay in the question for now.

The sheet validates at release 0.8.0, and ORG-W-010 stays silent on it
(`store-qa.test.mjs`). Only the FAQ page was read on 2026-11-25; the other
fields were not re-verified that day.

## Collection sheets

Two Commerce Collection Sheets describe the listing the jumper sits in and
the listing above it. The shop's menu has an entry Pulls, with Col rond, Col
camionneur, Col V and Col roulé under it. The menu places both listings in a
hierarchy, so both sheets are of kind `category`.

- `col-roule.fr.json` describes
  https://www.nittoknitwear.com/collections/col-roule. Its `hasPart` lists
  the 13 products in the page's order, five Aris and eight Youri, the
  orange one ninth, and its `isPartOf` names Pulls.
- `pulls.fr.json` describes
  https://www.nittoknitwear.com/collections/pulls, which shows 92 products
  once scrolled to its end. The four listings under it show 60, 8, 11 and
  13, no product is on two of them, and together they are the same 92. A
  sheet lists a set's direct members only, so Pulls lists its four
  subcategories, in the menu's order, and no product. It has no parent, and
  the organization sheet names it in `hasOfferCatalog`, the entry point to
  the shop's catalogue.

The product sheet names Col roulé in `isPartOf`, and its `category` string
says the same path in words. Each element of the Catalog Feed carries both.

Each member entry carries the product's page, its name as the tile shows
it, and an `@id` on the pattern of the jumper's own. The listing gives each
colour its own tile, so each colour is an entry. Only the orange Youri has a
sheet, a `ProductGroup` varying by size, so its entry has that type and
carries `pagefront:sheetUrl`. The other twelve have no sheet and are
declared as the `Product` whose page the tile links to. Those twelve, and
the three other subcategories, carry no `pagefront:sheetUrl`, and the Check
warns on each with COL-W-002, which is accurate.

The menu's other listings, Cardigans, Polos, Accessoires and Collabs, were
not read and have no sheet, so `hasOfferCatalog` names Pulls alone.

Both sheets carry an `expires_at` one day after reading.

## Catalog feed

The file `nitto-feed-fr-eur.fr.json` is a Commerce Catalog Feed:
the bulk listing of the storefront's sellable offers for one market that
the Commerce Catalog Feed spec defines. It is one Feed for France, in
euros, in French (`pagefront:market` FR and EUR, `inLanguage` fr), with
five elements, one per size of the Youri turtleneck from S to XXL. It was
derived on 2026-12-04 from the two sheets, and again on 2026-12-23 from the
product sheet verified that day; no source is read for the Feed itself, and
each element's `dateModified` is the date of the product sheet's reading. The Feed declares its coverage
`partial`: the case has one product sheet and the shop sells more than the
one jumper, and the Feed's description says so. Its `numberOfItems` is 5,
the length of its element array. A Feed derived from every product sheet
of the shop would declare `complete`, and a consumer could then retire an
offer that a later Feed omits. Its `license` is the address of the shop's
terms of sale: the merchant has chosen no license for the Feed's data, so
the Feed names the shop's own terms and a consumer reads it and
redistributes none of it, which the linter's FEED-W-004 says.

Each element is a `Product` carrying the variant's own `@id` from the
product sheet (`#size-s` to `#size-xxl`), the join key back to the sheet,
and `pagefront:sheetUrl` pointing at that sheet. It carries the name with
the size, the description as plain text, the five images with their
roles, the brand, the variant's SKU, `isVariantOf` naming the product
group, the size, the colour, the material, the category and the weight
in size L. Its one `Offer` is the sheet's offer for that size: 195.00 EUR
with VAT included, new condition, `areaServed` FR, the seller as a
reference stub to the organization sheet, the payment methods, and the
availability per size, limited for M and L and out of stock for S, XL and
XXL. Everything else in the product sheet stays there: the size chart and the size
recommendation, the construction and the material composition, the
manufacturing chain, the certifications, the highlights, the care
instructions, the legal entities and the declared absence of a GTIN. A
consumer that wants them follows `pagefront:sheetUrl`.

The Feed is reached one way. Its `@id` is its own URL on
nittoknitwear.com, where a publishing Nitto would serve it, and the
organization sheet points at it through `pagefront:catalogFeed`, the only
pointer a Feed has: no page declares it and no link element announces
it. The Feed's `provider` names the organization sheet back. This case
serves a copy of the file beside the two sheets.

## Method

Sources read on 2026-09-30: the product page, its Shopify product data and
its Schema.org markup, the Shopify data of the nine sibling pages, the
English edition, the home page, the legal notice, the shipping and returns
page, the terms of sale, the workshop page, and the stockist widget's data
feed. Every value in both sheets was checked against those sources by a
script that accepts a value only if it is quoted from a page, matched
against the shop's data, or derived from either by a stated rule. Values
that are the editor's reading of the page: image
roles, the "true to size" reading of the fit sentence, the certification
issuers' names, the new-condition flag, and the Clamart workshop as the
place of knitting and making up, which the product page states as "notre
atelier" in France and the site banner places in Clamart.

Sources read again on 2026-10-27: the product page rendered in a browser,
with its Schema.org markup, the shipping and returns page, the terms of
sale, the legal notice and the stockist feed. The price and the stock
of each size were read from the rendered page and its markup. The price and the
stock badges had not changed; the delivery estimate had moved and is now a
range; the stockist feed had grown to 150, one shop in Besançon trading
under a new name at the same address and two added in Vancouver. The
tariff and the return terms on the shipping page were unchanged.

Sources read on 2026-12-10, for the collection sheets alone: the five
listing pages Pulls, Col rond, Col camionneur, Col V and Col roulé, in
French, unsorted and unfiltered, each rendered in a browser and scrolled to
its end between 09:03 and 09:25 UTC. The members, their order and names, the
menu and the descriptions come from those pages. The product's price, stock
and delivery date are those of 2026-10-27.

Source read on 2026-12-23: the product page, in French, rendered in a
headless browser, each size selected in turn, with its Schema.org markup as
the check. The price is unchanged at 195 €. M and L can be added to the cart
and carry the badge "Peu d'unités"; S and XL have joined XXL in showing "En
rupture - prévenez-moi", and the markup agrees on all five. The page no
longer gives a delivery range. It says "Les livraisons seront traitées à
partir du lundi 04 janvier 2027", the day the closed workshop resumes
processing orders and no date of delivery, so each offer declares the
delivery estimate undisclosed. The description, the materials, the
certifications, the size table, the fit advice, the care instructions, the
images and the ten pages of the family are unchanged. The season comes from
the shop's product data, read on 2026-09-30.

## Whom the jumper is for

The product page was read on 2026-12-23, in French in a headless browser,
for what it says of the person who will wear the jumper.
`pagefront:suitability` carries one field, `benefit`, "Chaud sans gratter",
the closing words of the description the merchant wrote for the page's
`<meta name="description">`.

The other four fields are left out. The page names no level, no use and no
activity. "Conçu pour convenir au plus grand nombre", in the fit panel,
names no person or role, so it gives no `audienceType`. "Homme", in the
page's title and description, is a gender, which belongs to `audience`.

## Declared absences

Added 2026-12-04, under "Declared absence" in the vocabulary. The product
sheet declares `gtin` undisclosed on the product: the Shopify product data
read on 2026-09-30 and re-read on 2026-10-27 gave the sizes and their SKUs
and no barcode, and the page publishes none; the sheet carries the shop's
own identifiers. The reason is `undisclosed`, since nothing read says the
garments have no GTIN. Since 2026-12-23 each offer declares
`pagefront:estimatedDelivery` undisclosed, the page stating when deliveries
are processed and no date of delivery. The organization sheet declares nothing: the
workshop has weekday hours on the FAQ and no address on any page read, so
`location` is a value the pages leave incomplete and no absence.

## History

- **v0.1 to v0.4.1** — first worked example; drove five additions to the
  format. Scored against a rubric later retired.
- **2026-08-11 to 08-31** — re-emitted at 0.8 and 0.9; organization sheet
  added; stockist list added.
- **2026-09-04** — both sheets re-derived from the live site; sizes modeled
  as variants; all prose in French as written.
- **2026-09-18** — offers state their tax basis and market.
- **2026-09-30** — the Vahé long-sleeve in indigo left the catalogue; the
  case moved to the Youri turtleneck in orange and both sheets were
  re-derived; the stockist list grew to 148. The Vahé sheet is archived.
- **2026-10-02** — sheets moved to commerce release 0.4.0 (`release` and
  `$schema` only); no other value changed.
- **2026-10-18** — each offer states the page where it is bought (`url`,
  the size's own page); no other value changed. The page's structured data
  states no checkout template; its `buy` link element names a single-unit
  cart URL under a separate protocol, and is not carried.
- **2026-10-18** — sheets moved to commerce release 0.5.0 (`release` and
  `$schema` only); no other value changed.
- **2026-10-27** — both sheets re-verified against the live site. Price and
  stock per size unchanged; the delivery estimate is now the range the
  product page shows; the stockist list grew to 150. Both envelopes carry
  the day's `generated_at` and a new `expires_at`. The page weights were
  not re-measured.

- **2026-11-17** — sheets moved to commerce release 0.6.0 (`release` and
  `$schema` only); no other value changed.
- **2026-11-25** — organization sheet re-emitted with a `question` array
  of eight store questions from the FAQ page, read that day; 23 dropped
  under the structure-first rule ("Store Q&A" above). New `generated_at`
  and `expires_at`; no other value changed, and the other fields were not
  re-verified.
- **2026-12-04** — sheets moved to commerce release 0.7.0 (`release` and
  `$schema` only); no other value changed. Every Offer already carried
  `itemCondition`, which the release requires.
- **2026-12-07** — organization sheet carries `pagefront:catalogFeed`, one
  entry for the Catalog Feed published with the case on 2026-12-04 (France,
  euros, French), at the feed's own URL on nittoknitwear.com. No other
  value changed; the envelope is unchanged, as for a release move.
- **2026-12-10** — collection sheets added for Col roulé and Pulls, from the
  five listing pages. The product sheet names Col roulé in `isPartOf` and its
  `category` moves from "Pulls" to "Pulls > Col roulé", the menu's path; the
  five elements of the Catalog Feed carry the same two values; the
  organization sheet names Pulls in `hasOfferCatalog`. No other value
  changed, and the three envelopes are unchanged.
- **2026-12-11** — the Catalog Feed carries `pagefront:coverage` `partial`
  and `numberOfItems` 5, and its description says the other products of
  the catalogue are left out. No other value changed, and the envelope is
  unchanged.
- **2026-12-18** — the Catalog Feed carries `license`, the address of the
  shop's terms of sale (`/pages/conditions-generales-de-ventes`, linked
  from the storefront's footer, read 2026-12-18): the merchant has chosen
  no license for the Feed's data, so the Feed names the shop's own terms,
  and the linter's FEED-W-004 says consumers read it and redistribute none
  of it. No other value changed, and the envelope is unchanged.
- **2026-12-23** — product sheet carries `pagefront:suitability` with one
  `benefit`, from the product page's own description metadata, read that
  day. No other value was re-verified or changed, and the envelope is
  unchanged.
- **2026-12-23** — sheets moved to commerce release 0.8.0 (`release` and
  `$schema` only); no other value changed. The Catalog Feed already
  carried the four fields the release requires.
- **2026-12-23** — product sheet re-verified against the rendered page, size
  by size: price unchanged; S and XL move from limited availability to out of
  stock; the delivery range is gone from the page, and each offer declares
  the estimate undisclosed. The Catalog Feed is derived again from it, with
  the same availability and no delivery range. Both envelopes carry the day's
  `generated_at` and a new `expires_at`. The organization sheet was not
  re-verified.
- **2026-12-23** — product sheet and Catalog Feed: `expires_at` set to
  2027-01-31. No other value changed.
