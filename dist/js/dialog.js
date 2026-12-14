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
