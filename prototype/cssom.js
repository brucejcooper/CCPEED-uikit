// Which ways of setting styles survive `style-src 'self'`?
const out = { violations: [] };
document.addEventListener("securitypolicyviolation", (e) => {
  out.violations.push({ directive: e.violatedDirective || e.effectiveDirective, sample: e.sample || "", blocked: e.blockedURI });
});
const red = "rgb(255, 0, 0)";
const colour = (el) => getComputedStyle(el).color;
const $ = (id) => document.getElementById(id);

function attempt(name, fn, el) {
  try { fn(); } catch (e) { out[name] = "threw " + e.name; return; }
  out[name] = colour(el) === red ? "applied" : "blocked";
}

out.styleElement = colour($("inline-style-target")) === red ? "applied" : "blocked";
out.styleAttribute = colour($("attr-target")) === red ? "applied" : "blocked";
attempt("setAttributeStyle", () => $("setattr-target").setAttribute("style", "color: " + red), $("setattr-target"));
attempt("styleSetProperty", () => $("prop-target").style.setProperty("color", red), $("prop-target"));
attempt("cssText", () => { $("csstext-target").style.cssText = "color: " + red; }, $("csstext-target"));
attempt("adoptedStyleSheets", () => {
  const s = new CSSStyleSheet();
  s.replaceSync("#adopted-target { color: " + red + " }");
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
}, $("adopted-target"));
attempt("insertRule", () => {
  const s = new CSSStyleSheet();
  s.insertRule("#insertrule-target { color: " + red + " }");
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
}, $("insertrule-target"));

// Shadow DOM: an adopted sheet, and an inline <style> in the shadow root.
const root = $("host").attachShadow({ mode: "open" });
root.innerHTML = '<p id="a">adopted in shadow</p><style>#b { color: ' + red + ' }</style><p id="b">style in shadow</p>';
const sh = new CSSStyleSheet();
sh.replaceSync("#a { color: " + red + " }");
root.adoptedStyleSheets = [sh];
out.shadowAdopted = colour(root.getElementById("a")) === red ? "applied" : "blocked";
out.shadowStyleElement = colour(root.getElementById("b")) === red ? "applied" : "blocked";

// Let violation events arrive, then publish.
setTimeout(() => { window.__cssom = out; $("result").textContent = JSON.stringify(out); }, 300);
