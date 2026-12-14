// Behaviour that exists only to demonstrate the kit in its examples.
import { toast } from "../dist/js/toast.js";

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-demo-toast]");
  if (b) toast(b.dataset.demoToast, { variant: b.dataset.variant === "destructive" ? "destructive" : b.dataset.toastVariant });
});

// Example forms go nowhere.
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (e.defaultPrevented) return;
  if (f instanceof HTMLFormElement && f.method !== "dialog" && f.closest("body.example, body.mockup")) {
    e.preventDefault();
    const d = e.submitter && e.submitter.value ? `: ${e.submitter.value}` : "";
    toast(`(Example) the form would post to ${f.getAttribute("action") || "this page"}${d}.`);
  }
});
