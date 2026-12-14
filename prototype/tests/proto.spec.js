const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

// Each finding is written to results/<project>.json, for the findings doc.
const found = {};
function note(info, key, value) {
  const p = info.project.name;
  found[p] = found[p] || {};
  found[p][key] = value;
  fs.mkdirSync("results", { recursive: true });
  const f = path.join("results", p + ".json");
  const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  fs.writeFileSync(f, JSON.stringify({ ...prev, ...found[p] }, null, 2));
}
const isPhone = (info) => info.project.name.endsWith("iphone");

let violations = [];
test.beforeEach(async ({ page, request }) => {
  violations = [];
  page.on("console", (m) => { if (/Content.Security.Policy|CSP/i.test(m.text())) violations.push(m.text()); });
  await request.post("/reset");
});

test("media features the page sees", async ({ page }, info) => {
  await page.goto("/index.html");
  const mf = await page.evaluate(() => ({
    pointerFine: matchMedia("(pointer: fine)").matches,
    pointerCoarse: matchMedia("(pointer: coarse)").matches,
    hover: matchMedia("(hover: hover)").matches,
    anyPointerCoarse: matchMedia("(any-pointer: coarse)").matches,
    width: innerWidth,
    invokerCommands: "command" in HTMLButtonElement.prototype,
    anchorPositioning: CSS.supports("anchor-name: --a"),
    positionArea: CSS.supports("position-area: block-end"),
    fieldSizing: CSS.supports("field-sizing: content"),
    startingStyle: typeof CSSStartingStyleRule !== "undefined",
    popoverHint: (() => { const d = document.createElement("div"); d.popover = "hint"; return d.popover === "hint"; })(),
    interestFor: "interestForElement" in HTMLButtonElement.prototype,
    closedby: "closedBy" in HTMLDialogElement.prototype,
    scope: typeof CSSScopeRule !== "undefined",
    containerStyleQueries: CSS.supports("selector(:has(a))"),
    lightDark: CSS.supports("color: light-dark(red, blue)"),
    userAgent: navigator.userAgent,
  }));
  note(info, "features", mf);
});

test("one nav element: a sidebar when wide, a drawer when narrow", async ({ page }, info) => {
  await page.goto("/index.html");
  const nav = page.locator("#nav");
  const btn = page.locator("#menu-btn");
  const wide = (await page.viewportSize()).width >= 1024;
  if (wide) {
    await expect(nav).toBeVisible();
    await expect(btn).toBeHidden();
    const box = await nav.boundingBox();
    expect(box.x).toBeLessThan(2);
    expect(box.width).toBeGreaterThan(200);
    expect(await nav.evaluate((n) => n.matches(":popover-open"))).toBe(false);
    // keyboard reaches its links in order
    await page.locator("#nav-first").focus();
    await expect(page.locator("#nav-first")).toBeFocused();
    // narrowing the window turns it into a drawer
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(nav).toBeHidden();
    await expect(btn).toBeVisible();
    note(info, "navSidebarWide", "pass");
    return;
  }
  await expect(nav).toBeHidden();
  await btn.click();
  await expect(nav).toBeVisible();
  expect(await nav.evaluate((n) => n.matches(":popover-open"))).toBe(true);
  await page.waitForTimeout(300);
  const box = await nav.boundingBox();
  expect(Math.round(box.x)).toBe(0);
  // Escape closes
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  // light dismiss: a tap outside closes
  await btn.click();
  await expect(nav).toBeVisible();
  await page.waitForTimeout(300);
  await page.mouse.click(370, 600);
  await expect(nav).toBeHidden();
  // following a link closes
  await btn.click();
  await page.waitForTimeout(300);
  await page.locator("#nav-first").click();
  await expect(nav).toBeHidden();
  // widening while open: it becomes the sidebar, not a stuck overlay
  await btn.click();
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => nav.evaluate((n) => n.matches(":popover-open")), { timeout: 2000 }).toBe(false);
  await expect(nav).toBeVisible();
  const wbox = await nav.boundingBox();
  expect(wbox.x).toBeLessThan(2);
  note(info, "navDrawerNarrow", "pass");
});

test("a menu anchored to its button (implicit anchor), and an explicit one", async ({ page }, info) => {
  await page.goto("/index.html");
  const btn = page.locator("#more-btn");
  await btn.click();
  const menu = page.locator("#more-menu");
  await expect(menu).toBeVisible();
  const b = await btn.boundingBox();
  const m = await menu.boundingBox();
  const implicit = Math.abs(m.y - (b.y + b.height + 4)) <= 3 && (Math.abs(m.x - b.x) <= 3 || Math.abs(m.x + m.width - (b.x + b.width)) <= 3);
  note(info, "implicitAnchor", implicit ? "pass" : `fail: button ${JSON.stringify(b)} menu ${JSON.stringify(m)}`);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.locator("#explicit-btn").click();
  const e = page.locator("#explicit-menu");
  await expect(e).toBeVisible();
  const eb = await page.locator("#explicit-btn").boundingBox();
  const em = await e.boundingBox();
  const explicit = Math.abs(em.y - (eb.y + eb.height + 4)) <= 3;
  note(info, "explicitAnchorViaCSSOM", explicit ? "pass" : `fail: button ${JSON.stringify(eb)} menu ${JSON.stringify(em)}`);
  expect(explicit).toBe(true);
  expect(implicit).toBe(true);
});

test("a dialog sheet with enter and exit transitions, opened by invoker commands", async ({ page }, info) => {
  await page.goto("/index.html");
  await page.locator("#more-btn").click();
  await page.locator("#open-sheet").click();
  const sheet = page.locator("#sheet");
  const enter = await sheet.evaluate(async (d) => {
    await new Promise((r) => setTimeout(r, 40));
    return { open: d.open, modal: d.matches(":modal"), opacity: Number(getComputedStyle(d).opacity) };
  });
  await page.waitForTimeout(400);
  const settled = Number(await sheet.evaluate((d) => getComputedStyle(d).opacity));
  expect(enter.open).toBe(true);
  expect(enter.modal).toBe(true);
  expect(settled).toBe(1);
  // focus moved into the dialog
  const focusInside = await sheet.evaluate((d) => d.contains(document.activeElement));
  await page.locator("#close-sheet").click();
  const exit = await sheet.evaluate(async (d) => {
    await new Promise((r) => setTimeout(r, 40));
    return { open: d.open, display: getComputedStyle(d).display, opacity: Number(getComputedStyle(d).opacity) };
  });
  await page.waitForTimeout(400);
  const after = await sheet.evaluate((d) => getComputedStyle(d).display);
  note(info, "sheet", {
    invokerOpened: enter.open, modal: enter.modal, focusInside,
    enterTransition: enter.opacity > 0 && enter.opacity < 1 ? "animating" : `opacity ${enter.opacity} at 40ms`,
    exitTransition: exit.display !== "none" && exit.opacity < 1 ? "animating" : `display ${exit.display}, opacity ${exit.opacity} at 40ms`,
    hiddenAfter: after === "none",
  });
  expect(after).toBe("none");
});

test("a toast via popover=manual, role=status, that hides itself", async ({ page }, info) => {
  await page.goto("/index.html?toastms=800");
  await page.locator("#more-btn").click();
  await page.locator("#show-toast").click();
  const toast = page.locator("#toast");
  await expect(toast).toBeVisible();
  await expect(toast).toHaveText("Saved.");
  await expect(toast).toHaveAttribute("role", "status");
  await expect(toast).toBeHidden({ timeout: 2000 });
  note(info, "toast", "pass");
});

test("what a strict style-src allows", async ({ page }, info) => {
  await page.goto("/cssom.html");
  await page.waitForFunction(() => window.__cssom);
  const r = await page.evaluate(() => window.__cssom);
  note(info, "cssom", r);
  expect(r.styleElement).toBe("blocked");
  expect(r.styleAttribute).toBe("blocked");
  expect(r.styleSetProperty).toBe("applied");
});

test("SSE: replay after a cut, a dead-but-open stream, and visibility", async ({ page, request }, info) => {
  await page.goto("/index.html?hb=1000");
  await expect(page.locator("html")).toHaveAttribute("data-stream", "open");
  await request.post("/agent?words=20&ms=10");
  await expect(page.locator("#log .msg").last()).toContainText("word20");
  await expect(page.locator("#log .msg").last()).not.toHaveAttribute("aria-busy", "true");

  // the server cuts every stream; events sent meanwhile arrive exactly once
  await request.post("/kill");
  await request.post("/send", { form: { text: "while cut", js: "1" } });
  await expect(page.locator("#log")).toContainText("while cut");

  // a stream that stays open but goes silent (iOS after resume): the watchdog reopens it
  const before = await page.evaluate(() => window.__proto.reconnects);
  await request.post("/stall?on=1");
  await page.waitForFunction((b) => window.__proto.reconnects > b, before, { timeout: 6000 });
  const reason = await page.evaluate(() => window.__proto.lastReason);
  await request.post("/stall?on=0");
  await request.post("/send", { form: { text: "after the stall", js: "1" } });
  await expect(page.locator("#log")).toContainText("after the stall");

  // hidden, then visible: the stream closes and reopens from the last id
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("html")).toHaveAttribute("data-stream", "paused");
  await request.post("/send", { form: { text: "while hidden", js: "1" } });
  await page.waitForTimeout(200);
  await expect(page.locator("#log")).not.toContainText("while hidden");
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("#log")).toContainText("while hidden");
  const p = await page.evaluate(() => ({ ...window.__proto, lastId: window.__proto.lastId() }));
  const texts = await page.locator("#log .msg").allTextContents();
  expect(texts.filter((t) => t.includes("while hidden")).length).toBe(1);
  expect(texts.filter((t) => t.includes("while cut")).length).toBe(1);
  note(info, "sse", { watchdogReason: reason, reconnects: p.reconnects, events: p.events, dupesDropped: p.dupes, lastId: p.lastId });
});

test("auto-scroll follows the stream until the reader scrolls up", async ({ page, request }, info) => {
  await page.goto("/index.html?hb=1000");
  await expect(page.locator("html")).toHaveAttribute("data-stream", "open");
  await request.post("/agent?words=240&ms=3");
  await expect(page.locator("#log .msg").last()).toContainText("word240", { timeout: 10000 });
  await page.waitForTimeout(100);
  const atBottom = await page.locator("#log").evaluate((l) => l.scrollHeight - l.scrollTop - l.clientHeight < 4);
  expect(atBottom).toBe(true);
  // the reader scrolls up; the next message does not move them
  await page.locator("#log").evaluate((l) => { l.scrollTop = 0; });
  await page.waitForTimeout(150);
  await request.post("/agent?words=60&ms=3");
  await expect(page.locator("#jump")).toBeVisible();
  const stayed = await page.locator("#log").evaluate((l) => l.scrollTop);
  expect(stayed).toBeLessThan(5);
  if (isPhone(info)) await page.locator("#jump").tap(); else await page.locator("#jump").click();
  await expect(page.locator("#log .msg").last()).toContainText("word60", { timeout: 10000 });
  await page.waitForTimeout(100);
  const back = await page.locator("#log").evaluate((l) => l.scrollHeight - l.scrollTop - l.clientHeight < 4);
  expect(back).toBe(true);
  note(info, "autoscroll", "pass");
});

test("the composer grows with its text; Enter sends with a keyboard, not on touch", async ({ page }, info) => {
  await page.goto("/index.html?hb=1000");
  await expect(page.locator("html")).toHaveAttribute("data-stream", "open");
  const input = page.locator("#input");
  const h0 = (await input.boundingBox()).height;
  await input.fill("one\ntwo\nthree\nfour\nfive");
  const h1 = (await input.boundingBox()).height;
  await input.fill("");
  await input.focus();
  await page.keyboard.type("hello");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const value = await input.inputValue();
  const sent = (await page.locator("#log").textContent()).includes("hello");
  note(info, "composer", { grows: h1 > h0 * 2 ? `yes (${Math.round(h0)} → ${Math.round(h1)} px)` : `no (${h0} → ${h1})`, enter: sent ? "sent" : value.includes("\n") ? "newline" : "nothing" });
  expect(h1).toBeGreaterThan(h0 * 2);
  if (isPhone(info) && info.project.name !== "firefox-iphone") expect(sent).toBe(false);
  if (!isPhone(info)) expect(sent).toBe(true);
});
