# Changelog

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
