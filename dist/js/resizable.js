// Resizable panels: in a .resizable, each .resize-handle (role="separator",
// tabindex="0", aria-label, aria-valuemin/max/now as percentages of the
// panel before it) drags the boundary, or moves it with the arrow keys
// (5%; Home/End to the limits). Sizes are written through CSSOM.

function setup(h) {
  if (h._ccp) return;
  h._ccp = true;
  const box = h.parentElement;
  const vertical = box.dataset.orientation === "vertical";
  h.setAttribute("aria-orientation", vertical ? "horizontal" : "vertical");
  const before = () => h.previousElementSibling;
  const after = () => h.nextElementSibling;
  const min = () => Number(h.getAttribute("aria-valuemin") ?? 10);
  const max = () => Number(h.getAttribute("aria-valuemax") ?? 90);
  const set = (pct) => {
    pct = Math.max(min(), Math.min(max(), pct));
    const pair = (before().getBoundingClientRect()[vertical ? "height" : "width"] + after().getBoundingClientRect()[vertical ? "height" : "width"]);
    const total = box.getBoundingClientRect()[vertical ? "height" : "width"];
    const share = (pair / total) * 100;
    before().style.setProperty("flex", `0 0 ${(pct / 100) * share}%`);
    after().style.setProperty("flex", "1 1 0");
    h.setAttribute("aria-valuenow", String(Math.round(pct)));
  };
  const now = () => Number(h.getAttribute("aria-valuenow") ?? 50);
  set(now());
  h.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 }[e.key];
    if (d !== undefined) { e.preventDefault(); set(now() + d); }
    else if (e.key === "Home") { e.preventDefault(); set(min()); }
    else if (e.key === "End") { e.preventDefault(); set(max()); }
  });
  h.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    h.setAttribute("data-dragging", "");
    const a = before().getBoundingClientRect(), b = after().getBoundingClientRect();
    const startPos = vertical ? a.top : a.left;
    const span = vertical ? b.bottom - a.top : b.right - a.left;
    const onMove = (ev) => set((((vertical ? ev.clientY : ev.clientX) - startPos) / span) * 100);
    const onUp = () => { h.removeAttribute("data-dragging"); h.removeEventListener("pointermove", onMove); };
    h.addEventListener("pointermove", onMove);
    h.addEventListener("pointerup", onUp, { once: true });
    h.addEventListener("pointercancel", onUp, { once: true });
  });
}

const init = () => document.querySelectorAll(".resizable > .resize-handle").forEach(setup);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
