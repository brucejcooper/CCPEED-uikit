// Filterable lists: the command palette and the combobox.
//
// <ccp-command shortcut="k">                       inside a <dialog class="command">
//   <div class="command-input"><input aria-label="Search commands"></div>
//   <div class="command-list" role="listbox" aria-label="Commands">
//     <div role="group" aria-labelledby="g1"><div id="g1" class="command-group-label">Tasks</div>
//       <a role="option" href="/new">New task</a> <button role="option" type="button">…</button></div>
//   <p class="command-empty" hidden>No results.</p></div>
// </ccp-command>
// Ctrl/Cmd+K (or the shortcut letter) opens the dialog; typing filters;
// ↑/↓ move; Enter runs (clicks) the active option.
//
// <ccp-combobox>                                    an input that picks from a list
//   <input role="combobox" name="host-label" …> <input type="hidden" name="host">
//   <div popover="manual" class="combobox-list" role="listbox"><div role="option" data-value="mail">mail</div>…</div>
// </ccp-combobox>
// Without script, give the input a <datalist> instead (list=…).

let n = 0;
const norm = (s) => s.toLocaleLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

function filter(list, q, empty) {
  const query = norm(q.trim());
  let shown = 0;
  for (const o of list.querySelectorAll('[role="option"]')) {
    const hit = !query || norm(o.dataset.keywords ? `${o.textContent} ${o.dataset.keywords}` : o.textContent).includes(query);
    o.hidden = !hit;
    if (hit) shown++;
  }
  for (const g of list.querySelectorAll('[role="group"]')) g.hidden = !g.querySelector('[role="option"]:not([hidden])');
  if (empty) empty.hidden = shown > 0;
  return shown;
}

function visible(list) { return [...list.querySelectorAll('[role="option"]:not([hidden]):not([aria-disabled="true"])')]; }

function activate(input, list, opt) {
  for (const o of list.querySelectorAll("[data-active]")) o.removeAttribute("data-active");
  if (!opt) { input.removeAttribute("aria-activedescendant"); return; }
  if (!opt.id) opt.id = `ccp-opt-${++n}`;
  opt.setAttribute("data-active", "");
  input.setAttribute("aria-activedescendant", opt.id);
  opt.scrollIntoView({ block: "nearest" });
}

function moveActive(input, list, delta) {
  const opts = visible(list);
  if (!opts.length) return;
  const cur = list.querySelector("[data-active]");
  let i = opts.indexOf(cur);
  i = i < 0 ? (delta > 0 ? 0 : opts.length - 1) : (i + delta + opts.length) % opts.length;
  activate(input, list, opts[i]);
}

export class CcpCommand extends HTMLElement {
  setup() {
    if (this._ready) return;
    this._ready = true;
    this.input = this.querySelector("input");
    this.list = this.querySelector('[role="listbox"]');
    this.empty = this.querySelector(".command-empty");
    if (!this.input || !this.list) return;
    if (!this.list.id) this.list.id = `ccp-list-${++n}`;
    this.input.setAttribute("role", "combobox");
    this.input.setAttribute("aria-expanded", "true");
    this.input.setAttribute("aria-controls", this.list.id);
    this.input.setAttribute("aria-autocomplete", "list");
    this.input.addEventListener("input", () => { filter(this.list, this.input.value, this.empty); activate(this.input, this.list, visible(this.list)[0]); });
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); moveActive(this.input, this.list, e.key === "ArrowDown" ? 1 : -1); }
      else if (e.key === "Enter") { const a = this.list.querySelector("[data-active]"); if (a) { e.preventDefault(); a.click(); } }
    });
    this.list.addEventListener("pointermove", (e) => { const o = e.target.closest('[role="option"]'); if (o && !o.hasAttribute("data-active")) activate(this.input, this.list, o); });
    this.list.addEventListener("click", (e) => { if (e.target.closest('[role="option"]')) this.closest("dialog")?.close(); });
    const dialog = this.closest("dialog");
    // It starts afresh before it opens: by its toggle event, which comes later,
    // the input has the focus and may have been typed in.
    dialog?.addEventListener("beforetoggle", (e) => {
      if (e.newState !== "open") return;
      this.input.value = "";
      filter(this.list, "", this.empty);
      activate(this.input, this.list, visible(this.list)[0]);
    });
    // What needs it shown.
    dialog?.addEventListener("toggle", (e) => {
      if (e.newState !== "open") return;
      this.list.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
      this.input.focus();
    });
  }

  // Ctrl/Cmd+K (or shortcut="…") opens its dialog from anywhere: a listener
  // on the document while the element is in the page.
  connectedCallback() {
    this.setup();
    this._ac = new AbortController();
    const dialog = this.closest("dialog");
    if (!dialog) return;
    document.addEventListener("keydown", (e) => {
      const key = (this.getAttribute("shortcut") || "k").toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === key) {
        e.preventDefault();
        if (dialog.open) dialog.close(); else dialog.showModal();
      }
    }, { signal: this._ac.signal });
  }
  disconnectedCallback() { this._ac?.abort(); }
}

export class CcpCombobox extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    const input = (this.input = this.querySelector('input[role="combobox"], input:not([type="hidden"])'));
    const list = (this.list = this.querySelector('[role="listbox"]'));
    this.valueInput = this.querySelector('input[type="hidden"]');
    if (!input || !list) return;
    if (!list.id) list.id = `ccp-list-${++n}`;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("autocomplete", "off");
    input.removeAttribute("list");
    const name = `--ccp-combo-${++n}`;
    input.style.setProperty("anchor-name", name);
    list.style.setProperty("position-anchor", name);
    const open = () => { if (!list.matches(":popover-open")) { list.showPopover(); input.setAttribute("aria-expanded", "true"); } };
    const close = () => { if (list.matches(":popover-open")) list.hidePopover(); input.setAttribute("aria-expanded", "false"); activate(input, list, null); };
    const pick = (o) => {
      input.value = o.textContent.trim();
      if (this.valueInput) this.valueInput.value = o.dataset.value ?? input.value;
      for (const x of list.querySelectorAll('[aria-selected="true"]')) x.setAttribute("aria-selected", "false");
      o.setAttribute("aria-selected", "true");
      close();
      this.dispatchEvent(new CustomEvent("ccp-change", { bubbles: true, detail: { value: this.valueInput?.value ?? input.value } }));
    };
    input.addEventListener("input", () => { filter(list, input.value); open(); activate(input, list, visible(list)[0]); });
    let leaving = 0; // left, it closes a little later, unless come back to
    input.addEventListener("focus", () => { clearTimeout(leaving); filter(list, ""); });
    input.addEventListener("click", () => { filter(list, ""); open(); });
    input.addEventListener("blur", () => { clearTimeout(leaving); leaving = setTimeout(close, 250); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); moveActive(input, list, e.key === "ArrowDown" ? 1 : -1); }
      else if (e.key === "Enter") { const a = list.querySelector("[data-active]"); if (a && list.matches(":popover-open")) { e.preventDefault(); pick(a); } }
      else if (e.key === "Escape") { if (list.matches(":popover-open")) { e.preventDefault(); close(); } }
    });
    // Keep focus in the input while choosing (mousedown: preventing a touch
    // pointerdown would swallow the tap's click in WebKit).
    list.addEventListener("mousedown", (e) => e.preventDefault());
    list.addEventListener("click", (e) => { const o = e.target.closest('[role="option"]'); if (o) pick(o); });
    for (const o of list.querySelectorAll('[role="option"]')) if (!o.hasAttribute("aria-selected")) o.setAttribute("aria-selected", "false");
  }
}

if (!customElements.get("ccp-command")) customElements.define("ccp-command", CcpCommand);
if (!customElements.get("ccp-combobox")) customElements.define("ccp-combobox", CcpCombobox);
