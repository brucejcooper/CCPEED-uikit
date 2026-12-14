// The prototype's suite: every question, in every engine, desktop and phone.
const { defineConfig } = require("@playwright/test");

const desktop = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 };

module.exports = defineConfig({
  testDir: "tests",
  workers: 1, // one server, one conversation
  fullyParallel: false,
  retries: 0,
  timeout: 30000,
  reporter: [["list"], ["json", { outputFile: "results/report.json" }]],
  use: { baseURL: "http://127.0.0.1:8411", trace: "off" },
  webServer: {
    command: `${process.env.PROTO_SERVER} -dir .`,
    url: "http://127.0.0.1:8411/index.html",
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium-desktop", use: { browserName: "chromium", ...desktop } },
    { name: "firefox-desktop", use: { browserName: "firefox", ...desktop } },
    { name: "webkit-desktop", use: { browserName: "webkit", ...desktop } },
    { name: "chromium-iphone", use: { browserName: "chromium", ...phone, isMobile: true } },
    { name: "firefox-iphone", use: { browserName: "firefox", ...phone } }, // Firefox has no isMobile
    { name: "webkit-iphone", use: { browserName: "webkit", ...phone, isMobile: true } },
  ],
});
