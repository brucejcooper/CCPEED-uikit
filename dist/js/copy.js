// <ccp-copy for="id"> copies the text of the element with that id (or its
// value= attribute) when the button inside it is pressed, and says so.
//
//   <ccp-copy for="c1"><button type="button" aria-label="Copy">…</button></ccp-copy>

export class CcpCopy extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this._live = document.createElement("span");
    this._live.className = "sr-only";
    this._live.setAttribute("role", "status");
    this.append(this._live);
    this.addEventListener("click", (e) => { if (e.target.closest("button")) this.copy(); });
  }

  text() {
    if (this.hasAttribute("value")) return this.getAttribute("value");
    const el = document.getElementById(this.getAttribute("for") || "");
    if (!el) return "";
    return "value" in el && typeof el.value === "string" ? el.value : el.textContent;
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.text());
      this.setAttribute("data-copied", "");
      this._live.textContent = "Copied";
      this.dispatchEvent(new CustomEvent("ccp-copy", { bubbles: true }));
    } catch {
      this._live.textContent = "Could not copy";
    }
    clearTimeout(this._t);
    this._t = setTimeout(() => { this.removeAttribute("data-copied"); this._live.textContent = ""; }, 2000);
  }
}
if (!customElements.get("ccp-copy")) customElements.define("ccp-copy", CcpCopy);
