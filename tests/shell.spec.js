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
    // The inspector (wide enough for it) stays in place too.
    const aside = page.locator(".app-aside");
    if (await aside.count() && (await aside.evaluate((a) => getComputedStyle(a).position)) === "sticky") {
      const a = await box(aside);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await box(aside)).toEqual(a);
      expect(a.y).toBeCloseTo(before.header.height, 0);
    }
  });
}
