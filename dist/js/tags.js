// <ccp-tags name="labels"> around a .tag-input: typing a word and Enter
// (or comma) adds a tag; Backspace in an empty field removes the last; each
// tag's × removes it. Every tag is posted as a hidden input named name=.
// Without script, the text field itself posts its comma-separated words.
//   <ccp-tags name="labels"><div class="tag-input">
//     <span class="tag">nix<input type="hidden" name="labels" value="nix"><button type="button" aria-label="Remove nix">×</button></span>
//     <input name="labels" aria-label="Labels" placeholder="Add a label"></div></ccp-tags>

export class CcpTags extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    const box = this.querySelector(".tag-input");
    const input = (this.input = box?.querySelector("input:not([type=hidden])"));
    if (!input) return;
    this.name = this.getAttribute("name") || input.name;
    input.removeAttribute("name");
    this.status = document.createElement("span");
    this.status.className = "sr-only";
    this.status.setAttribute("role", "status");
    this.append(this.status);
    box.addEventListener("click", (e) => { if (e.target === box) input.focus(); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".tag > button");
      if (b) { const t = b.closest(".tag"); this.say(`Removed ${t.firstChild.textContent.trim()}`); t.remove(); input.focus(); }
    });
    input.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === ",") && input.value.trim()) { e.preventDefault(); this.add(input.value); input.value = ""; }
      else if (e.key === "Enter") e.preventDefault();
      else if (e.key === "Backspace" && !input.value) {
        const last = [...box.querySelectorAll(".tag")].pop();
        if (last) { e.preventDefault(); this.say(`Removed ${last.firstChild.textContent.trim()}`); last.remove(); }
      }
    });
    input.addEventListener("blur", () => { if (input.value.trim()) { this.add(input.value); input.value = ""; } });
  }

  values() { return [...this.querySelectorAll(".tag > input[type=hidden]")].map((i) => i.value); }

  add(raw) {
    for (const v of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (this.values().includes(v)) continue;
      const t = document.createElement("span");
      t.className = "tag";
      const h = document.createElement("input");
      h.type = "hidden"; h.name = this.name; h.value = v;
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", `Remove ${v}`);
      t.append(document.createTextNode(v), h, b);
      this.input.before(t);
      this.say(`Added ${v}`);
    }
  }

  say(msg) { this.status.textContent = msg; }
}
if (!customElements.get("ccp-tags")) customElements.define("ccp-tags", CcpTags);
