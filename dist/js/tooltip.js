// Desktop hover tooltips and hover cards. An element with data-tooltip="id" shows the
// popover="manual" with that id on hover (after a short delay) and on
// keyboard focus, and hides it on leave, blur or Escape; only where there
// is a mouse: (hover: hover) and (pointer: fine). Touch gets no tooltip;
// the control's own label must say enough.
//
// popover="hint" and interestfor would retire this; neither is in every
// engine yet. Anchoring is done through CSSOM (style-src 'self' allows it).

const mouse = matchMedia("(hover: hover) and (pointer: fine)");
let n = 0;
let timer = 0;
let shown = null;

function tipFor(el) {
  const tip = document.getElementById(el.dataset.tooltip || "");
  if (!tip || !tip.hasAttribute("popover")) return null;
  if (!el.dataset.anchor) {
    const name = `--ccp-tip-${++n}`;
    el.dataset.anchor = name;
    el.style.setProperty("anchor-name", name);
    tip.style.setProperty("position-anchor", name);
  }
  return tip;
}

function show(el, delay) {
  const tip = tipFor(el);
  if (!tip) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (shown && shown !== tip && shown.matches(":popover-open")) shown.hidePopover();
    if (!tip.matches(":popover-open")) tip.showPopover();
    shown = tip;
  }, shown ? 0 : delay);
}

function hide() {
  clearTimeout(timer);
  if (shown && shown.matches(":popover-open")) shown.hidePopover();
  shown = null;
}

document.addEventListener("pointerover", (e) => {
  if (!mouse.matches || e.pointerType !== "mouse") return;
  const el = e.target.closest("[data-tooltip]");
  if (el) show(el, 400);
});
// A hover card (.hover-card) stays open while the pointer is over it.
document.addEventListener("pointerout", (e) => {
  const el = e.target.closest("[data-tooltip], .hover-card:popover-open");
  if (!el || el.contains(e.relatedTarget)) return;
  const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
  if (shown?.matches(".hover-card") && (to?.closest(".hover-card") === shown || to?.closest("[data-tooltip]")?.dataset.tooltip === shown.id)) return;
  if (shown?.matches(".hover-card")) { clearTimeout(timer); timer = setTimeout(hide, 200); return; }
  hide();
});
document.addEventListener("pointerover", (e) => { if (shown?.matches(".hover-card") && e.target.closest?.(".hover-card") === shown) clearTimeout(timer); });
document.addEventListener("focusin", (e) => {
  const el = e.target.closest("[data-tooltip]");
  if (el && el.matches(":focus-visible")) show(el, 0);
});
document.addEventListener("focusout", (e) => { if (e.target.closest("[data-tooltip]") && !(shown?.matches(".hover-card") && shown.contains(e.relatedTarget))) hide(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
