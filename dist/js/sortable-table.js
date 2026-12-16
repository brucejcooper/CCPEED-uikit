// <ccp-sortable-table> wraps a server-rendered <table>. Every <th
// data-sort="text|number|time"> becomes a button that sorts the rows of the
// first <tbody> and sets aria-sort. A cell's data-value, if present, is
// what it sorts by (a time's datetime, a number without its unit).
//
//   <ccp-sortable-table><table>…<th data-sort="text">Task</th>…</table></ccp-sortable-table>

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export class CcpSortableTable extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    for (const th of this.querySelectorAll("th[data-sort]")) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sort";
      // Controls another module put in the header (a column filter button) stay beside the sort button, not inside it.
      b.append(...[...th.childNodes].filter((n) => !(n instanceof Element && n.matches("button, a[href], [popovertarget]"))));
      th.prepend(b);
      if (!th.hasAttribute("aria-sort")) th.setAttribute("aria-sort", "none");
      b.addEventListener("click", () => this.sort(th));
    }
  }

  sort(th) {
    const table = th.closest("table");
    const body = table.tBodies[0];
    if (!body) return;
    const col = [...th.parentElement.children].indexOf(th);
    const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const other of table.querySelectorAll("th[aria-sort]")) other.setAttribute("aria-sort", "none");
    th.setAttribute("aria-sort", dir);
    const kind = th.dataset.sort;
    const key = (row) => {
      const cell = row.cells[col];
      if (!cell) return "";
      const raw = cell.dataset.value ?? cell.querySelector("time[datetime]")?.getAttribute("datetime") ?? cell.textContent.trim();
      if (kind === "number") return parseFloat(raw) || 0;
      if (kind === "time") return Date.parse(raw) || 0;
      return raw;
    };
    const rows = [...body.rows];
    rows.sort((a, b) => {
      const x = key(a), y = key(b);
      const c = typeof x === "number" ? x - y : collator.compare(x, y);
      return dir === "ascending" ? c : -c;
    });
    body.append(...rows);
    this.dispatchEvent(new CustomEvent("ccp-sort", { bubbles: true, detail: { column: col, direction: dir } }));
  }
}
if (!customElements.get("ccp-sortable-table")) customElements.define("ccp-sortable-table", CcpSortableTable);
