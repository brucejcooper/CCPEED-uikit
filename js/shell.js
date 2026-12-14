// The app shell's one nav (<nav popover class="app-nav">) is a drawer when
// narrow and the sidebar when wide (pure CSS). Two small behaviours remain:
// following a link closes the drawer, and widening the window while the
// drawer is open puts it back in its column instead of leaving it in the
// top layer.

const wide = matchMedia("(width >= 64rem)");

function navs() { return document.querySelectorAll(".app-nav[popover]"); }

document.addEventListener("click", (e) => {
  const a = e.target.closest(".app-nav a[href]");
  if (!a) return;
  const nav = a.closest(".app-nav");
  if (nav.matches(":popover-open")) nav.hidePopover();
});

wide.addEventListener("change", () => {
  if (!wide.matches) return;
  for (const nav of navs()) if (nav.matches(":popover-open")) nav.hidePopover();
});
