// <ccp-shortcuts>: desktop keyboard shortcuts for the [data-shortcut]
// elements inside it, declared in the markup. Put it around the page (in
// the shell) and the keys work wherever focus is; its listener on the
// document lives only while the element is in the page.
//   <a href="/" data-shortcut="t">Tasks</a>          press t: clicked
//   <textarea data-shortcut="/">…</textarea>          press /: focused
//   <dialog id="shortcuts">…</dialog>                 press ?: shown (the help; or help="id")
// A shortcut never fires while typing in a field, with Ctrl, Alt or Meta,
// or while a modal dialog is open (other than from inside it). Each element
// gets aria-keyshortcuts so assistive technology can announce it.

function typing(t) {
  return t instanceof HTMLElement && (t.isContentEditable || t.closest("input, textarea, select, [contenteditable]"));
}

export class CcpShortcuts extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    document.addEventListener("keydown", (e) => this.key(e), { signal: this._ac.signal });
    this.index();
    this._mo = new MutationObserver(() => this.index());
    this._mo.observe(this, { subtree: true, childList: true });
  }
  disconnectedCallback() {
    this._ac?.abort();
    this._mo?.disconnect();
  }

  index() {
    for (const el of this.querySelectorAll("[data-shortcut]:not([aria-keyshortcuts])")) {
      el.setAttribute("aria-keyshortcuts", el.dataset.shortcut === "?" ? "Shift+?" : el.dataset.shortcut);
    }
  }

  key(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (typing(e.target)) return;
    if (document.querySelector("dialog[open]:modal")) return;
    if (e.key === "?") {
      const help = document.getElementById(this.getAttribute("help") || "shortcuts");
      if (help instanceof HTMLDialogElement) { e.preventDefault(); help.showModal(); }
      return;
    }
    const el = [...this.querySelectorAll("[data-shortcut]")].find((x) => x.dataset.shortcut === e.key && x.checkVisibility());
    if (!el) return;
    e.preventDefault();
    if (el.matches("input, textarea, select")) el.focus();
    else el.click();
  }
}

if (!customElements.get("ccp-shortcuts")) customElements.define("ccp-shortcuts", CcpShortcuts);
