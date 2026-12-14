// <ccp-context-menu menu="id"> opens the menu popover with that id at the
// pointer on right-click inside it (or a long-press where the browser sends
// contextmenu), and at itself on Shift+F10 or the Menu key. Always offer
// the same actions another way too (a visible menu button): touch and
// keyboard users may never find a context menu.
//   <ccp-context-menu menu="ctx" tabindex="0" aria-label="…">…</ccp-context-menu>
//   <ccp-menu popover id="ctx" class="menu">…</ccp-menu>
//
// The menu is opened as a manual popover, so the release of the right-click
// that opened it can't light-dismiss it (Firefox and WebKit); this element
// dismisses it instead: a press outside, Escape (focus comes back), choosing
// an item. Those listeners exist only while the menu is open.
import "./menu.js";

export class CcpContextMenu extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    const signal = this._ac.signal;
    this.addEventListener("contextmenu", (e) => {
      const menu = this.menu;
      if (!menu || menu.contains(e.target)) return;
      e.preventDefault();
      this.openAt(menu, e.clientX, e.clientY);
    }, { signal });
    this.addEventListener("keydown", (e) => {
      if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
      const menu = this.menu;
      if (!menu || menu.contains(e.target)) return;
      e.preventDefault();
      const r = (e.target instanceof Element ? e.target : this).getBoundingClientRect();
      this.openAt(menu, r.left + 8, r.top + Math.min(r.height, 24));
    }, { signal });
  }

  disconnectedCallback() {
    this._ac?.abort();
    this.close?.();
  }

  get menu() { return document.getElementById(this.getAttribute("menu") || ""); }

  openAt(menu, x, y) {
    const from = document.activeElement;
    this.close?.();
    if (menu.matches(":popover-open")) menu.hidePopover();
    menu.setAttribute("data-context", "");
    menu.popover = "manual";
    menu.showPopover();
    const r = menu.getBoundingClientRect();
    menu.style.setProperty("left", `${Math.max(4, Math.min(x, innerWidth - r.width - 4))}px`);
    menu.style.setProperty("top", `${Math.max(4, Math.min(y, innerHeight - r.height - 4))}px`);
    menu.querySelector(":scope > :is(button, a[href]):not(:disabled)")?.focus();
    const open = new AbortController();
    const signal = open.signal;
    const hide = () => { if (menu.matches(":popover-open")) menu.hidePopover(); };
    // Added after this event, so the press that opened it doesn't close it.
    const t = setTimeout(() => document.addEventListener("pointerdown", (e) => { if (!menu.contains(e.target)) hide(); }, { capture: true, signal }), 0);
    signal.addEventListener("abort", () => clearTimeout(t));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); hide(); if (from instanceof HTMLElement) from.focus(); } }, { capture: true, signal });
    window.addEventListener("blur", hide, { signal });
    menu.addEventListener("click", (e) => { if (e.target.closest(":is(button, a[href])")) hide(); }, { signal });
    menu.addEventListener("toggle", (e) => { if (e.newState === "closed") this.close(); }, { signal });
    this.close = () => {
      this.close = null;
      open.abort();
      hide();
      menu.removeAttribute("data-context");
      menu.style.removeProperty("left");
      menu.style.removeProperty("top");
      menu.popover = "auto";
    };
  }
}

if (!customElements.get("ccp-context-menu")) customElements.define("ccp-context-menu", CcpContextMenu);
