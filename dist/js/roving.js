// Arrow-key movement inside a group, for toolbars, menubars and menus.
//   <div role="toolbar" data-roving>…buttons…</div>   ←/→ (and ↑/↓), Home, End
//   <div popover class="menu">…</div>                  ↑/↓, Home, End (always)
// In a .menubar, ←/→ move between its menu buttons; when a menu is open,
// they open the neighbour's menu instead; ↓ opens the focused one.

const items = (box) => [...box.querySelectorAll(":scope > :is(button, a[href], [tabindex]):not(:disabled, [hidden]), :scope > .menubar-item > button")];

function move(list, current, delta) {
  if (!list.length) return null;
  let i = list.indexOf(current);
  i = delta === Infinity ? list.length - 1 : delta === -Infinity ? 0 : (i + delta + list.length) % list.length;
  list[i].focus();
  return list[i];
}

const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity };

document.addEventListener("keydown", (e) => {
  if (!(e.key in step) || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  const menu = t.closest(".menu[popover]");
  if (menu && menu.matches(":popover-open")) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const bar = document.querySelector(`.menubar .menubar-item:has(> #${CSS.escape(menu.id)})`)?.closest(".menubar");
      if (!bar) return;
      e.preventDefault();
      const trigger = menu.parentElement.querySelector(":scope > button");
      menu.hidePopover();
      const next = move(items(bar), trigger, step[e.key]);
      openMenuOf(next);
      return;
    }
    e.preventDefault();
    const list = [...menu.querySelectorAll(":scope > :is(button, a[href]):not(:disabled)")];
    move(list, t, step[e.key]);
    return;
  }
  const bar = t.closest(".menubar, [data-roving]");
  if (!bar || t.closest("[popover]")) return;
  if (bar.matches(".menubar") && e.key === "ArrowDown") { e.preventDefault(); openMenuOf(t); return; }
  if (bar.matches(".menubar") && e.key === "ArrowUp") return;
  e.preventDefault();
  move(items(bar), t, step[e.key]);
});

function openMenuOf(trigger) {
  const id = trigger?.getAttribute("popovertarget");
  const menu = id && document.getElementById(id);
  if (!menu) return;
  if (!menu.matches(":popover-open")) menu.showPopover({ source: trigger });
  menu.querySelector(":scope > :is(button, a[href]):not(:disabled)")?.focus();
}

// Opening a menu by click or Enter moves focus into it, so arrows work at once.
document.addEventListener("toggle", (e) => {
  const menu = e.target;
  if (!(menu instanceof HTMLElement) || !menu.matches(".menu[popover]:not([data-context])") || e.newState !== "open") return;
  if (!menu.closest(".menubar") && !menu.hasAttribute("data-focus-first")) return;
  requestAnimationFrame(() => menu.querySelector(":scope > :is(button, a[href]):not(:disabled)")?.focus());
}, true);
