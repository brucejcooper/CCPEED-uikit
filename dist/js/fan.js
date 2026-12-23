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
// to the same button, with the same keys. Where the anchoring then put it is
// measured, so that the current choice is over the button as drawn; near an
// edge it shifts to stay whole; taller than the screen, it scrolls. Choosing another fires ccp-choose
// {value} and closes it; the current one only closes it. Without script it is
// an ordinary menu.
import { CcpMenu } from "./menu.js";
import { menuItems } from "./roving.js";

export class CcpFan extends CcpMenu {
  connectedCallback() {
    super.connectedCallback();
    const signal = this._ac.signal;
    // Placed by the first of the two to come: the frame that first draws it, or
    // its toggle event, which may come only after that frame.
    this.addEventListener("beforetoggle", (e) => { if (e.newState === "open") { this._placed = false; this._source = e.source; this.watch(); } }, { signal });
    this.addEventListener("toggle", () => { if (this.matches(":popover-open")) this.open(); else this.unwatch(); }, { signal });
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
    if (this._placed) return;
    this._placed = true;
    this.place(this._source);
    this.focusFirst();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) this.spread();
  }

  // While it is open, what moves its button (a scroll, a resized window) moves
  // it: it is measured again every frame, since no event says when the
  // anchoring has caught up. Between the frame's layout and its drawing, which
  // is when a resize observer is called (each time it begins to observe): in
  // requestAnimationFrame the browser has not yet moved an anchored box by a
  // scroll, and after the frame is drawn it has been seen where it was out.
  watch() {
    this.unwatch();
    const seen = (this._seen = new ResizeObserver(() => {
      if (!this.matches(":popover-open")) return;
      if (this._placed) this.settle(); else this.open();
    }));
    const frame = () => {
      if (!this.matches(":popover-open")) return;
      this._frame = requestAnimationFrame(frame);
      seen.unobserve(this);
      seen.observe(this);
    };
    seen.observe(this); // in this frame, if it is opened within one
    this._frame = requestAnimationFrame(frame);
  }

  unwatch() {
    cancelAnimationFrame(this._frame);
    this._seen?.disconnect();
  }

  // place: where the current choice is within the fan, and the fan's width. CSS
  // (fan.css) anchors the fan by them to its button.
  place(source) {
    this.scrollTop = 0;
    const cur = this.current, h = this.offsetHeight;
    this._at = cur ? cur.offsetTop + cur.offsetHeight / 2 : h / 2;
    this.style.setProperty("--fan-at", `${this._at}px`);
    this.style.setProperty("--fan-w", `${this.offsetWidth}px`);
    this.button = source ?? this.nearestInvoker();
    this.settle();
    if (this.scrollHeight > this.clientHeight) this.scrollTop = this._at - this.clientHeight / 2;
  }

  // The button that opened it, where the event doesn't say: of those for it,
  // the one the anchoring took it to.
  nearestInvoker() {
    if (!this.id) return null;
    const id = CSS.escape(this.id), r = this.getBoundingClientRect();
    const away = (b) => {
      const q = b.getBoundingClientRect();
      return Math.hypot(q.left + q.width / 2 - r.left - r.width / 2, q.top + q.height / 2 - r.top - this._at);
    };
    const all = this.getRootNode().querySelectorAll(`[popovertarget="${id}"], [commandfor="${id}"]`);
    return [...all].sort((a, b) => away(a) - away(b))[0];
  }

  // settle: the current choice over the button as measured, and the whole fan
  // on the screen. Not left to CSS: Firefox anchors as if a moved ancestor
  // (translate, transform) were where it was, and clamp() of anchor() is worked
  // out differently on a scrolled page. --fan-dx and --fan-dy are what the
  // anchoring is out by.
  settle() {
    const r = this.getBoundingClientRect(), to = this.button?.getBoundingClientRect(), page = document.documentElement;
    const edge = parseFloat(getComputedStyle(this).getPropertyValue("--fan-edge")) || 8;
    const move = (prop, from, size, room, want) => {
      const by = parseFloat(this.style.getPropertyValue(prop)) || 0, anchored = from - by;
      const next = Math.max(edge, Math.min(want ?? anchored, room - size - edge)) - anchored;
      if (Math.abs(next - by) > 0.5) this.style.setProperty(prop, `${next}px`);
    };
    const over = to?.width > 0;
    move("--fan-dx", r.left, r.width, page.clientWidth, over ? to.left + to.width / 2 - r.width / 2 : null);
    move("--fan-dy", r.top, r.height, page.clientHeight, over ? to.top + to.height / 2 - this._at : null);
  }

  // spread: the others come out of the current one, the nearest first.
  spread() {
    const cur = this.current;
    // Not where it scrolls: a choice held at the current one's place would be
    // scrolled to there by a key pressed meanwhile.
    if (!cur || this.scrollHeight > this.clientHeight) return;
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
