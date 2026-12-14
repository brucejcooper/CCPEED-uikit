// Desktop keyboard shortcuts, declared in the markup.
//   <a href="/" data-shortcut="t">Tasks</a>          press t: clicked
//   <textarea data-shortcut="/">…</textarea>          press /: focused
//   <dialog id="shortcuts">…</dialog>                 press ?: shown (the help)
// A shortcut never fires while typing in a field, with Ctrl, Alt or Meta,
// or while a modal dialog is open (other than from inside it). Each element
// gets aria-keyshortcuts so assistive technology can announce it.

function typing(t) {
  return t instanceof HTMLElement && (t.isContentEditable || t.closest("input, textarea, select, [contenteditable]"));
}

function index() {
  for (const el of document.querySelectorAll("[data-shortcut]:not([aria-keyshortcuts])")) {
    el.setAttribute("aria-keyshortcuts", el.dataset.shortcut === "?" ? "Shift+?" : el.dataset.shortcut);
  }
}

document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (typing(e.target)) return;
  if (document.querySelector("dialog[open]:modal")) return;
  if (e.key === "?") {
    const help = document.getElementById("shortcuts");
    if (help instanceof HTMLDialogElement) { e.preventDefault(); help.showModal(); }
    return;
  }
  const el = [...document.querySelectorAll("[data-shortcut]")].find((x) => x.dataset.shortcut === e.key && x.checkVisibility());
  if (!el) return;
  e.preventDefault();
  if (el.matches("input, textarea, select")) el.focus();
  else el.click();
});

index();
new MutationObserver(index).observe(document.documentElement, { subtree: true, childList: true });
