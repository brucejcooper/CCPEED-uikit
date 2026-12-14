// Toasts, after shadcn's Sonner. <ccp-toaster> is the page's toast region;
// toast() shows a message in it.
//
//   <ccp-toaster position="bottom-right" max="3"></ccp-toaster>   (once, at the end of the body)
//   import { toast } from "…/js/toast.js";
//   toast("Saved.");
//   toast.success("Task queued", { description: "homelab · #142", action: { label: "Undo", onClick: () => undo() } });
//   toast.error("Not sent", { description: "The scheduler did not answer.", duration: Infinity });
//   toast.promise(save(), { loading: "Saving…", success: "Saved", error: (e) => `Not saved: ${e.message}` });
//   toast.dismiss(id);                                             (no id: all of them)
//
// Several at once: newest in front, the others piled behind it, spread out
// into a list while the pointer is over them or focus is in them; at most
// max (3) are shown, the rest wait their turn. Each has a close button;
// Escape closes the focused one, a swipe sideways closes it by touch, and
// Alt+T moves focus to the newest. A timed toast (4 s and up, longer for
// longer text) pauses while hovered or focused and while the page is
// hidden; duration: Infinity (or persist: true) stays until closed.
// Options: variant ("success" | "warning" | "error" | "info" | "loading"),
// description, duration, persist, id (showing the same id again updates it),
// action and cancel ({ label, onClick(event) } or { label, href }; either
// closes the toast unless onClick calls event.preventDefault()), onDismiss.
// What a toast says is announced politely (errors assertively); focus is
// never moved to one. Never put anything only in a toast.
//
// Server-rendered toasts: children with data-toast are shown on load
// (data-variant, data-duration in ms, data-persist).
//   <ccp-toaster><div data-toast data-variant="success"><strong>Task raised.</strong> It is on the board homelab.</div></ccp-toaster>

const SVG = "http://www.w3.org/2000/svg";
const ICONS = {
  success: [["circle", { cx: 12, cy: 12, r: 10 }], ["path", { d: "m8 12 3 3 5-6" }]],
  warning: [["path", { d: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" }], ["path", { d: "M12 9v4M12 17h.01" }]],
  error: [["circle", { cx: 12, cy: 12, r: 10 }], ["path", { d: "M12 8v4M12 16h.01" }]],
  info: [["circle", { cx: 12, cy: 12, r: 10 }], ["path", { d: "M12 16v-4M12 8h.01" }]],
  close: [["path", { d: "M18 6 6 18M6 6l12 12" }]],
};
const GAP = 12; // px between toasts in the list
const PEEK = 12; // px of each toast showing behind the front one

function icon(name) {
  const svg = document.createElementNS(SVG, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: 16, height: 16, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) svg.setAttribute(k, v);
  for (const [tag, attrs] of ICONS[name] || []) {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.append(el);
  }
  return svg;
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

let n = 0;

export class CcpToaster extends HTMLElement {
  constructor() {
    super();
    this.toasts = new Map(); // id → { li, inner, duration, remaining, started, timer, opts }
  }

  connectedCallback() {
    if (!this.list) this.build();
    this._ac = new AbortController();
    const signal = this._ac.signal;
    if (!this.matches(":popover-open")) this.showPopover();
    const expand = (on) => {
      clearTimeout(this.collapseTimer);
      if (on) { this.setAttribute("data-expanded", ""); this.layout(); }
      else this.collapseTimer = setTimeout(() => { this.removeAttribute("data-expanded"); this.layout(); }, 120);
    };
    this.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") expand(true); }, { signal });
    this.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !this.contains(document.activeElement)) expand(false); }, { signal });
    this.addEventListener("focusin", () => expand(true), { signal });
    this.addEventListener("focusout", (e) => { if (!this.contains(e.relatedTarget) && !this.matches(":hover")) expand(false); }, { signal });
    this.addEventListener("keydown", (e) => {
      const li = e.target.closest?.(".toast");
      if (e.key === "Escape" && li) { e.preventDefault(); this.dismiss(li.dataset.id); }
    }, { signal });
    this.addEventListener("click", (e) => {
      const b = e.target.closest?.("[data-toast-close]");
      if (b) this.dismiss(b.closest(".toast").dataset.id);
    }, { signal });
    this.addEventListener("pointerdown", (e) => this.swipe(e, signal), { signal });
    document.addEventListener("visibilitychange", () => this.sync(), { signal });
    // Alt+T: to the newest toast (Sonner's key).
    document.addEventListener("keydown", (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyT") return;
      const front = this.list.querySelector(".toast:not([data-removed], [data-hidden])");
      if (!front) return;
      e.preventDefault();
      front.focus();
    }, { signal });
    signal.addEventListener("abort", () => clearTimeout(this.collapseTimer));
    for (const s of this.querySelectorAll(":scope > [data-toast]")) {
      s.remove();
      const f = document.createDocumentFragment();
      f.append(...s.childNodes);
      this.show(f, { variant: s.dataset.variant, duration: Number(s.dataset.duration) || undefined, persist: s.hasAttribute("data-persist") });
    }
    this.layout();
  }

  disconnectedCallback() {
    this._ac?.abort();
    this.stopAll();
  }

  build() {
    if (!this.hasAttribute("popover")) this.setAttribute("popover", "manual");
    this.setAttribute("role", "region");
    if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Notifications (Alt+T)");
    this.list = el("ol", "toaster-list");
    this.polite = el("div", "sr-only");
    this.polite.setAttribute("role", "status");
    this.assertive = el("div", "sr-only");
    this.assertive.setAttribute("role", "alert");
    this.append(this.list, this.polite, this.assertive);
  }

  get max() { return Math.max(1, Number(this.getAttribute("max")) || 3); }
  get reduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /** Show a toast, or update the one with options.id; returns its id. */
  show(message, opts = {}) {
    if (!this.list) this.build();
    const variant = opts.variant === "destructive" ? "error" : opts.variant || "default";
    const id = String(opts.id ?? `t${++n}`);
    const text = typeof message === "string" ? message : message?.textContent || "";
    const persist = opts.persist || opts.duration === Infinity || variant === "loading";
    const duration = persist ? Infinity : opts.duration ?? Math.min(10000, 4000 + text.length * 40);
    let t = this.toasts.get(id);
    if (!t) {
      const li = el("li", "toast");
      li.dataset.id = id;
      li.tabIndex = -1;
      t = { li };
      this.toasts.set(id, t);
      this.list.prepend(li);
    } else {
      this.stop(t);
    }
    Object.assign(t, { opts, duration, remaining: duration, started: 0 });
    const li = t.li;
    li.dataset.variant = variant;
    const inner = el("div", "toast-inner");
    if (variant === "loading") { const sp = el("span", "spinner toast-icon"); sp.setAttribute("aria-hidden", "true"); inner.append(sp); }
    else if (ICONS[variant]) { const i = el("span", "toast-icon"); i.append(icon(variant)); inner.append(i); }
    const body = el("div", "toast-body");
    const title = el("p", "toast-title");
    if (typeof message === "string") title.textContent = message; else if (message) title.append(message);
    body.append(title);
    if (opts.description) body.append(el("p", "toast-description", opts.description));
    inner.append(body);
    const buttons = el("div", "toast-actions");
    for (const [key, cls] of [["cancel", "outline"], ["action", "primary"]]) {
      const a = opts[key];
      if (!a) continue;
      const b = a.href ? Object.assign(el("a", "btn", a.label), { href: a.href }) : Object.assign(el("button", "", a.label), { type: "button" });
      b.dataset.size = "sm";
      b.dataset.variant = cls;
      b.dataset.toastAction = key;
      b.addEventListener("click", (e) => {
        a.onClick?.(e);
        if (!e.defaultPrevented || a.href) this.dismiss(id);
      });
      buttons.append(b);
    }
    if (buttons.childElementCount) inner.append(buttons);
    if (opts.dismissible !== false) {
      const c = el("button", "toast-close");
      c.type = "button";
      c.dataset.toastClose = "";
      c.dataset.variant = "ghost";
      c.dataset.size = "icon-sm";
      c.setAttribute("aria-label", "Close notification");
      c.append(icon("close"));
      inner.append(c);
    }
    li.replaceChildren(inner);
    t.inner = inner;
    li.setAttribute("aria-label", [text, opts.description].filter(Boolean).join(". "));
    this.announce([text, opts.description].filter(Boolean).join(". "), variant === "error");
    // Above a modal dialog opened since: the top layer's newest is on top.
    if (document.querySelector("dialog:modal") && this.isConnected) { this.hidePopover(); this.showPopover(); }
    this.layout();
    return id;
  }

  /** Close the toast with this id (all of them with none). */
  dismiss(id) {
    if (id == null) { for (const k of [...this.toasts.keys()]) this.dismiss(k); return; }
    const t = this.toasts.get(String(id));
    if (!t) return;
    this.stop(t);
    this.toasts.delete(String(id));
    const li = t.li;
    const hadFocus = li.contains(document.activeElement);
    li.setAttribute("data-removed", "");
    const gone = () => li.remove();
    if (this.reduced || !this.isConnected) gone();
    else {
      li.addEventListener("transitionend", gone, { once: true });
      setTimeout(gone, 400);
    }
    t.opts.onDismiss?.(String(id));
    if (!this.toasts.size) this.removeAttribute("data-expanded");
    this.layout();
    if (hadFocus) this.list.querySelector(".toast:not([data-removed], [data-hidden])")?.focus();
  }

  announce(text, assertive) {
    const r = assertive ? this.assertive : this.polite;
    r.textContent = "";
    requestAnimationFrame(() => { r.textContent = text; });
  }

  // Positions: newest in front (index 0); a pile while collapsed, a list
  // while expanded. Written as custom properties through CSSOM.
  layout() {
    if (!this.list) return;
    const items = [...this.list.children].filter((li) => !li.hasAttribute("data-removed"));
    const expanded = this.hasAttribute("data-expanded");
    const max = this.max;
    const front = items[0]?.querySelector(".toast-inner")?.offsetHeight || 0;
    let y = 0;
    items.forEach((li, i) => {
      const shown = i < max;
      li.toggleAttribute("data-hidden", !shown);
      li.toggleAttribute("data-front", i === 0);
      li.style.setProperty("--i", String(Math.min(i, max)));
      li.style.setProperty("--front-h", `${front}px`);
      if (expanded) {
        li.style.setProperty("--y", `${shown ? y : y - GAP}px`);
        if (shown) y += (li.querySelector(".toast-inner")?.offsetHeight || 0) + GAP;
      } else {
        li.style.setProperty("--y", `${Math.min(i, max - 1) * PEEK}px`);
      }
    });
    const shownCount = Math.min(items.length, max);
    const h = !items.length ? 0 : expanded ? y - GAP : front + (shownCount - 1) * PEEK;
    this.list.style.setProperty("--h", `${h}px`);
    this.sync();
  }

  get paused() { return this.hasAttribute("data-expanded") || document.hidden; }

  // Timers run for the shown toasts, unless paused.
  sync() {
    for (const [id, t] of this.toasts) {
      const run = this.isConnected && !this.paused && !t.li.hasAttribute("data-hidden") && Number.isFinite(t.remaining);
      if (run && !t.timer) {
        t.started = Date.now();
        t.timer = setTimeout(() => { t.timer = 0; this.dismiss(id); }, t.remaining);
      } else if (!run && t.timer) this.stop(t);
    }
  }

  stop(t) {
    if (!t.timer) return;
    clearTimeout(t.timer);
    t.timer = 0;
    t.remaining = Math.max(0, t.remaining - (Date.now() - t.started));
  }

  stopAll() { for (const t of this.toasts.values()) this.stop(t); }

  // A sideways swipe (touch or pen) closes a toast.
  swipe(e, signal) {
    const li = e.target.closest?.(".toast");
    if (!li || e.pointerType === "mouse" || e.target.closest("button, a")) return;
    const x0 = e.clientX;
    const drag = new AbortController();
    const end = (dismiss) => {
      drag.abort();
      li.removeAttribute("data-swiping");
      if (dismiss) { li.dataset.swiped = ""; this.dismiss(li.dataset.id); } else li.style.removeProperty("--swipe");
    };
    try { li.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
    li.addEventListener("pointermove", (ev) => {
      const dx = ev.clientX - x0;
      if (Math.abs(dx) > 4) li.setAttribute("data-swiping", "");
      li.style.setProperty("--swipe", `${dx}px`);
    }, { signal: drag.signal });
    li.addEventListener("pointerup", (ev) => end(Math.abs(ev.clientX - x0) > 64), { signal: drag.signal });
    li.addEventListener("pointercancel", () => end(false), { signal: drag.signal });
    signal.addEventListener("abort", () => end(false), { signal: drag.signal });
  }
}

if (!customElements.get("ccp-toaster")) customElements.define("ccp-toaster", CcpToaster);

function toaster() {
  let t = document.querySelector("ccp-toaster");
  if (!t) {
    t = document.createElement("ccp-toaster");
    document.body.append(t);
  }
  return t;
}

/** Show a toast in the page's <ccp-toaster> (one is added if there is none); returns its id. */
export function toast(message, options) { return toaster().show(message, options); }
toast.success = (m, o) => toast(m, { ...o, variant: "success" });
toast.warning = (m, o) => toast(m, { ...o, variant: "warning" });
toast.error = (m, o) => toast(m, { ...o, variant: "error" });
toast.info = (m, o) => toast(m, { ...o, variant: "info" });
toast.loading = (m, o) => toast(m, { ...o, variant: "loading" });
toast.dismiss = (id) => document.querySelector("ccp-toaster")?.dismiss(id);
/** A loading toast that becomes success or error when the promise settles; returns the promise. */
toast.promise = (promise, { loading = "Loading…", success = "Done", error = "Failed", ...o } = {}) => {
  const id = toast.loading(loading, o);
  const say = (m, v) => (typeof m === "function" ? m(v) : m);
  Promise.resolve(promise).then(
    (v) => toast(say(success, v), { ...o, id, variant: "success", persist: false, duration: o.duration }),
    (e) => toast(say(error, e), { ...o, id, variant: "error", persist: false, duration: o.duration }),
  );
  return promise;
};
