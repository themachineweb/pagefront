# AFS Blackbird V3 — Case Study

Commerce release 0.8.0. Sheets derived from the live site and verified against
it on 2026-09-04; the product sheet re-verified on 2026-09-30, and its
prices read again from the rendered page on 2026-10-02 and on 2026-10-26;
both sheets re-verified on 2026-10-27 and again on 2026-12-07, and the
product sheet on 2026-12-23. Two collection sheets derived from the live listing pages on 2026-12-09.

## The merchant and the product

AFS is the foil, board and wing brand of Foil And Co, a Breton manufacturer
that designs and builds its products in Pencran, Finistère, with a team of
forty. It sells direct from afs-foiling.com, in English with a French
edition, and through a network of dealers it maps on its own site.

The product is the Blackbird V3, a downwind foil board sold bare in ten
sizes, 2 299 € to 2 349 € at their regular price:
https://afs-foiling.com/product/blackbird-v3

## What the page says today, and what the sheet adds

The page's structured data, added since the first reading, is one
`Product` with an aggregate offer: the lowest and highest price, a count of
ten, one availability for all sizes, a flat shipping rate to France and two
return policies, France and the United States. It names no size, no
per-size price and no per-size stock. The price shows "Loading…" until the
browser fetches it, and the per-size stock is a dropdown state. Yet the
storefront ships the shop's full product record inside the page, with each
size's price, stock and backorder state. The spec table and the
rider-weight guide are plain text. The return and warranty terms are a
strip in the buy drawer and a separate terms page.

The sheet makes all of that answerable in one read:

| Question an agent might be asked | From the page | From the sheet |
|---|---|---|
| Is the 8'0 × 19½ in stock? | Selects it and waits for a script | On back order, as seven other sizes; two sizes out of stock |
| What does it cost? | Waits for the price to load | 2 299 € to 2 349 € including VAT, per size; two sizes out of stock with no price shown |
| Which size for an 85 kg rider? | Reads the size guide | Four sizes carry that limit, as a value on each |
| How long, how wide, how heavy? | Reads a ten-row table | Numbers with units on every size, display strings kept |
| Is it a board for a beginner? | Reads the marketing copy | Stated for intermediate and advanced downwind riders |
| What is the warranty, can I return it? | Reads the strip and the terms | Two years and fourteen days on the offer; the legal terms, with the return costs, on the seller |
| What goes with it? | Scrolls "Recommended products" | Five merchant-chosen upsells |
| Where can I buy it in person? | Opens a map | 97 dealers with addresses and phones |

## Where it came from

- **The shop's product record**, as the page ships it, gave the name, the
  ten sizes, the images, the categories, the rating and the upsell
  products.
- **The shop's public API** gave each size's price, stock and backorder
  state until 2026-10-27; since then the product record the page ships
  gives them, the API answering a challenge page to a plain client.
- **The product page** gave the description, the spec table and the rider
  weights, quoted as written.
- **The legal notice, the terms of sale and the team page** gave the
  company identity, the withdrawal and delivery terms, the payment methods
  and the head count.
- **The dealer map's own records** gave the 97 resellers.

The human decisions: whether to declare per-size addresses, and how to
treat statements that disagree. The prices follow the specification's
"Tax inclusion" rule.

## What AFS would decide

- **Prices.** The sheet carries, for each size, the price the page
  displays once that size is selected. One size was on sale on
  2026-10-26; its offer carries the sale price, with the regular price
  beside it. AFS's terms of sale state that prices are in euros inclusive
  of all taxes, and the record the page embeds names the displayed amount
  as its tax-inclusive price. The offers say so with
  `valueAddedTaxIncluded`. The sheet declares France as the market: the storefront shows one euro price
  to every visitor, and that price is the French consumer price. A producer
  running inside the shop would take the displayed price directly.
- **Per-size addresses.** The shop's own per-size links point at the
  backend host, not the storefront, so the sheet declares none. The public
  linter flags this as a warning, correctly: an agent cannot link a buyer to
  a size.
- **The category.** The page files the board under "Good deals / End of
  line", a merchandising bucket, and the sheet follows the page. A
  merchant would likely prefer "downwind boards".
- **Store-wide terms live once.** The legal withdrawal terms and delivery
  clauses sit on the organization sheet.
- **An identifier for each size.** The shop publishes no SKU, barcode or
  part number: the product record's `sku` and its barcode field are empty
  on every size, and the structured data names none. A Commerce Catalog
  Feed needs one identifier per element, so this case has no Feed (see
  "Catalog feed"). AFS would choose the identifier it publishes, a SKU or
  the boards' barcodes, before a Feed can be built.

Where the site contradicts itself:

- In September the page said "Free returns within 15 days" while the terms
  of sale gave the legal fourteen days with return costs on the buyer, and
  the footer said "2 to 3 years warranty" while the page said two years. By
  2026-10-27 the strip says "Returns within 14 days", the footer strip is
  gone, and the statements agree. The sheet carries the page's statements
  on the offers and the terms on the seller.
- The description lists volumes for three 8'8 sizes that differ from the
  spec table. The sheet follows the table.
- The legal notice gave Pencran as head office and Le Tréhou as registered
  office, and a different share capital from the terms. Since the terms were
  rewritten, both name one office and one capital.
- The dealer map's addresses are free text in a dozen formats; twenty name
  no country.

## What publishing would take

A WooCommerce plugin on the backend would have every product value the
sheet needs, including the tax-inclusive price, and could serve the sheet
next to the product, served as `application/pagefront+json`. The storefront
would add one link tag, `rel="alternate"` with
`type="application/pagefront+json"`. The organization sheet is one file,
refreshed when dealers change. The
organization sheet validates clean; the product sheet carries the one
expected warning above.

## Weight

What a reader downloads to get the product data, measured on 2026-09-04
with one request each:

| | On the wire | Uncompressed |
|---|---|---|
| Product page, HTML document only | 80 KB | 358 KB |
| Product sheet | 3.5 KB | 39.3 KB |
| Organization sheet | 6.8 KB | 46.8 KB |

The document alone is twenty-three times the sheet, and it shows no price:
that arrives after 25 script files load and call the shop's API, alongside 6
stylesheets and the images. The sheet carries all ten sizes, prices and
stock states in one request. The organization sheet is larger than the
product sheet because it carries the dealers.

## For implementers

The product sheet is a `ProductGroup` varying by size with ten variants,
ten offers linked by `itemOffered`, and a `pagefront:featureGroup` per size
carrying the table's rows as numeric values with UN/CEFACT units and the
merchant's display strings as `pagefront:presentationValue`, plus the rider
weight on the registry's `max_rider_weight` id. Offers carry a warranty and
a return-policy override; upsells are `recommended_with`. The shop's
related items are left out: it reshuffles them on every page load, so any
list would be one draw. Brand owner and manufacturer are reference stubs to an
organization identified on the company's own domain so a future AHD sheet
can share it. The organization sheet exercises all three roles, the SIREN
rung of the registration ladder, and a 97-entry reseller list with typed
dealer categories.

## Collection sheets

Two Commerce Collection Sheets describe the listing the board sits in and
the listing above it. The board's breadcrumb, in the product record the
page ships, is Good deals, then End of line, and both are categories of the
shop's WooCommerce tree, so both sheets are of kind `category`.

- `end-of-line.en.json` describes
  https://afs-foiling.com/product-category/good-deals/end-of-line, which
  shows "19 results" on one page. Its `hasPart` lists the 19 products in
  the page's order, the Blackbird V3 sixteenth, and its `isPartOf` names
  Good deals.
- `good-deals.en.json` describes
  https://afs-foiling.com/product-category/good-deals, which shows "33
  results". The page data names two subcategories, End of line and Second
  choice, and every product of either is also on the Good deals page. A
  sheet lists a set's direct members only, so Good deals lists its two
  subcategories, in the place the page gives them above the products, and
  the three products that sit in neither: Flyer Front Wing, Flyer Full
  Set and Pure Fuselink Foil. It has no parent, and the organization sheet
  names it in `hasOfferCatalog`, the entry point to the shop's catalogue.

The product sheet names End of line in `isPartOf`, beside its `category`
string, which says the same thing in words.

Each member entry carries the product's page, its name as the tile shows
it, and an `@id` on the pattern of the Blackbird's own. Only the Blackbird
V3 has a sheet, so only its entry carries `pagefront:sheetUrl`; the other
entries, and Second choice, carry none, and the Check warns on each with
COL-W-002, which is accurate. A tile that shows "From" before its price is
a product with options and is declared a `ProductGroup`; a tile without it
is declared a `Product`. That reading of the tile is the editor's.

Two other listings were read and are left out. The product record also
assigns the board to All boards and to Downwind foil, and neither page
shows it: All boards renders 12 boards and Downwind foil 23 products, the
Blackbird V3 in neither. The record marks the board as a whole out of
stock, every size at zero units with back orders allowed, which may be why
those listings leave it out; nothing read states the rule. A sheet
describes its page, so the product sheet names End of line alone. The
Wing Foil page links the Blackbird range from its buying guide and does
not list the V3 among its 38 products.

The End of line tile shows the board at "From 2299,00 €" struck through to
"1637,30 €", the figure the page's structured data also gives and the
product page did not render on 2026-12-07. A collection sheet carries no
price, so the figure stays out of both collection sheets, and the
product's offers keep the prices the product page renders.

Both sheets carry an `expires_at` one day after reading, as a listing
whose members change with stock should.

## Catalog feed

This case has no Commerce Catalog Feed. A Feed lists one element per size
for a market, and every element carries one identifier among `sku`,
`gtin`, `gtin13`, `mpn` and `productID`, which the platforms the Feed
serves use as the item's id. The product sheet's ten sizes carry none,
since the shop publishes none. On 2026-12-09 the product records of the
Blackbird V3 and of the Blackbird Skinny were read: both have an empty
`sku` and an empty barcode field on every size, and the structured data of
both pages names no identifier. The records do number each size with the
shop's internal variation ID, 293945 to 293954 for the V3; the sheet does
not publish an internal ID as the product's identifier, and the choice of
one is AFS's.

## Method

Sources read on 2026-09-04: the product page and the product record it
embeds, the shop's public product API for the ten sizes and the upsell
products, the French edition, the home page, the legal notice, the terms of
sale, the team page, the dealer map and its records, and foilandco.fr.
Every value in both sheets was checked against those sources by a script
that accepts a value only if it is quoted from a page, matched against
shop data, or derived by a stated rule. Prices are the ones the page
renders: on 2026-10-02, and again on 2026-10-26, each of the ten sizes was
selected in a browser and its displayed price read. The page's structured
data gives one figure, a lowest price of 1 637,30 €, which agrees with the
lowest rendered price.
The shop's tax-exclusive amounts were used only to check the rendered
ones. Values that are the editor's reading: image roles, the
new-condition flag, the feature-group labels, and the country codes on
dealer addresses.

The organization sheet's sources were read again on 2026-10-27, in a
browser: the legal notice, the terms of sale, the team page, the factory
page, the home page, the product page and the dealer map with its records.
The terms of sale had been rewritten, so the withdrawal, delivery and
payment statements are quoted from the new text. The legal notice now gives
one office and one share capital, the same as the terms. foilandco.fr now
redirects to the shop, so the founding year it stated is no longer carried.
The reassurance strips the home page used to show, among them click and
collect, worldwide delivery and payment in instalments, no longer render on
any page read, so the delivery and payment statements come from the terms
alone. The dealer map held 135 records, 97 of them in the dealer, advanced
dealer and distributor categories the sheet carries; the other 38 are
schools and a test centre, as before.

The product page was read again the same day, size by size in the buy
drawer, and the store's public API beside it: the ten rendered prices and
the stock states were unchanged, one size still on sale and one still with
a single unit. The strip in the drawer now says "Returns within 14 days",
and the offers follow it. The drawer also shows a scheduled departure date
for each size, which the sheet does not carry: it is the date the board
leaves the workshop, and the sheet's delivery estimate names the date the
customer receives it.

Sources read again on 2026-12-07: the product page rendered in a headless
browser, each size selected in turn and the buy box read; its structured
data and the product record it ships, as the check; the legal notice, the
terms of sale, the team page, the factory page and the dealer map with its
records. The shop's public API now answers a challenge page, so the record
is the shop-data check. Eight sizes can be selected: each shows its price,
2 299 € to 2 349 €, unchanged, "Scheduled departure date : Friday, January
1, 2027" and an enabled "Add to basket". The departure date is the
qualification the page gives an item that can be ordered with no stock,
and the record's backorder flag agrees, so the eight offers stay on back
order; the 8'0 × 19½ no longer has its single unit. Two sizes, the
7'6 × 20" and the 8'4 × 19", cannot be selected: struck through, titled
"Rupture de stock", with no price rendered. Their offers say out of stock
and carry no price, as "Unavailable offers without a price" prescribes;
the sale the 8'4 × 19" was on is no longer shown anywhere on the page,
although the structured data still names 1 637,30 € as the lowest price,
a stale figure the page contradicts. The structured data states a flat
shipping rate of 55 € to France, which the offers now carry, and two return
policies, fourteen days for France and thirty for the United States; the
buy strip reads "Returns within 14 days" and "All our products come with a
2-year warranty", and the offers keep both. The page states, for each
size, a departure date and no delivery date, so the offers declare the
delivery estimate undisclosed. The legal
notice, the terms of sale and the team page were unchanged in every
statement the organization sheet quotes; the factory page offers visits by
appointment and publishes no hours; the dealer map held 135 records, 97 of
them in the carried categories, the same shops as before, one of which,
Culture foil, listed twice as the map lists it, now carries a telephone
number. The site now also addresses the United States, with its own terms
of sale, a Texas warehouse and dollar prices; the page read as a French
visitor shows euro prices, and the sheets carry that market alone. The
page weights were not re-measured.


Sources read on 2026-12-09, each once and spaced, with English as the
browser language: the product page rendered in a headless
browser at 18:34 UTC, for the product record and its categories; the
listings Wing Foil at 18:41, All boards at 18:45, Downwind foil at 18:47,
End of line at 18:48, Good deals at 18:49 and Second choice at 18:51, each
rendered in a headless browser and scrolled to its end. The tiles, their
order and the result counts are read from the rendered pages, the
subcategories of Good deals from the page's own data. The Blackbird
Skinny's product page was rendered once at 19:05, for its identifiers
alone; no other product page was opened.

Source read on 2026-12-23, once, with English as the browser language: the
product page, rendered in a headless browser, for what it says of its
riders. It says "We've expanded the range with new sizes to cater to the
needs of intermediate and expert downwind riders", from which
`experienceLevel` is `intermediate` and `advanced`. It says "it's ideal for
speed enthusiasts", "a must-have for passionate riders" and "whether you're
competing, downwinding, or light wind wingfoiling", from which
`engagementLevel` is `enthusiast` and `professional`.

The product page was read again the same day, rendered in a headless browser
with English as the browser language, each size selected in turn, with the
product record and the structured data as the check. The same eight sizes can
be selected, at the same prices, 2 299 € to 2 349 €, each with an enabled
"Add to basket"; their scheduled departure date is now "Monday, February 1,
2027". The 7'6 × 20" and the 8'4 × 19" are still struck through, titled
"Rupture de stock", with no price. The record gives every size zero units and
allows back orders on the eight, so the availability of all ten offers
stands. The strips on warranty and returns, the 55 € shipping rate to France,
the spec table, the rider weights, the description and the rating are
unchanged. The page no longer carries the gallery video, so the sheet drops
it. The drawer recommends the same five products; the leash is now named
"Board leash", at a new address its own page confirms.

## Whom the board is for

`pagefront:suitability`, added 2026-12-23, carries what the product page
says of its riders, read that day in English in a headless browser.

| Field | Value | The page's words |
|---|---|---|
| `audienceType` | downwind riders | "intermediate and expert downwind riders" |
| `experienceLevel` | intermediate, advanced | "to cater to the needs of intermediate and expert downwind riders" |
| `engagementLevel` | enthusiast, professional | "it's ideal for speed enthusiasts"; "a must-have for passionate riders"; "whether you're competing, downwinding, or light wind wingfoiling" |
| `intendedUse` | Downwind, Light wind wingfoiling | "particularly for downwind and light wind wingfoiling" |
| `benefit` | Quick take-offs in downwind conditions, Forgiveness on touchdowns, Increased stability | "offering quick take-offs in downwind conditions"; "offering exceptional forgiveness on touchdowns while increasing stability" |

Every level is a match in the wording table of "Who it's for" in the
Product Sheet spec. "Intermediate" is `intermediate` and "expert" is
`advanced`. "Speed enthusiasts" and "passionate riders" are both
`enthusiast`. "Whether you're competing" is `professional`: the table
matches a listed word in any inflection, and "competing" is "competition".
The rider weights stay on each size as `max_rider_weight`, since they are
limits.

## Declared absences

Added 2026-12-04, under "Declared absence" in the vocabulary. The product
sheet declares two absences on the product group, both `undisclosed`:
`gtin`, since the page and the shop's public API read on 2026-10-27 give
each size's price and stock and no barcode, the sheet carrying the shop's
own identifiers; and `pagefront:careInstructions`, since the pages read
carry a specification table and a rider-weight guide and no care text.
The organization sheet declares `openingHoursSpecification` undisclosed on
the factory's `location` entry: the legal notice names the factory and its
address and publishes no hours. None of the three is established as a
fact that does not exist, so none takes the reason `none`.

Added 2026-12-07: each of the ten size entries declares `gtin` undisclosed,
since the product record carries no barcode and no SKU for any size, and
each of the ten offers declares `pagefront:estimatedDelivery` undisclosed,
since the page states a scheduled departure date from the workshop and no
date of delivery, and the terms of sale say delivery is within the time
frame indicated when the order is placed. The declarations on the product
group and on the factory stand.

## History

- **v0.4.1 to v0.9, Whitebird Mid Length** — the merchant's first worked
  example, a three-size board family; the shape behind the feature-group
  extension.
- **2026-08-14** — organization sheet added from the legal notice, terms
  and foilandco.fr.
- **2026-09-04** — case switched to the Blackbird V3; both sheets derived
  from the live site.
- **2026-09-18** — offers state their tax basis and market.
- **2026-10-02** — prices read from the rendered page, size by size: eight
  unchanged; the 7'6 × 20" and the 8'4 × 19" on sale at 30 % off, carried
  as sale price with the regular price.
- **2026-09-30** — product sheet re-verified: prices and stock unchanged;
  the spec table's construction and box columns follow the page's current
  split; a fifth upsell added; the related items dropped, since the shop
  reshuffles them on every page load.
- **2026-10-02** — sheets moved to commerce release 0.4.0 (`release` and
  `$schema` only); no other value changed.
- **2026-10-18** — each offer states the page where it is bought (`url`,
  the product page, which every size shares); no other value changed. The
  page states no checkout link, so no checkout template is carried.
- **2026-10-18** — sheets moved to commerce release 0.5.0 (`release` and
  `$schema` only); no other value changed.
- **2026-10-26** — prices read from the rendered page, size by size: the
  7'6 × 20" sale has ended and its offer carries the regular price of
  2 299 €; the 8'4 × 19" is still on sale at 30 % off; eight unchanged.
  The product sheet's `generated_at` and `expires_at` moved to the day.
- **2026-10-27** — organization sheet re-verified against the live site.
  The withdrawal, delivery and payment statements follow the rewritten
  terms of sale; the registered office is Espace Joseph Rolland, ZAE de
  Gorrequer, as the legal notice and the terms now both state; the founding
  year and the foilandco.fr link are dropped, that site having become a
  redirect; two dealers added, for 97. The envelope carries the day's
  `generated_at` and a new `expires_at`. The page weights were not
  re-measured.
- **2026-10-27** — product sheet re-verified: prices and stock states
  unchanged; the offers' return statement follows the drawer's strip,
  "Returns within 14 days", where the page used to say fifteen days free.
  The envelope carries the day's `generated_at` and a new `expires_at`.

- **2026-11-17** — sheets moved to commerce release 0.6.0 (`release` and
  `$schema` only); no other value changed.
- **2026-12-04** — sheets moved to commerce release 0.7.0 (`release` and
  `$schema` only); no other value changed. Every Offer already carried
  `itemCondition`, which the release requires.
- **2026-12-07** — product sheet re-verified against the rendered page,
  size by size in a headless browser, with the product record the page
  ships and its structured data as the check: eight prices unchanged; the
  8'0 × 19½ moves from one unit to back order; the 7'6 × 20" and the
  8'4 × 19" cannot be selected and show no price, so their offers are out
  of stock without a price, the sale on the second having ended; every
  offer carries the flat 55 € shipping rate to France the structured data
  states; the ten size entries declare `gtin` undisclosed and the ten
  offers declare the delivery estimate undisclosed. The envelope carries
  the day's `generated_at` and a new `expires_at`.
- **2026-12-07** — organization sheet re-verified against the legal notice,
  the terms of sale, the team page, the factory page and the dealer map:
  every quoted statement unchanged; 97 resellers as before; Culture foil
  gains its telephone number. The envelope carries the day's
  `generated_at` and a new `expires_at`.
- **2026-12-09** — collection sheets added for End of line and Good deals,
  from the two listing pages, the Second choice listing and the product
  page, each rendered once in a headless browser; the product sheet names
  End of line in `isPartOf` and the organization sheet names Good deals in
  `hasOfferCatalog`. No other value changed.
  No Catalog Feed: the shop publishes no identifier for a size, which a
  Feed element requires.
- **2026-12-23** — product sheet carries `pagefront:suitability`, from the
  product page read that day. No other value was re-verified or changed, and
  the envelope is unchanged.
- **2026-12-23** — sheets moved to commerce release 0.8.0 (`release` and
  `$schema` only); no other value changed.
- **2026-12-23** — product sheet re-verified against the rendered page, size
  by size: prices and availability unchanged. The gallery video, which the
  page no longer carries, is dropped, and the recommended leash takes its new
  name and address. The envelope carries the day's `generated_at` and a new
  `expires_at`.
- **2026-12-23** — product sheet: `expires_at` set to 2027-01-31. No other
  value changed.
