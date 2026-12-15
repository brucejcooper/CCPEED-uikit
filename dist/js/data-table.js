// <ccp-data-table page-size="10"> around a table (it may also be inside a
// <ccp-sortable-table> for sorting). It adds, from markup it finds inside:
//   input[data-table-filter]         filter rows by their text
//   select[data-table-facet="n"]    keep rows whose column n has the chosen value
//                                   (a cell's data-value, else its text; a data-value
//                                   of several words matches any one of them; "" = all)
//   [data-table-pages]               page buttons (a nav.pagination), page-size rows a page
//   [data-table-summary]             "1–10 of 42"
//   input[data-select-all]           in the header: selects the visible rows
//   input[data-select-row]           in each row (a real checkbox, posted by its form)
//   [data-selected-count]            "3 selected"
//   input[data-column="n"]           in a menu: shows/hides column n (0-based)
// The server can render every row or one page of them; with no script the
// table is simply the table.

export class CcpDataTable extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.table = this.querySelector("table");
    if (!this.table?.tBodies[0]) return;
    this.page = 0;
    this.size = Number(this.getAttribute("page-size")) || Infinity;
    this.filterInput = this.querySelector("input[data-table-filter]");
    this.pages = this.querySelector("[data-table-pages]");
    this.summary = this.querySelector("[data-table-summary]");
    this.count = this.querySelector("[data-selected-count]");
    this.all = this.querySelector("input[data-select-all]");
    this.filterInput?.addEventListener("input", () => { this.page = 0; this.render(); });
    this.facets = [...this.querySelectorAll("select[data-table-facet]")];
    this.addEventListener("ccp-sort", () => this.render());
    this.addEventListener("change", (e) => {
      const t = e.target;
      if (t.matches("input[data-select-all]")) {
        for (const cb of this.visibleRows().map((r) => r.querySelector("input[data-select-row]")).filter(Boolean)) cb.checked = t.checked;
        this.selection();
      } else if (t.matches("input[data-select-row]")) this.selection();
      else if (t.matches("select[data-table-facet]")) { this.page = 0; this.render(); }
      else if (t.matches("input[data-column]")) this.column(Number(t.dataset.column), t.checked);
    });
    this.pages?.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-page]");
      if (!b || b.disabled) return;
      this.page = Number(b.dataset.page);
      this.render();
      this.pages.querySelector(`button[data-page="${this.page}"][aria-current]`)?.focus();
    });
    for (const cb of this.querySelectorAll("input[data-column]")) if (!cb.checked) this.column(Number(cb.dataset.column), false);
    this.render();
  }

  rows() { return [...this.table.tBodies[0].rows]; }
  matches(row) {
    const q = this.filterInput?.value.trim().toLocaleLowerCase();
    if (q && !row.textContent.toLocaleLowerCase().includes(q)) return false;
    return this.facets.every((f) => {
      if (!f.value) return true;
      const cell = row.cells[Number(f.dataset.tableFacet)];
      if (!cell) return false;
      const v = cell.dataset.value ?? cell.textContent.trim();
      return v === f.value || v.split(/\s+/).includes(f.value);
    });
  }
  visibleRows() { return this.rows().filter((r) => !r.hidden); }

  render() {
    const hits = this.rows().filter((r) => this.matches(r));
    const pages = Math.max(1, Math.ceil(hits.length / this.size));
    this.page = Math.min(this.page, pages - 1);
    const from = this.page * this.size, to = Math.min(hits.length, from + this.size);
    const shown = new Set(hits.slice(from, to));
    for (const r of this.rows()) r.hidden = !shown.has(r);
    if (this.summary) this.summary.textContent = hits.length ? `${from + 1}–${to} of ${hits.length}` : "No rows match";
    if (this.pages) this.renderPages(pages);
    this.selection();
  }

  renderPages(pages) {
    const btn = (label, page, opts = {}) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.page = String(page); b.textContent = label;
      b.setAttribute("data-variant", "ghost");
      if (opts.aria) b.setAttribute("aria-label", opts.aria);
      if (opts.current) b.setAttribute("aria-current", "page");
      if (opts.disabled) b.disabled = true;
      return b;
    };
    const items = [btn("‹", this.page - 1, { aria: "Previous page", disabled: this.page === 0 })];
    for (let p = 0; p < pages; p++) {
      if (pages > 7 && p > 0 && p < pages - 1 && Math.abs(p - this.page) > 1) {
        if (!items.at(-1).classList?.contains("pagination-ellipsis")) { const s = document.createElement("span"); s.className = "pagination-ellipsis"; s.textContent = "…"; s.setAttribute("aria-hidden", "true"); items.push(s); }
        continue;
      }
      items.push(btn(String(p + 1), p, { aria: `Page ${p + 1}`, current: p === this.page }));
    }
    items.push(btn("›", this.page + 1, { aria: "Next page", disabled: this.page >= pages - 1 }));
    this.pages.replaceChildren(...items);
  }

  selection() {
    const boxes = this.visibleRows().map((r) => r.querySelector("input[data-select-row]")).filter(Boolean);
    const on = boxes.filter((b) => b.checked).length;
    if (this.all) { this.all.checked = boxes.length > 0 && on === boxes.length; this.all.indeterminate = on > 0 && on < boxes.length; }
    const total = this.rows().filter((r) => r.querySelector("input[data-select-row]:checked")).length;
    if (this.count) this.count.textContent = total ? `${total} selected` : "";
    for (const r of this.rows()) r.toggleAttribute("data-selected", !!r.querySelector("input[data-select-row]:checked"));
  }

  column(i, show) {
    for (const row of this.table.rows) if (row.cells[i]) row.cells[i].hidden = !show;
  }
}
if (!customElements.get("ccp-data-table")) customElements.define("ccp-data-table", CcpDataTable);
