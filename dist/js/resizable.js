// <ccp-resizable class="resizable">: each .resize-handle in it (role="separator",
// tabindex="0", aria-label, aria-valuemin/max/now as percentages of the
// panel before it) drags the boundary, or moves it with the arrow keys
// (5%; Home/End to the limits). Sizes are written through CSSOM. With no
// script the panels share the space evenly.
//   <ccp-resizable class="resizable" data-orientation="vertical">…</ccp-resizable>

export class CcpResizable extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    for (const h of this.querySelectorAll(":scope > .resize-handle")) this.handle(h, this._ac.signal);
  }
  disconnectedCallback() { this._ac?.abort(); }

  handle(h, signal) {
    const vertical = this.dataset.orientation === "vertical";
    const dim = vertical ? "height" : "width";
    h.setAttribute("aria-orientation", vertical ? "horizontal" : "vertical");
    const before = () => h.previousElementSibling;
    const after = () => h.nextElementSibling;
    const min = () => Number(h.getAttribute("aria-valuemin") ?? 10);
    const max = () => Number(h.getAttribute("aria-valuemax") ?? 90);
    const now = () => Number(h.getAttribute("aria-valuenow") ?? 50);
    const set = (pct) => {
      pct = Math.max(min(), Math.min(max(), pct));
      const pair = before().getBoundingClientRect()[dim] + after().getBoundingClientRect()[dim];
      const share = (pair / this.getBoundingClientRect()[dim]) * 100;
      before().style.setProperty("flex", `0 0 ${(pct / 100) * share}%`);
      after().style.setProperty("flex", "1 1 0");
      h.setAttribute("aria-valuenow", String(Math.round(pct)));
    };
    set(now());
    h.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 }[e.key];
      if (d !== undefined) { e.preventDefault(); set(now() + d); }
      else if (e.key === "Home") { e.preventDefault(); set(min()); }
      else if (e.key === "End") { e.preventDefault(); set(max()); }
    }, { signal });
    h.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      h.setAttribute("data-dragging", "");
      const a = before().getBoundingClientRect(), b = after().getBoundingClientRect();
      const start = vertical ? a.top : a.left;
      const span = vertical ? b.bottom - a.top : b.right - a.left;
      const drag = new AbortController();
      const end = () => { h.removeAttribute("data-dragging"); drag.abort(); };
      signal.addEventListener("abort", end, { signal: drag.signal });
      h.addEventListener("pointermove", (ev) => set((((vertical ? ev.clientY : ev.clientX) - start) / span) * 100), { signal: drag.signal });
      h.addEventListener("pointerup", end, { signal: drag.signal });
      h.addEventListener("pointercancel", end, { signal: drag.signal });
    }, { signal });
  }
}

if (!customElements.get("ccp-resizable")) customElements.define("ccp-resizable", CcpResizable);
