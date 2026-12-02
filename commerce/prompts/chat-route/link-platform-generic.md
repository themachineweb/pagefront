### Any other shop

- **When this section applies**: to a shop on a platform with no link
  prompt of its own. Two platforms have one, and a shop on either is sent
  to it: when the merchant names Shopify or WooCommerce in answer to the
  first question below, stop there; when they name another platform, or do
  not know, and the homepage at Step 1 shows the signs of one of the two
  (WooCommerce: a `<link rel="https://api.w.org/">` in the head whose REST
  index lists `wc/store/v1`; Shopify: `<origin>/products/<handle>.js`
  answering with the product as JSON), stop at Step 1 and say what you
  saw. Either way: give that platform's link prompt's address
  (https://themachineweb.org/pagefront/publish/link/woocommerce or
  https://themachineweb.org/pagefront/publish/link/shopify), which gives
  its field and its code step by step, and ask the merchant to run it with
  the same archive.
- Documentation: the platform's own, found from the name the merchant
  gives (Step 2): its pages on a field or metadata a page can carry, on
  code added to a page's head or to the template that prints its pages, on
  response headers, on a redirect from one address of the domain to
  another, and on `robots.txt`. Where you can find none, the brief says so
  and carries the contract alone; rule 2's stop is for Discovery.
- Check prompt: none for other platforms yet. The publishing page,
  https://themachineweb.org/pagefront/publish, says what the check step
  does.
- **Two more questions** (rule 1), one at a time, after the merchant's word
  on first linking or addition. On a first linking: "Which platform or
  software serves your shop's pages? Its name, and the hosting company if
  you know it." Then wait. If they do not know, read the homepage for what
  renders it (a `generator` meta tag, the response headers), use what you
  find, and say in the report that it is your reading of the page. Then,
  on a first linking and on an addition where a page needs linking: "Who
  makes changes to your site's code and settings: someone you can hand a
  short brief to, or no one?" Then wait. The answer picks the path below.
- **Signs**: none required. The homepage must answer on the origin without
  redirecting to another host. A homepage showing a password form or a
  coming-soon page in place of the shop, whatever puts it there: closed, as
  "A closed shop" says.
- **Sheet path**: `/pagefront`.
- **Pages**: every page a sheet in `commerce.zip` names, of the three
  kinds (a product, a category or collection, the organization page). No
  page is left out for want of a field: the brief asks for one.
- **The field, the code and the admin**: this section gives none, and you
  guide no one through the platform's admin. Step 3 has two paths, by the
  merchant's answer to the second question. Each path's steps replace
  steps 2 to 4 of Step 3; step 1, the kit, stays on a first linking.
- **With someone to hand a brief to**: one step. The brief,
  `pagefront-linking-brief.md` in the kit (on an addition, a new brief
  listing only the pages with something to do, offered in the step): open
  it, hand it to whoever runs the site, and say when they report it done.
  Then CHECKS, in full. Where they report that the entry point can be made
  neither way, give the DNS step below. The brief, in plain words, holds:
  - The list: each page's address and its sheet's address, exactly as the
    sheets state them, and nothing on any other page.
  - What each listed page prints. In `<head>`, exactly one
    `<link rel="alternate" type="application/pagefront+json" href="<sheet address>">`.
    At the end of the page's description, in running text, the sentence
    for its kind ("The body link"), with the anchor's `rel="alternate"`,
    `type="application/pagefront+json"` and the same address; the
    sentences are the merchant's to change, and the body link is theirs to
    leave out. Where the site can set response headers,
    `Link: <sheet address>; rel="alternate"; type="application/pagefront+json"`
    on `GET` and `HEAD` of the page, on the page's final answer, never on a
    redirect. The address exactly as listed, and no link at all on a page
    with no address.
  - How, where it can be done: a field per page that the merchant can fill
    in the admin, the code printing from it only an address that starts
    with `<origin>/pagefront/commerce/` (rule 4), so a later sheet needs no
    one else. Where that cannot be, the addresses go in as listed, and a
    later run hands over a new list.
  - The entry point, when Step 1 found a root: `<origin>/.well-known/pagefront`,
    with and without a trailing slash, on `GET` and `HEAD`, answering
    `303 See Other` with `Location` the root's address; where no such
    address can be made, the line `Pagefront: <root's address>` in
    `robots.txt`. Where neither can be made, the brief asks to say so: the
    merchant then sets a DNS record (below).
  - What the platform's documentation says, where you found a way: each
    feature as the documentation names it, the pages you read as links,
    the settings as the documentation writes them. Where you found none,
    say so; the contract above is what to ask for.
  - How to tell it works: CHECKS 1 and 3 on one page, as addresses to open
    and what to look for in the page's source; CHECKS 4 as its addresses.
- **With no one**: the body link alone, pasted by the merchant, one step
  per kind of page as Step 3's step 3 says, with the sentence in place of
  the address: under each page's name, in its own code block, the sentence
  for its kind with the anchor and the page's sheet address filled in. The
  step says where it goes: at the very end of the page's description, in
  the admin's editor, in its HTML or source view where the editor has one,
  so that the anchor keeps its `rel` and `type`. Check: CHECKS 1 on each
  page of the kind, expecting no head link and the body link as the
  declaration. An editor that drops the anchor's `rel` or `type` shows
  there: that page is reported as not linked, and the report says the
  editor keeps no such link, so the head link needs someone to add it.
  Then the DNS step, when Step 1 found a root. The report says, once, that
  the pages carry no head link, the recommended carrier, and what someone
  running the site would add (the contract above).
- **The DNS step**, the entry point when `/.well-known/pagefront` and
  `robots.txt` are available to no one: one step, at the domain's DNS, in
  the account where the merchant manages the domain (the registrar or the
  DNS host). Add a TXT record: name `_pagefront.<host>`, `<host>` the
  origin's host (`_pagefront.shop.merchant.com` for
  `https://shop.merchant.com`; some forms take the part before the domain
  alone, `_pagefront.shop`, or `_pagefront` for a bare domain); value the
  root's address in full. A storefront reachable on two hosts (`www` and
  the bare domain) that does not redirect one to the other needs a record
  at each. Say that a new record can take from minutes to hours to show.
  Check, by address: `https://cloudflare-dns.com/dns-query?name=_pagefront.<host>&type=TXT`
  with the request header `Accept: application/dns-json` answers JSON
  whose `Answer` holds the root's address; opened in a browser without the
  header, the same address shows the same JSON. CHECKS 4 is this check.
- **Sign the code runs**: none; CHECKS tell.
- **Entry point**: as the brief obtains it, or the DNS record. Its checks,
  at full addresses: `<origin>/.well-known/pagefront` and
  `<origin>/.well-known/pagefront/` answer `303` with `Location` the root's
  address; or `<origin>/robots.txt` holds the `Pagefront:` line; or the DNS
  check above. Where the brief's taker reports the `303` as another
  redirect status, the Check warns on that line: say so once, in the
  report.
- **Removing a declaration** (report, what stays the merchant's): empty
  the page's field where there is one, or take the sentence out of the
  description; a sheet moved, the same with the new address; the root
  moved, the redirect's target, the `robots.txt` line or the record's
  value.
