# CCPEED-uikit

**The Cooper Cameron Partnership for Enacting Exciting Design.** A design
system for the web pages of the Cooper Cameron Partnership's projects (the
first is the agents' page, AAE). The name follows the house scheme: CCP, then
what the partnership is for.

It looks like [shadcn/ui](https://ui.shadcn.com) and borrows
[Basecoat](https://basecoat.dev)'s markup, but needs neither React nor
Tailwind: plain CSS on the browser's own elements, and a few small modules
where the platform falls short.

## Principles

1. **Native first.** A `<button>` is a button, a `<dialog>` is the dialog, a
   popover is `popover`, a menu opens with `commandfor`. No class is needed
   for the ordinary case; attributes (`data-variant`, `data-size`,
   `data-state`) pick a variant.
2. **No framework, no shadow DOM, no build step for the page.** Light-DOM
   custom elements only for what HTML can't do: the live conversation
   (`ccp-stream`), the composer's Enter rule (`ccp-composer`), copy,
   sortable and data tables, desktop tooltips and hover cards, shortcuts,
   the command palette and combobox, calendar, carousel, resizable panels,
   tag input, menus, context menus, kanban drag and drop, the iPhone
   keyboard, toasts, the shell's drawer, and relative times. Server-rendered HTML works before any script runs.
3. **A strict CSP.** Everything works under `script-src 'self';
   style-src 'self'`: no inline style or script, no eval, no CDN. Server
   HTML that streams in goes through the Trusted Types policy `ccpeed`.
4. **Desktop and iPhone equally.** One nav is the sidebar on a wide screen
   and a drawer on a narrow one; components lay out by their container
   (container queries), and behave by the input: `(hover)` and `(pointer)`
   decide whether Enter sends, and whether tooltips and shortcuts exist.
5. **Tokens are data.** DTCG token files (`tokens/`) with shadcn/ui's names
   and oklch values generate `css/tokens.css` (light and dark) and
   `dist/tokens.json`.
6. **The example is the documentation and the test.** One HTML page per
   component (`examples/`), rendered into the docs site and checked in three
   engines at two sizes, light and dark.

The browsers it is for: current Chrome, Firefox and desktop Safari, and iOS
Safari 26.4 and later. Nothing is polyfilled.

## Using it

Link the CSS, and the module of each custom element the page uses (no
more), from the same origin:

```html
<link rel="stylesheet" href="/ui/0.7.3/ccpeed.css">
<script type="module" src="/ui/0.7.3/js/shell.js"></script>
<script type="module" src="/ui/0.7.3/js/time.js"></script>
```

Each component's docs page shows its exact script lines; each module
imports its own dependencies. Every behaviour is a light-DOM custom element
that sets itself up when it enters the page and removes its listeners when
it leaves; importing a module does nothing else. The one exception,
`dialog.js` (opt in with `<dialog data-ccp-dialog>`), is explained in
AGENTS.md.

As a JS package the kit is `@ccpeed/uikit` (`package.json`; not published
to npm), and its modules are `@ccpeed/uikit/<module>.js`.

The kit is served at its exact version (`/ui/0.7.3/`) and cached forever;
a build that isn't a tagged release is `0.7.3+<shortrev>` at a path of its
own. From Go, serve the embedded files and give the page its import map:

```go
import uikit "git.8bitcloud.com/bruce/CCPEED-uikit"

base := uikit.Mount(mux, "/ui/")   // "/ui/0.7.3/", immutable cache headers
tag, hash := uikit.ImportMap(base) // <script type="importmap"> for the head; 'sha256-…' for script-src
```

From Nix, `packages.default` is `dist/` (with `importmap.json`, base left
as `{base}`). The docs site's "From a Go server" and "With plain script
tags" pages say the rest.

Start from `examples/shell/app.html`, and read [AGENTS.md](AGENTS.md): it is
the rules, for people as much as for agents. The built site's component
index (`site/components/index.html`) lists every component, whether it
needs script, and the JS budget.

## Layout of the repository

| Path | What |
|---|---|
| `tokens/` | DTCG tokens (light, dark, resolver): the source of every colour, radius, duration and size |
| `css/` | the CSS in layers: reset, tokens, base, layout, components, utilities |
| `js/` | the modules (ESM, one per element or group of elements) and `ccpeed.js`, which imports them all (for trying the kit out, not for apps) |
| `icons/` | the icon set: all of Lucide (ISC) as one file; `scripts/sprite.sh` builds `dist/icons.svg` from it |
| `dist/` | the build, committed: `ccpeed.css`, `ccpeed.min.css`, `icons.svg`, `js/`, `tokens.json`, `custom-elements.json` |
| `examples/` | one page per component; `examples/aae/` the agents' page mocked up, with screenshots |
| `cmd/` | `ccpeed-tokens` (tokens to CSS), `ccpeed-docs` (the site and `llms.txt`), `ccpeed-serve` (the strict-CSP server the tests use) |
| `tests/` | Playwright: every example (CSP, errors, axe-core, screenshots) and each component's behaviour |
| `prototype/` | the one-day prototype; its findings are `docs/prototype-findings.md` |

## Building and testing

```sh
nix develop -c scripts/build.sh            # tokens, dist/, site/, llms.txt
nix flake check                            # Go tests, dist/ is current, Chromium + Firefox
nix build .#checks-webkit                  # WebKit (advisory)
```

By hand, with the browsers from the dev shell:

```sh
nix develop -c playwright test --config tests/playwright.config.js --project=chromium-desktop
CCPEED_MOCKUP_SHOTS=1 nix develop -c playwright test --config tests/playwright.config.js \
  --project=chromium-desktop --project=chromium-iphone tests/mockups.spec.js
```

A change of look is a change of the screenshots: run with
`--update-snapshots`, look at the new ones, and commit them with the change.

Playwright's WebKit is not Safari. What only a real iPhone or Mac shows is
listed in AGENTS.md, under "Check by hand".

## Credits

Look, tokens and markup after shadcn/ui and Basecoat (both MIT); Oat read as
a reference for a classless base. See [NOTICE](NOTICE). MIT licence.
