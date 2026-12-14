// An init script for the module tests: records what the kit's modules do to
// the page outside their own elements. Listeners on anything that is not an
// element (document, window, media queries, the visual viewport), observers
// and intervals, with the module that made them (from the stack), and
// whether each is still live. Elements are left out: their listeners go
// with them.
module.exports = function instrument() {
  const live = new Set();
  const log = [];
  const kit = () => {
    const m = /\/dist\/js\/([\w.-]+\.js)/.exec(new Error().stack || "");
    return m ? m[1] : null;
  };
  // Elements' and abort signals' listeners go with them.
  const isElement = (t) => t instanceof Element || t instanceof AbortSignal;
  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  const capture = (o) => (typeof o === "boolean" ? o : !!(o && o.capture));
  const name = (t) => (t === window ? "window" : t === document ? "document" : (t && t.constructor && t.constructor.name) || "?");
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    const mod = kit();
    if (mod && fn && !isElement(this)) {
      const rec = { kind: "listener", target: this, type, fn, capture: capture(opts), mod, what: `${mod}: ${name(this)} ${type}` };
      const signal = opts && typeof opts === "object" ? opts.signal : null;
      if (!(signal && signal.aborted)) {
        live.add(rec);
        log.push(rec.what);
        if (signal) add.call(signal, "abort", () => live.delete(rec), { once: true });
        if (opts && typeof opts === "object" && opts.once) add.call(this, type, () => live.delete(rec), { once: true, capture: capture(opts) });
      }
    }
    return add.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    for (const r of live) if (r.kind === "listener" && r.target === this && r.type === type && r.fn === fn && r.capture === capture(opts)) live.delete(r);
    return remove.call(this, type, fn, opts);
  };
  for (const Obs of [MutationObserver, ResizeObserver, typeof IntersectionObserver === "undefined" ? null : IntersectionObserver]) {
    if (!Obs) continue;
    const observe = Obs.prototype.observe;
    const disconnect = Obs.prototype.disconnect;
    Obs.prototype.observe = function (...a) {
      const mod = kit();
      if (mod && !this.__ccpRec) {
        this.__ccpRec = { kind: "observer", mod, what: `${mod}: ${Obs.name}` };
        live.add(this.__ccpRec);
        log.push(this.__ccpRec.what);
      }
      return observe.apply(this, a);
    };
    Obs.prototype.disconnect = function () {
      if (this.__ccpRec) { live.delete(this.__ccpRec); this.__ccpRec = null; }
      return disconnect.call(this);
    };
  }
  const si = window.setInterval;
  const ci = window.clearInterval;
  const intervals = new Map();
  window.setInterval = function (...a) {
    const id = si.apply(window, a);
    const mod = kit();
    if (mod) { const rec = { kind: "interval", mod, what: `${mod}: setInterval` }; intervals.set(id, rec); live.add(rec); log.push(rec.what); }
    return id;
  };
  window.clearInterval = function (id) {
    const rec = intervals.get(id);
    if (rec) { live.delete(rec); intervals.delete(id); }
    return ci.call(window, id);
  };
  const output = [];
  for (const k of ["log", "info", "warn", "error", "debug"]) {
    const f = console[k];
    console[k] = function (...a) { output.push(`${k}: ${a.join(" ")}`); return f.apply(console, a); };
  }
  const before = new Set(Object.getOwnPropertyNames(window));
  Object.defineProperty(window, "__ccpProbe", {
    value: {
      live: (exceptMod) => [...live].filter((r) => r.mod !== exceptMod).map((r) => r.what).sort(),
      log: () => log.slice(),
      output: () => output.slice(),
      // Window properties added since the page began (WebIDL interfaces a
      // browser resolves lazily are functions named in capitals: not ours).
      globals: () => Object.getOwnPropertyNames(window).filter((k) => !before.has(k) && k !== "__ccpProbe" && !(typeof window[k] === "function" && /^[A-Z]/.test(k))),
    },
  });
};
