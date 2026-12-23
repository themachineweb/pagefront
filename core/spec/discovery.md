# Pagefront Discovery

Status: normative spec.
Discovery spec version: 0.3.0
Applies to: every Sheet type in every vertical.

This document states how a consumer locates a Pagefront Sheet, and how a consumer holding only an origin reaches that origin's Sheets. The page-based carriers, the traversal-hint rule and the filename convention moved here from the Product Sheet spec ([`../../commerce/spec/product.md`](../../commerce/spec/product.md)) on 2026-10-15; they were format-level from the start and lived there because the product was the first sheet. The entry point is new in this document. Each sheet spec binds what this document leaves open: which fields carry traversal hints, and which Sheet type is an origin's root.

## Scope

This document governs two things. First, how a consumer locates the Sheet for a page it is reading, or for a Sheet it already holds that references another: the discovery principle, the carriers a page declares a Sheet with, and the rule for following a Sheet URL carried inside a Sheet. Second, how a consumer holding only an origin, with no page and no Sheet in hand, reaches that origin's Sheets: the entry point. It applies to every Sheet type in every vertical. What a Sheet contains, and which Sheet type is the root of an origin, are bound by each vertical's sheet specs.

## Discovery principle (normative)

**Discovery principle (normative).** A Sheet is located by publisher declaration. The publisher states where the Sheet is; the consumer follows that statement. A consumer MUST NOT construct a Sheet URL from the shape of a page URL, from the recommended filename convention, or from any other pattern the publisher has not declared, even where the construction would succeed. An entry point reached without a page is still located by declaration; the carriers below are the declarations.

## Page-based carriers

Discovery uses HTTP `Link` response headers per RFC 8288 as the primary mechanism, with HTML `<link>` element fallback. Per-page sheet links use `rel="alternate"`. The sheet is the publisher's representation of the same resource in a machine-readable format; `alternate` is the relation for that.

The examples are a product sheet's; every sheet type is declared the same way, and the `profile` names the sheet spec the declared Sheet follows. A page MAY declare more than one Sheet, each of a different sheet type, when several Sheets describe the same page: a product page that carries a Product Sheet and a Review Sheet declares both (see "Several Sheets for one page").

```
Link: <https://merchant.example/api/sheets/anorak.en.json>;
      rel="alternate";
      type="application/pagefront+json";
      profile="https://themachineweb.org/pagefront/spec/commerce/product/v0.11.0.json";
      title="Pagefront product sheet"
```

```html
<link rel="alternate"
      type="application/pagefront+json"
      href="https://merchant.example/api/sheets/anorak.en.json"
      title="Pagefront product sheet">
```

**Body link.** A page MAY also carry a visible link in its body:

```html
<a rel="alternate"
   type="application/pagefront+json"
   href="https://merchant.example/api/sheets/anorak.en.json">Product data</a>
```

The anchor MUST have non-empty text content: readers that extract page text keep body anchors and discard empty ones, the head and the response headers. The head `<link>` remains the recommended carrier; the body link is an addition for consumers that read extracted text rather than the document. The link text is the publisher's choice. Non-normative placement note: readers that extract a page's main content keep anchors that sit within that content, in running text, and discard anchors in footers, navigation and link-only paragraphs.

**Media type.** The sheet's media type is `application/pagefront+json`. A page carries other `alternate` links, such as feeds and embeds, and where a page has no `Link` header the `type` attribute is the one selector a consumer has; `application/json` would leave the sheet indistinguishable from any other JSON alternate.

**Selection (normative).** A consumer selects the sheet links by `rel="alternate"` and `type="application/pagefront+json"` together. It MUST NOT select by `title`, by the shape of `href`, or because a link is the only JSON alternate on the page. A page declares at most one such link **per sheet type and element kind**: one `<link>` in the head and one `<a>` in the body; where both are present their `href` MUST be identical. A consumer selects by `rel` and `type` together, in either element. Where a page declares several sheet types, a consumer picks among them by sheet type under "Several Sheets for one page". A consumer reads the `Link` header first. A HEAD request on the canonical page is enough when the header is present: the sheet is discovered without downloading the page body. A consumer fetches the page and parses its head, or takes the body link, only when no header declares the sheet, on the HEAD response or on the GET response that follows it. Where several carriers are present, the header is authoritative. A publisher that emits the header SHOULD return it on HEAD responses as well as GET responses, so that discovery never needs the page body.

**Several Sheets for one page (normative).** Two Sheets of different types can describe one page: the Product Sheet states what the product is and the Review Sheet carries what customers wrote about it, and both are the page's. Each is declared with its own `alternate` link. The sheet type is read from the link's `profile` parameter in the `Link` header, which names the sheet spec's schema URL; a consumer wanting one type selects the link whose `profile` names a schema of that type. The HTML `<link>` element has no `profile` attribute. A consumer selecting from elements, or from header links that omit `profile`, fetches each candidate and reads its `$schema`, which is the confirmation it performs on every Sheet in any case; a publisher MAY add a `data-profile` attribute carrying the same URL as a hint, and a consumer MAY use it to skip fetches it does not need, but MUST NOT reject an element for lacking it. A page's links are emitted in a stable order with the sheet type that is the page's primary subject first: the Product Sheet before the Review Sheet on a product page, the Organization Sheet before its Review Sheet on the page the Organization Sheet describes. A consumer that knows one sheet type and takes the first matching link therefore keeps finding what it found before. Two links of the same type on one page is a declaration error; a consumer takes the first and a validator reports it.

```
Link: <https://merchant.example/pagefront/commerce/product/anorak.en.json>;
      rel="alternate"; type="application/pagefront+json";
      profile="https://themachineweb.org/pagefront/spec/commerce/product/v0.11.0.json",
      <https://merchant.example/pagefront/commerce/review/anorak.en.json>;
      rel="alternate"; type="application/pagefront+json";
      profile="https://themachineweb.org/pagefront/spec/commerce/review/v0.1.0.json"
```

Which sheet types may share a page is bound by each vertical's sheet specs; this document only says how the page declares them.

**Serving.** Publishers SHOULD serve sheets with `Content-Type: application/json`. The media type `application/pagefront+json` identifies a sheet in a page's declaration, in the link's `type` attribute, the `Link` header and an `Accept` value, and is not required on the response: generic JSON readers may accept only `application/json`, and a sheet is recognised by parsing as JSON and carrying `$schema`; its `Content-Type` plays no part in that. A server answering `Accept: application/pagefront+json` MAY respond with `Content-Type: application/json`. A consumer MUST NOT reject a sheet because of its served Content-Type, `application/json` and `application/pagefront+json` alike. Nor does a consumer accept a response as a sheet on its Content-Type alone: a sheet is a body that parses as JSON and carries `$schema`. The sheet's `$schema` confirms what the link type claimed.

**Carriers (non-exhaustive).** At v0.9 the declaration is carried by `Link: rel="alternate"` on the canonical page response, with the HTML `<link>` element as fallback; both together are recommended, and a visible `<a>` in the body ("Body link") MAY be added to either. A publisher that cannot set response headers declares the sheet with the `<link>` element alone; that carrier conforms on its own. Later versions may register additional carriers. A carrier is conformant if the declaration originates from the publisher's origin, or from the DNS zone of the publisher's domain.

Non-normative serving recommendation: publishers should serve sheets with `Access-Control-Allow-Origin: *`. Sheets are machine-facing public documents, and open CORS lets browser-based consumers (including the hosted checker at `/pagefront/commerce/validate`) read them directly. Publishers should also let search crawlers index sheet URLs and list them in the sitemap: consumers that reach the web through a search index fetch only what that index holds, and a sheet the index has never seen is out of their reach even when the page declares it. A sitemap entry is a reachability aid for those consumers and nothing more; discovery still follows the declaration, and a consumer MUST NOT take a sitemap entry as one. A body link is also followed by search crawlers, so it is the simplest way to have sheet URLs indexed, with or without the sitemap entry. A Sheet found through an index needs the check in (b) under "Provenance" before a consumer presents it as the publisher's statement.

## Entry point

The Sheets of an origin have a root. Which Sheet type is the root is bound by each vertical; this document does not say. A consumer holding only an origin, with no page to read, reaches the root through one of three carriers. The first two originate from the publisher's origin, the third from the DNS zone of the publisher's domain:

- **`/.well-known/pagefront`** (RFC 8615). The resource answers a redirect whose `Location` is the root Sheet's URL: any 3xx status with a `Location` conforms, and `303 See Other` is RECOMMENDED, since the resource is no copy of the Sheet and a 303 says so. It MAY instead serve the root Sheet directly, with `Content-Type: application/json`; the redirect is preferred, so that the Sheet has one address.
- **A `Pagefront:` line in `/robots.txt`**, whose value is the root Sheet's absolute URL. Parsers ignore lines they do not recognise (RFC 9309), so the line is safe on every origin; where `/.well-known/` cannot be written, this is the carrier.
- **A DNS TXT record at `_pagefront.<host>`**, whose value is the root Sheet's absolute URL. `<host>` is the origin's host name as reached after following the site's own redirects for `/`, the canonical storefront host: `shop.merchant.example` publishes `_pagefront.shop.merchant.example`. There is no walk-up: a consumer queries exactly `_pagefront.<host>` and does not try parent domains. A storefront reachable on both the apex and `www` publishes a record at each host it intends consumers to hold, or redirects one to the other at the HTTP layer; DNS lookups happen before any redirect, so a redirect alone does not cover the other name. The underscored name follows RFC 8552. A publisher sets one record; where several are present, a consumer takes the first well-formed one. This carrier needs no writable path on the origin: control of the domain is enough.

The origin is the host reached after following the site's own redirects for `/`; a pointer to that host is on-origin. A publisher SHOULD provide at least one carrier. A consumer holding only an origin tries `/.well-known/pagefront` first, then `/robots.txt`, then the TXT record. A carrier whose target is no Sheet, a page or a file of another kind, has failed, and the consumer moves to the next carrier; an origin has no root only when no carrier names one. A consumer MAY omit the DNS step: an HTTP client does not resolve TXT records without a resolver library. For the same reason, a publisher MUST NOT rely on DNS as its only carrier where either of the other two is available to it. The entry point resolves to a Sheet and nothing else: the root Sheet's own references lead on from there, under "Traversal hints" below, and no index, catalog or registry document stands between the origin and its Sheets. The discovery principle holds here as everywhere: these three carriers are the declarations, and a consumer MUST NOT construct the root Sheet's URL from any other pattern.

**Delegation by DNS.** A TXT record at `_pagefront.<host>` is a statement by the domain's controller, and it MAY name a root Sheet URL on another host. A root reached this way is authoritative for the domain that published the record. The host rules for cross-sheet references below the root are unchanged: the collections and products referenced from that root follow the rules in their own specs. This is the only carrier permitted to point off-origin; `/.well-known/pagefront` and the `Pagefront:` line in `/robots.txt` resolve on the origin that serves them.

The suffix `pagefront` is intended for registration in the IANA Well-Known URIs registry with status provisional, and the node name `_pagefront` for the TXT record type in the IANA "Underscored and Globally Scoped DNS Node Names" registry (RFC 8552); this document is the specification reference for both.

## Traversal hints (normative)

**Traversal hints (normative).** A field whose value is another Sheet's URL is a traversal hint. Each sheet spec names the fields that carry one. The identity of the target is its `@id`, and its location is whatever its page currently declares. A hint MAY be stale: the target Sheet's address can change between updates, and the Sheet carrying the hint is re-emitted on its own schedule. A consumer MUST be able to reach the target through its page, the entry's `url` and then the Sheet that page declares, and SHOULD treat the hint as an optimisation over that path; the path stays the one a consumer relies on. A consumer MUST NOT cache a Sheet URL across the target's page changes. A consumer MUST NOT construct a Sheet URL from any pattern. The per-field notes in the sheet specs and in the vocabulary refer to this paragraph.

**Confirmation.** A consumer following a hint reads the Sheet URL it carries, fetches the Sheet, and confirms the fetched Sheet's data-block `@id` matches the reference's `@id` by exact string. On a mismatch, or when the hint is absent or fails, it fetches the reference's `url` and follows the `alternate` link that page declares, selecting by sheet type where the page declares several ("Several Sheets for one page"). The sheet spec that defines the hint field says which type the target is.

**Sheets reached by reference.** Page-based discovery (`alternate`) finds the Sheet for the page being read. A Sheet reached by reference from another Sheet is located by the URL the referencing Sheet declares, under the rule above. The prohibition on constructing Sheet URLs is unchanged: a reference that declares no URL leaves its Sheet undiscovered. Whether the Sheet a consumer starts from is its publisher's statement at all is settled under "Provenance" below.

## robots.txt (normative)

**A `Disallow` withdraws the declaration.** A publisher declares a file, a Sheet or another file a Sheet names, and the `robots.txt` of the host that serves the file says whether a consumer may fetch it. Where that `robots.txt` disallows the file's path, the declaration is withdrawn for that path: a consumer treats the file as undeclared and MUST NOT fetch it, whichever carrier or Sheet names it. The withdrawal covers the fetch alone. It states nothing about what the file last said, and a consumer draws no absence from it.

**Product token.** A Pagefront consumer reads `robots.txt` under the product token `pagefront`, with the matching rules of RFC 9309: the group for `pagefront` where there is one, the group for `*` otherwise, and the longest matching path within it. A `pagefront` group replaces the `*` group for these consumers, so a publisher repeats in it each `*` rule that is to hold for them too. This `robots.txt` keeps general crawlers out of a folder and admits Pagefront consumers:

```
User-agent: *
Disallow: /pagefront/

User-agent: pagefront
Allow: /pagefront/

Pagefront: https://merchant.com/pagefront/organization.json
```

**Agreement.** A publisher's declarations and its `robots.txt` MUST agree: every path it declares is one the token `pagefront` may fetch. A publisher that wants a file left alone removes the declaration as well.

## Provenance (normative)

A consumer can hold a Sheet it did not reach through a declaration: a search index, a sitemap, a conversation or a page on another site can hand it the Sheet's URL directly. `canonical_url` is the Sheet's own claim about which page it describes, `sheet_url` is informational, and the confirmation step under "Traversal hints" covers only a Sheet reached from another Sheet. Nothing inside a Sheet shows that the publisher of the page it names made it.

**Attribution (normative).** A Sheet is the statement of the origin of its `canonical_url` only when one of these holds:

- (a) the consumer reached the Sheet through a declaration from that origin: a page-based carrier under "Page-based carriers", or an entry-point carrier under "Entry point", a delegation by DNS included; or
- (b) the consumer fetches `canonical_url`, following redirects, and finds a `Link` header or a `<link>` element with `rel="alternate"` and `type="application/pagefront+json"`, or an `<a>` element in the page body with `rel="alternate"` and `type="application/pagefront+json"`, provided its `href` is on the page's origin and its `rel` contains none of `ugc`, `nofollow`, `sponsored`, whose target, resolved against the page and followed through the Sheet's own redirects, is exactly the URL the consumer fetched the Sheet from. Where a head `<link>` or `Link` header is present, it is the attributing declaration; a body `<a>` attributes a Sheet only on a page that carries neither. The body may carry content the publisher did not write; the origin and `rel` conditions exclude links added by users or sanitisers.

A HEAD request on the canonical page satisfies (b) when the header is present, as under "Selection".

**Unattributed Sheets (normative).** A Sheet that meets neither condition is unattributed. A consumer MUST NOT present the contents of an unattributed Sheet as the publisher's statement; this covers its price, its availability, its offer URLs and its identity. A consumer MUST NOT follow the traversal hints of an unattributed Sheet as if they carried the publisher's trust.

**Scope.** A Sheet reached by reference passes the host and `@id` checks its vertical's sheet spec defines. Those checks run after attribution of the Sheet the consumer started from, and they do not replace it.

**What does not establish attribution.** `canonical_url` alone, `sheet_url`, a sitemap entry, a search-index result, the host the Sheet is served from, its Content-Type, its `$schema` and a passing validator report. Each is the Sheet's own claim, or a fact about where its bytes came from, and none is a declaration by the publisher of the page.

**Cache.** Attribution holds while the canonical page's declaration is unchanged. A consumer that keeps an attribution re-checks it when the page's declaration changes, which is the rule under "Traversal hints" on caching a Sheet URL across the target's page changes.

## Filename convention

The standard recommends a filename. Where a Sheet lives is the publisher's choice; the discovery declaration says where that is.

Recommended shape: `{id}.{lang}.json`

- **`{id}`**: a stable identifier for the resource. Publishers may use a slug, a SKU, a UUID or any other durable identifier; the standard does not constrain its shape. It MUST remain stable for the life of the resource. Publishers using slug-derived ids SHOULD either freeze the slug at first publication or maintain HTTP 301 redirects from old Sheet URLs to new ones, as they would for page URL migrations.
- **`{lang}`**: the BCP 47 tag matching the Sheet's `inLanguage`. Single-language publishers MAY omit this segment; `inLanguage` remains authoritative. Adding a language adds a file; removing one is a publication event the publisher SHOULD handle with 410 Gone or a redirect to the closest remaining variant.
- **`.json`**: fixed. Future serializations use distinct extensions and are announced as separate declarations.

The directory is the publisher's. `/pagefront/commerce/product/…`, `/apps/pagefront/…`, `/wp-json/pagefront/v1/…` and any other location are equally conformant.

This convention exists for publisher convenience and inspectability. It is not a discovery mechanism, and it is not sufficient to locate a Sheet; see Discovery.

## Changelog

The changelog, with its Unreleased entries, is [`discovery-changelog.md`](discovery-changelog.md).
