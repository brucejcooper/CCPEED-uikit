// <ccp-dropzone> holds a <label class="dropzone"> with a real
// <input type="file">. Dragging files over it sets data-over on the label;
// dropping puts them in the input (the browser does that natively, since
// the input covers the label, so it works with no script); the chosen files
// are listed (name and size) in the .dropzone-files list inside it.
//   <ccp-dropzone><label class="dropzone">…<input type="file" multiple></label><ul class="dropzone-files"></ul></ccp-dropzone>

const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export class CcpDropzone extends HTMLElement {
  connectedCallback() {
    this._ac = new AbortController();
    const signal = this._ac.signal;
    const zone = () => this.querySelector(".dropzone");
    this.addEventListener("dragenter", (e) => { if (e.target.closest(".dropzone")) zone()?.setAttribute("data-over", ""); }, { signal });
    this.addEventListener("dragleave", (e) => { const z = zone(); if (z && !z.contains(e.relatedTarget)) z.removeAttribute("data-over"); }, { signal });
    this.addEventListener("drop", () => zone()?.removeAttribute("data-over"), { signal });
    this.addEventListener("change", (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "file") return;
      this.list(input.files);
    }, { signal });
  }
  disconnectedCallback() { this._ac?.abort(); }

  list(files) {
    const list = this.querySelector(".dropzone-files");
    if (!list) return;
    list.replaceChildren(...[...files].map((f) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = f.name;
      const s = document.createElement("span");
      s.textContent = size(f.size);
      li.append(name, s);
      return li;
    }));
  }
}

if (!customElements.get("ccp-dropzone")) customElements.define("ccp-dropzone", CcpDropzone);
