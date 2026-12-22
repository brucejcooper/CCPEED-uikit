// <ccp-fan popover class="menu">: one choice from an ordered list, opened by
// its popovertarget button with the current choice over that button and the
// others spread out from it, in their order.
//   <button popovertarget="p" aria-haspopup="true">High</button>
//   <ccp-fan popover id="p" class="menu" aria-label="Priority">
//     <button type="button" value="urgent">Urgent</button>
//     <button type="button" value="high" aria-current="true">High</button>
//     <button type="button" value="low">Low</button>
//     <p class="menu-label">From tomorrow.</p>
//   </ccp-fan>
// It is the kit's menu (ccp-menu) placed otherwise: the same popover, anchored
// to the same button, with the same keys. Near an edge it shifts to stay whole;
// taller than the screen, it scrolls. Choosing another fires ccp-choose
// {value} and closes it; the current one only closes it. Without script it is
// an ordinary menu.
import { CcpMenu } from "./menu.js";
import { menuItems } from "./roving.js";

export class CcpFan extends CcpMenu {
  connectedCallback() {
    super.connectedCallback();
    const signal = this._ac.signal;
    this.addEventListener("toggle", (e) => { if (this.matches(":popover-open")) { if (e.newState === "open") this.open(); } else this.unwatch(); }, { signal });
    this.addEventListener("click", (e) => this.choose(e), { signal });
  }

  disconnectedCallback() {
    this.unwatch();
    super.disconnectedCallback();
  }

  get current() { return this.querySelector(':scope > [aria-current="true"]'); }

  /** Focus the current choice, so that the arrow keys start from it. */
  focusFirst() { (this.current ?? menuItems(this)[0])?.focus({ preventScroll: true }); }

  open() {
    this.place();
    this.focusFirst();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) this.spread();
    this.watch();
  }

  // While it is open, what moves its button (a scroll, a resized window) may
  // take it over an edge: it is kept whole then too.
  watch() {
    this.unwatch();
    this._open = new AbortController();
    const opts = { signal: this._open.signal, capture: true, passive: true };
    const again = () => { this._frame ||= requestAnimationFrame(() => { this._frame = 0; this.keepWhole(); }); };
    window.addEventListener("scroll", (e) => { if (e.target !== this) again(); }, opts);
    window.addEventListener("resize", again, opts);
    again(); // once it has been drawn where the anchoring puts it
  }

  unwatch() {
    this._open?.abort();
    cancelAnimationFrame(this._frame);
    this._frame = 0;
  }

  // place: where the current choice is within the fan, and the fan's width. CSS
  // (fan.css) anchors the fan by them to its button.
  place() {
    this.scrollTop = 0;
    const cur = this.current, h = this.offsetHeight;
    const at = cur ? cur.offsetTop + cur.offsetHeight / 2 : h / 2;
    this.style.setProperty("--fan-at", `${at}px`);
    this.style.setProperty("--fan-w", `${this.offsetWidth}px`);
    this.keepWhole();
    if (this.scrollHeight > this.clientHeight) this.scrollTop = at - this.clientHeight / 2;
  }

  // keepWhole: moved back from whichever edge of the screen it crosses. By what
  // is measured, not by CSS's clamp() of anchor(): engines differ in what frame
  // they work that out in on a scrolled page.
  keepWhole() {
    this.style.setProperty("--fan-dx", "0px");
    this.style.setProperty("--fan-dy", "0px");
    const r = this.getBoundingClientRect(), page = document.documentElement;
    const edge = parseFloat(getComputedStyle(this).getPropertyValue("--fan-edge")) || 8;
    const back = (from, size, room) => Math.max(edge, Math.min(from, room - size - edge)) - from;
    this.style.setProperty("--fan-dx", `${back(r.left, r.width, page.clientWidth)}px`);
    this.style.setProperty("--fan-dy", `${back(r.top, r.height, page.clientHeight)}px`);
  }

  // spread: the others come out of the current one, the nearest first.
  spread() {
    const cur = this.current;
    if (!cur) return;
    const all = [...this.children], from = all.indexOf(cur);
    for (const [i, x] of all.entries()) {
      if (x === cur) continue;
      x.animate([{ transform: `translateY(${cur.offsetTop - x.offsetTop}px)`, opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 160, delay: (Math.abs(i - from) - 1) * 30, easing: "ease-out", fill: "backwards" });
    }
  }

  choose(e) {
    const b = e.target.closest("button");
    if (b?.parentElement !== this || !this.matches(":popover-open")) return;
    const other = b !== this.current;
    this.hidePopover();
    if (other) this.dispatchEvent(new CustomEvent("ccp-choose", { bubbles: true, detail: { value: b.value } }));
  }
}

if (!customElements.get("ccp-fan")) customElements.define("ccp-fan", CcpFan);
