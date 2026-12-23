// <ccp-fan>: where it opens (the current choice over its button, whole on the
// screen wherever the button is) and what choosing does.
const { test, expect } = require("@playwright/test");
const { open, isPhone } = require("./helpers");

const tapOrClick = (info, loc) => (isPhone(info) ? loc.tap() : loc.click());
const page_ = "examples/fan/fan.html";

// The fan's box, its button's and its current choice's, once it has settled.
async function opened(page, info, id) {
  const button = page.locator(`[popovertarget="${id}"]`);
  await tapOrClick(info, button);
  const fan = page.locator(`#${id}`);
  await expect(fan).toBeVisible();
  await page.evaluate((id) => Promise.all(document.getElementById(id).getAnimations({ subtree: true }).map((a) => a.finished)), id);
  return { fan, button, box: await fan.boundingBox(), at: await button.boundingBox(), current: await fan.locator("[aria-current]").boundingBox() };
}

const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2];

function whole(box, view) {
  expect(box.x).toBeGreaterThanOrEqual(7.5);
  expect(box.y).toBeGreaterThanOrEqual(7.5);
  expect(box.x + box.width).toBeLessThanOrEqual(view.width - 7.5);
  expect(box.y + box.height).toBeLessThanOrEqual(view.height - 7.5);
}

test("fan: the current choice over its button, in a scrolled column, focused", async ({ page }, info) => {
  await open(page, page_);
  await page.locator("#col").evaluate((c) => (c.scrollTop = 120));
  const id = "row-6";
  await page.locator(`#open-${id}`).evaluate((b) => b.scrollIntoView({ block: "center" }));
  const { fan, current, at } = await opened(page, info, id);
  const [cx, cy] = middle(current), [ax, ay] = middle(at);
  expect(Math.abs(cy - ay)).toBeLessThan(2);
  // Across, too, unless the screen's edge moved it.
  if ((await fan.boundingBox()).x > 9) expect(Math.abs(cx - ax)).toBeLessThan(2);
  await expect(fan.locator("[aria-current]")).toBeFocused();
  // In order, the others spread out from it: the one before above, after below.
  const ys = await fan.locator("button").evaluateAll((l) => l.map((b) => b.getBoundingClientRect().y));
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  if (isPhone(info)) expect(current.height).toBeGreaterThanOrEqual(44);
});

// A board's column: long, scrolled far, the page still. The button's place
// before the scroll is far past the bottom of the screen, which is where an
// engine that clamps before it takes the scroll off goes wrong.
test("fan: over its button in a long column scrolled far", async ({ page }, info) => {
  await open(page, page_);
  await page.locator("#col").evaluate((c) => {
    const room = () => { const d = document.createElement("div"); d.style.setProperty("height", "1500px"); return d; };
    c.prepend(room());
    c.append(room());
  });
  await page.locator("#open-row-6").evaluate((b) => b.scrollIntoView({ block: "center" }));
  expect(await page.locator("#col").evaluate((c) => c.scrollTop)).toBeGreaterThan(1000);
  const { box, current, at } = await opened(page, info, "row-6");
  whole(box, page.viewportSize());
  expect(Math.abs(middle(current)[1] - middle(at)[1])).toBeLessThan(2);
});

// The board's tag stack: the button's parent is moved by CSS, which Firefox's
// anchoring does not see.
test("fan: over its button where a parent is moved by CSS", async ({ page }, info) => {
  await open(page, page_);
  await page.locator("#open-row-2").evaluate((b) => {
    b.scrollIntoView({ block: "center" });
    b.parentElement.style.setProperty("translate", "12px 16px");
  });
  const { current, at } = await opened(page, info, "row-2");
  const [cx, cy] = middle(current), [ax, ay] = middle(at);
  expect(Math.abs(cy - ay)).toBeLessThan(2);
  if (!isPhone(info)) expect(Math.abs(cx - ax)).toBeLessThan(2);
});

test("fan: over its button on a page that is scrolled", async ({ page }, info) => {
  await open(page, page_);
  await page.evaluate(() => { document.body.style.setProperty("padding-block", "1200px"); });
  for (const block of ["center", "start", "end"]) {
    await page.locator("#open-row-2").evaluate((b, block) => b.scrollIntoView({ block }), block);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);
    const { box, current, at } = await opened(page, info, "row-2");
    whole(box, page.viewportSize());
    // Over its button, unless the top or bottom of the screen moved it.
    if (block === "center") expect(Math.abs(middle(current)[1] - middle(at)[1])).toBeLessThan(2);
    await page.keyboard.press("Escape");
    await expect(page.locator("#row-2")).toBeHidden();
  }
});

// Where each frame draws the fan while `during` runs (once a frame, given its
// number, for `frames` frames). An IntersectionObserver says it after the
// frame's layout and every correction made in it; a rect read at any other time
// may be from before a scroll has moved the fan, or be put right after it was seen.
function drawn(page, id, during, arg, frames = 30) {
  return page.evaluate(([id, during, arg, frames]) => new Promise((done) => {
    const fan = document.getElementById(id), act = new Function("frame", "arg", during), rects = [];
    let n = 0;
    const frame = () => {
      act(n, arg);
      const io = new IntersectionObserver(([e]) => {
        io.disconnect();
        const { x, y, width, height } = e.boundingClientRect;
        if (width) rects.push({ x, y, width, height });
      });
      io.observe(fan);
      if (++n < frames) requestAnimationFrame(frame); else setTimeout(() => done(rects), 100);
    };
    requestAnimationFrame(frame);
  }), [id, during, arg, frames]);
}

for (const [how, by] of [["at once", 2000], ["a little each frame", 40]]) {
  test(`fan: every frame draws it whole when the page scrolls under it, ${how}`, async ({ page }, info) => {
    await open(page, page_);
    await page.evaluate(() => { document.body.style.setProperty("padding-block", "1200px"); });
    await page.locator("#open-row-2").evaluate((b) => b.scrollIntoView({ block: "center" }));
    const { button } = await opened(page, info, "row-2");
    const rects = await drawn(page, "row-2", "if (arg === 2000 ? frame === 3 : frame > 2 && frame < 25) scrollBy(0, arg);", by);
    expect((await button.boundingBox()).y).toBeLessThan(0); // its button has left the screen
    expect(rects.length).toBeGreaterThan(20);
    for (const r of rects) whole(r, page.viewportSize());
  });
}

test("fan: the first frame that draws it has it in its place", async ({ page }) => {
  await open(page, page_);
  await page.locator("#open-row-2").evaluate((b) => b.scrollIntoView({ block: "center" }));
  // Opened within a frame, which then draws it before its toggle event comes.
  const rects = await drawn(page, "row-2", 'if (frame === 3) document.getElementById("open-row-2").click();', null);
  expect(rects.length).toBeGreaterThan(20);
  for (const r of rects) expect(Math.abs(r.y - rects.at(-1).y)).toBeLessThan(1);
});

for (const corner of ["a", "b", "c", "d"]) {
  test(`fan: whole on the screen from corner ${corner}`, async ({ page }, info) => {
    await open(page, page_);
    const { box } = await opened(page, info, `fan-${corner}`);
    whole(box, page.viewportSize());
  });
}

test("fan: zoomed in, whole; too tall for the screen, it scrolls to the current one", async ({ page }, info) => {
  await open(page, page_);
  // Zoom leaves fewer CSS pixels: a narrow, short screen.
  await page.setViewportSize({ width: 240, height: 420 });
  whole((await opened(page, info, "fan-d")).box, page.viewportSize());
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 130 });
  const { fan, box, current } = await opened(page, info, "fan-c");
  whole(box, page.viewportSize());
  expect(await fan.evaluate((f) => f.scrollHeight > f.clientHeight)).toBe(true);
  expect(current.y).toBeGreaterThanOrEqual(box.y - 1);
  expect(current.y + current.height).toBeLessThanOrEqual(box.y + box.height + 1);
});

test("fan: another is chosen and it closes; the current one, Escape and a click away change nothing", async ({ page }, info) => {
  await open(page, page_);
  const button = page.locator("#open-a"), fan = page.locator("#fan-a"), said = page.locator("#chosen");
  await opened(page, info, "fan-a");
  await tapOrClick(info, fan.getByRole("button", { name: "Normal" }));
  await expect(fan).toBeHidden();
  await expect(said).toHaveText("Nothing chosen yet.");
  await opened(page, info, "fan-a");
  await page.keyboard.press("Escape");
  await expect(fan).toBeHidden();
  await opened(page, info, "fan-a");
  const v = page.viewportSize();
  await (isPhone(info) ? page.touchscreen.tap(v.width / 2, v.height / 2) : page.mouse.click(v.width / 2, v.height / 2));
  await expect(fan).toBeHidden();
  await expect(said).toHaveText("Nothing chosen yet.");
  await opened(page, info, "fan-a");
  await tapOrClick(info, fan.getByRole("button", { name: "High" }));
  await expect(fan).toBeHidden();
  await expect(said).toHaveText("Chosen: High.");
  await expect(button).toHaveText("High");
});

test("fan: by keyboard", async ({ page }, info) => {
  test.skip(isPhone(info), "a keyboard");
  await open(page, page_);
  const button = page.locator("#open-a"), fan = page.locator("#fan-a");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(fan.getByRole("button", { name: "Normal" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(fan.getByRole("button", { name: "High" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(fan).toBeHidden();
  await expect(button).toBeFocused();
  await expect(page.locator("#chosen")).toHaveText("Chosen: High.");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(fan).toBeHidden();
  await expect(button).toBeFocused();
});

test("fan: with less motion asked for, nothing moves", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, page_);
  await tapOrClick(info, page.locator("#open-a"));
  await expect(page.locator("#fan-a")).toBeVisible();
  expect(await page.locator("#fan-a").evaluate((f) => f.getAnimations({ subtree: true }).filter((a) => a.effect.getTiming().duration > 1).length)).toBe(0);
});
