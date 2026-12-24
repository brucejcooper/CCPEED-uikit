# Changelog

## Unreleased

- `.app-main` and `.app-aside` hold what is placed absolutely inside them
  (`position: relative`). In a shell locked to the screen, a `.sr-only` label far
  down a pane was laid out against the page, which then scrolled on past the
  shell into blank space.

- What the kit does late no longer shows, or undoes what was done meanwhile:
  - `<ccp-fan>` is put in its place before each frame is drawn, not after it. While
    the page scrolled under it at the screen's edge it was drawn out of place (off
    the screen, after a jump) until the frame after, and the first time it opened
    it could be drawn once away from its button.
  - `<ccp-command>`: what is typed as the palette opens is kept. It was emptied
    by the dialog's `toggle` event, which comes after the input has the focus.
  - `<ccp-combobox>`: left and come back to within a quarter of a second, its list
    stays open.

- Inline `code` takes the foreground colour with its muted ground, in a link too
  (a kit link has no colour of its own). It took the colour around it, which in a destructive alert is red on
  grey (4.37:1, under WCAG AA) and on a filled ground could not be read.

- `.track`: where each of many things is on a way of a few fixed stages, and where
  it has been: a dot with how long or how often under each stage it was at, a pill
  with its words at the one it is at (`data-tone="info"` or `"warning"`), a line
  from the first to the last. `.track-head` names the stages once above them; in a
  narrow container each track names its own. No script. `examples/track/track.html`.

- `<ccp-fan>` (`js/fan.js`): a choice of one from an ordered list, opened over the
  button that shows the value: the current choice sits over it and the others
  spread out, in order (not where less motion is asked for). It is the menu's
  popover, anchored the same way, shifting at the screen's edges and scrolling
  where it is too tall. `ccp-choose` `{value}` says another was chosen. Without
  script it is an ordinary menu. `examples/fan/fan.html`.

- `.ring`: a share of a whole as a small circle, an SVG with the number inside
  (no script), for where a `<meter>` has no room: `data-variant="warning"` or
  `"destructive"`, `data-size="lg"`, and a dashed track when the value is not
  known. `examples/ring/ring.html`.

- `.input-group > .addon`: its own rounded corners no longer override the group's, so
  the corners beside the field are square (the outer ones stay round).

- Shell: with a detail pane (`.app-aside`, from 80rem) the shell is locked to the
  screen. The sidebar, `.app-main` and the pane each scroll on their own, and the
  pane runs to the bottom edge (it was only as tall as its content). Main's
  scrollbar is now at its own right edge, beside the pane, instead of the
  window's, where it sat next to the pane's own. Below 80rem, or with no pane,
  nothing changes: the document scrolls.
  `<ccp-stream>` now finds its scroller each time (itself with `scroller="self"`,
  else the nearest scrolling ancestor, else the document), so it still pins to
  the latest message when main is the scroller.

- `.avatar`: `data-size="xs"` (1.25rem, for a line of text), `data-shape="free"`
  (a picture that carries its own shape is not cropped round and has no tile
  behind it), and `.avatar-who` (a picture beside its name). AGENTS.md now allows
  a small avatar beside the author's name in a thread's message header (bubbles
  and right-aligned messages stay forbidden): Bruce, 2026-12-21, for AAE's
  record of who did what.

- `<ccp-pr-status standing="conflicts">`: a pull request that can't be merged
  because it conflicts with its base ("Conflicts", the git-merge-conflict icon,
  a destructive dot), so it doesn't look ready. Server-decided, like the rest.

- `<ccp-pr-status variant="chip">`: the pull request as a whole in one bordered
  link: its icon, its title (`pull-title=`, or read from `src`'s `title`), its
  number and its standing badge. The bare badge is unchanged.

- `<ccp-pr-status>` and `.badge[data-standing]`: a pull request's standing as a
  badge (draft, ready, feedback, approved, merged, closed), each an icon, a word
  and a dot. The server renders the badge; with `src=` the element reads a
  same-origin JSON address (`{standing, number?, url?}`) with the page's own
  credentials, again each `interval` seconds while the page is visible, and
  fires `ccp-pr-status-change`. Who must approve, and what counts as feedback,
  is the server's to decide; the widget only shows it. `js/pr-status.js`,
  `css/components/pr-status.css`, `examples/pr-status/standings.html`.

- Fix: a sortable column's filter button no longer lands inside its sort
  button. `<ccp-data-table>` upgrades before the `<ccp-sortable-table>` inside
  it, so the filter button was already in the header when the sort button
  swallowed the header's children: clicking the filter sorted the column, and
  the header had a button inside a button (axe `nested-interactive`).
  `<ccp-sortable-table>` now leaves buttons and links in the header beside the
  sort button.

- An icon set. `dist/icons.svg` is a sprite of all of Lucide (about 2,500 icons, ISC;
  `icons/lucide.svg` is the source, `scripts/sprite.sh` builds it, about 100 KB gzipped), used as
  `<svg class="icon" aria-hidden="true"><use href="…/icons.svg#check"/></svg>`;
  `.icon` takes the text colour, `data-size="sm|lg"` resizes it. The examples,
  mockups and docs templates now use it instead of inline paths, so their
  icons are Lucide's, not the earlier hand-drawn strokes. A gallery is at
  `examples/icon/icons.html`. Served by `uikit.Mount` with the other files.

- Data table: column filters. A checkbox `input[data-table-facet="n"]` in a
  `<ccp-menu popover>` inside `<ccp-data-table>` filters column n by its value
  (the cell's `data-value`, else its text; a `data-value` of several words
  matches any one of them). The script adds a filter button to that column's
  header (and a toolbar button for a narrow, header-less table), and shows each
  active value as a chip, `State: Done ×`, above the table, with Clear all.
  Values of one column are alternatives; columns, and the text filter, combine.
  A change returns to page 1. `ccp-data-table` is now `display: block` and a
  size container.

- Flat blocks bleed. A flat card, `.card-group`, the kanban stripes and the
  composer band anywhere in `.app-main` or `.app-aside` now run to the pane's
  edges instead of sitting inside its padding (no white border round a
  coloured panel), with more padding of their own to keep the words clear of
  the edge. `--bleed` on the pane is its padding. Not inside a card, `.center`,
  dialog, popover or sheet. Cards' inline padding is now `--card-px`.

- Search fields: an `<input type="search">`'s own clear control (WebKit/Blink show it
  once there is text) is drawn as the kit's small X, in its colour, not the browser's.
  Firefox has no such control.

- Flatter surfaces, fewer bubbles. Kanban columns (and swimlanes) are solid
  stripes with no gaps, borders or rounding, the full height of the board,
  every other one a little deeper. The composer is a flat band across the
  page with a rule above it, the text area its one box.
- Cards: `data-variant="flat"` (a matte block: no rounding or shadow),
  `data-layout="row"` (words and actions on one row), and `.card-group`
  (flat cards stacked edge to edge, a line between).

## v0.7.3 (2026-12-15)

- Dialogs: by touch, a sheet along the bottom (and a dialog on a narrow
  screen) with `closedby="any"` is closed by swiping it down. Such a sheet
  shows its `.drawer-handle` by touch, and its `.dialog-close` X with a mouse.
- Kanban: v0.7.2's touch rule is gone: with it an iPhone selected text and
  dragged nothing. **Don't use v0.7.2.**

## v0.7.2 (2026-12-15)

- Kanban on an iPhone: a long press picks a card up without the link's
  preview flashing up first.

## v0.7.1 (2026-12-15)

- Menus: an arrow key pressed just as a menu opens is no longer undone by
  the menu focusing its first item again.

## v0.7.0 (2026-12-15)

- Kanban: while a card is dragged, a gap shows where it would land, and the
  others make room. What is shown is what a drop does, over a heading or
  between columns too; let go off the board, nothing moves.
- `data-unordered` on a `.kanban-cell` whose order isn't the person's: it is
  marked as the target, with no place in it.

## v0.6.0 (2026-12-15)

For the agents' page, whose board becomes an app that draws its own cards
with Lit:

- `ccp-move` can be cancelled: the card is put back exactly where it was
  drawn (by the node after it, a template's markers included), and the page
  draws the new state. `moving` says a card is held; `ccp-move-end` fires
  when it is let go. A card dropped where it was fires no `ccp-move`, as
  before.
- `.kanban-cols`: a board without lanes, each column with its own heading;
  one above the other when narrow. Example `examples/kanban/columns.html`.

## v0.5.1 (2026-12-14)

Four things the agents' page found:

- `ccp-composer` holds back only its own send while the field is empty
  (Enter, a `[data-send]` button, or the form's first submit button); any
  other submitter (Close, Abandon) goes through.
- With `data-fetch`, the submitter's `formaction` and `formmethod` are
  honoured (GET puts the fields in the query); the field is cleared only
  after a send; `ccp-sent`'s detail now has `submitter`, `action` and
  `method`.
- Badge states `backlog` (a hollow neutral dot) and `queued` (a solid
  neutral one), beside working, needs-input, done-accepted and
  done-abandoned; `.dot` too.
- `dist/chroma.css`, opt-in: syntax highlighting for Chroma's class names
  (`html.WithClasses`), neutral and stark from the kit's tokens, light and
  dark, in its own layer. Documented in "Using the kit from a Go server";
  example `examples/code/chroma.html`.

## v0.5.0 (2026-12-14)

- **Served at its exact version.** No more `/ui/v0/`: the kit lives at
  `/ui/0.5.0/`, cached forever (`public, max-age=31536000, immutable`);
  only the page and its import map change with a release. A build that
  isn't the tagged release is `0.5.0+<shortrev>` (`-dirty`, or `+dev` when
  the build doesn't say), at a path of its own, so it can't overwrite a
  cached release.
- **`dist/importmap.json`**, made in the build by `cmd/ccpeed-importmap`
  (Go, no Node): `@ccpeed/uikit/<module>.js` for every module, with each
  one's sha384 integrity, under a `{base}` placeholder. Every module is
  listed, so the integrity covers those reached by relative import too
  (a browser test checks a wrong integrity on `roving.js` stops
  `contextmenu.js`). Modules still import each other by relative paths:
  plain script tags work as before.
- **Go API** (package `uikit`): `Version`, `BuildVersion()`, `Path(prefix)`,
  `Mount(mux, prefix)`, `Handler()` (immutable cache header, nosniff) and
  `ImportMap(base) (tag template.HTML, cspHash string)`, the inline import
  map and its `'sha256-…'` for the CSP. Tests: the hash is of the tag's
  exact content, the integrity values are the embedded files', every URL
  resolves under the mount, the version agrees with package.json and the
  flake. `ccpeed-serve` serves the kit this way at `/test/importmap`.
- **Docs:** "Using the kit from a Go server" (mount, import map, CSP with
  the hash, cache headers, the API) and "Using it with plain script tags";
  component pages show their script lines at `/ui/0.5.0/`.
- **The shell:** on a wide screen the sidebar now stays in place at the
  viewport's height and scrolls only its own list (its `top: 0` was being
  reset by `inset: auto`, so it scrolled away with the page while the
  header stayed); the header stays at the top of the main column and the
  document scrolls under it (iOS toolbar collapse, scroll restoration and
  find-in-page keep working); the inspector column stays put the same way.
  Phones keep the drawer. `tests/shell.spec.js` checks it with a long nav
  and long content in all three engines.
- **Toasts, after shadcn's Sonner.** `<ccp-toaster position max>` stacks
  them: newest in front, the others piled behind it, spread into a list on
  hover or focus; at most three shown, the rest wait. Every toast has a
  close button; Escape closes the focused one, a sideways swipe closes it
  by touch, Alt+T goes to the newest. Timed toasts pause while hovered or
  focused and while the page is hidden; `duration: Infinity` or
  `persist: true` stays. Variants success, warning, error, info (colour
  only on the small icon), a description, an action and a cancel,
  `toast.promise` (spinner, then the result), updating by `id`. Announced
  politely (errors assertively), focus never taken. Enter, exit and the
  pile's reflow are CSS transitions, off under reduced motion. Bottom-right
  on a desktop, bottom-centre on a phone above the home indicator. The
  `open` attribute is gone: server-rendered toasts are `[data-toast]`
  children. `tests/toast.spec.js`.

## v0.4.0 (2026-12-14)

Bruce: the JS looked "old school" (global). Now every behaviour is a
custom element, and a page imports only what it uses.

- **Widgets are light-DOM custom elements**, each self-contained: set up in
  `connectedCallback`, every listener and observer removed in
  `disconnectedCallback` (one `AbortController` each), so they work when
  inserted later, moved or removed. New: `<ccp-shell class="app">` (was
  `shell.js`'s document listeners), `<ccp-shortcuts>` (keys for the
  `[data-shortcut]` inside it), `<ccp-tooltip popover>` (tooltips and hover
  cards; was `data-tooltip` delegation), `<ccp-menu popover class="menu">`,
  `<ccp-menubar>`, `<ccp-toolbar>` (`menu.js`; was `roving.js`, now a
  side-effect-free helper), `<ccp-context-menu menu="id">` (was
  `data-contextmenu`), `<ccp-carousel>`, `<ccp-resizable>`, `<ccp-dropzone>`
  and `<ccp-toaster>` (was `#ccp-toast`, made on demand).
- The existing elements lost their document-level leftovers: `ccp-command`'s
  Ctrl/Cmd+K listener goes with the element; `ccp-time` shares one timer
  and one `visibilitychange` listener, there only while a `ccp-time` is in
  the page; `ccp-stream` keeps its place (last id, seen ids, one Jump
  button) when moved; `viewport.js` is gone: `ccp-composer` pads itself
  for the iOS keyboard (`--keyboard-inset` on the element, not `:root`).
- **One exception, opt-in**: `dialog.js` enhances `<dialog data-ccp-dialog>`
  (exit animation in Firefox and Safari, click outside for
  `closedby="any"`), with document listeners installed once and only when
  the page has such a dialog (`enhanceDialogs()` for one added later).
  Why it isn't an element: AGENTS.md, "The exceptions, and why".
- **Pages import only what they use.** Each example and mockup has one
  script per module its markup uses (`scripts/imports.sh`, from the same
  markers as the docs; a Go test fails when a page is out of step); each
  docs page shows its example's exact script lines and imports only its
  own modules. `ccpeed.js` stays, documented as not for apps.
- **No global state.** No window properties, no module-level side effects
  but `customElements.define` (guarded) and dialog.js's opt-in install.
  `tests/modules.spec.js`: a page importing every module with none of their
  elements gets no listeners, observers, timers, DOM changes, globals or
  console output; on every example, moving each element changes nothing
  and removing them all leaves none of their listeners or observers live
  (six projects, three engines).
- **Names under `@ccpeed/`**: `package.json` names the kit `@ccpeed/uikit`
  (private, never published; it points at `dist/custom-elements.json`), and
  module specifiers are `@ccpeed/uikit/<module>.js`. The Go module path is
  unchanged.
- The component index's statuses are now native only, native + opt-in
  enhancement, or custom element; the JS budget shows what each mockup of
  the agents' page loads (the task page: about 12 KB gzipped, against 27 KB
  for every module).

## v0.3.1 (2026-12-14)

- The docs site shows its release on every page (the sidebar, beside the
  name) and on the overview, as `version+commit`: Bruce asked for it. The
  flake passes it to `ccpeed-docs -version`; a local build says `dev`.
- Published by `.forgejo/workflows/pages.yml` to
  https://ccpeed-uikit.pages.8bitcloud.com/ on every push to main.

## v0.3.0 (2026-12-14)

Bruce: "pretty much anything any other framework offers". The kit now
covers shadcn/ui's whole component list and what other frameworks add,
each with an example page (the docs and the test fixture), light and dark,
desktop and iPhone, and an entry in AGENTS.md and custom-elements.json.

- **Native first.** Accordion and collapsible are `<details>` (exclusive by
  `name`); toggles and toggle groups are checkboxes and radios; progress
  and meters are the elements; the OTP field is one input drawn as boxes;
  rating is radios; charts are server-rendered SVG with a text
  alternative; pagination, breadcrumb and navigation menus are links and
  popovers; the drawer and sheets on all four sides are `<dialog>`; the
  date picker is `<input type="date">`; the dropzone is a real file input.
- **Modules only where the platform stops** (light DOM, no eval):
  `roving.js` (menubar, menus), `contextmenu.js`, `command.js` (command
  palette and combobox), `calendar.js`, `carousel.js`, `resizable.js`,
  `dropzone.js`, `tags.js`, `data-table.js` (filter, pages, selection,
  columns), `kanban.js` (swimlanes: drag and drop, a keyboard path, WIP
  counts; each card's Move form for touch and no script). `shell.js`
  collapses the sidebar to icons; `tooltip.js` shows hover cards.
- **The component index** (`site/components/index.html`) lists every
  component with its status, worked out from what each example uses:
  native only, native enhanced by JS, or needs JS; and the **JS budget**,
  every module's size raw and gzipped.
- Tests: every example is checked for CSP violations, console errors,
  sideways page scroll and axe-core WCAG 2.1 AA; `tests/components.spec.js`
  covers each new behaviour. Screenshot baselines are now taken in three
  projects (Chromium desktop and iPhone, Firefox desktop) to keep the
  repository small; the other three projects run everything else.

## v0.2.0 (2026-12-14)

Bruce's review of v0.1.0's mockups: "no fingernails", "too Claude-y", and
"clean, stark, like shadcn". What changed, and why:

- **No single-side accent borders.** The question card (4px), the task
  list's Needs-input rows (3px), the agent's-words quote (3px) and the base
  blockquote (2px) lost their side bars. Things are now told apart by the
  whole surface: a uniform 1px border, the background, a badge, weight. A
  Go test (`TestNoSingleSideAccentBorders`) fails on any one-side border
  wider than 1px, or an inset side shadow, in the built CSS; AGENTS.md says
  so as a rule.
- **Stark shadcn neutral.** The neutrals were already shadcn/ui's default
  "neutral" theme (zero chroma); the warm cast came from the warning token
  at hue 49 (terracotta) washed over the question card, the approval card,
  alerts, the banner, badges and the composer's note. Warning is now amber
  (hue 85) and appears only as a small dot or an alert's icon. The state
  colours' foregrounds are neutral. NOTICE records the token values' source.
- **No tinted surfaces.** Alerts keep the card surface (the icon takes the
  colour; destructive also colours its text, as shadcn's). The banner is
  muted grey with a coloured icon. Badges: only destructive is tinted;
  task states and success/warning/info are outline badges with a coloured
  dot. The destructive button is solid, as shadcn's (mixed 60% into the
  background in dark mode, for contrast).
- **A tool, not a chat product.** The thread is a compact log: each message
  a small header line (author, time) over its text, all start-aligned; no
  avatar squares, no right-aligned bubble for the person.
- **The question is an ordinary card** in the thread: a small meta line
  (Needs input badge, "Question from the agent", time), the question itself
  as the title, the choices as ordinary outline buttons. "The agent asks"
  is gone.
- **Sign-in** says "Sign in": with one way in, the page doesn't name the
  identity provider (AGENTS.md rule).
- Everything else (structure, behaviour, CSP, accessibility) is unchanged;
  screenshot baselines and the mockups' screenshots were regenerated.

## v0.1.0 (2026-12-14)

The first kit: tokens, layered CSS, light-DOM modules, examples, docs
site, tests, the AAE mockups. See `docs/prototype-findings.md`.
