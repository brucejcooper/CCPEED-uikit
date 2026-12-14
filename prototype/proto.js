// Throwaway: the prototype's behaviour. Everything the kit would keep is
// small and first-party: an SSE reader over fetch, a stick-to-bottom
// sentinel, the composer's Enter rule, a toast timer, and the iOS keyboard.

const log = document.getElementById("log");
const state = document.getElementById("state");
const jump = document.getElementById("jump");
const input = document.getElementById("input");
const composer = document.getElementById("composer");

// ---- the stream -----------------------------------------------------------
const params = new URLSearchParams(location.search);
const hb = Number(params.get("hb") || 15000); // the server's heartbeat period
const watchdogMs = hb * 2 + 500; // silence longer than this means the connection is dead
let lastId = 0;
let ctrl = null;
let watchdog = 0;
let backoff = 500;
window.__proto = { reconnects: 0, events: 0, dupes: 0, lastId: () => lastId };
const seen = new Set();

function setState(s) { state.textContent = s; document.documentElement.dataset.stream = s; }

function arm() {
  clearTimeout(watchdog);
  watchdog = setTimeout(() => { setState("silent"); reconnect("watchdog"); }, watchdogMs);
}

function reconnect(why) {
  window.__proto.reconnects++;
  window.__proto.lastReason = why;
  if (ctrl) ctrl.abort();
  ctrl = null;
  connect();
}

async function connect() {
  if (ctrl) return;
  const my = new AbortController();
  ctrl = my;
  setState("connecting");
  try {
    const res = await fetch(`/stream?hb=${hb}`, {
      headers: { "Last-Event-ID": String(lastId), Accept: "text/event-stream" },
      signal: my.signal,
      cache: "no-store",
    });
    if (!res.ok || !res.body) throw new Error("status " + res.status);
    setState("open");
    backoff = 500;
    arm();
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      arm();
      buf += value;
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        dispatch(block);
      }
    }
    throw new Error("closed");
  } catch (e) {
    if (my.signal.aborted) return; // we closed it on purpose; reconnect() already called connect()
    clearTimeout(watchdog);
    ctrl = null;
    setState("closed");
    const wait = Math.min(backoff * (1 + Math.random() * 0.3), 15000);
    backoff = Math.min(backoff * 2, 15000);
    setTimeout(() => { if (!ctrl) { window.__proto.reconnects++; window.__proto.lastReason = "error"; connect(); } }, wait);
  }
}

function dispatch(block) {
  let id = "", name = "message", data = [];
  for (const line of block.split("\n")) {
    if (line.startsWith(":")) continue; // heartbeat comment
    const k = line.indexOf(":");
    const f = k < 0 ? line : line.slice(0, k);
    const v = k < 0 ? "" : line.slice(k + 1).replace(/^ /, "");
    if (f === "id") id = v;
    else if (f === "event") name = v;
    else if (f === "data") data.push(v);
  }
  if (!data.length) return;
  if (id) {
    if (seen.has(id)) { window.__proto.dupes++; return; }
    seen.add(id);
    lastId = Number(id);
  }
  window.__proto.events++;
  apply(name, data.join("\n"));
}

// Fragments come from our own server, which escapes everything an agent or
// a person wrote: trusted HTML.
function apply(name, data) {
  if (name === "delta") {
    const sp = data.indexOf(" ");
    const target = document.getElementById(data.slice(0, sp));
    const p = target && target.querySelector(".streaming");
    if (p) p.append(data.slice(sp + 1).replaceAll("\\n", "\n"));
  } else if (name === "done") {
    const tpl = document.createElement("template");
    tpl.innerHTML = data;
    const fresh = tpl.content.firstElementChild;
    const old = document.getElementById(fresh.id);
    if (old) old.replaceWith(fresh); else append(fresh);
  } else {
    const tpl = document.createElement("template");
    tpl.innerHTML = data;
    append(tpl.content.firstElementChild);
  }
  follow();
}

// visibilitychange (iOS: a resumed page's stream may be dead but look open),
// pageshow (back/forward cache), online: always reopen.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") reconnect("visible");
  else { if (ctrl) ctrl.abort(); ctrl = null; clearTimeout(watchdog); setState("paused"); }
});
addEventListener("pageshow", (e) => { if (e.persisted) reconnect("pageshow"); });
addEventListener("online", () => reconnect("online"));

// ---- stick to the bottom --------------------------------------------------
// The reader is "stuck" while within 64px of the end. A scroll listener, not
// an IntersectionObserver sentinel: in WebKit the observer's late delivery
// raced with "jump to latest" and unstuck the log after it.
// Scroll events arrive a frame late, after more text may have grown the log,
// so only a scroll above the position we pinned to unsticks.
let stuck = true;
let unseen = 0;
let pinned = 0;
const near = () => log.scrollHeight - log.scrollTop - log.clientHeight < 64;
const pin = () => { log.scrollTop = log.scrollHeight; pinned = log.scrollTop; };
log.addEventListener("scroll", () => {
  if (stuck && log.scrollTop >= pinned - 2) return;
  stuck = near();
  if (stuck) { unseen = 0; jump.hidden = true; }
}, { passive: true });
function append(node) { log.append(node); }
function follow() {
  if (stuck) pin();
  else { unseen++; jump.hidden = false; jump.textContent = `Jump to latest (${unseen} new)`; }
}
jump.addEventListener("click", () => { stuck = true; unseen = 0; jump.hidden = true; pin(); });

// ---- the composer ---------------------------------------------------------
const fine = matchMedia("(pointer: fine)");
input.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing || e.shiftKey) return;
  if (!fine.matches) return; // touch: Enter is a newline, the Send button submits
  e.preventDefault();
  composer.requestSubmit();
});
composer.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  await fetch("/send", { method: "POST", body: new URLSearchParams({ text, js: "1" }) });
});

// ---- toast ------------------------------------------------------------------
const toast = document.getElementById("toast");
let toastTimer = 0;
document.getElementById("show-toast").addEventListener("click", () => {
  document.getElementById("more-menu").hidePopover();
  toast.textContent = "Saved.";
  toast.showPopover();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.hidePopover(), Number(params.get("toastms") || 4000));
});

// ---- an explicit anchor, set through CSSOM (allowed by style-src 'self') ----
const explicitBtn = document.getElementById("explicit-btn");
const explicitMenu = document.getElementById("explicit-menu");
explicitBtn.style.setProperty("anchor-name", "--explicit");
explicitBtn.addEventListener("click", () => explicitMenu.togglePopover());

// ---- the nav: closing the drawer if the screen widens while it's open ------
const wide = matchMedia("(width >= 64rem)");
const nav = document.getElementById("nav");
wide.addEventListener("change", () => { if (wide.matches && nav.matches(":popover-open")) nav.hidePopover(); });
nav.addEventListener("click", (e) => { if (e.target.closest("a") && nav.matches(":popover-open")) nav.hidePopover(); });

// ---- iOS keyboard: keep the composer above it -------------------------------
if (window.visualViewport) {
  const vv = window.visualViewport;
  const onResize = () => {
    const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty("--keyboard-inset", inset + "px");
    document.documentElement.classList.toggle("has-keyboard", inset > 0);
  };
  vv.addEventListener("resize", onResize);
  vv.addEventListener("scroll", onResize);
}

connect();

// ---- dialog exit transitions everywhere --------------------------------------
// Firefox and WebKit drop a closing dialog out of the top layer at once (no
// `overlay`), so CSS alone animates the exit only in Chromium. Intercept the
// close (invoker command, Escape), play the exit, then close for real.
function closeAnimated(d) {
  if (d.hasAttribute("data-closing")) return;
  d.setAttribute("data-closing", "");
  const done = () => { clearTimeout(t); d.removeEventListener("transitionend", onEnd); d.removeAttribute("data-closing"); d.close(); };
  const onEnd = (e) => { if (e.target === d) done(); };
  const t = setTimeout(done, 400);
  d.addEventListener("transitionend", onEnd);
}
document.addEventListener("command", (e) => {
  const d = e.target;
  if (d instanceof HTMLDialogElement && d.matches(".sheet") && (e.command === "close" || e.command === "request-close")) {
    e.preventDefault();
    closeAnimated(d);
  }
}, true);
document.addEventListener("cancel", (e) => {
  const d = e.target;
  if (d instanceof HTMLDialogElement && d.matches(".sheet")) { e.preventDefault(); closeAnimated(d); }
}, true);
