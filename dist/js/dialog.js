// Dialogs: exit transitions in every engine, and a click outside closes a
// dialog that asks for it (closedby="any"). Opt in per dialog:
//   <dialog data-ccp-dialog closedby="any">…</dialog>
// This is the kit's one exception to "every behaviour is a custom
// element": it enhances the native <dialog>, which an autonomous custom
// element can't be, and Safari doesn't do customized built-ins (is=). On
// import it installs its listeners on the document once, and only if the
// page has a dialog[data-ccp-dialog]; a page that adds one later calls
// enhanceDialogs(). They act only on dialogs with the attribute.
//
// Firefox and Safari drop a closing <dialog> out of the top layer at once,
// so CSS alone animates the exit only in Chromium. This module intercepts
// the cancelable ways a dialog closes (an invoker command, Escape, a
// method="dialog" form), sets data-closing for the CSS exit, and closes on
// transitionend. Without it, dialogs still open and close; they just don't
// animate out. The kit's dialogs fill the viewport with the panel as their
// one child, so a click on the <dialog> itself is a click outside.
//
// By touch, a panel along the bottom that a click outside may close is also
// closed by swiping it down, as a phone's own sheets are: it follows the
// finger, and goes back if let go early. Inside, a swipe scrolls as usual
// until what it scrolls is at its top.

/** Close a dialog after its exit transition. */
export function closeDialog(d, returnValue) {
  if (!d.open || d.hasAttribute("data-closing")) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(returnValue); return; }
  d.setAttribute("data-closing", "");
  let t = 0;
  const done = () => {
    clearTimeout(t);
    d.removeEventListener("transitionend", onEnd);
    d.removeAttribute("data-closing");
    d.close(returnValue);
  };
  const onEnd = (e) => { if (e.target === d || e.target.parentElement === d) done(); };
  t = setTimeout(done, 400); // if no transition runs
  d.addEventListener("transitionend", onEnd);
}

// Swipe down to close. The listeners are on the dialog, not the page, so
// nothing else's scrolling waits for them.
const wired = new WeakSet();
function swipe(d) {
  if (wired.has(d)) return;
  wired.add(d);
  let s; // the finger on the panel: { panel, x, y, dy, v, t, on }
  const drop = () => {
    if (s) { s.panel.style.transition = ""; s.panel.style.translate = ""; }
    s = undefined;
  };
  d.addEventListener("touchstart", (e) => {
    drop();
    const panel = d.firstElementChild;
    if (e.touches.length !== 1 || d.getAttribute("closedby") !== "any" || d.hasAttribute("data-closing")) return;
    if (!panel || !panel.contains(e.target) || e.target.closest("input, textarea, select, [contenteditable]")) return;
    const b = panel.getBoundingClientRect();
    if (b.bottom < innerHeight - 1 || b.width < innerWidth - 1 || b.top < 1) return; // not along the bottom
    for (let x = e.target; x !== d; x = x.parentElement) if (x.scrollTop > 0) return;
    const t = e.touches[0];
    s = { panel, x: t.clientX, y: t.clientY, dy: 0, v: 0, t: e.timeStamp, on: false };
  }, { passive: true });
  d.addEventListener("touchmove", (e) => {
    if (!s) return;
    const t = e.touches[0], dy = t.clientY - s.y;
    // The first move says what it is: down, or the panel's own business.
    if (e.touches.length !== 1 || !e.cancelable || (!s.on && (dy <= 0 || dy < Math.abs(t.clientX - s.x)))) { drop(); return; }
    e.preventDefault();
    s.on = true;
    s.v = (dy - s.dy) / Math.max(1, e.timeStamp - s.t);
    s.dy = dy; s.t = e.timeStamp;
    s.panel.style.transition = "none";
    s.panel.style.translate = `0 ${Math.max(0, dy)}px`;
  }, { passive: false });
  d.addEventListener("touchend", (e) => {
    if (!s) return;
    const flick = s.v > 0.5 && s.dy > 30 && e.timeStamp - s.t < 100;
    if (s.on && (flick || s.dy > s.panel.offsetHeight * 0.3)) closeDialog(d);
    drop();
  });
  d.addEventListener("touchcancel", drop);
}

const opted = (d) => d instanceof HTMLDialogElement && d.hasAttribute("data-ccp-dialog");
let installed = false;

/** Install the dialog listeners (once). Import does it when the page has a dialog[data-ccp-dialog]. */
export function enhanceDialogs() {
  if (installed) return;
  installed = true;
  document.addEventListener("command", (e) => {
    const d = e.target;
    if (!opted(d)) return;
    if (e.command === "close" || e.command === "request-close") {
      e.preventDefault();
      closeDialog(d, e.source && e.source.value ? e.source.value : undefined);
    }
  }, true);

  document.addEventListener("toggle", (e) => {
    if (e.newState === "open" && opted(e.target)) swipe(e.target);
  }, true);
  for (const d of document.querySelectorAll("dialog[open][data-ccp-dialog]")) swipe(d);

  document.addEventListener("cancel", (e) => {
    const d = e.target;
    if (!opted(d) || !d.open) return;
    e.preventDefault();
    closeDialog(d);
  }, true);

  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || f.method !== "dialog") return;
    const d = f.closest("dialog");
    if (!opted(d)) return;
    e.preventDefault();
    closeDialog(d, e.submitter && e.submitter.value ? e.submitter.value : undefined);
  }, true);

  document.addEventListener("click", (e) => {
    const d = e.target;
    if (opted(d) && d.open && d.getAttribute("closedby") === "any") closeDialog(d);
  });
}

if (document.querySelector("dialog[data-ccp-dialog]")) enhanceDialogs();
