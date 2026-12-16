// The kit's suite. Projects: each engine at a desktop size with a mouse and
// at an iPhone size by touch. Chromium and Firefox block a release; WebKit
// runs as its own check (see flake.nix) and is advisory.
const { defineConfig } = require("@playwright/test");

const desktop = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 };
// Without these, Chromium at a phone's scale sets text one of two ways at random,
// and a screenshot fails or passes by chance.
const steady = { launchOptions: { args: ["--font-render-hinting=none", "--disable-font-subpixel-positioning"] } };
const common = { timezoneId: "Australia/Perth", locale: "en-AU" };

module.exports = defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.js/,
  outputDir: "../test-results",
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  workers: Number(process.env.CCPEED_WORKERS || 2),
  fullyParallel: true,
  retries: 1, // a browser hangs now and then; a real failure fails twice
  timeout: 60000,
  reporter: [["list"]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide" } },
  use: { baseURL: "http://127.0.0.1:8413", ...common },
  webServer: {
    command: "ccpeed-serve -dir ..",
    url: "http://127.0.0.1:8413/examples/button/variants.html",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "chromium-desktop", use: { browserName: "chromium", ...desktop } },
    { name: "chromium-iphone", use: { browserName: "chromium", ...phone, isMobile: true, ...steady } },
    { name: "firefox-desktop", use: { browserName: "firefox", ...desktop } },
    { name: "firefox-iphone", use: { browserName: "firefox", ...phone } },
    { name: "webkit-desktop", use: { browserName: "webkit", ...desktop } },
    { name: "webkit-iphone", use: { browserName: "webkit", ...phone, isMobile: true } },
  ],
});
