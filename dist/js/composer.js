// <ccp-composer> wraps the composer's <form>. With a mouse and keyboard
// ((pointer: fine)) Enter sends and Shift+Enter is a new line; by touch,
// Enter is a new line and the Send button sends (enterkeyhint="send" labels
// the iOS key). Enter while composing (CJK input methods) never sends.
//
// With data-fetch on the form, it posts with fetch and clears the field on
// success, keeping the text and showing why on failure; without it, the form
// posts as any form does (and works with JavaScript off).
//
//   <ccp-composer><form class="composer" method="post" action="…" data-fetch>…<textarea name="text">…</form></ccp-composer>

const fine = matchMedia("(pointer: fine)");

export class CcpComposer extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.form = this.querySelector("form");
    this.field = this.querySelector("textarea");
    if (!this.form || !this.field) return;
    this.field.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
      if (!fine.matches) return;
      e.preventDefault();
      this.form.requestSubmit();
    });
    this.form.addEventListener("submit", (e) => this.submit(e));
  }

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

  async submit(e) {
    if (!this.field.value.trim()) { e.preventDefault(); return; }
    if (!this.form.hasAttribute("data-fetch")) return;
    e.preventDefault();
    const body = new FormData(this.form, e.submitter);
    const text = this.field.value;
    this.form.setAttribute("aria-busy", "true");
    try {
      const res = await fetch(this.form.action, { method: "POST", body, credentials: "same-origin", headers: { Accept: "text/html" } });
      if (!res.ok) throw new Error((await res.text()).slice(0, 200) || `HTTP ${res.status}`);
      if (this.field.value === text) this.field.value = "";
      this.note("");
      this.dispatchEvent(new CustomEvent("ccp-sent", { bubbles: true, detail: { text } }));
    } catch (err) {
      this.note(`Not sent: ${err.message}. Your text is still here.`);
    } finally {
      this.form.removeAttribute("aria-busy");
    }
  }
}
if (!customElements.get("ccp-composer")) customElements.define("ccp-composer", CcpComposer);
