// <ccp-kanban move-action="/t/move"> around a .kanban board (see
// css/components/kanban.css). Moving a card:
//   - drag it (HTML drag and drop): a gap shows where it would land. A cell
//     whose order isn't the person's has data-unordered: it is only marked
//     as the target, with no place in it;
//   - or focus it, Space to pick up, arrow keys to move (←/→ a column,
//     ↑/↓ within the cell, past the ends into the next lane), Space to drop,
//     Escape to put it back;
//   - or its own Move form (a select and a button), which works without JS.
// A move fires ccp-move {id, column, lane, index}; with move-action, it is
// also POSTed (card, column, lane, index) and undone if the post fails.
// WIP counts (.kanban-wip[data-limit]) and lane counts follow.
// Lanes are optional: without one, the board is .kanban-cols (kanban.css).
//
// A page that draws its own cards (Lit, say) cancels ccp-move
// (preventDefault): the card is put back exactly where it was drawn, and the
// page draws the new state. While a card is held, `moving` is true, and
// ccp-move-end fires when it is let go: such a page draws nothing between.

export class CcpKanban extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.live = document.createElement("div");
    this.live.className = "sr-only";
    this.live.setAttribute("aria-live", "assertive");
    this.append(this.live);
    for (const c of this.cards()) { c.draggable = true; if (!c.hasAttribute("tabindex")) c.tabIndex = 0; }
    this.addEventListener("dragstart", (e) => {
      const card = e.target.closest?.(".kanban-card");
      if (!card) return;
      this.dragging = card; this.origin = this.place(card);
      this.over = null; this.dropped = false;
      // After the browser has taken its picture of the card to drag.
      requestAnimationFrame(() => { if (this.dragging === card) card.setAttribute("data-dragging", ""); });
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", card.dataset.id || "");
    });
    this.addEventListener("dragend", () => {
      const card = this.dragging;
      if (!card) return;
      card.removeAttribute("data-dragging");
      if (!this.dropped) this.back(card, this.origin);
      this.dragging = null; this.clearOver(); this.ended();
    });
    // The card itself goes where it would land, as a gap in the list, so
    // what is shown is what a drop does, anywhere on the board.
    this.addEventListener("dragover", (e) => {
      if (!this.dragging) return;
      e.preventDefault();
      const cell = e.target.closest?.(".kanban-cell") ?? e.target.closest?.(".kanban-col")?.querySelector(".kanban-cell");
      if (cell) this.show(cell, e.clientY);
    });
    // Off the board: nothing would move. (By place: not every browser says
    // what is entered.)
    this.addEventListener("dragleave", (e) => {
      if (!this.dragging) return;
      const b = this.getBoundingClientRect();
      if (e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) return;
      this.back(this.dragging, this.origin); this.clearOver(); this.over = null;
    });
    this.addEventListener("drop", (e) => {
      const card = this.dragging;
      if (!card) return;
      e.preventDefault();
      this.dropped = true;
      if (this.over?.hasAttribute("data-unordered") && this.over !== this.origin.cell) this.over.append(card);
      this.clearOver();
      this.commit(card, this.origin);
    });
    this.addEventListener("keydown", (e) => this.key(e));
    this.update();
  }

  cards() { return [...this.querySelectorAll(".kanban-card")]; }
  // show draws where the held card would land in cell, at height y.
  show(cell, y) {
    const card = this.dragging;
    if (this.over !== cell) { this.clearOver(); cell.setAttribute("data-over", ""); this.over = cell; }
    if (cell.hasAttribute("data-unordered")) {
      if (card.nextSibling !== this.origin.node || card.parentNode !== this.origin.cell) this.back(card, this.origin);
      return;
    }
    const next = [...cell.children].find((c) => {
      if (c === card || !c.matches(".kanban-card")) return false;
      const b = c.getBoundingClientRect();
      return y < b.top + b.height / 2;
    }) ?? null;
    // Already there: leave it, so nothing flickers.
    if (card.parentElement === cell && (next ? card.nextElementSibling === next : !card.nextElementSibling)) return;
    cell.insertBefore(card, next);
  }
  clearOver() { for (const c of this.querySelectorAll(".kanban-cell[data-over]")) c.removeAttribute("data-over"); }
  say(m) { this.live.textContent = m; }
  name(card) { return card.querySelector("strong")?.textContent.trim() || "card"; }
  where(cell) { return cell.getAttribute("aria-label") || `${cell.dataset.lane ?? ""} ${cell.dataset.column ?? ""}`; }
  // next: the card after it; node: what follows it exactly (a text or a
  // comment, perhaps a template's own marker), to put it back by.
  place(card) { const cell = card.closest(".kanban-cell"); return { cell, next: card.nextElementSibling, node: card.nextSibling }; }
  back(card, origin) { origin.cell.insertBefore(card, origin.node); }
  get moving() { return !!(this.dragging || this.grabbed); }
  ended() { this.dispatchEvent(new CustomEvent("ccp-move-end", { bubbles: true })); }
  cellAt(lane, col) { return this.querySelector(`.kanban-lane[data-lane="${CSS.escape(lane)}"] .kanban-cell[data-column="${CSS.escape(col)}"]`); }

  key(e) {
    const card = e.target.closest?.(".kanban-card");
    if (!card || e.target !== card) return;
    const grabbed = this.grabbed === card;
    if ((e.key === " " || e.key === "Enter") && !grabbed) {
      e.preventDefault();
      this.grabbed = card; this.origin = this.place(card);
      card.setAttribute("data-grabbed", ""); card.setAttribute("aria-pressed", "true");
      this.say(`Picked up ${this.name(card)} in ${this.where(this.origin.cell)}. Arrow keys move it, Space drops it, Escape cancels.`);
      return;
    }
    if (!grabbed) return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); this.drop(card); return; }
    if (e.key === "Escape") {
      e.preventDefault();
      this.back(card, this.origin);
      this.release(card); card.focus(); this.ended();
      this.say(`Cancelled. ${this.name(card)} is back in ${this.where(this.origin.cell)}.`);
      return;
    }
    const cell = card.closest(".kanban-cell");
    const lanes = [...this.querySelectorAll(".kanban-lane")];
    const lane = cell.closest(".kanban-lane") ?? this;
    const cols = [...lane.querySelectorAll(".kanban-cell")];
    let target = null, before = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      target = cols[cols.indexOf(cell) + (e.key === "ArrowLeft" ? -1 : 1)];
    } else if (e.key === "ArrowUp") {
      const prev = card.previousElementSibling;
      if (prev) { target = cell; before = prev; }
      else { const l = lanes[lanes.indexOf(lane) - 1]; if (l) { l.open = true; target = this.cellAt(l.dataset.lane, cell.dataset.column); } }
    } else if (e.key === "ArrowDown") {
      const next = card.nextElementSibling;
      if (next) { target = cell; before = next.nextElementSibling; }
      else { const l = lanes[lanes.indexOf(lane) + 1]; if (l) { l.open = true; target = this.cellAt(l.dataset.lane, cell.dataset.column); before = target?.firstElementChild ?? null; } }
    } else return;
    e.preventDefault();
    if (!target) return;
    target.insertBefore(card, before);
    card.focus();
    this.say(`${this.where(target)}, position ${[...target.children].indexOf(card) + 1} of ${target.children.length}.`);
  }

  drop(card) { const origin = this.origin; this.release(card); this.commit(card, origin); card.focus(); this.ended(); }
  release(card) { this.grabbed = null; card.removeAttribute("data-grabbed"); card.removeAttribute("aria-pressed"); }

  async commit(card, origin) {
    const cell = card.closest(".kanban-cell");
    const detail = { id: card.dataset.id, column: cell.dataset.column, lane: cell.closest(".kanban-lane")?.dataset.lane, index: [...cell.children].indexOf(card) };
    if (origin && origin.cell === cell && origin.next === card.nextElementSibling) { this.back(card, origin); return; }
    const move = new CustomEvent("ccp-move", { bubbles: true, cancelable: true, detail });
    if (!this.dispatchEvent(move)) { this.back(card, origin); return; }
    this.update();
    const sel = card.querySelector(".kanban-move select");
    if (sel) sel.value = `${detail.column}|${detail.lane}`;
    this.say(`Moved ${this.name(card)} to ${this.where(cell)}.`);
    const action = this.getAttribute("move-action");
    if (!action) return;
    const body = new FormData();
    body.set("card", detail.id ?? ""); body.set("column", detail.column ?? ""); body.set("lane", detail.lane ?? ""); body.set("index", String(detail.index));
    try {
      const res = await fetch(action, { method: "POST", body, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      this.back(card, origin);
      this.update();
      this.say(`Couldn't move ${this.name(card)}; it is back in ${this.where(origin.cell)}.`);
    }
  }

  update() {
    for (const wip of this.querySelectorAll(".kanban-wip[data-column]")) {
      const n = this.querySelectorAll(`.kanban-cell[data-column="${CSS.escape(wip.dataset.column)}"] > .kanban-card`).length;
      const limit = Number(wip.dataset.limit) || 0;
      wip.textContent = limit ? `${n} / ${limit}` : String(n);
      wip.toggleAttribute("data-over", !!limit && n > limit);
      wip.setAttribute("aria-label", limit ? `${n} of a limit of ${limit}${n > limit ? ", over the limit" : ""}` : `${n} cards`);
    }
    for (const lane of this.querySelectorAll(".kanban-lane")) {
      const c = lane.querySelector(":scope > summary > .count");
      if (c) c.textContent = String(lane.querySelectorAll(".kanban-card").length);
    }
  }
}
if (!customElements.get("ccp-kanban")) customElements.define("ccp-kanban", CcpKanban);
