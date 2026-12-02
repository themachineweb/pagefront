### Any other shop

- **Start**: the shop's homepage. Request: "Please give me your shop's
  homepage address."
- **When this section applies**: to a shop on a platform with no check
  prompt of its own. Two platforms have one, and a shop on either is sent
  to it: if the homepage shows the signs of one of the two (WooCommerce: a
  `<link rel="https://api.w.org/">` in the head whose REST index lists
  `wc/store/v1`; Shopify: `<origin>/cart.js` answering with the cart as
  JSON, read with your fetch tool or your code, or every address
  redirecting to `/password`), stop at Step 1, say what you saw, give that
  platform's check prompt's address
  (https://themachineweb.org/pagefront/publish/check/woocommerce or
  https://themachineweb.org/pagefront/publish/check/shopify), and ask the
  merchant to run it with the same address.
- **Signs**: none required. The homepage must answer on the origin without
  redirecting to another host. A homepage showing a password form or a
  coming-soon page in place of the shop, whatever puts it there: closed,
  as "A closed shop" says; the page to open in the browser the merchant
  takes over is the homepage itself.
- **Sheet path**: `/pagefront`, the path the write and serve prompts for
  any other platform use. The walk follows what the pages and the sheets
  declare, whatever the path.
- **Nothing expected, everything recorded.** This section says nothing of
  what the platform can or cannot do: on any other platform the link phase
  handed the declarations to whoever runs the site, or to the merchant, and
  what they made is what the Check finds. Read each of the Check's lines
  as it grades it, and say once in the report what the shop's setup turned
  out to be: the carriers its pages use and the entry point it has.
- **`Link` header**: as found. Set on a page: checked like any. Absent: the
  Check says so as information, the `<link>` element conforming on its own.
- **The head `<link>`**: as found. A page whose only declaration is the
  body link (the link phase's path where no one runs the site): the Check
  grades the missing head link a warning, and the body link is the
  declaration, through which the sheet is attributed. One warning (link)
  for all such pages, naming them: the head `<link>`, the recommended
  carrier, needs someone who runs the site to add it, and the link prompt
  for any other platform gives them the brief.
- **Redirects**: where a page's address answers with a redirect (a trailing
  slash added or removed, `http` to `https`), request both forms yourself
  in CHECKS 2 (the Check follows the redirect and does not report it): the
  redirect carries no `Link` header of type `application/pagefront+json`.
  One that does is a failure (link): the header belongs on the final
  answer.
- **Entry point**: any of Discovery's three carriers. The Check reads all
  three and follows the first that answers: `/.well-known/pagefront`, then
  the `Pagefront:` line in `robots.txt`, then the TXT record at
  `_pagefront.<host>`. In CHECKS 1, read its `entry_point` list as it
  stands: a root declared by any one of them that leads to the
  organization sheet is a pass; none declaring it is the failure (link). A
  redirect with a status other than `303`: the Check's warning on that
  line, reported once (link). Where the TXT record is the only carrier
  (the link phase's fallback, for a site where neither of the other two
  could be made): a pass, and the report says once that a reader that
  resolves no DNS records, which Discovery allows, reaches the root from
  the pages alone, so the pages' own declarations carry the shop.
- **The homepage**: where the organization page is the homepage, it
  declares the organization sheet like any page: CHECKS 2 on it. A
  homepage declaring nothing while the organization sheet names it as its
  page: the link phase's, once, with the entry point and the products'
  `seller` as the ways a reader still reaches the sheet (run the Check on
  the sheet's address too).
