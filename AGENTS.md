# AGENTS.md: writing pages with CCPEED-uikit

For agents (and people) building a page with the kit. The examples in
`examples/` are canonical: copy one and change its words before inventing
markup. `dist/tokens.json` lists every custom property; `dist/custom-elements.json`
every element, attribute and event.

## The page

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<link rel="stylesheet" href="/ui/0.7.3/ccpeed.css">
<!-- one line per custom element (or opt-in attribute) the page uses: -->
<script type="module" src="/ui/0.7.3/js/shell.js"></script>
<script type="module" src="/ui/0.7.3/js/time.js"></script>
</head>
<body>…</body>
</html>
```

**Pages import only what they use.** One `<script type="module">` per
module whose element (or opt-in attribute) is on the page; each component's
docs page shows its exact lines, and each module imports its own
dependencies (`contextmenu.js` brings `menu.js`, which brings `roving.js`).
A page with no custom elements has no script. `js/ccpeed.js` imports every
module: it is for trying the kit out, not for apps.

**Names under `@ccpeed/`.** Every JS package or module name the kit (or an
app's tooling) uses is under the `@ccpeed` scope: the package is
`@ccpeed/uikit` (`package.json`, private: it is not published to npm), and
a module's specifier is `@ccpeed/uikit/dialog.js`. The Go module stays
`git.8bitcloud.com/bruce/CCPEED-uikit`.

**Served at its exact version.** The kit's path names its version
(`/ui/0.7.3/`), its files are cached forever (`Cache-Control: public,
max-age=31536000, immutable`), and only the page changes with a release.
Never serve it at a path without the version, and never put two builds at
one path: a build that isn't the tagged release is `0.7.3+<shortrev>`
(`-dirty`), at a path of its own. From Go: `base := uikit.Mount(mux,
"/ui/")`, then `tag, hash := uikit.ImportMap(base)` in the page's head
before any module, and `hash` in the CSP's `script-src`. The import map
names every module `@ccpeed/uikit/<module>.js` with its integrity (which
covers the modules they import too). With plain script tags no import map
is needed: the modules import each other by relative paths.

Served with at least `Content-Security-Policy: default-src 'self';
script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self';
base-uri 'none'; form-action 'self'`. If the page sets
`require-trusted-types-for 'script'`, add `trusted-types ccpeed`.

## Must

- Use the native element: `<button>`, `<a href>`, `<dialog>`, `<details>`,
  `popover`, `<select>`, `<input type=checkbox role=switch>`, `<time datetime>`.
- Open and close dialogs, sheets, menus and the drawer with invoker commands:
  `<button commandfor="id" command="show-modal|close|toggle-popover">`.
- Use the kit's icons (all of Lucide, `dist/icons.svg`; the ones the kit itself uses are in `examples/icon/icons.html`):
  `<svg class="icon" aria-hidden="true"><use href="/ui/0.7.3/icons.svg#check"/></svg>`.
  Give every icon-only button and link a name (`aria-label`). `data-size="sm|lg"`
  resizes one outside a component that sizes it. The sprite is all
  of Lucide (about 2,500 icons; names at https://lucide.dev/icons), so there is
  always one: never draw an icon or paste SVG paths into a page.
- Say a pull request's standing with `<ccp-pr-status standing="approved" number="58" href="…">` (draft, ready, feedback, approved, merged, closed; an icon, a word and a dot), the server rendering the `.badge[data-standing]` inside it; `src=` (a same-origin JSON address answering `{standing}`) keeps it true. Never draw one by hand.
- Say a task's state in words: `<span class="badge" data-state="needs-input">Needs input</span>`.
  Where the word is not shown (a dot), keep it in `<span class="sr-only">`.
- Render on the server. Every page must be usable with no script: forms post,
  links go. Script only improves (`ccp-time`, sorting, streaming, copy).
- Put the conversation's `role="log"` on the container (`<ccp-stream role="log">`,
  or `<div role="log">`), never on the `<ol class="thread">`.
- A stream event's HTML is server HTML; text an agent or a person wrote goes
  as a `delta` (it is inserted as text) or escaped inside HTML.
- Give the approval buttons the decision as `name`/`value` on one form:
  Allow once, Allow for this task, Refuse. Never a JS-only decision.
- Make one primary button (`data-variant="primary"`) per view at most.
- Use tokens (`var(--muted-foreground)`, `var(--radius-md)`), never colours.
- Times: `<ccp-time><time datetime="2026-12-14T01:44:00Z">09:44</time></ccp-time>`
  (the server's text stays until the script replaces it).

- Keep it stark, as shadcn's neutral theme: white and near-black, zero-chroma
  greys. Colour only for a state badge's dot, a destructive action, an
  alert's icon, and the pill of a `.track` that is at work or waits for the
  reader (Bruce, 2026-12-23, on AAE's board). Tell things apart by the whole surface: a uniform 1px border,
  the background, a badge, an icon, spacing, weight.
- Write the conversation as a log: each message a small header line (author,
  time) over its text, all aligned to the start. A question from the agent is
  an ordinary card in the thread whose title is the question itself.
- With a single way to sign in, the button says "Sign in". Name the identity
  provider only when there are several to choose between, on the button and
  in any copy or help text.

## Must not

- No `style=""`, `<style>`, inline `on*=` handlers, `javascript:` URLs,
  `eval`, `new Function`, or `innerHTML` from untrusted text. The CSP blocks
  them; style from script only through `element.style.setProperty`.
- Never a single-side accent border (a "fingernail"): no thick coloured bar
  down one edge of a card, callout, question, approval, quote, banner, toast
  or nav item. A test (`TestNoSingleSideAccentBorders`) fails on any one-side
  border wider than 1px in the built CSS.
- No tinted surfaces (a pale wash of a colour over a card or callout), and no
  warm hue (beige, cream, peach, orange, terracotta) anywhere.
- No chat bubbles, or right-aligned messages in a thread; no "The agent asks"
  framing. A small `.avatar` (`data-size` `xs` or `sm`) may stand beside the
  author's or actor's name in a message's header line, to say who wrote it:
  never in place of the name, and never to the side of a bubble. (Bruce,
  2026-12-21, for AAE's record: this replaces "no avatars in a thread", which
  conflicted with his ask that every record entry show who wrote it.)
- No inline SVG for an icon, and no icon font or other icon library: use the sprite.
- No CDN, web font service, framework, shadow DOM, or Tailwind.
- No ARIA `role="menu"` on the popover menu: it holds plain buttons and links
  (Tab moves; Escape and a click outside close).
- No information only in a tooltip, a colour, or a hover: touch has none.
- No toast for something the person must act on, and never a toast as the only place something is said (use an alert, the page, or a dialog). A toast's action is a shortcut (Undo, View), never the only way.
- No sideways scroll at any width: long words wrap (`overflow-wrap: anywhere`
  on code), tables stack (`.table-wrap[data-stack]`).
- No `position: fixed` bars on a phone except the composer (it follows the
  keyboard through `--keyboard-inset`).
- No viewport media query in a component: components follow their container.

## Invalid combinations

| Don't | Do |
|---|---|
| `data-variant` and `data-state` on one badge | `data-state` for a task's state, `data-variant` for anything else |
| `data-variant="primary"` on two buttons in a view | one primary; the rest outline, secondary or ghost |
| a `<form method="dialog">` inside a `popover` | popovers close by `command="hide-popover"` |
| `<dialog>` with more than one child | one child: the panel (`dialog > div`) |
| `.sheet` without `data-side` | `data-side="right"` (or `left`, `bottom`) |
| `ccp-composer` without a `<textarea>` inside a `<form>` | `<ccp-composer><form>…<textarea>…</form></ccp-composer>` |
| `ccp-stream` without `.thread` | `<ccp-stream role="log"><ol class="thread">…</ol></ccp-stream>` |
| `data-tooltip` pointing at anything but a `<ccp-tooltip>` | `<ccp-tooltip id="t" class="tooltip" popover="manual" role="tooltip">` |
| a page that imports `ccpeed.js` | one script per module the page uses |
| `data-shortcut` outside a `<ccp-shortcuts>` | wrap the page (or the part with the shortcuts) in `<ccp-shortcuts>` |
| a `<ccp-menu>` in a menubar that is a `<div>` | `<ccp-menubar class="menubar">`, its menus `<ccp-menu popover class="menu">` |
| `.approval[data-risk="high"]` without a passkey note | add `<p class="approval-note">` saying the passkey is asked |
| `aria-current="page"` on more than one nav link | one: the page you are on |
| `role="switch"` on anything but a checkbox | `<input type="checkbox" role="switch">` |
| `aria-label` on a `<label>` | text in the label, or an `.sr-only` span inside it |
| a `.kanban-card` with no way to move it but dragging | its Move form (works with no script), or a visible `<ccp-menu>` with the same moves |
| drawing a kanban's cards from script while one is held, or after a move the kit made | cancel `ccp-move`, draw the new state yourself, and nothing while `moving` (until `ccp-move-end`) |
| `<ccp-context-menu>` with no visible way to the same actions | a menu button opening the same `<ccp-menu>` |
| `dialog[role="alertdialog"][closedby="any"]` | no `closedby`: an alert dialog needs a decision |
| `.resize-handle` without `role="separator"`, `tabindex="0"` and a label | all three, and `aria-valuenow` |
| `.scroll-area` without `tabindex="0"` and a label | both, so a keyboard can scroll it |
| a chart `<svg>` with no `role="img"` and `<desc>` | both, saying what the chart shows |
| an `.avatar` of initials with no name | `role="img" aria-label="Full Name"`, or `aria-hidden` beside the name |
| a state shown only by a `.dot` | the word beside it, or in an `.sr-only` span |

## Variants

- Buttons: `data-variant` = `primary`, `secondary`, `outline` (the default),
  `ghost`, `link`, `destructive`; `data-size` = `sm`, `lg`, `icon`, `icon-sm`.
- Badges: `data-variant` = `primary`, `secondary`, `outline`, `destructive`,
  `success`, `warning`, `info`; `data-state` = `backlog`, `queued`, `working`,
  `needs-input`, `done-accepted`, `done-abandoned` (an outline badge with a
  dot: hollow and neutral for backlog, solid neutral for queued, coloured
  for the rest, hollow for abandoned).
- Alerts and banners: `data-variant` = `info`, `success`, `warning`, `destructive`.
- Tabs: `.tabs` (links, `aria-current`), `data-variant="line"`; `.segmented`
  (a radio group).
- Avatars: `data-size` = `xs`, `sm`, (md), `lg`, `xl`; `data-shape="square"` or `"free"` (the picture carries its own shape); `.avatar-who` puts a name beside one;
  `data-status` = `online`, `away`, `busy`, `offline`; `.avatar-group`.
- Counts and dots: `.badge[data-count]`, `.dot[data-state|data-variant]`.
- Sheets: `data-side` = `top`, `right`, `bottom`, `left`; `.drawer-handle`.
  From the bottom, with `closedby="any"`: swiped down by touch; give it a
  `.drawer-handle` (shown by touch) and a `.dialog-close` X, its last child
  (shown with a mouse), not a Close button in the footer;
  and the panel `tabindex="-1" autofocus`, so that it has the focus, not the X.
- Toggles: `.toggle` (`data-variant="outline"`), `.toggle-group`
  (`data-variant="outline"` joins them), `.button-group`.
- Items: `.item` (`data-variant` = `outline`, `muted`; `data-size="sm"`),
  `.item-group`.
- Aspect: `.aspect[data-ratio]` = `16/9` (default), `4/3`, `1/1`, `3/4`, `21/9`.
- Scroll area: `data-height` = `sm`, `md`, `lg`; `data-axis="x"`.
- Spinner: `data-size` = `sm`, (md), `lg`, `xl`. Buttons: `aria-busy="true"` loading.
- Track (where each of many things is on a way of fixed stages): `<ol class="track">` with an `li` for every stage, each with its
  `.track-name`; one it was at has `data-state="been"` and a `<small>` (how long, how often), the one it is at `aria-current="step"`,
  a `<b>` with its words and maybe `data-tone="info|warning"`. Above them one `.track-head`. Head and tracks each in a `.cq` of one width.
- Stepper: `li[data-state="done"]`, `li[aria-current="step"]`;
  `data-orientation="vertical"`.
- Cards: `data-size="sm"`; `data-variant="flat"` for a matte block that is part of the page (a notice, a form, a task's facts), with `data-layout="row"` to put its actions beside its words, and `.card-group` to stack flat cards edge to edge. Flat blocks in main or the aside bleed to the pane's edges by themselves (no wrapper needed). Not every panel is a bubble: use a plain card for what stands apart.
- Kanban: `.kanban[data-columns]` = `2`–`5`, with lanes; `.kanban-cols` of `.kanban-col`, without. `data-unordered` on a `.kanban-cell` whose order is not the person's.
- Task rows: `li[data-attention]` (Needs input: a bolder title), `li[data-muted]` (Done).

## Choosing a component

Prefer the native one; the component index (`site/components/index.html`)
says which need script. Common choices:

| For | Use | Not |
|---|---|---|
| show and hide a section | `<details class="collapsible">`, `.accordion` (`<details name>`) | a button with script |
| a two-state option | `.toggle` (a checkbox) or a switch | a button flipping `aria-pressed` by script |
| one of a few, visible | `.segmented` or `.toggle-group` of radios, `.choice-card`s | a select |
| change a value of a few, in an order, from where it is shown | `<ccp-fan>` on the button that shows it | a select, or a menu that hides which is current |
| one of many, typed | `<ccp-combobox>` over `<input list>` | a select of hundreds |
| a date | `<input type="date">`; a `<ccp-calendar>` in a popover only when the month view helps | a hand-made picker |
| a code | `input.otp` (one input) | six inputs |
| progress, a measure | `<progress>`, `<meter>`, `.bar-list` | a styled div with a width |
| a share of a whole where there is no room for a bar | `.ring` (its value in its name, never only the colour) | a conic gradient on a div |
| a chart | server-rendered SVG in `.chart` with a `<desc>` | a chart library |
| moving cards between states | `<ccp-kanban>` with each card's Move form | drag and drop alone |
| many rows | `<ccp-data-table>` around `<ccp-sortable-table>` around the server's table | a client-rendered grid |
| actions on a thing | a visible menu button; `<ccp-context-menu menu="…">` only as a shortcut to the same menu | a context menu alone |

## Elements (light DOM)

Every behaviour is a light-DOM custom element. Each sets itself up when it
enters the page and removes every listener and observer when it leaves, so
it works when inserted later, moved, or removed; importing a module whose
elements aren't on the page does nothing (no listeners, no DOM changes, no
globals). Without script, each degrades to the native markup inside it.

| Element | Module | What it does |
|---|---|---|
| `<ccp-shell class="app">` | `shell.js` | the app shell: closes the drawer on a link and on widening; `[data-sidebar-toggle]` collapses the sidebar to icons |
| `<ccp-shortcuts>` | `shortcuts.js` | keys for the `[data-shortcut]` elements inside it, from anywhere on the page; `?` opens `dialog#shortcuts` (or `help="id"`) |
| `<ccp-tooltip popover="manual" class="tooltip">` | `tooltip.js` | shown by the elements with `data-tooltip="its id"` on hover and focus, mouse only; `class="hover-card"` stays open under the pointer |
| `<ccp-menu popover class="menu">` | `menu.js` | a menu (opened by its `popovertarget` button) with ↑/↓, Home, End; `data-focus-first` moves focus in on open |
| `<ccp-fan popover class="menu">` | `fan.js` | one choice from an ordered list: its `aria-current="true"` button opens over the `popovertarget` button, the others spread out from it; shifts to stay on screen, scrolls if too tall; `ccp-choose` `{value}` for another, and it closes; the current one only closes; without script an ordinary menu |
| `<ccp-menubar class="menubar">` | `menu.js` | ←/→ between its menu buttons and open menus, ↓ opens |
| `<ccp-toolbar role="toolbar">` | `menu.js` | ←/→, Home, End between its buttons |
| `<ccp-context-menu menu="id">` | `contextmenu.js` | right-click, Shift+F10 or the Menu key inside it opens that `<ccp-menu>` at the pointer |
| `<ccp-carousel class="carousel">` | `carousel.js` | prev and next buttons, "2 of 5" |
| `<ccp-resizable class="resizable">` | `resizable.js` | drag or arrow its `.resize-handle`s |
| `<ccp-dropzone>` | `dropzone.js` | around a `label.dropzone`: highlight on drag, list the files in its `.dropzone-files` |
| `<ccp-toaster>` | `toast.js` | the toast region (`position`, `max`): stacked, closable, pausing toasts; `toast(message, {variant, description, duration, persist, action, cancel, id})`, `toast.success/warning/error/info/loading`, `toast.promise`, `toast.dismiss`; `[data-toast]` children are server-rendered toasts |
| `<ccp-stream>` | `stream.js` | SSE conversation: `src`, `last-event-id`, `heartbeat`; events `append`, `replace`, `delta`, `remove` |
| `<ccp-composer>` | `composer.js` | Enter sends with a keyboard, newline by touch; `data-fetch` posts without a reload; pads for the iOS keyboard |
| `<ccp-copy>` | `copy.js` | `for` or `value` |
| `<ccp-sortable-table>` | `sortable-table.js` | `th[data-sort]` |
| `<ccp-time>` | `time.js` | relative time, local title |
| `<ccp-pr-status>` | `pr-status.js` | a pull request's standing as a badge; `standing`, `number`, `href`; `src` (same-origin JSON `{standing}`) and `interval` keep it true; `variant="chip"` shows the pull request itself (icon, `pull-title` or `src`'s title, number, standing); `ccp-pr-status-change` |
| `<ccp-command>` | `command.js` | command palette in a `dialog.command`; Ctrl/Cmd+K (`shortcut`) |
| `<ccp-combobox>` | `command.js` | an input that picks from a list |
| `<ccp-calendar>` | `calendar.js` | `for` |
| `<ccp-tags>` | `tags.js` | `name` |
| `<ccp-data-table>` | `data-table.js` | `page-size` |
| `<ccp-kanban>` | `kanban.js` | `move-action`; `ccp-move` (cancelable), `ccp-move-end`, `moving` |

### The exceptions, and why

One behaviour is not an element: it enhances a native element that an
autonomous custom element can't stand in for, and Safari doesn't do
customized built-ins (`is=`), so it can't be `<dialog is="ccp-dialog">`.

- `dialog.js`, opt in with `data-ccp-dialog` on the `<dialog>`: the exit
  animation in Firefox and Safari (they drop a closing dialog from the top
  layer at once) and a click outside closing a `closedby="any"` dialog where
  the browser doesn't. A wrapper element would be wrong: the behaviour is the
  dialog's own (its `cancel`, `command` and `method="dialog"` closes), and
  an element around every dialog would only be one more thing to keep in
  step with it. It
  installs four capture listeners on the document once, on import, only if
  the page has a `dialog[data-ccp-dialog]` (a page that adds one later
  calls `enhanceDialogs()`), and they act only on dialogs with the
  attribute. Without it, dialogs open and close natively, just without the
  exit animation. Script API: `closeDialog(dialog, returnValue)`.

Nothing else installs a listener outside its own element's lifetime.

## Examples

The whole set: `llms.txt`. To begin a page: `examples/shell/app.html`. For
the agents' page: `examples/aae/` (task list, task, approval, finished,
board, sign-in, scheduler down).

## Check by hand

Playwright's WebKit is not Safari. Before a release, on a real iPhone (iOS
Safari 26.4+) and a Mac:

- The composer stays above the keyboard while typing, and the page does not
  jump when the keyboard opens or closes; the drawer opens and closes by tap.
- Enter makes a new line on the iPhone, sends on the Mac.
- Dialogs and sheets animate in and out; a tap outside closes `closedby=any`.
- Dark mode follows the system; the safe areas (notch, home bar) are clear.
- A stream resumes after the phone sleeps (lock, wait a minute, unlock) with
  no duplicated or missing messages.
- VoiceOver reads a new message once, and the state badges' words.
