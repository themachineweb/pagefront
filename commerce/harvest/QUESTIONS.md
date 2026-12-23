# Questions the harvester raises

Every place the code has to choose because the specs do not say. Each
entry: the situation, what the harvester does for now, and which section
should answer it. The harvester changes no spec; an answer lands as its
own pull request, and the entry then records it.

1. **A feed removed from `pagefront:catalogFeed`.** The state holds a
   Feed the organization sheet no longer lists. For now: its offers stay,
   its state stays, and the run report names it. Should answer: "Catalog
   feeds" in `organization.md`, or "Completeness" in `feed.md`, whether
   an unlisted Feed retires the offers it alone carried. Answered
   2026-12-18 with question 16: a Feed no longer listed is withdrawn
   ("Catalog feeds" in `organization.md`); the offers it alone carried
   are retired, reason `withdrawn`, citing the organization sheet fetch
   in `retired_by_organization_sheet_url`, and the Feed leaves the state.
2. **A newer complete set that is shorter with no explanation.** A later
   `complete` set omits offers the earlier one carried. For now: the
   harvester retires them as "Completeness" says, when the set has no
   lint errors and is not empty. An empty `complete` set retires nothing.
   Should answer: "Completeness" in `feed.md`, whether an empty complete
   set means every offer is gone, and whether a drop a consumer would
   call implausible needs a guard the spec names. Answered 2026-12-18:
   `complete` is unconditional, an empty complete set retires every
   offer of its market, and the spec sets no guard; the empty-set
   exception is gone.
3. **A complete Feed with lint errors.** The set declares `complete` and
   a file reports errors, FEED-E-006 among them, the one that tells a
   truncated download from a small catalogue. For now: the set proves no
   absence; its rows are written, marked `errors`. The test fixture for
   this case fails FEED-E-003 until the published linter ships
   FEED-E-006; move it to FEED-E-006 then. Should answer:
   "Completeness" in `feed.md`, whether a consumer may retire on a Feed
   that fails a rule. Answered 2026-12-18: an error that bears on the
   Feed's extent (FEED-E-006, FEED-E-004, a Layer 1 failure) voids
   completeness; every other error marks its row and the set still
   retires. The fixtures cover a currency error (retires) and a count
   mismatch (proves nothing); FEED-E-006 fires in the workspace linter,
   catalogue 0.28.0 and later.
4. **The entry point answers 301, 302, 307 or 308, or names something
   that is no sheet.** The spec says `/.well-known/pagefront` answers
   303 with the root sheet's URL. For now: any redirect is followed and
   the status is recorded in `shops.entry_point_status`, with a note;
   when the target is no Pagefront file, the next carrier is tried, and
   the shop is `organization_invalid` only when no carrier names one.
   Should answer: "Entry point" in `core/spec/discovery.md`, whether
   another status conforms and whether a consumer moves on to the next
   carrier after a carrier answers wrongly. Answered 2026-12-18, as is:
   any 3xx status with a `Location` conforms and 303 is recommended; a
   carrier whose target is no sheet has failed, and the consumer moves
   to the next.
5. **The organization sheet fails Layer 1.** For now: its
   `pagefront:catalogFeed` is not read and the shop is
   `organization_invalid`. Should answer: "Entry point (commerce
   binding)" in `organization.md`, whether a consumer may follow the
   feed entries of a root that fails its schema. Answered 2026-12-18, as
   is: a root that fails Layer 1 is no root, and nothing is read from it.
6. **A feed entry whose market or language the Feed contradicts.** The
   organization sheet's entry says one market and language and the
   fetched Feed's data block says another. For now: the Feed's own values
   stand, the rows go in the Feed's market file, and the `feeds` row
   carries a note. Should answer: "Feed entry" in `feed.md`, which one
   governs and whether the mismatch is a reason to discard. Answered
   2026-12-18: the two are one shop's statements and they disagree; the
   Feed is `discarded`, with the reason on its `feeds` row, and it
   produces no row.
7. **No `expires_at` on a Feed.** For now: the Feed is fetched on every
   run, conditionally when it can be. Should answer: "Envelope" in
   `feed.md`, whether a Feed without `expires_at` may be fetched at will
   and whether `Cache-Control` plays a part. Answered 2026-12-17:
   `expires_at` is required on a Feed, and it is the time by which the
   publisher will have regenerated the file ("The envelope" in
   `product.md`, "Envelope" in `feed.md`); a Feed without it fails Layer 1
   and produces no rows. `expires_at` is counted from the file's most recent
   rebuild and advances on every rebuild, while `generated_at` moves only
   with content, so a Feed whose `expires_at` stops advancing is one its
   publisher has stopped rebuilding. The harvester keeps conditional GET
   regardless, and its run report counts per shop the Feeds read this run
   whose `expires_at` did not advance since the previous run
   (`feeds.expires_at_not_advanced`); a Feed declaring a release whose
   schema leaves the field optional is still judged by that schema.
8. **A split file whose coverage differs from the parent's.** The spec
   says each file of a set carries the set's coverage. For now: the set
   is `complete` only when every file says so. Should answer: "Splits" in
   `feed.md`, what a consumer does when the files disagree. Answered
   2026-12-18: files that disagree on coverage are no set; none of their
   elements gets a row, nothing is retired on them, each `feeds` row
   says so, and the report counts the elements dropped (`set_invalid`).
9. **Which robots group governs.** For now: the group for
   `pagefront-harvest`, else `*`, on the sheet and feed paths, longest
   match wins, and a disallow on the root sheet's path stops the shop.
   Should answer: `core/spec/discovery.md`, whether a `Disallow` on a
   declared sheet path withdraws the declaration, and under which product
   token a Pagefront consumer reads robots.txt. Answered 2026-12-23: a
   Pagefront consumer reads the group for `pagefront`, else `*`; a
   `Disallow` withdraws the declaration for that path and proves no
   absence. The harvester's own group is gone, and a disallowed root
   sheet yields to the next carrier: the shop is `robots_disallowed`
   only when no carrier names a root it may fetch.
10. **A Feed served from another address than its `@id`.** "Identity and
    host rules" says the Feed's address is its identity. For now: the
    state and the rows are keyed by the address the entry names, and a
    redirect is a note on the `feeds` row. Should answer: "Identity and
    host rules" in `feed.md`, whether the final address or the listed
    one is the identity. Answered 2026-12-18: the listed address is the
    identity; a same-host redirect stays a note, and a Feed served from
    another host is `invalid` and produces no row.
11. **`pagefront:availableFeeds` entries for another market or
    language.** A Feed lists siblings the organization sheet does not.
    For now: not followed, since the organization sheet's entry is the
    only pointer. Should answer: "Linking contract" in `feed.md`, whether
    a sibling reached through a Feed alone is the shop's statement.
    Answered 2026-12-18, as is: `pagefront:availableFeeds` is navigation
    within the set the organization sheet lists.
12. **A dataset license.** The rows restate what each shop published. For
    now: the README says each shop's terms govern its content and the
    repository sets no license for the dataset. Should answer: the
    repository's license section, in `README.md` at the root. Answered
    2026-12-18: every Feed carries `license`, required, an SPDX identifier
    or an absolute `https` URL ("License" in `feed.md`); the grant is
    explicit and nothing is granted by publishing or by the spec. Four
    identifiers permit indexing and redistribution, `CDLA-Permissive-2.0`
    (recommended), `CC0-1.0`, `CC-BY-4.0` and `ODC-By-1.0`; any other
    value means read-only. The dataset's license is the set of its Feeds'
    licenses: the harvester carries `license` on every `feeds` row and
    `feed_license` on every `offers` row, keeps the rows of Feeds in the
    recognized set, which it reads from `RECOGNIZED_FEED_LICENSES` of
    `@pagefront/lint-commerce`, and drops the others with the outcome
    `license_read_only`, counted in the run report. The root README says
    whose the content is.
13. **A set read partly from state.** A split set where one file was
    fetched this run and another was skipped as fresh, or kept out by
    robots.txt, could have moved an offer between files. For now: a file
    answered 304 counts as read; every other unfetched file still
    contributes its cached rows to the snapshot and makes the set prove
    no absence. Should answer: "Splits" in `feed.md`, whether
    completeness holds across files fetched at different times. Answered
    2026-12-18: every file of a set carries the same `generated_at`, and
    completeness holds over files whose values match whatever time each
    was fetched: a set read partly from state proves absence when the
    generations match, and proves nothing, with a note, when they differ.
14. **Which address the provider names.** "Linking contract" says the
    Feed's `provider.pagefront:sheetUrl` names the organization sheet.
    For now: the address the sheet was fetched from and its envelope
    `sheet_url` both count. Should answer: "Linking contract" in
    `feed.md`, whether a sheet reached through a redirect is still named
    by its listed address. Answered 2026-12-18: the address the entry
    point listed names the sheet, a same-host redirect changes nothing
    and the envelope `sheet_url` is informational; a Feed naming any
    other address is `discarded`.
15. **An element with no `@id`, or an `@id` twice.** For now: a row is
    written for each, and only an element with an `@id` is tracked for
    retirement, once. Should answer: "Element" in `feed.md`, whether a
    row without the join key is an element at all. Answered 2026-12-18:
    an entry without `@id` is no element and a repeated `@id` is an
    error (FEED-E-008); neither gets a row, the first entry of a repeat
    stands, and the report counts both (`offers.dropped`).
16. **A shop that listed Feeds and lists none now.** For now: the shop is
    `no_feed`, its state is left as it was and nothing is retired.
    Should answer: "Catalog feeds" in `organization.md`, with question 1.
    Answered 2026-12-18 with question 1: every Feed the state holds is
    withdrawn, its offers retired as `withdrawn` on the sheet fetch, and
    the state emptied.
