// <ccp-tooltip>: a desktop hover tooltip or hover card. It is the popover
// itself; the elements with data-tooltip="its id" show it on hover (after a
// short delay) and on keyboard focus, and hide it on leave, blur or Escape;
// only where there is a mouse: (hover: hover) and (pointer: fine). Touch
// gets no tooltip; the control's own label must say enough. A hover card
// (class="hover-card") stays open while the pointer is over it.
//   <button aria-label="Copy" data-tooltip="t1">…</button>
//   <ccp-tooltip popover="manual" id="t1" class="tooltip" role="tooltip">Copy the task id</ccp-tooltip>
// Its listeners on the document exist only while it is in the page.
// popover="hint" and interestfor would retire this; neither is in every
// engine yet. Anchoring is done through CSSOM (style-src 'self' allows it).

let n = 0;
let shown = null; // the one open tooltip

export class CcpTooltip extends HTMLElement {
  connectedCallback() {
    if (!this.hasAttribute("popover")) this.setAttribute("popover", "manual");
    this._ac = new AbortController();
    const signal = this._ac.signal;
    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    const mine = (t) => {
      const el = t instanceof Element ? t.closest("[data-tooltip]") : null;
      return el && this.id && el.dataset.tooltip === this.id ? el : null;
    };
    document.addEventListener("pointerover", (e) => {
      if (this.card && this.contains(e.target)) { clearTimeout(this.timer); return; }
      if (!mouse.matches || e.pointerType !== "mouse") return;
      const el = mine(e.target);
      if (el) this.show(el, 400);
    }, { signal });
    document.addEventListener("pointerout", (e) => {
      const el = mine(e.target) || (this.contains(e.target) ? this : null);
      if (!el || el.contains(e.relatedTarget)) return;
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (this.card) {
        if (to && (this.contains(to) || mine(to))) return;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.hide(), 200);
        return;
      }
      this.hide();
    }, { signal });
    document.addEventListener("focusin", (e) => {
      const el = mine(e.target);
      if (el && el.matches(":focus-visible")) this.show(el, 0);
    }, { signal });
    document.addEventListener("focusout", (e) => {
      if (mine(e.target) && !(this.card && this.contains(e.relatedTarget))) this.hide();
    }, { signal });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") this.hide(); }, { signal });
  }

  disconnectedCallback() {
    this._ac?.abort();
    clearTimeout(this.timer);
    if (shown === this) shown = null;
  }

  get card() { return this.classList.contains("hover-card"); }

  show(el, delay) {
    if (!el.dataset.anchor) {
      el.dataset.anchor = `--ccp-tip-${++n}`;
      el.style.setProperty("anchor-name", el.dataset.anchor);
    }
    this.style.setProperty("position-anchor", el.dataset.anchor);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (shown && shown !== this) shown.hide();
      if (!this.matches(":popover-open")) this.showPopover();
      shown = this;
    }, shown && shown !== this ? 0 : delay);
  }

  hide() {
    clearTimeout(this.timer);
    if (this.matches(":popover-open")) this.hidePopover();
    if (shown === this) shown = null;
  }
}

if (!customElements.get("ccp-tooltip")) customElements.define("ccp-tooltip", CcpTooltip);
