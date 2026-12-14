// <ccp-toaster> is the page's toast region: a manual popover with
// role="status", so what it shows is announced. toast("Saved.") shows a
// passing message in it and hides it after a few seconds (longer for longer
// text). A server-rendered message is shown on load with the open
// attribute: <ccp-toaster open><p>Task raised.</p></ccp-toaster>.
//   <ccp-toaster></ccp-toaster>          (once, at the end of the body)
//   import { toast } from "…/js/toast.js"; toast("Saved.", { variant: "success" });
// toast() adds a <ccp-toaster> to the body if the page has none.

export class CcpToaster extends HTMLElement {
  connectedCallback() {
    this.classList.add("toast");
    if (!this.hasAttribute("popover")) this.setAttribute("popover", "manual");
    if (!this.hasAttribute("role")) this.setAttribute("role", "status");
    if (this.hasAttribute("open")) {
      this.removeAttribute("open");
      if (!this.matches(":popover-open")) this.showPopover();
      this.hideLater(Number(this.dataset.timeout) || 5000);
    }
  }
  disconnectedCallback() { clearTimeout(this.timer); }

  hideLater(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.matches(":popover-open")) this.hidePopover(); }, ms);
  }

  /** Show a message. variant: "success" | "destructive" | undefined. */
  show(message, { variant, timeout } = {}) {
    if (variant) this.dataset.variant = variant; else delete this.dataset.variant;
    if (!this.matches(":popover-open")) this.showPopover();
    // Change the text after showing, so the live region announces it.
    requestAnimationFrame(() => {
      const p = document.createElement("p");
      p.textContent = message;
      this.replaceChildren(p);
    });
    this.hideLater(timeout ?? Math.min(10000, 4000 + message.length * 40));
  }
}

if (!customElements.get("ccp-toaster")) customElements.define("ccp-toaster", CcpToaster);

/** Show a toast in the page's <ccp-toaster> (one is added if there is none). */
export function toast(message, options) {
  let el = document.querySelector("ccp-toaster");
  if (!el) {
    el = document.createElement("ccp-toaster");
    document.body.append(el);
  }
  el.show(message, options);
}
