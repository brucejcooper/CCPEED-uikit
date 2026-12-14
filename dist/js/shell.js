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

// Collapsing the sidebar to icons (wide screens): a [data-sidebar-toggle]
// button flips .app[data-sidebar="icons"], remembered in localStorage. Each
// nav link gets its label as a title, so the icons are named on hover.
const KEY = "ccpeed.sidebar";
function applySidebar(app, icons) {
  if (icons) app.setAttribute("data-sidebar", "icons"); else app.removeAttribute("data-sidebar");
  for (const b of app.querySelectorAll("[data-sidebar-toggle]")) b.setAttribute("aria-pressed", String(icons));
  for (const a of app.querySelectorAll(".app-nav li > :is(a, button), .app-nav details > summary")) {
    if (icons && !a.title) { a.title = a.textContent.trim().replace(/\s+/g, " "); a.dataset.autoTitle = ""; }
    if (!icons && a.hasAttribute("data-auto-title")) { a.removeAttribute("title"); a.removeAttribute("data-auto-title"); }
  }
}
function initSidebar() {
  for (const app of document.querySelectorAll(".app:has([data-sidebar-toggle])")) {
    let icons = false;
    try { icons = localStorage.getItem(KEY) === "icons"; } catch { /* storage may be off */ }
    applySidebar(app, icons || app.getAttribute("data-sidebar") === "icons");
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-sidebar-toggle]");
  if (!b) return;
  const app = b.closest(".app");
  const icons = app.getAttribute("data-sidebar") !== "icons";
  applySidebar(app, icons);
  try { localStorage.setItem(KEY, icons ? "icons" : "full"); } catch { /* storage may be off */ }
});
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSidebar); else initSidebar();
