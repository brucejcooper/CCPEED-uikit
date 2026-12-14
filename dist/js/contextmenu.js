// Context menus: an element with data-contextmenu="id" opens the .menu
// popover with that id at the pointer on right-click (or long-press where
// the browser sends contextmenu), and at the element on Shift+F10 or the
// Menu key. Always offer the same actions another way too (a visible
// menu button): touch and keyboard users may never find a context menu.

function openAt(menu, x, y) {
  menu.setAttribute("data-context", "");
  if (menu.matches(":popover-open")) menu.hidePopover();
  menu.showPopover();
  const r = menu.getBoundingClientRect();
  const left = Math.max(4, Math.min(x, innerWidth - r.width - 4));
  const top = Math.max(4, Math.min(y, innerHeight - r.height - 4));
  menu.style.setProperty("left", `${left}px`);
  menu.style.setProperty("top", `${top}px`);
  menu.querySelector(":scope > :is(button, a[href]):not(:disabled)")?.focus();
}

document.addEventListener("contextmenu", (e) => {
  const el = e.target.closest("[data-contextmenu]");
  const menu = el && document.getElementById(el.dataset.contextmenu);
  if (!menu) return;
  e.preventDefault();
  openAt(menu, e.clientX, e.clientY);
});

document.addEventListener("keydown", (e) => {
  if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
  const el = e.target.closest?.("[data-contextmenu]");
  const menu = el && document.getElementById(el.dataset.contextmenu);
  if (!menu) return;
  e.preventDefault();
  const r = el.getBoundingClientRect();
  openAt(menu, r.left + 8, r.top + Math.min(r.height, 24));
});
