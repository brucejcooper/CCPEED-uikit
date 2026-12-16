// <ccp-pr-status> shows where a pull request stands as a badge: an icon, a
// word and a dot, never colour alone. The server renders the badge inside it
// (so it works with no script); the script keeps it true.
//
//   <ccp-pr-status standing="approved" number="58" href="https://forge/o/r/pulls/58"
//                  src="/api/v1/pulls/status?repository=o/r&number=58"></ccp-pr-status>
//
// standing: draft | ready | feedback | approved | merged | closed.
// number:   shown as "PR #58 · Approved"; without it, just "Approved".
// href:     makes the badge a link (to the forge, in a tab of its own).
// src:      a same-origin address that answers {"standing": "...", "number"?,
//           "url"?} with the page's own credentials. The badge is fetched when
//           it is added, again each interval seconds (default 60) while the page
//           is visible, and when refresh() is called. A failed read leaves the
//           badge as it was.
// Event ccp-pr-status-change (bubbles; detail {standing}) when it changes.
//
// The words and icons are the kit's; the standing itself is the server's
// to work out (who must approve is the server's business, not the widget's).

import { icon } from "./icon.js";

export const standings = {
  draft: { word: "Draft", hint: "still being worked on", icon: "git-pull-request-draft" },
  ready: { word: "Ready", hint: "ready to be looked at", icon: "git-pull-request" },
  feedback: { word: "Has feedback", hint: "changes were asked for, or something was said, since the last push", icon: "message-square" },
  approved: { word: "Approved", hint: "its newest commit is approved", icon: "check" },
  merged: { word: "Merged", hint: "merged", icon: "git-merge" },
  closed: { word: "Closed", hint: "closed without merging", icon: "git-pull-request-closed" },
};

const all = new Set();
let timer = 0;
const tick = () => { if (!document.hidden) for (const e of all) if (e.hasAttribute("src") && e._due()) e.refresh(); };
const link = /^https?:\/\//;

export class CcpPrStatus extends HTMLElement {
  static observedAttributes = ["standing", "number", "href"];

  connectedCallback() {
    all.add(this);
    this._seen = Date.now();
    this.render();
    if (this.hasAttribute("src")) this.refresh();
    if (!timer) {
      timer = setInterval(tick, 5000);
      document.addEventListener("visibilitychange", tick);
    }
  }
  disconnectedCallback() {
    all.delete(this);
    if (all.size || !timer) return;
    clearInterval(timer);
    timer = 0;
    document.removeEventListener("visibilitychange", tick);
  }
  attributeChangedCallback() { if (this.isConnected) this.render(); }

  _due() { return Date.now() - this._seen >= (Number(this.getAttribute("interval")) || 60) * 1000; }

  get standing() { return standings[this.getAttribute("standing")] ? this.getAttribute("standing") : "ready"; }

  // refresh reads src now. It resolves to the standing, or null if it could not be read.
  async refresh() {
    const src = this.getAttribute("src");
    if (!src) return null;
    this._seen = Date.now();
    const mine = (this._read = (this._read || 0) + 1);
    try {
      const r = await fetch(src, { credentials: "same-origin", headers: { Accept: "application/json" } });
      if (!r.ok) return null;
      const d = await r.json();
      if (!d || !standings[d.standing] || mine !== this._read) return null; // an older read landed late
      const was = this.getAttribute("standing");
      if (typeof d.url === "string" && link.test(d.url)) this.setAttribute("href", d.url);
      if (Number.isInteger(d.number) && d.number > 0) this.setAttribute("number", String(d.number));
      if (was !== d.standing) {
        this.setAttribute("standing", d.standing);
        this.dispatchEvent(new CustomEvent("ccp-pr-status-change", { bubbles: true, detail: { standing: d.standing } }));
      }
      return d.standing;
    } catch {
      return null;
    }
  }

  render() {
    const s = standings[this.standing];
    const n = this.getAttribute("number");
    const href = this.getAttribute("href");
    const text = `${n ? `PR #${n} · ` : ""}${s.word}`;
    const b = document.createElement(href && link.test(href) ? "a" : "span");
    b.className = "badge";
    b.dataset.standing = this.standing;
    b.title = `Pull request${n ? ` #${n}` : ""} ${s.hint}`;
    if (b.localName === "a") { b.href = href; b.target = "_blank"; b.rel = "noopener noreferrer"; }
    b.append(icon(s.icon), document.createTextNode(text));
    this.replaceChildren(b);
  }
}
if (!customElements.get("ccp-pr-status")) customElements.define("ccp-pr-status", CcpPrStatus);
