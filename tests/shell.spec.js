// The shell with a long nav and long content: on a wide screen the sidebar
// stays in place at the viewport's height and scrolls only its own list,
// the header stays at the top of the main column, and the document (main)
// scrolls under it; the inspector column behaves like the sidebar. On a
// phone the nav is the drawer and the header still stays at the top.
const { test, expect } = require("@playwright/test");
const { open, isPhone } = require("./helpers");

async function lengthen(page) {
  await page.evaluate(() => {
    const ul = document.querySelector(".app-nav section ul");
    for (let i = 0; i < 60; i++) ul.insertAdjacentHTML("beforeend", `<li><a href="#n${i}"><span>Board ${i}</span></a></li>`);
    const main = document.querySelector(".app-main");
    for (let i = 0; i < 80; i++) main.insertAdjacentHTML("beforeend", `<p>Paragraph ${i} of a long page.</p>`);
  });
}
// Whole pixels: engines differ by fractions at the bottom of the page.
const box = async (loc) => Object.fromEntries(Object.entries(await loc.boundingBox()).map(([k, v]) => [k, Math.round(v) + 0]));

for (const url of ["examples/shell/app.html", "examples/shell/inspector.html"]) {
  test(`shell: scrolling main leaves the sidebar and header in place (${url})`, async ({ page }, info) => {
    await open(page, url);
    await lengthen(page);
    const header = page.locator(".app-header");
    const nav = page.locator(".app-nav");
    if (isPhone(info)) {
      await expect(nav).toBeHidden();
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect.poll(async () => (await box(header)).y).toBe(0);
      return;
    }
    // With a detail pane (wide enough for it) the shell is locked to the screen:
    // main, the pane and the sidebar scroll apart, the window never does, and
    // the pane runs to the bottom edge.
    const aside = page.locator(".app-aside");
    if (await aside.count() && page.viewportSize().width >= 1280) {
      // (An example may have something above the shell: measure from the shell's top.)
      const shell = await box(page.locator(".app"));
      const a = await box(aside);
      expect(shell.height).toBe(page.viewportSize().height);
      expect(a.y + a.height).toBe(shell.y + shell.height);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(shell.y);
      const main = page.locator(".app-main");
      const top = await main.evaluate((m) => { m.scrollTop = m.scrollHeight; return m.scrollTop; });
      expect(top).toBeGreaterThan(500);
      expect(await box(aside)).toEqual(a);
      expect((await box(header)).y).toBe(shell.y);
      // main's scrollbar is its own right edge, beside the pane, not the window's.
      const m = await main.evaluate((e) => e.getBoundingClientRect().right);
      expect(m).toBeCloseTo(a.x, 0);
      // The sidebar scrolls its own list, and nothing else moves.
      const n = await box(nav);
      expect(await nav.evaluate((e) => { e.scrollTop = e.scrollHeight; return e.scrollTop; })).toBeGreaterThan(0);
      expect(await box(nav)).toEqual(n);
      // The pane scrolls on its own too.
      await aside.evaluate((e) => e.insertAdjacentHTML("beforeend", "<p>Tall</p>".repeat(120)));
      expect(await aside.evaluate((e) => { e.scrollTop = 500; return e.scrollTop; })).toBeGreaterThan(0);
      expect(await box(aside)).toEqual(a);
      // What is placed absolutely far down in a pane is the pane's: the window
      // still has nothing to scroll (.sr-only was laid out against the page).
      for (const pane of [main, aside]) await pane.evaluate((e) => e.insertAdjacentHTML("beforeend", '<p>Tall</p>'.repeat(120) + '<span class="sr-only">Hidden words</span>'));
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(shell.y);
      return;
    }
    // Past whatever the page puts above the shell, then compare at the bottom.
    await page.evaluate(() => window.scrollTo(0, 200));
    const before = { header: await box(header), nav: await box(nav) };
    expect(before.header.y).toBe(0);
    expect(before.nav.height).toBeCloseTo(page.viewportSize().height, 0);
    // The document scrolls (main), to the bottom.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    await expect.poll(async () => JSON.stringify({ header: await box(header), nav: await box(nav) })).toBe(JSON.stringify(before));
    // The sidebar still scrolls its own list.
    const scrolled = await nav.evaluate((n) => { n.scrollTop = n.scrollHeight; return n.scrollTop; });
    expect(scrolled).toBeGreaterThan(0);
    expect(await box(nav)).toEqual(before.nav);
  });
}

// A stream beside a detail pane scrolls in main (not the window), and still
// opens pinned to the latest message.
test("shell: a <ccp-stream> in a locked shell opens pinned to the bottom", async ({ page }, info) => {
  test.skip(isPhone(info), "the pane is beside main from 80rem");
  await page.setViewportSize({ width: 1440, height: 500 });
  await open(page, "examples/aae/task.html");
  const main = page.locator(".app-main");
  await expect.poll(() => main.evaluate((m) => m.scrollHeight - m.clientHeight - m.scrollTop)).toBeLessThan(4);
  expect(await main.evaluate((m) => m.scrollTop)).toBeGreaterThan(0);
});
