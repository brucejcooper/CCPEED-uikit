// The docs site: a theme switch (applied to the page and every example
// frame) and frames sized to their content. Same origin, so both are plain
// DOM and CSSOM writes.
const key = "ccpeed-theme";
const root = document.documentElement;

function apply(theme) {
  const set = (el) => { if (theme === "system") delete el.dataset.theme; else el.dataset.theme = theme; };
  set(root);
  for (const f of document.querySelectorAll("iframe.preview")) {
    try { if (f.contentDocument) set(f.contentDocument.documentElement); } catch { /* not loaded */ }
  }
}

const saved = localStorage.getItem(key) || "system";
for (const r of document.querySelectorAll(".theme-switch input")) {
  r.checked = r.value === saved;
  r.addEventListener("change", () => { localStorage.setItem(key, r.value); apply(r.value); });
}
apply(saved);

for (const f of document.querySelectorAll("iframe.preview")) {
  f.addEventListener("load", () => {
    apply(localStorage.getItem(key) || "system");
    try {
      const h = f.contentDocument.documentElement.scrollHeight;
      if (h > 0 && !f.matches(".h-xl")) f.style.setProperty("height", Math.min(h + 2, 900) + "px");
    } catch { /* keep the class height */ }
  });
}
