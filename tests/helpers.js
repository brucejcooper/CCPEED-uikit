const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const NOW = new Date("2026-12-14T02:00:00Z"); // every example's times are relative to this

/** Every example page, relative to the repository (not the mockups' index). */
function examples() {
  const out = [];
  for (const dir of fs.readdirSync(path.join(root, "examples"), { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(root, "examples", dir.name))) {
      if (f.endsWith(".html") && !(dir.name === "aae" && f === "index.html")) out.push(`examples/${dir.name}/${f}`);
    }
  }
  return out.sort();
}

/**
 * Wait for document.fonts.ready, which Firefox sometimes leaves pending on a
 * page that has finished loading (about 1 in 70 here): it looks again only
 * when a frame has style or layout to redo. So give it one each frame until
 * it answers, by a property nothing reads. Waiting on fonts.status instead
 * is not enough: a screenshot waits on the same promise, and hangs.
 */
async function fontsReady(page) {
  await page.evaluate(() => new Promise((done) => {
    const root = document.documentElement;
    let ready = false, frame = 0;
    document.fonts.ready.then(() => { ready = true; });
    const look = () => {
      if (!ready) {
        root.style.setProperty("--fonts-wait", String(++frame));
        requestAnimationFrame(look);
        return;
      }
      root.style.removeProperty("--fonts-wait");
      if (!root.style.length) root.removeAttribute("style");
      done();
    };
    requestAnimationFrame(look);
  }));
}

/**
 * Freeze the time a page reads, not its frames: Playwright's clock also puts a
 * timer in place of requestAnimationFrame, which on a busy machine comes in
 * another frame than the one it is meant for, or in none. The page gets its own back.
 * On the context, as the clock is: Firefox runs a page's own scripts after all of the context's.
 */
async function freezeClock(page) {
  const own = "__frames", context = page.context();
  await context.addInitScript((own) => { window[own] = [window.requestAnimationFrame, window.cancelAnimationFrame]; }, own);
  await page.clock.setFixedTime(NOW);
  await context.addInitScript((own) => { [window.requestAnimationFrame, window.cancelAnimationFrame] = window[own]; delete window[own]; }, own);
}

/** Open a page with the clock frozen; collect CSP violations and errors. */
async function open(page, url) {
  const problems = [];
  page.on("console", (m) => { if (m.type() === "error" || /Content.Security.Policy/i.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await freezeClock(page);
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.effectiveDirective}: ${e.blockedURI} ${e.sample}`));
  });
  await page.goto("/" + url);
  await fontsReady(page);
  await page.waitForTimeout(150);
  return problems;
}

async function violations(page) { return page.evaluate(() => window.__csp || []); }

const axeSource = process.env.AXE_CORE_JS ? fs.readFileSync(process.env.AXE_CORE_JS, "utf8") : null;

/** Run axe-core (WCAG 2.1 A and AA) and return its violations, summarised. */
async function axe(page) {
  if (!axeSource) return null;
  await page.evaluate(axeSource); // runs through the devtools protocol, not subject to the page's CSP
  const r = await page.evaluate(() => window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] }));
  return r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`);
}

const isPhone = (info) => info.project.name.endsWith("iphone");
const engine = (info) => info.project.name.split("-")[0];

module.exports = { examples, open, violations, axe, isPhone, engine, NOW };
