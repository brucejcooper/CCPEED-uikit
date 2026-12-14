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
<link rel="stylesheet" href="/ui/v0/ccpeed.css">
<script type="module" src="/ui/v0/js/ccpeed.js"></script>
</head>
<body>…</body>
</html>
```

Served with at least `Content-Security-Policy: default-src 'self';
script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self';
base-uri 'none'; form-action 'self'`. If the page sets
`require-trusted-types-for 'script'`, add `trusted-types ccpeed`.

## Must

- Use the native element: `<button>`, `<a href>`, `<dialog>`, `<details>`,
  `popover`, `<select>`, `<input type=checkbox role=switch>`, `<time datetime>`.
- Open and close dialogs, sheets, menus and the drawer with invoker commands:
  `<button commandfor="id" command="show-modal|close|toggle-popover">`.
- Give every icon-only button and link a name (`aria-label`) and put
  `aria-hidden="true"` on its `<svg>`.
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
  greys. Colour only for a state badge's dot, a destructive action, and an
  alert's icon. Tell things apart by the whole surface: a uniform 1px border,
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
- No avatars, chat bubbles, or right-aligned messages in a thread; no "The
  agent asks" framing.
- No CDN, web font service, framework, shadow DOM, or Tailwind.
- No ARIA `role="menu"` on the popover menu: it holds plain buttons and links
  (Tab moves; Escape and a click outside close).
- No information only in a tooltip, a colour, or a hover: touch has none.
- No toast for something the person must act on (use an alert or a dialog).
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
| `data-tooltip` pointing at a non-popover | `<div id="t" class="tooltip" popover="manual" role="tooltip">` |
| `.approval[data-risk="high"]` without a passkey note | add `<p class="approval-note">` saying the passkey is asked |
| `aria-current="page"` on more than one nav link | one: the page you are on |
| `role="switch"` on anything but a checkbox | `<input type="checkbox" role="switch">` |

## Variants

- Buttons: `data-variant` = `primary`, `secondary`, `outline` (the default),
  `ghost`, `link`, `destructive`; `data-size` = `sm`, `lg`, `icon`, `icon-sm`.
- Badges: `data-variant` = `primary`, `secondary`, `outline`, `destructive`,
  `success`, `warning`, `info`; `data-state` = `working`, `needs-input`,
  `done-accepted`, `done-abandoned` (an outline badge with a coloured dot).
- Alerts and banners: `data-variant` = `info`, `success`, `warning`, `destructive`.
- Tabs: `.tabs` (links, `aria-current`), `data-variant="line"`; `.segmented`
  (a radio group).
- Task rows: `li[data-attention]` (Needs input: a bolder title), `li[data-muted]` (Done).

## Elements (light DOM)

`ccp-stream` (SSE conversation: `src`, `last-event-id`, `heartbeat`;
events `append`, `replace`, `delta`, `remove`), `ccp-composer` (Enter sends
with a keyboard, newline by touch; `data-fetch` posts without a reload),
`ccp-copy` (`for` or `value`), `ccp-sortable-table` (`th[data-sort]`),
`ccp-time`. Attributes handled by modules: `data-tooltip`, `data-shortcut`,
`dialog[closedby=any]`. Script API: `toast(message, {variant, timeout})`,
`closeDialog(dialog)`.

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
