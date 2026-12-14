// Toasts (after Sonner): the stack, closing, timers, actions, motion.
const { test, expect } = require("@playwright/test");
const { open, isPhone } = require("./helpers");

const press = (info, loc) => (isPhone(info) ? loc.tap() : loc.click());
const toasts = (page) => page.locator("ccp-toaster .toast:not([data-removed])");

async function start(page) {
  await open(page, "examples/toast/toast.html");
  await page.clock.install({ time: new Date("2026-12-14T02:00:00Z") });
  await page.evaluate(() => document.querySelector("ccp-toaster").dismiss()); // the server-rendered one
  await expect(toasts(page)).toHaveCount(0);
}

test("toast: newest in front; at most three shown, the rest wait", async ({ page }, info) => {
  await start(page);
  for (const id of ["#toast-success", "#toast-warning", "#toast-error", "#toast-info"]) await press(info, page.locator(id));
  await expect(toasts(page)).toHaveCount(4);
  await expect(toasts(page).nth(0)).toHaveAttribute("data-variant", "info");
  await expect(toasts(page).nth(0)).toHaveAttribute("data-front", "");
  await expect(toasts(page).nth(3)).toHaveAttribute("data-variant", "success");
  await expect(toasts(page).nth(3)).toHaveAttribute("data-hidden", "");
  await expect(toasts(page).nth(3)).toBeHidden();
  // The front one's close button: the waiting one is shown.
  await press(info, toasts(page).nth(0).getByRole("button", { name: "Close notification" }));
  await expect(toasts(page)).toHaveCount(3);
  await expect(toasts(page).nth(2)).not.toHaveAttribute("data-hidden", "");
  await expect(toasts(page).nth(2)).toBeVisible();
  // An error is announced assertively.
  await expect(page.locator('ccp-toaster [role="alert"]')).toHaveText(/scheduler did not answer/);
});

test("toast: Alt+T goes to the newest; Escape closes it; focus is never taken", async ({ page }, info) => {
  test.skip(isPhone(info), "keyboard");
  await start(page);
  await page.locator("#toast-success").click();
  await page.locator("#toast-warning").click();
  await expect(page.locator("#toast-warning")).toBeFocused();
  await page.keyboard.press("Alt+t");
  await expect(toasts(page).nth(0)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page).nth(0)).toHaveAttribute("data-variant", "success");
  await expect(toasts(page).nth(0)).toBeFocused();
});

test("toast: timed ones pause on hover and while the page is hidden; persistent ones stay", async ({ page }, info) => {
  await start(page);
  await press(info, page.locator("#toast-persist"));
  await press(info, page.locator("#show-toast"));
  if (!isPhone(info)) {
    await toasts(page).nth(0).hover();
    await expect(page.locator("ccp-toaster")).toHaveAttribute("data-expanded", "");
    await page.clock.runFor(15000);
    await expect(toasts(page)).toHaveCount(2);
    await page.mouse.move(5, 5);
    await expect(page.locator("ccp-toaster")).not.toHaveAttribute("data-expanded", "");
  }
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(15000);
  await expect(toasts(page)).toHaveCount(2);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(15000);
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page).nth(0)).toContainText("Approval needed");
  await page.clock.runFor(60000);
  await expect(toasts(page)).toHaveCount(1);
});

test("toast: the action runs its callback and closes the toast; cancel closes it", async ({ page }, info) => {
  await start(page);
  await press(info, page.locator("#toast-action"));
  await press(info, toasts(page).nth(0).getByRole("button", { name: "Undo" }));
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page).nth(0)).toContainText("Undone.");
  await press(info, page.locator("#toast-action"));
  await press(info, toasts(page).nth(0).getByRole("button", { name: "Keep" }));
  await expect(toasts(page).filter({ hasText: "Task queued" })).toHaveCount(0);
});

test("toast: a promise shows loading, then the result", async ({ page }, info) => {
  await start(page);
  await press(info, page.locator("#toast-promise"));
  await expect(toasts(page).nth(0)).toHaveAttribute("data-variant", "loading");
  await expect(toasts(page).nth(0).locator(".spinner")).toBeVisible();
  await page.clock.runFor(1600);
  await expect(toasts(page).nth(0)).toHaveAttribute("data-variant", "success");
  await expect(toasts(page).nth(0)).toContainText("Deployed to homelab");
  await press(info, page.locator("#toast-promise-fail"));
  await page.clock.runFor(1600);
  await expect(toasts(page).nth(0)).toHaveAttribute("data-variant", "error");
  await expect(toasts(page).nth(0)).toContainText("Not deployed: the runner is offline");
});

test("toast: a sideways swipe closes it", async ({ page }) => {
  await start(page);
  await page.locator("#toast-persist").dispatchEvent("click");
  const t = toasts(page).nth(0);
  await expect(t).toBeVisible();
  await t.evaluate((li) => {
    const b = li.getBoundingClientRect();
    const at = (type, x) => li.querySelector(".toast-title").dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "touch", clientX: x, clientY: b.top + 10 }));
    at("pointerdown", b.left + 20);
    at("pointermove", b.left + 60);
    at("pointermove", b.left + 140);
    at("pointerup", b.left + 140);
  });
  await expect(toasts(page)).toHaveCount(0);
});

test("toast: no motion under prefers-reduced-motion", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await press(info, page.locator("#toast-persist"));
  const t = toasts(page).nth(0);
  expect(await t.evaluate((li) => getComputedStyle(li).transitionDuration.split(",").every((d) => (d.trim().endsWith("ms") ? parseFloat(d) / 1000 : parseFloat(d)) < 0.001))).toBe(true);
  await press(info, t.getByRole("button", { name: "Close notification" }));
  expect(await page.locator("ccp-toaster .toast").count()).toBe(0); // removed at once, no exit transition
});

test("toast: on a phone, bottom-centre above the safe area; on a desktop, bottom-right", async ({ page }, info) => {
  await start(page);
  await press(info, page.locator("#show-toast"));
  const b = await toasts(page).nth(0).boundingBox();
  const vw = page.viewportSize().width;
  if (isPhone(info)) expect(Math.abs(b.x + b.width / 2 - vw / 2)).toBeLessThan(2);
  else expect(vw - (b.x + b.width)).toBeLessThan(40);
});
