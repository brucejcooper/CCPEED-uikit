// Context menus: an element with data-contextmenu="id" opens the .menu
// popover with that id at the pointer on right-click (or long-press where
// the browser sends contextmenu), and at the element on Shift+F10 or the
// Menu key. Always offer the same actions another way too (a visible
// menu button): touch and keyboard users may never find a context menu.

// Opened as a manual popover, so the release of the right-click that opened
// it can't light-dismiss it (Firefox and WebKit); this module dismisses it
// instead: a press outside, Escape (focus goes back), choosing an item.
function openAt(menu, x, y, from) {
  if (menu.matches(":popover-open")) menu.hidePopover();
  menu.setAttribute("data-context", "");
  menu.popover = "manual";
  menu.showPopover();
  const r = menu.getBoundingClientRect();
  menu.style.setProperty("left", `${Math.max(4, Math.min(x, innerWidth - r.width - 4))}px`);
  menu.style.setProperty("top", `${Math.max(4, Math.min(y, innerHeight - r.height - 4))}px`);
  menu.querySelector(":scope > :is(button, a[href]):not(:disabled)")?.focus();
  const close = () => { if (menu.matches(":popover-open")) menu.hidePopover(); };
  const onDown = (e) => { if (!menu.contains(e.target)) close(); };
  const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); from?.focus(); } };
  const onClick = (e) => { if (e.target.closest(":is(button, a[href])")) close(); };
  setTimeout(() => document.addEventListener("pointerdown", onDown, true), 0);
  document.addEventListener("keydown", onKey, true);
  menu.addEventListener("click", onClick);
  addEventListener("blur", close, { once: true });
  menu.addEventListener("toggle", function done(e) {
    if (e.newState !== "closed") return;
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("keydown", onKey, true);
    menu.removeEventListener("click", onClick);
    menu.removeEventListener("toggle", done);
    menu.removeAttribute("data-context");
    menu.style.removeProperty("left");
    menu.style.removeProperty("top");
    menu.popover = "auto";
  });
}

document.addEventListener("contextmenu", (e) => {
  const el = e.target.closest("[data-contextmenu]");
  const menu = el && document.getElementById(el.dataset.contextmenu);
  if (!menu) return;
  e.preventDefault();
  openAt(menu, e.clientX, e.clientY, el);
});

document.addEventListener("keydown", (e) => {
  if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
  const el = e.target.closest?.("[data-contextmenu]");
  const menu = el && document.getElementById(el.dataset.contextmenu);
  if (!menu) return;
  e.preventDefault();
  const r = el.getBoundingClientRect();
  openAt(menu, r.left + 8, r.top + Math.min(r.height, 24), el);
});
