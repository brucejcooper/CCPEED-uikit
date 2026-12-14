// toast("Saved.") shows a passing message in a manual popover with
// role="status", and hides it after a few seconds (longer for longer text).
// A server-rendered <div popover="manual" class="toast" data-open> is shown
// on load the same way.

let timer = 0;

function region() {
  let el = document.getElementById("ccp-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "ccp-toast";
    el.className = "toast";
    el.setAttribute("popover", "manual");
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  return el;
}

function hideLater(el, ms) {
  clearTimeout(timer);
  timer = setTimeout(() => { if (el.matches(":popover-open")) el.hidePopover(); }, ms);
}

/** Show a toast. variant: "success" | "destructive" | undefined. */
export function toast(message, { variant, timeout } = {}) {
  const el = region();
  if (variant) el.dataset.variant = variant; else delete el.dataset.variant;
  if (!el.matches(":popover-open")) el.showPopover();
  // Change the text after showing, so the live region announces it.
  requestAnimationFrame(() => {
    el.replaceChildren(Object.assign(document.createElement("p"), { textContent: message }));
  });
  hideLater(el, timeout ?? Math.min(10000, 4000 + message.length * 40));
}

for (const el of document.querySelectorAll(".toast[popover][data-open]")) {
  el.showPopover();
  hideLater(el, Number(el.dataset.timeout) || 5000);
}
