# Pagefront prompts

The prompts that put a shop's Pagefront sheets online, by two routes:

- `chat-route/`: the prompts a merchant hands to a chat assistant to write
  Pagefront sheets, then to serve them on the shop's own domain, then to
  link them from the shop's pages, then to check that an agent finds them.
  The site renders them; this folder is the source.
- `code-route/`: one prompt per platform that a developer hands to a code
  assistant with a terminal, which runs the four phases on a whole
  catalogue in one run, through the platforms' APIs and command-line tools.
  The site renders each at `/pagefront/publish/code-assistant/<platform>`.

`build.py` builds both routes; `CHANGELOG.md` records both. The paths below
are in `chat-route/` unless they name `code-route/`.

## What the chat route holds

The write phase:

- `write-core.md`: the shared body of the write-phase prompts; `<!-- platform -->`
  marks where the platform section goes.
- `write-platform-generic.md`, `write-platform-shopify.md`,
  `write-platform-woocommerce.md`: one section per platform, read into
  `write-core.md` at the marker.
- `write-<platform>-chat.md`: the three built write prompts, `write-core.md` plus
  one platform section. They are committed, so the site build never runs
  Python and a reader gets the prompt as served.

The serve phase, which puts the sheets the write phase handed over
(`commerce.zip`) online on the shop's domain, through Cloudflare R2, a
Worker and the platform's forwarding:

- `serve-core.md`: the shared body of the serve-phase prompts, with the
  same marker. Its SCREENS section and the platform sections' admin paths
  are dated observations of the dashboards, which go stale when the
  dashboards change.
- `serve-platform-shopify.md`, `serve-platform-woocommerce.md`: one
  section per platform, each walked end to end before it got a section.
- `serve-platform-generic.md`: the section for a shop on any other
  platform. The forwarding, the one platform step, goes to whoever runs
  the site as a brief with the contract and what the platform's
  documentation says; it has been walked on no shop. A shop on a headless
  front needs a developer: the code route writes its sheets and stops
  there, since the platform's forwarding does not reach that front.
- `serve-<platform>-chat.md`: the three built serve prompts.

The link phase, which makes the served sheets findable from the shop's
pages per Discovery: the merchant pastes each sheet's address into a field
of its page, and one piece of code prints the declaration on every page
whose field is set:

- `link-core.md`: the shared body of the link-phase prompts, with the same
  marker.
- `link-platform-shopify.md`, `link-platform-woocommerce.md`: one section
  per platform, its admin paths dated observations. WooCommerce was walked
  end to end; Shopify for one product on a development store, its
  entry point redirect on the same store on 2026-11-10, and the homepage
  (the Shop metafield and the home template's section) on 2026-11-24, so
  its collection and page definitions and the public checks on an open
  store are untested.
- `link-platform-generic.md`: the section for a shop on any other
  platform. The field and the code go to whoever runs the site as a brief
  with the contract and what the platform's documentation says; a
  merchant with no one pastes the body sentence into each description, and
  the entry point falls back to a DNS TXT record. It has been walked on no
  shop.
- `link-<platform>-chat.md`: the three built link prompts.

The check phase, a one-off audit of what the three phases put online, as
an agent finds it: from the shop's homepage, the entry point, the
organization sheet, every collection and product sheet the tree leads to,
the links between them both ways, the Check on each page. It needs no
file and changes nothing; its report names what to fix and the phase that
fixes it:

- `check-core.md`: the shared body of the check-phase prompts, with the
  same marker.
- `check-platform-shopify.md`, `check-platform-woocommerce.md`: one
  section per platform. WooCommerce was walked end to end on an open
  store on 2026-11-16; Shopify on a password-protected development store
  the same day, read through the merchant's browser session, so the Check
  on Shopify pages and its warning on the entry point's `301` are
  untested on an open store.
- `check-platform-generic.md`: the section for a shop on any other
  platform. It expects nothing of the platform and records what the Check
  finds. It has been walked on no shop.
- `check-<platform>-chat.md`: the three built check prompts.

## What the code route holds

One prompt per platform for the four phases (write, serve, link, check),
run as LOOK, PLAN (one approval), WRITE, SERVE, LINK, CHECK and CLOSE, with
its state kept in a working folder so a stopped run resumes and a later run
is an addition:

- `code-route/code-core.md`: the shared body; `<!-- platform -->` marks
  where the platform section goes.
- `code-route/code-platform-shopify.md`,
  `code-route/code-platform-woocommerce.md`: one section per platform.
- `code-route/code-<platform>.md`: the two built code prompts.

Every passage the code route shares with the chat route is not retyped:
an `<!-- include FILE ... -->` line in a code source copies it from the
chat route's source at build time (`build.py` gives the forms), and the
build fails where an included passage has moved. The code route states
where it replaces a chat rule, at the place the rule applies: a key with
write access within a closed list of changes, one approval, a closed
Shopify store's password read from `.env`, and the variants' price and
availability from the platform's data with the page checking them. Its
build script looks up the country of origin's code in ISO 3166-1, as the
Product spec's "Country of origin" says.

Walked with one code assistant, on test stores loaded with generated
products whose true data is known: Shopify on a password-protected
development store on 2026-11-27 and rerun as an addition on 2026-12-01;
WooCommerce on an open store on 2026-12-01. Not walked: Shopify on the
variant reading from the storefront's product data, one page per product
and the text read in batches; the changes made after the WooCommerce walk
(the country of origin, the Additional information table, the Shop page,
the combined-listing parent); `undo.md`, written and never run; the hosted
Check on an open Shopify store.

## What the folder root holds

- `write-feed-from-sheets.md`: the producer prompt for Commerce Catalog
  Feeds ([`../spec/feed.md`](../spec/feed.md)): given a shop's
  Organization sheet, it walks `hasOfferCatalog`, the collection sheets and
  the product sheets, emits one Feed per market and language, and writes
  the Organization sheet again with the Feeds' `pagefront:catalogFeed`
  entries. It stands
  alone, outside both routes: a Feed is derived from published sheets, so
  the prompt has no platform section and no built variants, and the site
  renders it from release 0.7.0 at the Feed spec's page. It carries the
  set's version like every prompt.

## Rebuilding

After editing a core or a platform section of either route:

```
python3 commerce/prompts/build.py
```

Commit the sources and the fourteen outputs together. A pull request that
edits a source without rebuilding leaves the built prompt behind the
source; a chat source edit can change a code prompt through its includes.

## Versioning

Prompts version the way the rule catalogue does: a semver of their own,
independent of the commerce release, stating which release they target.
The version is the second line of every prompt's header block:

```
- Prompt set 1.38.0, for commerce release 0.7.0.
```

The whole set shares one version. The rule:

- A change to what a prompt asks for or produces is a minor.
- Wording that changes no behaviour is a patch.
- A change of target commerce release is a minor. A commerce release
  rebuilds the prompts for it (schema URLs, spec versions, the target
  release line), bumps the set and adds a changelog entry; see "Releasing"
  in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

Changes are recorded in [`CHANGELOG.md`](CHANGELOG.md): a change lands
with its version bump, its entry and the entry's date in the same pull
request. The set is tagged `commerce-prompts-v<semver>` at a commerce
release, which rebuilds the prompts, and at any other time the owner wants
to cite a set; a tag goes on a commit that is already on `main` and carries
the version the prompts state, following the `lint-*` tag pattern in
`CONTRIBUTING.md`. Nothing is published by the tag; the site serves the
prompts from `main`.

## Where the site renders them

- The built write prompts: `/pagefront/publish/write/<platform>`, for
  `shopify`, `woocommerce` and `generic` (a shop on any other platform),
  each with a markdown twin at the same path plus `.md`.
- The built serve prompts: `/pagefront/publish/serve/<platform>`, for
  `shopify`, `woocommerce` and `generic` (a shop on any other platform),
  each with a markdown twin at the same path plus `.md`.
- The built link prompts: `/pagefront/publish/link/<platform>`, for
  `shopify`, `woocommerce` and `generic` (a shop on any other platform),
  each with a markdown twin at the same path plus `.md`.
- The built check prompts: `/pagefront/publish/check/<platform>`, for
  `shopify`, `woocommerce` and `generic` (a shop on any other platform),
  each with a markdown twin at the same path plus `.md`.
- The code route's prompts (`code-route/code-<platform>.md`):
  `/pagefront/publish/code-assistant/<platform>`, for `shopify` and
  `woocommerce`, each with a markdown twin at the same path plus `.md`;
  `/pagefront/publish/code-assistant` is the brief that leads to them.
