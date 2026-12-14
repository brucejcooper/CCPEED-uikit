// <ccp-shell class="app"> is the app shell. Its one nav
// (<nav popover class="app-nav">) is a drawer when narrow and the sidebar
// when wide (pure CSS, so it works with no script). The element adds:
// following a nav link closes the drawer; widening the window while the
// drawer is open puts it back in its column; and a [data-sidebar-toggle]
// button collapses the sidebar to icons (data-sidebar="icons" on the
// shell, remembered in localStorage), giving each nav link its label as a
// title so the icons are named on hover.

const KEY = "ccpeed.sidebar";

export class CcpShell extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    const signal = this._ac.signal;
    this.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sidebar-toggle]");
      if (b) {
        const icons = this.getAttribute("data-sidebar") !== "icons";
        this.sidebar(icons);
        try { localStorage.setItem(KEY, icons ? "icons" : "full"); } catch { /* storage may be off */ }
        return;
      }
      const nav = e.target.closest(".app-nav a[href]")?.closest(".app-nav");
      if (nav?.matches(":popover-open")) nav.hidePopover();
    }, { signal });
    const wide = matchMedia("(width >= 64rem)");
    wide.addEventListener("change", () => {
      if (!wide.matches) return;
      for (const nav of this.querySelectorAll(".app-nav[popover]")) if (nav.matches(":popover-open")) nav.hidePopover();
    }, { signal });
    if (this.querySelector("[data-sidebar-toggle]")) {
      let icons = false;
      try { icons = localStorage.getItem(KEY) === "icons"; } catch { /* storage may be off */ }
      this.sidebar(icons || this.getAttribute("data-sidebar") === "icons");
    }
  }
  disconnectedCallback() { this._ac?.abort(); }

  /** Collapse the sidebar to icons (true) or show it in full (false). */
  sidebar(icons) {
    if (icons) this.setAttribute("data-sidebar", "icons"); else this.removeAttribute("data-sidebar");
    for (const b of this.querySelectorAll("[data-sidebar-toggle]")) b.setAttribute("aria-pressed", String(icons));
    for (const a of this.querySelectorAll(".app-nav li > :is(a, button), .app-nav details > summary")) {
      if (icons && !a.title) { a.title = a.textContent.trim().replace(/\s+/g, " "); a.dataset.autoTitle = ""; }
      if (!icons && a.hasAttribute("data-auto-title")) { a.removeAttribute("title"); a.removeAttribute("data-auto-title"); }
    }
  }
}

if (!customElements.get("ccp-shell")) customElements.define("ccp-shell", CcpShell);
