// Dialogs: exit transitions in every engine, and a click outside closes a
// dialog that asks for it (closedby="any").
//
// Firefox and Safari drop a closing <dialog> out of the top layer at once,
// so CSS alone animates the exit only in Chromium. This module intercepts
// the cancelable ways a dialog closes (an invoker command, Escape, a
// method="dialog" form), sets data-closing for the CSS exit, and closes on
// transitionend. Without it, dialogs still open and close; they just don't
// animate out. The kit's dialogs fill the viewport with the panel as their
// one child, so a click on the <dialog> itself is a click outside.

const reduce = matchMedia("(prefers-reduced-motion: reduce)");

/** Close a dialog after its exit transition. */
export function closeDialog(d, returnValue) {
  if (!d.open || d.hasAttribute("data-closing")) return;
  if (reduce.matches) { d.close(returnValue); return; }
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

document.addEventListener("command", (e) => {
  const d = e.target;
  if (!(d instanceof HTMLDialogElement)) return;
  if (e.command === "close" || e.command === "request-close") {
    e.preventDefault();
    closeDialog(d, e.source && e.source.value ? e.source.value : undefined);
  }
}, true);

document.addEventListener("cancel", (e) => {
  const d = e.target;
  if (!(d instanceof HTMLDialogElement) || !d.open) return;
  e.preventDefault();
  closeDialog(d);
}, true);

document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!(f instanceof HTMLFormElement) || f.method !== "dialog") return;
  const d = f.closest("dialog");
  if (!d) return;
  e.preventDefault();
  closeDialog(d, e.submitter && e.submitter.value ? e.submitter.value : undefined);
}, true);

document.addEventListener("click", (e) => {
  const d = e.target;
  if (d instanceof HTMLDialogElement && d.open && d.getAttribute("closedby") === "any") closeDialog(d);
});
