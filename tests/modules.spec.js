// The modules have no side effects of their own, and every element cleans
// up after itself:
//   - a page that imports every module but uses none of their elements gets
//     no listeners, observers, timers, DOM changes, globals or console output;
//   - on every example, moving each custom element keeps what it holds
//     (no duplicates), and removing them all leaves nothing of theirs live
//     (dialog.js's opt-in listeners are installed once, by design).
const { test, expect } = require("@playwright/test");
const { examples, open } = require("./helpers");
const instrument = require("./instrument");

test("importing every module into a page that uses none: no side effects", async ({ page }) => {
  const errors = [];
  page.on("console", (m) => errors.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(instrument);
  await page.goto("/tests/fixtures/blank.html");
  // Let every module evaluate and anything deferred run.
  await page.waitForFunction(() => customElements.get("ccp-shell") && customElements.get("ccp-toaster"));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100)))));
  const r = await page.evaluate(async () => {
    const src = await (await fetch(location.href)).text();
    const parsed = new DOMParser().parseFromString(src, "text/html");
    return {
      log: window.__ccpProbe.log(),
      output: window.__ccpProbe.output(),
      globals: window.__ccpProbe.globals(),
      same: parsed.documentElement.outerHTML === document.documentElement.outerHTML,
      html: document.documentElement.outerHTML,
    };
  });
  expect(r.log, "listeners, observers or timers added by the modules").toEqual([]);
  expect(r.output, "console output").toEqual([]);
  expect(errors, "console messages and errors").toEqual([]);
  expect(r.globals, "window properties").toEqual([]);
  expect(r.same, `the DOM changed:\n${r.html}`).toBe(true);
});

for (const url of examples()) {
  test(`teardown: ${url}`, async ({ page }) => {
    await page.addInitScript(instrument);
    await open(page, url); // its CSP and console are checked in examples.spec.js
    const probe = () => page.evaluate(() => window.__ccpProbe.live("dialog.js"));
    const live = await probe();
    // The probe sees them: the agents' task page listens for its shortcuts.
    if (url.endsWith("aae/task.html")) expect(live).toEqual(expect.arrayContaining(["shortcuts.js: document keydown", "stream.js: window online", "composer.js: VisualViewport resize"]));
    // Move every custom element (out of the page and back to where it was).
    const moved = await page.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const html = () => [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("ccp-")).map((e) => e.localName).join(" ");
      const before = html();
      const els = [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("ccp-"));
      for (const el of els) {
        const parent = el.parentNode, next = el.nextSibling;
        el.remove();
        parent.insertBefore(el, next);
      }
      await frame();
      return { before, after: html(), count: els.length, jump: document.querySelectorAll(".jump-latest").length };
    });
    expect(moved.after, "the same custom elements after moving them").toBe(moved.before);
    if (moved.jump) expect(moved.jump, "one Jump to latest per stream").toBe(await page.locator("ccp-stream").count());
    expect(await probe(), "what is live after moving every element").toEqual(live);
    // Remove everything: nothing of theirs stays live.
    await page.evaluate(async () => {
      document.body.replaceChildren();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    expect(await probe(), "live after every element was removed").toEqual([]);
  });
}

// The kit as a Go server serves it: at its version's path, through
// uikit.ImportMap, whose integrity covers the modules a module imports.
test("import map: the modules load under its hash, with integrity", async ({ page }) => {
  const csp = [];
  page.on("console", (m) => { if (/Content.Security.Policy/i.test(m.text())) csp.push(m.text()); });
  const res = await page.goto("/test/importmap");
  expect(res.headers()["content-security-policy"]).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/]+=*'/);
  // contextmenu.js by its script tag; menu.js and roving.js by relative import.
  await page.waitForFunction(() => customElements.get("ccp-context-menu") && customElements.get("ccp-menu"));
  const base = await page.locator("p").textContent();
  const js = await page.request.get(base.replace("Served at ", "") + "js/roving.js");
  expect(js.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
  expect(csp).toEqual([]);
});

test("import map: a wrong integrity stops the module graph", async ({ page }) => {
  await page.goto("/test/importmap?tamper");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => [!!customElements.get("ccp-context-menu"), !!customElements.get("ccp-menu")])).toEqual([false, false]);
});
