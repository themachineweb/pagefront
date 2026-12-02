### WooCommerce

- Documentation: https://developer.woocommerce.com/docs/apis/store-api/ ,
  https://woocommerce.github.io/woocommerce-rest-api-docs/ ,
  https://developer.wordpress.org/rest-api/reference/ (its Plugins and
  Application Passwords pages), https://developer.wordpress.org/plugins/hooks/ ,
  and Code Snippets' own REST routes (namespace `code-snippets/v1`, listed in
  the shop's REST index once the plugin is active).

#### Access

- **One application password**, for a WordPress user with the
  administrator role: Users › Profile, "Application Passwords", a name such
  as `Pagefront`, "Add Application Password"; WordPress shows it once. In
  `.env`: `WP_USER=<that user's login>` and `WP_APP_PASSWORD=<the
  password>`. Sent as HTTP Basic credentials over HTTPS to the REST API
  (`<origin>/wp-json/`). WordPress offers it only over HTTPS, and only where
  the REST index's `authentication` lists `application-passwords`.
- It acts with the administrator's full power: WordPress has no narrower
  one. Rule 7 is the limit; say so in the plan. At the end, the person
  revokes it on the same screen ("Revoke").
- Checked in LOOK by `GET /wp-json/wc/v3/settings/general` and `GET
  /wp-json/wp/v2/plugins`, both `200`.

#### Reading the shop

As the write prompt's WooCommerce section says:

<!-- include write-platform-woocommerce.md from="- **How it shows itself**" to="- **Not readable**" -->
With the application password, the REST API (`/wp-json/wc/v3/…`) also
states, and the write prompt's "Not readable" no longer holds:

- the GTIN: the product's and each variation's `global_unique_id` ("GTIN,
  UPC, EAN or ISBN"), by its digit count: 13 in gtin13; 8, 12 or 14 in gtin;
  empty is none;
- the tax basis: `settings/general` `woocommerce_calc_taxes`; when it is
  `yes`, `settings/tax` `woocommerce_tax_display_shop` states how shop prices
  are displayed: `incl` is valueAddedTaxIncluded true, `excl` false. When
  taxes are off, the store states no basis: no flag;
- the countries sold to: `settings/general` `woocommerce_allowed_countries`
  (`all`, `all_except`, `specific`), with
  `woocommerce_specific_allowed_countries` listing the countries for
  `specific`. Only `specific` names the market: areaServed is that list.
  `all` and `all_except` name none.

The Store API stays the source of the product's data as the section above
says; the REST API adds only these three.

**Variants, on this route (rule 4)**: each variation's price and availability
are the Store API's (`prices`, `is_in_stock`, `is_on_backorder`). The product's
page, fetched once, checks every variation: the rendered price in
`data-product_variations` (its `price_html`) and its `is_in_stock`, as
"Displayed prices" says. A product whose page carries no
`data-product_variations` (more than 30 variations) is checked on the
variation it shows, if any. A variation's url is built as "A variant's page"
says, never fetched: it is the product page with the variation's attribute
values, and its identifiers are the REST API's. A store on its own front (the
section's "On its own front") gets its sheets written, but serving and
linking work through WordPress's own pages, which that front does not serve:
say so in LOOK, and the plan stops after WRITE. A coming-soon store
(`woocommerce_coming_soon`) shows its coming-soon page to every request your
scripts make: say so in LOOK and stop; the person launches the store first.

**The Additional information table is not text to read (TEXT FACTS)**: the
product page's table `woocommerce-product-attributes` (the "Additional
information" tab) prints the product's own data, its weight, its dimensions
and its attributes, which the build already takes from the Store API
(`weight`, `dimensions`, `attributes`). The text read for its facts leaves
that table out; a fact found only there is a gap in the build, reported, never
a text fact. Each reading batch is given this paragraph with TEXT FACTS.

**The Shop page is no set**: the page the REST API's `settings/products`
names as `woocommerce_shop_page_id` ("Shop page") lists every product. It
gets no sheet: the organization sheet lists the top-level categories, and the
Shop page has no members of its own. The plan and the report name it among
what gets no sheet, with that reason.

#### Changes

- the plugin Code Snippets (by Code Snippets Pro, wordpress.org slug
  `code-snippets`), installed and activated if it is not there: `POST
  /wp-json/wp/v2/plugins` with `slug` and `status` `active`; or activated
  if installed and inactive (`POST /wp-json/wp/v2/plugins/code-snippets/code-snippets`,
  `status` `active`). Undo: deactivate it (and delete it if this run
  installed it);
- two snippets, made through `POST /wp-json/code-snippets/v1/snippets`
  (`name`, `code`, `scope` `global`, `active` false), then `POST
  …/snippets/<id>/activate`: `Pagefront: sheet server` and `Pagefront:
  links`. Code Snippets refuses code that does not parse: the response's
  `code_error` says why, and the snippet stays inactive; fix it and save
  again (`POST …/snippets/<id>` with the new `code`). A snippet with that
  name from an earlier run is updated in place, never duplicated. Undo:
  deactivate, then delete;
- the field `pagefront_sheet` on each product, category and page the sheets
  name. Undo: set it empty.

#### Forwarding (SERVE step 4)

The serve prompt's forwarding, with one change for the code route:

<!-- include serve-platform-woocommerce.md from="- **Forwarding**" to="- **Admin, in English" -->
- On the code route the snippet answers on `parse_request`, at priority 0,
  instead of through the rewrite API: a rewrite rule needs the Permalinks
  screen saved, which no one does here. It runs before WordPress's canonical
  redirect (`template_redirect`), so no trailing slash is added, and it
  reads the request's path, undecoded, from `REQUEST_URI`. The snippet
  sets the status itself (`status_header`), sends the headers, writes the
  body except on `HEAD`, and exits.

#### Links (LINK)

The link prompt's code, written as the snippet `Pagefront: links`, the
field set through the REST API:

<!-- include link-platform-woocommerce.md from="- **Pages with a field**" to="- **Sign the code runs**" -->
- On the code route the same snippet also registers the field for the REST
  API, so you set it there: `register_post_meta` on `product` and `page`, and
  `register_term_meta` on `product_cat`, key `pagefront_sheet`, type
  `string`, single, `show_in_rest` true, `auth_callback` the capability to
  edit that object (`edit_post` for that post, `manage_product_terms` for a
  category). Then:
  - a product: `PUT /wp-json/wc/v3/products/<id>` with `meta_data`
    `[{"key": "pagefront_sheet", "value": "<address>"}]` (a product already
    carrying the key: its entry's `id` with the new value);
  - a category: `POST /wp-json/wp/v2/product_cat/<id>` with `meta`
    `{"pagefront_sheet": "<address>"}`;
  - a page: `POST /wp-json/wp/v2/pages/<id>` with `meta`
    `{"pagefront_sheet": "<address>"}`.
  Read each back before going on.
- The category field on the edit screen stays, so the merchant can change
  it by hand later.
- The `the_content` filter also runs while WordPress builds an excerpt from
  the description (`wp_trim_excerpt`), which a block theme's Post Excerpt
  block does on a product with no short description: the sentence would
  land in that excerpt, stripped of its link, and the description would get
  none. The filter adds nothing while `doing_filter( 'get_the_excerpt' )`
  holds, and the sentence prints once, in the description.

<!-- include link-platform-woocommerce.md from="- **Sign the code runs**" to="- **The body link part of the code**" -->
<!-- include link-platform-woocommerce.md from="- **Entry point**" to="- **Removing a declaration**" -->
#### Checking (CHECK)

<!-- include check-platform-woocommerce.md from="- **Sheet path**" to="" -->
#### What stays the person's (report)

- A theme or plugin change that stops `the_content` or
  `woocommerce_archive_description` from running drops the body link; a
  `robots.txt` written by an SEO plugin drops the `Pagefront:` line (the
  person adds it there).
- To remove a page's declaration: empty its field (product: Custom Fields;
  category: "Pagefront sheet" on its edit screen; page: Custom Fields).
- Revoke the application password when the run is over; the next run needs
  a new one.
