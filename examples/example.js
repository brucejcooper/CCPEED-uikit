// Behaviour that exists only to demonstrate the kit in its examples.
import { toast } from "../dist/js/toast.js";

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-demo-toast], [data-demo-promise], [data-demo-dismiss]");
  if (!b) return;
  if (b.hasAttribute("data-demo-dismiss")) { toast.dismiss(); return; }
  if (b.dataset.demoPromise) {
    const ok = b.dataset.demoPromise === "ok";
    toast.promise(new Promise((resolve, reject) => setTimeout(() => (ok ? resolve("homelab") : reject(new Error("the runner is offline"))), 1500)), {
      loading: "Deploying…", success: (board) => `Deployed to ${board}`, error: (err) => `Not deployed: ${err.message}`,
    }).catch(() => {});
    return;
  }
  const d = b.dataset;
  const opts = { variant: d.variant === "destructive" ? "error" : d.toastVariant, description: d.toastDescription };
  if (d.toastAction) opts.action = { label: d.toastAction, onClick: () => toast("Undone.") };
  if (d.toastCancel) opts.cancel = { label: d.toastCancel };
  if ("toastPersist" in d) opts.persist = true;
  toast(d.demoToast, opts);
});

// Example forms go nowhere.
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (e.defaultPrevented) return;
  if (f instanceof HTMLFormElement && f.method !== "dialog" && f.closest("body.example, body.mockup")) {
    e.preventDefault();
    const d = e.submitter && e.submitter.value ? `: ${e.submitter.value}` : "";
    toast(`(Example) the form would post to ${e.submitter?.getAttribute("formaction") || f.getAttribute("action") || "this page"}${d}.`);
  }
});

// The fan's example says what was chosen, and keeps it as the current one.
document.addEventListener("ccp-choose", (e) => {
  const fan = e.target, button = document.querySelector(`[popovertarget="${fan.id}"]`);
  for (const b of fan.querySelectorAll(":scope > button")) {
    if (b.value === e.detail.value) { b.setAttribute("aria-current", "true"); button.textContent = b.textContent; }
    else b.removeAttribute("aria-current");
  }
  const said = document.getElementById("chosen");
  if (said) said.textContent = `Chosen: ${button.textContent}.`;
});
