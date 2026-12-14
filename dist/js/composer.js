// <ccp-composer> wraps the composer's <form>. With a mouse and keyboard
// ((pointer: fine)) Enter sends and Shift+Enter is a new line; by touch,
// Enter is a new line and the Send button sends (enterkeyhint="send" labels
// the iOS key). Enter while composing (CJK input methods) never sends.
//
// With data-fetch on the form, it posts with fetch (honouring the
// submitter's formaction and formmethod) and clears the field on success,
// keeping the text and showing why on failure; without it, the form
// posts as any form does (and works with JavaScript off).
//
//   <ccp-composer><form class="composer" method="post" action="…" data-fetch>…<textarea name="text">…</form></ccp-composer>
//
// iOS Safari's on-screen keyboard covers the page without resizing it (and
// ignores interactive-widget), so a pinned composer would sit under it. The
// element writes the keyboard's height to --keyboard-inset on itself (a
// CSSOM write, which style-src 'self' allows); .composer pads by it.
// Elsewhere the inset stays 0.

export class CcpComposer extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector("form");
    this.field = this.querySelector("textarea");
    if (!this.form || !this.field) return;
    this._ac = new AbortController();
    const signal = this._ac.signal;
    const fine = matchMedia("(pointer: fine)");
    this.field.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
      if (!fine.matches) return;
      e.preventDefault();
      this.form.requestSubmit();
    }, { signal });
    this.form.addEventListener("submit", (e) => this.submit(e), { signal });
    const vv = window.visualViewport;
    if (!vv) return;
    let last = -1;
    const update = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      if (inset === last) return;
      last = inset;
      this.style.setProperty("--keyboard-inset", inset + "px");
    };
    vv.addEventListener("resize", update, { signal });
    vv.addEventListener("scroll", update, { signal });
    update();
  }
  disconnectedCallback() { this._ac?.abort(); }

  note(text) {
    let n = this.querySelector(".composer-note");
    if (!n && text) {
      n = document.createElement("p");
      n.className = "composer-note";
      n.setAttribute("role", "status");
      this.form.querySelector(".composer-box")?.prepend(n);
    }
    if (n) { n.textContent = text; n.hidden = !text; }
  }

  // The composer's own send: Enter (no submitter), a [data-send] button, or
  // the form's default (first) submit button. Only it is held back while the
  // field is empty; any other submitter (Close, Abandon…) goes through.
  isSend(submitter) {
    if (!submitter) return true;
    if (submitter.hasAttribute("data-send")) return true;
    return submitter === this.form.querySelector('button:not([type]), button[type="submit"], input[type="submit"]');
  }

  async submit(e) {
    const send = this.isSend(e.submitter);
    if (send && !this.field.value.trim()) { e.preventDefault(); return; }
    if (!this.form.hasAttribute("data-fetch")) return;
    e.preventDefault();
    const body = new FormData(this.form, e.submitter);
    const text = this.field.value;
    // The submitter's formaction and formmethod win, as in a native submit.
    const s = e.submitter;
    const action = s?.hasAttribute("formaction") ? s.formAction : this.form.action;
    const method = (s?.hasAttribute("formmethod") ? s.formMethod : this.form.method).toUpperCase() === "GET" ? "GET" : "POST";
    let url = action;
    const init = { method, credentials: "same-origin", headers: { Accept: "text/html" } };
    if (method === "GET") {
      const u = new URL(action, location.href);
      for (const [k, v] of body) if (typeof v === "string") u.searchParams.append(k, v);
      url = u.href;
    } else init.body = body;
    this.form.setAttribute("aria-busy", "true");
    try {
      const res = await fetch(url, init);
      if (!res.ok) throw new Error((await res.text()).slice(0, 200) || `HTTP ${res.status}`);
      if (send && this.field.value === text) this.field.value = "";
      this.note("");
      this.dispatchEvent(new CustomEvent("ccp-sent", { bubbles: true, detail: { text: send ? text : "", submitter: s || null, action: url, method } }));
    } catch (err) {
      this.note(`Not sent: ${err.message}. Your text is still here.`);
    } finally {
      this.form.removeAttribute("aria-busy");
    }
  }
}
if (!customElements.get("ccp-composer")) customElements.define("ccp-composer", CcpComposer);
