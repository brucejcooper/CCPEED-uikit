// Menus with the keyboard.
//   <ccp-menu popover id="m" class="menu">…buttons…</ccp-menu>   ↑/↓, Home, End
//   <ccp-menubar class="menubar" role="toolbar" aria-label="…">
//     <div class="menubar-item"><button popovertarget="m">File</button><ccp-menu popover id="m" class="menu">…</ccp-menu></div>
//   </ccp-menubar>                                                ←/→ between menus, ↓ opens
//   <ccp-toolbar role="toolbar" aria-label="…">…buttons…</ccp-toolbar>  ←/→, Home, End
// The menu is the popover itself: opened by its popovertarget button with
// no script, and the element adds the arrow keys. Opened from a menubar, or
// with data-focus-first, focus moves into it at once.
import { items, menuItems, move, step } from "./roving.js";

export class CcpMenu extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    const signal = this._ac.signal;
    this.addEventListener("keydown", (e) => {
      if (!(e.key in step) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!this.matches(":popover-open")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") return; // a menubar's
      e.preventDefault();
      move(menuItems(this), e.target, step[e.key]);
    }, { signal });
    this.addEventListener("toggle", (e) => {
      if (e.newState !== "open" || this.hasAttribute("data-context")) return;
      if (!this.closest("ccp-menubar") && !this.hasAttribute("data-focus-first")) return;
      // Unless the keyboard is already in it (openMenuOf), or has moved on.
      requestAnimationFrame(() => { if (!this.contains(document.activeElement)) this.focusFirst(); });
    }, { signal });
  }
  disconnectedCallback() { this._ac?.abort(); }
  focusFirst() { menuItems(this)[0]?.focus(); }
}

function openMenuOf(trigger) {
  const menu = trigger?.parentElement?.querySelector(":scope > ccp-menu[popover]");
  if (!menu) return;
  if (!menu.matches(":popover-open")) menu.showPopover({ source: trigger });
  menu.focusFirst?.();
}

export class CcpMenubar extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    this.addEventListener("keydown", (e) => {
      if (!(e.key in step) || e.altKey || e.ctrlKey || e.metaKey) return;
      const menu = e.target.closest("ccp-menu");
      if (menu) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const trigger = menu.parentElement.querySelector(":scope > button");
        menu.hidePopover();
        openMenuOf(move(items(this), trigger, step[e.key]));
        return;
      }
      if (e.target.closest("[popover]")) return;
      if (e.key === "ArrowUp") return;
      e.preventDefault();
      if (e.key === "ArrowDown") openMenuOf(e.target);
      else move(items(this), e.target, step[e.key]);
    }, { signal: this._ac.signal });
  }
  disconnectedCallback() { this._ac?.abort(); }
}

export class CcpToolbar extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    this.addEventListener("keydown", (e) => {
      if (!(e.key in step) || e.altKey || e.ctrlKey || e.metaKey || e.target.closest("[popover]")) return;
      e.preventDefault();
      move(items(this), e.target, step[e.key]);
    }, { signal: this._ac.signal });
  }
  disconnectedCallback() { this._ac?.abort(); }
}

if (!customElements.get("ccp-menu")) customElements.define("ccp-menu", CcpMenu);
if (!customElements.get("ccp-menubar")) customElements.define("ccp-menubar", CcpMenubar);
if (!customElements.get("ccp-toolbar")) customElements.define("ccp-toolbar", CcpToolbar);
