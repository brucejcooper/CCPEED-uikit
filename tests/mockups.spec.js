// The mockups of the agents' page, each in light and dark, desktop
// (1440x900) and iPhone (390x844). With CCPEED_MOCKUP_SHOTS set, also
// writes examples/aae/screenshots/<page>-<device>-<scheme>.png for review.
const path = require("path");
const { test, expect } = require("@playwright/test");
const { open, violations } = require("./helpers");

const pages = ["tasks", "task", "approval", "finished", "board", "signin", "scheduler-down"];
const shots = process.env.CCPEED_MOCKUP_SHOTS;

for (const p of pages) {
  for (const scheme of ["light", "dark"]) {
    test(`mockup ${p} (${scheme})`, async ({ page }, info) => {
      test.skip(!info.project.name.startsWith("chromium") && !!shots, "review shots come from Chromium");
      await page.emulateMedia({ colorScheme: scheme });
      const problems = await open(page, `examples/aae/${p}.html`);
      expect(await violations(page)).toEqual([]);
      expect(problems).toEqual([]);
      // No sideways scrolling at any width (E02-REQ-27, REQ-33).
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      if (shots) {
        const device = info.project.name.endsWith("iphone") ? "iphone" : "desktop";
        await page.screenshot({ path: path.join(__dirname, "..", "examples", "aae", "screenshots", `${p}-${device}-${scheme}.png`), animations: "disabled", caret: "hide" });
      }
    });
  }
}
