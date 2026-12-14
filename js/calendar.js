// <ccp-calendar for="due"> around a server-rendered .calendar month:
// the day buttons (button[data-date]) become one tab stop with arrow-key
// movement (←/→ a day, ↑/↓ a week, Home/End the week's ends); picking a
// day presses it, writes it to the input named by for= (and fires change),
// and closes the popover it sits in. Months are links (server-rendered).

export class CcpCalendar extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    const days = () => [...this.querySelectorAll("button[data-date]:not(:disabled)")];
    const all = days();
    const start = all.find((b) => b.getAttribute("aria-pressed") === "true") || all.find((b) => b.getAttribute("aria-current") === "date") || all[0];
    for (const b of all) b.tabIndex = b === start ? 0 : -1;
    this.addEventListener("keydown", (e) => {
      const b = e.target.closest("button[data-date]");
      if (!b) return;
      const list = days();
      const i = list.indexOf(b);
      const col = [...b.closest("tr").children].indexOf(b.closest("td"));
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -col, End: 6 - col }[e.key];
      if (d === undefined) return;
      e.preventDefault();
      const next = list[Math.max(0, Math.min(list.length - 1, i + d))];
      b.tabIndex = -1; next.tabIndex = 0; next.focus();
    });
    this.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-date]");
      if (!b) return;
      for (const x of this.querySelectorAll('button[aria-pressed="true"]')) x.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-pressed", "true");
      const input = this.getAttribute("for") && document.getElementById(this.getAttribute("for"));
      if (input) {
        input.value = b.dataset.date;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
      const pop = this.closest("[popover]");
      if (pop?.matches(":popover-open")) { pop.hidePopover(); input?.focus(); }
      this.dispatchEvent(new CustomEvent("ccp-select", { bubbles: true, detail: { date: b.dataset.date } }));
    });
  }
}
if (!customElements.get("ccp-calendar")) customElements.define("ccp-calendar", CcpCalendar);
