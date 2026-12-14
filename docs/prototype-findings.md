# Prototype findings (2026-12-14)

The one-day prototype in `prototype/` answers the open questions of the
research (`AutonomousAgenticEngineering/docs/research/reports/Native first
UI design system.md`). It is throwaway: a page (`index.html`, `proto.css`,
`proto.js`), a CSSOM probe (`cssom.html`), a tiny Go server
(`prototype/server`, SSE with ids, replay, heartbeats, and switches to cut,
stall and reset the stream), and a Playwright suite (`prototype/tests`).

**Result: 54 of 54 checks pass** in Chromium 156, Firefox 157 and WebKit
27.2 (Playwright 1.64.1's builds from nixpkgs), each at 1440x900 with a
mouse and at 390x844 with touch (`hasTouch`; `isMobile` too, except in
Firefox, which has no mobile mode). Per-browser detail is in
`prototype/results/<project>.json`.

Run it: `cd prototype && go build -o /tmp/proto-server ./server` (from
`prototype/server`), then
`systemd-run --user --scope -p MemoryMax=4G --setenv=PROTO_SERVER=/tmp/proto-server nix develop .. -c playwright test`.

## The answers

| Question | Answer |
|---|---|
| One `<nav popover>` as sidebar and drawer | **Works in all three engines.** Below 64rem it is a light-dismiss drawer opened by `commandfor`/`command="toggle-popover"` (Escape, a tap outside and following a link close it). From 64rem an author rule (`.nav:not(:popover-open) { display: block; position: static; … }`) beats the UA's popover hiding, and it sits in its grid column, reachable by Tab, the menu button hidden. One small listener closes the drawer if the window widens while it is open; without it the open drawer would stay in the top layer. No fallback needed. |
| `<dialog>` sheet with enter and exit transitions | **Enter: CSS alone, everywhere** (`@starting-style`, `transition-behavior: allow-discrete`). **Exit: CSS alone only in Chromium.** Firefox and WebKit take a closing dialog out of the top layer at once (Firefox has no `overlay` property), so it vanishes. Fix, 20 lines: intercept the cancelable `command` event (close) and `cancel` (Escape) in the capture phase, set `data-closing`, close on `transitionend`. With that the exit animates in all three; without JS the dialog still closes, just without the animation. |
| Popover menus with anchor positioning | **Works everywhere, including the implicit anchor:** a popover opened by its `popovertarget` button is anchored to that button with `position-area`, no `anchor-name` needed, in Chromium, Firefox and WebKit. An explicit `anchor-name` set through CSSOM (`el.style.setProperty`) also works. So the kit needs no per-instance anchor names in markup. |
| Toast via popover | **Works:** `popover="manual"`, `role="status"`, entry transition in CSS, a timer hides it. |
| CSSOM and `adoptedStyleSheets` under `style-src 'self'` | **Identical in all three engines.** Blocked (with a `securitypolicyviolation`): `<style>` (`style-src-elem`), a parsed `style=""` attribute and `setAttribute('style', …)` (`style-src-attr`), and an inline `<style>` in a shadow root. **Allowed:** `el.style.setProperty`, `el.style.cssText`, constructed sheets with `replaceSync`/`insertRule`, and `adoptedStyleSheets` on the document and on a shadow root. The research's "probably exempt" is confirmed. We still use light DOM and `<link>` stylesheets; only `setProperty` is used (the iOS keyboard inset). |
| SSE stream, reconnect, heartbeats | **Works everywhere** with a ~150-line fetch-based reader: `Last-Event-ID` on every reconnect, server replay from the log, client dedupe by id (0 duplicates seen), jittered backoff. Cut by the server: it reconnects and replays what was sent meanwhile exactly once. Silent but open (the iOS failure mode, simulated by a server that stops writing): a watchdog of twice the heartbeat period reopens it (Chromium and Firefox show the watchdog firing; in WebKit an `online` event happened to reopen it first, so the watchdog path was not observed there). `visibilitychange` to hidden closes the stream, to visible reopens from the last id and catches up. |
| Auto-scroll that stops when the reader scrolls up | **Works everywhere, but not as the research sketched.** An IntersectionObserver sentinel raced in WebKit: its late notifications unstuck the log right after "Jump to latest". The kit uses a scroll listener instead, and remembers the position it last pinned to: only a scroll *above* that position unsticks, because scroll events arrive a frame late, after more text may already have grown the log. |
| Auto-growing composer | **`field-sizing: content` works in all three** (42 → 138 px for five lines). Enter sends under `(pointer: fine)`, inserts a newline under `(pointer: coarse)` (Send button and `enterkeyhint="send"`); IME composition is ignored. Media queries report as expected in every project: desktop fine+hover, phone coarse+no hover (Firefox too, with `hasTouch` alone). |
| Playwright's WebKit under nixpkgs on nimbus | **Runs, after one fix.** Out of the box it aborts with "Could not create EGL display": nimbus is Debian, so there is no `/run/opengl-driver`. Pointing libglvnd at nixpkgs' Mesa (`__EGL_VENDOR_LIBRARY_FILENAMES=${mesa}/share/glvnd/egl_vendor.d/50_mesa.json`, `LIBGL_DRIVERS_PATH`, `LIBGL_ALWAYS_SOFTWARE=1`, `WEBKIT_DISABLE_DMABUF_RENDERER=1`) fixes it; the flake's dev shell and checks set these. No segfaults seen. Memory stays well under the 4 GB cap, one browser at a time. |

Also learned:

- Feature support in these builds: invoker commands, anchor positioning,
  `field-sizing`, `@starting-style`, `@scope`, `light-dark()` and
  `popover="hint"` in all three; `closedby` *reported* by all three (but
  the research warns Safari 26.2–26.3 expose an incomplete one, so the kit
  still does not feature-detect it); `interestfor` in Chromium only.
- Playwright's `click()` on a touch WebKit page sometimes did not deliver
  the click to a button that changes its text while streaming; `tap()`
  always did. A harness quirk, but phone tests in the kit use `tap()`.

## What only a real iPhone (and a Mac) can settle

Playwright's WebKit is a Linux WebKitGTK-style build, not iOS Safari:

- the on-screen keyboard: whether the `visualViewport` module keeps the
  composer above it, and how `interactive-widget` is ignored;
- backgrounding and resuming Safari: whether the stream really goes dead
  while looking open (iOS 18's bug) and whether `visibilitychange` alone
  is enough, or `pageshow` matters;
- touch scrolling with momentum and rubber-banding against the
  stick-to-bottom logic;
- the safe-area insets (notch, home indicator) and `100dvh` with Safari's
  collapsing toolbars;
- VoiceOver with `role="log"` and `aria-busy` on a streaming message;
- light dismiss of the drawer by a real tap, and swipe gestures (none are
  built);
- Safari on macOS for the desktop hover tooltip and keyboard shortcuts.

A short manual pass on Bruce's iPhone and Mac is in the kit's checklist
(`AGENTS.md`, "Manual checks").

## What changes in the plan

1. Keep the single `<nav popover>`; no duplicated drawer.
2. Add a small dialog module for exit transitions (Firefox, WebKit).
3. Auto-scroll by scroll position, not by IntersectionObserver.
4. Menus use the implicit anchor; no anchor names in markup.
5. The test harness sets Mesa's EGL for WebKit; WebKit can be a blocking
   project on nimbus after all (the kit keeps it non-blocking in the
   flake check until it has proven stable there).
