# Pagefront harvester

The first program that reads Pagefront at scale. A shop publishes sheets
and feeds; the harvester collects them into one dataset; an index answers
questions on the dataset; an agent asks the index and goes back to the shop
only for a live check. The harvester is the second step and nothing else.

It takes a list of shops and produces a dataset: every offer each shop
currently publishes in its catalog feeds, one row per offer per market,
with a receipt for each row saying which shop, which feed, generated when,
fetched when, and whether it passed lint. It runs in batch, on a schedule.
Nobody queries it. It never changes an offer's content, never ranks, never
merges products across shops: those are an index's work, and an index
loads this dataset to do them.

## What it reads

- **Shops.** `shops.txt`, one homepage address per line, `#` for a
  comment. The harvester follows the shop's own redirects for `/` to find
  the host it answers from (its origin, in the spec's words), then tries the three entry-point carriers of
  [`core/spec/discovery.md`](../../core/spec/discovery.md#entry-point) in
  their order, `/.well-known/pagefront`, the `Pagefront:` line of
  `/robots.txt`, the `_pagefront.<host>` TXT record, and records which one
  answered. No sheet URL is ever built from a pattern.
- **The organization sheet** the carrier names. It has to be a Commerce
  Organization Sheet that passes Layer 1 for the release it declares. Its
  `pagefront:catalogFeed` entries are the Feeds.
- **Feeds only.** Each entry's file, and the split files its
  `pagefront:availableFeeds` lists for the same market and language,
  transitively. The harvester does not walk `hasOfferCatalog` into
  collections and product sheets. A shop whose sheet lists no feed is
  recorded as `no_feed` and skipped.
- **Lint per declared release.** Every file goes through `validateAndLint`
  of [`@pagefront/lint-commerce`](../lint/), the commerce catalogue on the
  `@pagefront/lint-core` engine: Layer 1 against the schema the file's
  `release` bundles for a Feed, then the rules that apply from that
  release. The verdict, `clean`, `warnings`, `errors` or `invalid`, is a
  column on every row from that file. Rows from a Feed with errors are
  kept, marked. A file that is no Feed at all, or fails Layer 1, produces
  no rows.
- **The listed address is the identity.** A Feed is keyed by the address
  its entry lists, whatever address answered ("Identity and host rules"
  in [`feed.md`](../spec/feed.md#identity-and-host-rules)): a same-host
  redirect is a note on the `feeds` row, and a Feed served from another
  host is `invalid` and produces no row.
- **The linking contract.** A Feed whose `provider` does not name the
  organization sheet back, by `@id` and by `pagefront:sheetUrl`, the
  address the entry point listed whatever address answered, is
  `discarded`, as "Linking contract" in
  [`feed.md`](../spec/feed.md#linking-contract) says; so is a Feed whose
  `pagefront:market` or `inLanguage` differs from the entry that named
  it, the two being one shop's statements that disagree.
- **Elements.** An entry of `dataFeedElement` without `@id` is no element
  and a repeated `@id` is an error ("Element" in
  [`feed.md`](../spec/feed.md#element)): neither gets a row, the first
  entry of a repeat stands, and the run report counts both. The files of
  a split set that disagree on `pagefront:coverage` are no set: none of
  their elements gets a row, and the report counts them too.
- **The license.** A Feed's `license` says what a consumer may do with its
  data and text ("License" in [`feed.md`](../spec/feed.md#license)). The
  harvester keeps the rows of a Feed whose `license` is in the recognized
  set, read from `RECOGNIZED_FEED_LICENSES` of `@pagefront/lint-commerce`,
  the one copy of the set; a Feed with any other value, or none, is
  `license_read_only`: its `feeds` row carries the value and the reason,
  it produces no offer row, and the run report counts it.

## Running it

```
npm install            # at the repository root, once
npm run build -w @pagefront/harvest
node commerce/harvest/dist/cli.js run --shops commerce/harvest/shops.txt --out commerce/harvest/out --state commerce/harvest/state
node commerce/harvest/dist/cli.js report commerce/harvest/out/<run id>
```

`run` reads the shops file (default `shops.txt`), keeps its state under
`--state` (default `state/`), and writes one run folder under `--out`
(default `out/`), named by the run's clock. `--force` fetches a Feed
before its `expires_at`; `--no-parquet` writes the JSON Lines alone. A
schedule is whatever runs the command: the state folder carries the run to
the next one.

## What a run writes

One folder per run, `out/<run id>/`, holding four tables as JSON Lines,
each with a Parquet twin, and `report.json`. A run is a full snapshot:
every offer every listed shop publishes in its Feeds, as of the run. The
`retired` table is the one delta.

- `offers.<country>-<currency>.jsonl`: one file per market, one row per
  Feed element, the element flattened per [`SCHEMA.md`](SCHEMA.md). Each
  row's `feed_fetch_id` points at the `feeds` row of the fetch that read
  it.
- `shops.jsonl`: one row per shop: the host it answers from, the carrier
  that answered, the organization sheet, the outcome.
- `feeds.jsonl`: one row per Feed file: the HTTP answer, the envelope,
  the market, the coverage, the license, the declared count, the lint
  verdict.
- `retired.jsonl`: the offers a later complete Feed omitted, and the
  offers a withdrawn Feed alone carried, each with the fetch that proved
  it.
- `report.json`: counts per outcome, per verdict, per license and per
  market, what this run did to each file, the files per shop whose
  `expires_at` did not advance since the previous run, the elements that
  got no row and why, and the questions the run raised.
  `report <run dir>` prints it.

A file the run reads again gets a new `feeds` row and new offer rows. A
file it does not read again, because the server answered 304, because its
`expires_at` had not passed, because robots.txt kept it out, or because
the fetch failed, keeps the row and the offer rows of the fetch that last
read it, written again unchanged from the state: same `feed_fetch_id`,
same `harvested_at`, so the receipt on every row stays the fetch that read
it. `report.json` says which files were read and which stood.

JSON Lines is canonical, and the tests compare it byte for byte. The
Parquet twin is derived from each file by
[hyparquet-writer](https://www.npmjs.com/package/hyparquet-writer), and the
tests check it by row count, columns and values.

State lives in `state/<shop host>.json`: per feed URL, the last `ETag`,
`Last-Modified`, `generated_at`, `expires_at`, `dateModified`,
`numberOfItems`, `pagefront:coverage`, `license`, lint verdict, last successful
fetch, consecutive failures, the element ids, the split files it listed,
and the `feeds` row and offer rows of the fetch that last read it; per
offer `@id`, the feeds it was last seen in and the run that saw it there.
`state/` and `out/` are not tracked.

## Retirement

Retirement follows "Completeness" in [`feed.md`](../spec/feed.md#completeness)
and "Catalog feeds" in [`organization.md`](../spec/organization.md#catalog-feeds-any-role).
An offer last seen in a Feed is retired, `omitted`, when a later Feed set
from the same shop, market and language, declared `complete` by
`dateModified`, omits it. `complete` is unconditional: an empty complete
set states that the shop sells nothing in that market, and every offer of
the market is retired. Nothing is retired on the strength of a `partial`
Feed; of a set with a file whose extent is in doubt, a count that differs
from the elements (FEED-E-006), an element without exactly one Offer
(FEED-E-004), or a file that failed Layer 1, where an error on a row (a
currency, a language) marks the row and leaves completeness standing; or
of a set whose files differ in `generated_at`, two generations being no
set, a file read from state counting when its `generated_at` matches the
rest. An offer is retired, `withdrawn`, when the organization sheet no
longer lists the Feed it alone was in, or lists no Feed where it listed
some: the sheet fetch is the proof, and the Feed leaves the state. Nothing
is retired when the offer was seen this run in any file of that market and
language. Instants are compared as instants, whatever offset or precision
the publisher wrote. Where the spec is silent, the harvester retires
nothing and writes the case to [`QUESTIONS.md`](QUESTIONS.md).

## What a shop can expect

- Plain `GET` and nothing else, ever.
- One request at a time per shop.
- A `User-Agent` of `pagefront-harvest/<version> (+https://github.com/themachineweb/pagefront/tree/main/commerce/harvest#readme)`.
- `/robots.txt` read first, on the shop's host and on any other host a
  sheet or Feed is served from, and honoured on the sheet and feed paths:
  the group for `pagefront`, the product token of every Pagefront
  consumer, when there is one, else `*` ("robots.txt" in
  [`core/spec/discovery.md`](../../core/spec/discovery.md#robotstxt-normative)).
  A `Disallow` withdraws the declaration of that path: a root sheet it
  covers is not fetched and the next carrier is tried, a Feed it covers
  is not fetched and nothing is retired on that ground. A robots.txt that answers a server error, or does not answer, forbids
  every path, as RFC 9309 says.
- The `/.well-known/pagefront` resource and the `Pagefront:` line are
  followed only onto the shop's own host; a TXT record may point elsewhere.
- A conditional GET whenever the last answer carried an `ETag` or a
  `Last-Modified`, and no fetch of a Feed before its last `expires_at`
  unless forced. A Feed answered again with an `expires_at` that did not
  advance is counted in the run report, per shop: its publisher rebuilt
  nothing since the previous run.

## License

The harvester's code is Apache 2.0, like the lint packages; see
[`LICENSE`](LICENSE). The dataset's license is the set of its Feeds'
licenses: every `feeds` row carries the Feed's `license` and every
`offers` row its `feed_license`, and a row is redistributable under that
license, row by row. Every row in the dataset comes from a Feed whose
license is in the recognized set of "License" in
[`feed.md`](../spec/feed.md#license), the four identifiers that permit
indexing and redistribution; a Feed outside the set is read and kept out
of the dataset, with its reason on its `feeds` row. The content of every
row belongs to the shop that published it.

## Spec gaps

Every place the code has to choose because the specs do not say is an
entry in [`QUESTIONS.md`](QUESTIONS.md): the situation, what the
harvester does for now, and which spec section should answer it. The
harvester changes no spec; the answers come as their own pull requests.

## Tests

`npm test` here, or at the repository root, builds the package and runs
`test/*.test.mjs` offline against the fixture shop of
`test/fixture-shop.mjs`: a shop served from the files of `test/shop/`
through an in-process `fetch`, with the entry point by each carrier in
turn, an organization sheet, a complete Feed, a partial Feed, a split
set, a file that fails Layer 1, a Feed with warnings, a Feed with a
repeated element, a Feed whose language differs from its entry, and two
Feeds whose license is outside the recognized set, one by identifier and
one by URL. The scenarios in
`test/scenarios.mjs` replay runs against it; `test/expected/` holds their
tables and `node test/bless-expected.mjs` regenerates them, deliberately,
after a change that alters the dataset. The layout follows
[`commerce/lint/test/`](../lint/test/).
