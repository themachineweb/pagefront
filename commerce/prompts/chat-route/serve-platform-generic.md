### Any other shop

- **When this section applies**: to a shop on a platform with no serve
  prompt of its own. Two platforms have one, and a shop on either is sent
  to it: when the merchant names Shopify or WooCommerce in answer to the
  question below, stop there; when they name another platform, or do not
  know, and the homepage at Step 1 shows the signs of one of the two
  (WooCommerce: a `<link rel="https://api.w.org/">` in the head whose REST
  index lists `wc/store/v1`; Shopify: `<origin>/products/<handle>.js`
  answering with the product as JSON), stop at Step 1 and say what you
  saw. Either way: give that platform's serve prompt's address
  (https://themachineweb.org/pagefront/publish/serve/woocommerce or
  https://themachineweb.org/pagefront/publish/serve/shopify), which gives
  its forwarding step by step, and ask the merchant to run it with the
  same archive.
- Documentation: the platform's own, found from the name the merchant gives
  (Step 2): its pages on forwarding one path of the shop's domain to another
  address, a feature its documentation may call a proxy, a reverse proxy,
  a rewrite, or a redirect that keeps the address. Where you can find none,
  the brief says so and carries the contract alone; rule 2's stop is for
  Cloudflare's pages.
- Link prompt: none for other platforms yet. The publishing page,
  https://themachineweb.org/pagefront/publish, says what the link step does.
- **One more question** (rule 1), on a first setup, after the merchant's
  word on first setup or addition: "Which platform or software serves your
  shop's pages? Its name, and the hosting company if you know it." Then
  wait. If they do not know, read the homepage for what renders it (a
  `generator` meta tag, the response headers), use what you find, and say
  in the report that it is your reading of the page. On an addition the
  forwarding is in place: no question.
- **Signs**: none required. The homepage must answer on the origin without
  redirecting to another host. A homepage showing a password form or a
  coming-soon page in place of the shop, whatever puts it there: closed, as
  "A closed shop" says.
- **Sheet path**: `/pagefront`, the path the write prompt for any other
  platform uses.
- **Forwarding**: this section gives no screens, and you guide no one
  through the platform's admin. Step 8 is a brief for whoever runs the
  shop's site, the file `pagefront-forwarding-brief.md` in the kit. The
  step's message: open the brief, write the Worker's address (step 7) at
  the top where it says so, hand it to whoever runs the site (the merchant
  themselves, where they do), and say when they report it done. Then
  CHECKS, in full. The brief, in plain words, holds:
  - What to make: `<origin>/pagefront/<rest>` answers with what
    `<Worker>/<rest>` answers, for `GET` and `HEAD`: the Worker's status,
    body, `Content-Type` and `Access-Control-Allow-Origin`, unchanged. It
    follows no redirect. If the Worker does not answer: `502`, never the
    shop's page. No trailing slash is added. Only this path: the shop's
    pages, cart and checkout never pass through it (rule 4).
  - How the platform does it, where its documentation gives a way: the
    feature as the documentation names it, the pages you read as links,
    and the setting as the documentation writes it, with the path and the
    Worker's address filled in. Where the platform offers none, or you
    could not find its documentation, say so: the site's own web server or
    the hosting company's proxy settings are the next place to look, and
    the contract above is what to ask for.
  - How to tell it works: CHECKS 1, 3 and 4 on one sheet, as addresses to
    open and what to see.
- Only if the merchant says they are running this phase again: the
  forwarding stays as it is; a changed Worker address is the one reason to
  hand the brief over again.
