### Shopify

- Documentation: https://shopify.dev/docs/api/shopify-cli (its `store`,
  `app` and `theme` commands), https://shopify.dev/docs/api/admin-graphql ,
  https://shopify.dev/docs/apps/build/cli-for-apps/app-configuration ,
  https://shopify.dev/docs/apps/build/online-store/app-proxies ,
  https://shopify.dev/docs/storefronts/themes/architecture/templates/json-templates ,
  and the pages the chat prompts' sections below link. Every page is
  readable as Markdown at its address plus `.md`.

#### Access

All through the Shopify CLI (`npm install -g @shopify/cli`, version 5.1 or
later), which keeps every token itself: no Shopify key goes in `.env`.

- **The CLI's login**, `shopify auth login`, in a browser, by an account
  that is the store's owner, or its staff or collaborator with the Themes
  permission and app development permission. It gives the `theme` and `app`
  commands. Checked in LOOK by `shopify theme list --store
  <store>.myshopify.com --json` and by `shopify organization list --json`,
  which lists the account's organizations, among them the store's: the
  theme commands can work while the account login the `app` commands need is
  missing. `app init` and `app deploy` may still ask for a browser sign-in of
  their own: run them without `--no-input`, so the CLI can open it, and tell
  the person to sign in with the account that owns the store's organization.
- **The store's data**, `shopify store auth --store <store>.myshopify.com
  --scopes
  read_products,write_products,read_markets,read_locales,read_content,write_online_store_pages,read_online_store_navigation,write_online_store_navigation`,
  in a browser, by the store's owner or staff. Every query then goes through
  `shopify store execute --store <store>.myshopify.com --query-file <file>
  --json`, which refuses changes unless given `--allow-mutations`: give it
  only for the mutations under "Changes". Approving again adds scopes to
  those already granted; it never removes one. Checked in LOOK by
  `currentAppInstallation { accessScopes { handle } }`. When `store execute`
  is refused (`Token refresh failed`, a missing scope), ask the person to run
  `store auth` with this list; never the scope list the CLI's error suggests,
  which is the one saved from an earlier approval and may be wider.
- **The app's installation** (SERVE step 4): one click, by the store's
  owner or staff; Shopify has no command or API that installs an app.
- **An app from before**: no command lists an organization's apps without
  risk (`shopify app config link` offers to create one: never run it). When
  STATE lists no app, the plan gives the Dev Dashboard's app list,
  `https://dev.shopify.com/dashboard/<org id>/apps`, and asks the person to
  say with their yes whether an app named `Pagefront sheets` is there. One
  is, and STATE does not list it: it is not yours (rule 7); stop and report.
- `<store>.myshopify.com` is the store's own Shopify address, not its
  custom domain. Look for it in the page's scripts (a `Shopify.shop` value);
  Shopify does not document that value, so say in the report where you
  found it. If it is not there, ask for it in the ACCESS message.
- **A closed store** (every address redirecting to `/password`): its pages
  are read with the storefront password, the visitors' password the
  merchant set under Online Store › Preferences (not an admin password), as
  `SHOPIFY_STOREFRONT_PASSWORD` in `.env`. Your scripts post it to
  `<origin>/password` (`form_type` `storefront_password`, `password`) and
  keep the session's cookie; the app proxy answers in that session too.
  Pagefront's Check cannot pass the password: CHECK runs as the check
  prompt's "A closed shop" says, in that session, and its report opens by
  saying the result is partial.
- CLI output in `--json` may be followed by a line that is not JSON: read
  the first JSON value and ignore what follows.

#### Reading the shop

As the write prompt's Shopify section says:

<!-- include write-platform-shopify.md from="- **How it shows itself**" to="- **Not readable**" -->
<!-- include write-platform-shopify.md from="- **On its own front**" to="" -->
With the store's data (`store execute`), the Admin API also states, and the
write prompt's "Not readable" no longer holds:

- **Sets filled by a rule**: a collection whose `ruleSet` is not null. A
  `collection` gets no sheet; a `category` keeps its sheet with an
  `expires_at` (COLLECTION SHEETS).
- **On sale**: `productByIdentifier(identifier: { handle })` `status`
  other than `ACTIVE`: no sheet. `onlineStoreUrl` is null on a closed store
  for every product, so it says nothing there.
- **Combined listings** (Shopify Plus): read each product's
  `combinedListingRole`. `PARENT` is a product that groups other products
  (its children) by an option and, in Shopify's words, "can't be purchased"
  and has no inventory of its own: no sheet; the plan names it with that
  reason. `CHILD` is a product like any other: its sheet as usual. No sheet
  states the grouping. This rests on Shopify's documentation
  (https://shopify.dev/docs/apps/build/product-merchandising/combined-listings),
  untested on a store: say so in the report when the store has one.
- **The tax basis**: the store's markets, `markets` each with
  `priceInclusions { inclusiveTaxPricingStrategy }`:
  `INCLUDES_TAXES_IN_PRICE` is valueAddedTaxIncluded true,
  `ADD_TAXES_AT_CHECKOUT` false, for that market's countries;
  `INCLUDES_TAXES_IN_PRICE_BASED_ON_COUNTRY` states no single basis: no
  flag. Where `priceInclusions` is null, `shop { taxesIncluded }` states it
  for the whole store.
- **The countries sold to**: each active market's countries,
  `conditions { regionsCondition { regions { nodes { … on MarketRegionCountry { code } } } } }`.
  A market names its countries: areaServed is that list, with the market's
  tax basis.
- **Identifiers**: as the section above says, the variant's `sku`, and its
  `barcode` by its digit count.
- **Languages**: `shopLocales` lists the store's languages and its primary
  one; the sheets are written in the primary one.

A store on its own front (the section's "On its own front") gets its sheets
written, but its pages are not the theme's and the app proxy does not reach
them: say so in LOOK, and the plan stops after WRITE.

**Variants, on this route (rule 4)**: each variant's price and
availability are the product's `.js` data (`price`, `compare_at_price`,
`available`, as above), which is the storefront's own data in the currency
the page shows. The product's page, fetched once, checks the variant it
displays: its rendered price and availability against that variant's. A
variant's url is the product page with `?variant=<the variant's id>`, never
fetched. The Admin API's amounts are not used for the price.

#### Changes

- **An app**, `Pagefront sheets`, created with `shopify app init --name
  "Pagefront sheets" --organization-id <id> --template none --path run/app`
  in the store's own organization (the Dev Dashboard's address,
  `dev.shopify.com/dashboard/<id>`, names it; a custom app made in another
  organization needs an IP allowlist before it can be installed). The
  template adds files and settings the app must not carry: replace its
  `shopify.app.toml` whole with this, keeping the `client_id` it was given,
  and deploy from a folder holding only that file and a `package.json`:

  ```toml
  client_id = "<as created>"
  name = "Pagefront sheets"
  application_url = "https://shopify.dev/apps/default-app-home"
  embedded = false

  [access_scopes]
  scopes = "write_app_proxy"

  [auth]
  redirect_urls = [ "https://shopify.dev/apps/default-app-home/api/auth" ]

  [webhooks]
  api_version = "<the latest stable version>"

  [app_proxy]
  url = "<the Worker's address>"
  prefix = "apps"
  subpath = "pagefront"

  [network_access]
  allowed_sources = [ "<the Worker's address>" ]
  ```

  `shopify app deploy --path <that folder> --allow-updates --json` releases
  it. Then the one click: give the person the app's page in the Dev
  Dashboard, `https://dev.shopify.com/dashboard/<org id>/apps/<app id>`
  (`app init` prints both ids): on a development store "Test app" (Shopify's
  documentation says "Install app"), the store, "Install"; the approval
  screen asks for the app proxy alone. A page "Find this app in the pages
  where you work" follows: expected, the app has no screen. Undo: uninstall
  it (Settings › Apps), delete it in the Dev Dashboard.
- **Metafield definitions** `custom.pagefront_sheet` (below), and their
  values. Undo: `metafieldDefinitionDelete` with
  `deleteAllAssociatedMetafields: true`, for definitions this run created;
  otherwise `metafieldsDelete` on the values.
- **One URL redirect**, `/.well-known/pagefront`. Undo: `urlRedirectDelete`.
- **A copy of the live theme** with the link code, published: below. Undo:
  publish the theme that was live before (its id is in `changes.jsonl`);
  the copy stays in the theme library until the person deletes it.

#### Forwarding (SERVE step 4)

The serve prompt's forwarding, made by the CLI as above:

<!-- include serve-platform-shopify.md from="- **Forwarding**" to="- **Dev Dashboard" -->
<!-- include serve-platform-shopify.md from="- Tell the merchant not to" to="" -->
Check the forwarding through the store's domain once the app is installed
(on a closed store, in the password session).

#### Links (LINK)

The link prompt's field and code:

<!-- include link-platform-shopify.md from="- **Pages with a field**" to="- **Sign the code runs**" -->
<!-- include link-platform-shopify.md from="- **What Shopify cannot do**" to="- **Admin, in English" -->
On the code route, through the Admin API and the CLI:

1. **The field**: `metafieldDefinitionCreate`, for each owner type the
   sheets need (`PRODUCT`, `COLLECTION`, `PAGE`, and `SHOP` when the
   organization page is the homepage): name `Pagefront sheet`, namespace
   `custom`, key `pagefront_sheet`, type `url`, `access { storefront:
   PUBLIC_READ }`. A definition already there with that namespace and key:
   use it if its type is `url`; otherwise stop and report.
2. **The values**: `metafieldsSet`, at most 25 per call, each `ownerId` the
   product's, collection's or page's id (the shop's for the homepage), the
   value the sheet's address. Read them back.
3. **The theme copy**: `shopify theme duplicate --theme <live id> --name
   "Pagefront links" --force --json`. The copy's id is the response's
   `theme.id`, never `originalTheme.id` (the live one). Before any push,
   check with `shopify theme list --id <copy id> --json` that its `role` is
   `unpublished`; never push to a theme whose role is `live`. `shopify theme
   pull --theme <copy id> --path run/theme`.
4. **The code, in the copy**: `layout/theme.liquid`, the head link's code
   on a new line just above `</head>`. The body link's code goes where the
   link prompt places it, in the copy's JSON templates: find the theme's
   own Custom liquid block and section, the block and section types whose
   schema (in `sections/` and `blocks/`) has a setting of type `liquid`, and
   use their type and that setting's `id` as the schema states them. On each
   product template a product uses (a product's `templateSuffix`: `null` is
   `templates/product.json`, `x` is `templates/product.x.json`), add the
   block to the section that holds the description block, placed right
   after it in that section's `block_order`; on the collection and page
   templates, a section placed right after the one that prints the
   description, in `order`; on `templates/index.json` when the organization
   page is the homepage, a section at the end of `order`. A JSON template
   may open with a comment: keep it. A theme with no such block or section
   gets the head link alone, said in the report. Push only those files:
   `shopify theme push --theme <copy id> --path run/theme --nodelete --only
   <file> …`; its `issues` must be empty.
5. **Publish** the copy, part of the plan: `shopify theme publish --theme
   <copy id> --force`, after checking the copy at its preview address
   (`<origin>/?preview_theme_id=<copy id>` on each kind of page with a set
   field) prints the head link. Record the theme that was live.
6. **The entry point**: `urlRedirectCreate` with `path`
   `/.well-known/pagefront` and `target` the root's address as a path on the
   store (`/apps/pagefront/commerce/organization/<id>.<lang>.json`), when
   LOOK found a root and no such redirect; one there with another target:
   `urlRedirectUpdate`.

#### Checking (CHECK)

<!-- include check-platform-shopify.md from="- **Sheet path**" to="" -->
#### What stays the person's (report)

<!-- include link-platform-shopify.md from="- **What stays the merchant's**" to="" -->
- The store's data access stays granted to the Shopify CLI until the person
  uninstalls the app "Shopify CLI Connector" (Settings › Apps); the CLI's
  login until `shopify auth logout`.
