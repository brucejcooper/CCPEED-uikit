# Proposal: server-driven and richer data tables (`ccp-data-table`)

**To:** git.8bitcloud.com/bruce/CCPEED-uikit (the GitHub copy is a read-only mirror, so this goes to Forgejo)
**Status:** DRAFT. Not sent. See "Before this is sent" at the end.

## Summary

`ccp-data-table` today filters, pages, selects and hides columns over rows that are already in the DOM, and
`ccp-sortable-table` sorts them. That is right for server-rendered pages with up to a few hundred rows. I'd like to offer
what the same job needs when the rows are not all in the page: a **server mode** (the table asks for a sorted, filtered
page and draws what comes back), with the states that go with it, kept inside the kit's principles (light DOM, no build
step, strict CSP, works with no script).

## What I'd bring (from a Lit-based table I maintain elsewhere)

| Feature | Behaviour | Fits the kit's rules by |
|---|---|---|
| **Server mode** | `<ccp-data-table src="/tasks" mode="server">`: sort, filter and page changes request `src?sort=state&dir=asc&q=…&page=2`; the response is the table's HTML (a fragment of rows), swapped in through the Trusted Types policy `ccpeed` | server-rendered HTML first: with no script the headers are links (`?sort=`) and the pager is a nav of links; the same URLs |
| **Loading, empty and error states** | `aria-busy` on the table while a request runs, the old rows kept (no flash); an empty state slot; an error row with Retry; a request in flight is aborted by the next | `[data-state]` and native `aria-busy`; one `AbortController` |
| **Refresh** | a `[data-table-refresh]` button repeats the last request; shown by default in server mode (`refreshable="false"` opts out) | markup the page supplies, found like `[data-table-filter]` |
| **Tri-state, multi-column sort** | none → ascending → descending → none; Shift-click adds a column; `aria-sort` on each header | extends `ccp-sortable-table`'s `th[data-sort]` |
| **Faceted filters** | `[data-table-facet="state"]` controls (checkboxes in a `ccp-menu`) filter by a column's values; "N matches" in a live region; chips for the active filters | like `input[data-column]` today |
| **Selection across pages** | selection kept by row `value` across pages and requests; "3 selected" counts all of them | extends `input[data-select-row]` |
| **Cell formatting hooks** | `data-value` for sort and filter, as `ccp-sortable-table` already has; `data-format="money\|date\|number"` using `Intl` | no code from the page |

Out: the Lit and TanStack engine, shadow DOM frame, and JS render functions. They don't fit a kit with no framework,
no shadow DOM and no build step, and I don't propose to bring them.

## Shape of the change

- All of it in `js/data-table.js` and `js/sortable-table.js` (or a `js/data-table-server.js` that `data-table.js`
  imports only when `src` is present, so the page's JS budget doesn't grow for client-only tables)
- `css/components/data.css` or `table.css`: the busy, empty and error states; sorted-column and facet chips
- `examples/data-table/server.html` and `facets.html`, each one example page as the kit's tests expect; `tests/` specs for
  the abort, the retry, the no-script URLs and keyboard use; screenshots in three engines
- A `CHANGELOG.md` entry and the AGENTS.md rule lines
- No new dependencies; no inline style or script; `ccp-data-table` keeps working unchanged for client-only tables

## Questions for you

1. Server mode as a swap of server HTML (this proposal), or JSON and the page renders rows? I think HTML, from the
   kit's "server-rendered first" rule, but you know the Go side.
2. One module or two (the `src` path loaded on demand)?
3. Do you want the facets and cross-page selection, or only server mode, loading states and refresh in a first change?

## Before this is sent

- **The code I'd draw on belongs to my employer** (a private repository). I'd write this change fresh against your
  kit, from the behaviour above, and not copy source; I should clear with them that contributing the design is OK, and
  whether the work is done on their time, before I send it. The Bankwest font and look stay out entirely.
- The same applies to anything else taken in either direction: your kit is MIT (take ideas or code with attribution in
  `NOTICE`); ours is `UNLICENSED` and private, so nothing of ours is copied out.

