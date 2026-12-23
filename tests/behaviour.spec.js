// What each interactive piece does, in every engine, by mouse and by touch.
const { test, expect } = require("@playwright/test");
const { open, isPhone, engine, NOW } = require("./helpers");

const tapOrClick = (info, loc) => (isPhone(info) ? loc.tap() : loc.click());

// helpers.js: it rests on the order Playwright runs a page's first scripts in,
// which it doesn't promise. Without real frames, tests of a frame fail by chance.
test("the suite opens a page with its time frozen and its frames real", async ({ page }) => {
  await open(page, "examples/button/variants.html");
  expect(await page.evaluate(() => [requestAnimationFrame, cancelAnimationFrame].map((f) => /\[native code\]/.test(f)))).toEqual([true, true]);
  expect(await page.evaluate(() => Date.now())).toBe(NOW.getTime());
});

test("shell: one nav, the sidebar when wide and a drawer when narrow", async ({ page }, info) => {
  await open(page, "examples/shell/app.html");
  const nav = page.locator("#app-nav");
  const menu = page.locator("#menu-btn");
  if (!isPhone(info)) {
    await expect(nav).toBeVisible();
    await expect(menu).toBeHidden();
    expect((await nav.boundingBox()).x).toBeLessThan(1);
    return;
  }
  await expect(nav).toBeHidden();
  await tapOrClick(info, menu);
  await expect(nav).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await tapOrClick(info, menu);
  await expect(nav).toBeVisible();
  await page.waitForTimeout(300);
  await nav.locator("a").first().tap();
  await expect(nav).toBeHidden();
});

test("dialog: invoker commands open it, it animates out, a click outside closes it", async ({ page }, info) => {
  await open(page, "examples/dialog/dialog.html");
  const d = page.locator("#abandon");
  await tapOrClick(info, page.locator("#open-dialog"));
  await expect(d).toBeVisible();
  expect(await d.evaluate((x) => x.matches(":modal"))).toBe(true);
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  // the exit transition runs: still open a moment later, with data-closing
  expect(await d.evaluate((x) => x.open && x.hasAttribute("data-closing"))).toBe(true);
  await expect(d).toBeHidden();
  await tapOrClick(info, page.locator("#open-dialog"));
  await page.waitForTimeout(300);
  await page.mouse.click(5, 5); // outside the panel
  await expect(d).toBeHidden();
});

test("sheet: opens from the edge and closes by its button", async ({ page }, info) => {
  await open(page, "examples/dialog/sheet.html");
  await tapOrClick(info, page.locator("#open-sheet"));
  const panel = page.locator("#facts > div");
  await expect(panel).toBeVisible();
  await page.waitForTimeout(300);
  const box = await panel.boundingBox();
  const vw = page.viewportSize().width;
  expect(Math.round(box.x + box.width)).toBe(vw);
  await tapOrClick(info, page.locator("#close-sheet"));
  await expect(page.locator("#facts")).toBeHidden();
});

test("sheet: swiped down by touch it closes; let go early, or moved up, it stays", async ({ page }, info) => {
  test.skip(!isPhone(info), "by touch");
  await open(page, "examples/dialog/sheet.html");
  const d = page.locator("#more"), panel = page.locator("#more > div");
  // A finger on the title, moved by dy in steps; what the page did with it.
  const swipe = (dy, { ms = 30, scrolled = 0 } = {}) => panel.evaluate(async (panel, { dy, ms, scrolled }) => {
    const at = panel.querySelector("h2");
    if (scrolled) {
      const tall = document.createElement("div"); tall.id = "tall"; tall.className = "tall";
      tall.style.height = "2000px"; tall.style.flexShrink = "0"; panel.append(tall);
      panel.scrollTop = scrolled;
    }
    const send = (type, y) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, "touches", { value: type === "touchend" ? [] : [{ clientX: 100, clientY: y }] });
      at.dispatchEvent(e);
      return e.defaultPrevented;
    };
    send("touchstart", 500);
    let taken = false;
    for (let i = 1; i <= 5; i++) { await new Promise((r) => setTimeout(r, ms)); taken = send("touchmove", 500 + (dy * i) / 5) || taken; }
    const moved = getComputedStyle(panel).translate;
    await new Promise((r) => setTimeout(r, 150)); // held still: no flick
    send("touchend", 0);
    document.getElementById("tall")?.remove();
    return { taken, moved };
  }, { dy, ms, scrolled });
  const show = async () => { await page.locator('[commandfor="more"][command="show-modal"]').tap(); await expect(d).toBeVisible(); await page.waitForTimeout(350); };

  await show();
  expect(await swipe(20)).toEqual({ taken: true, moved: "0px 20px" });
  await page.waitForTimeout(400);
  await expect(d).toBeVisible();
  expect(await panel.evaluate((x) => x.style.translate)).toBe("");
  expect((await swipe(-60)).taken).toBe(false); // up: the panel's own
  expect((await swipe(200, { scrolled: 50 })).taken).toBe(false); // it scrolls first
  await expect(d).toBeVisible();
  await swipe(200);
  await expect(d).toBeHidden();
  await show(); // and opens again where it was
  await expect(panel.locator(".drawer-handle")).toBeVisible();
  expect((await panel.locator(".dialog-close").boundingBox()).width).toBeLessThan(2); // for a screen reader
  const b = await panel.boundingBox();
  expect(Math.round(b.y + b.height)).toBe(page.viewportSize().height);
});

test("sheet: from the bottom, with a mouse it has an X and no handle", async ({ page }, info) => {
  test.skip(isPhone(info), "with a mouse");
  await open(page, "examples/dialog/sheet.html");
  await page.locator('[commandfor="more"][command="show-modal"]').click();
  await page.waitForTimeout(300);
  await expect(page.locator("#more .drawer-handle")).toBeHidden();
  const x = page.locator("#more .dialog-close");
  expect((await x.boundingBox()).width).toBeGreaterThan(23);
  await x.click();
  await expect(page.locator("#more")).toBeHidden();
});

test("menu: anchored under its button, closed by Escape", async ({ page }, info) => {
  await open(page, "examples/menu/menu.html");
  const btn = page.locator("#open-menu");
  await tapOrClick(info, btn);
  const menu = page.locator("#task-menu");
  await expect(menu).toBeVisible();
  await page.waitForTimeout(150);
  const b = await btn.boundingBox(), m = await menu.boundingBox();
  expect(Math.abs(m.y - (b.y + b.height)) <= 8).toBe(true);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("tooltip: on hover and focus with a mouse; never by touch", async ({ page }, info) => {
  await open(page, "examples/tooltip/tooltip.html");
  const tip = page.locator("#tip-copy");
  if (isPhone(info)) {
    await page.locator("#tip-btn").tap();
    await page.waitForTimeout(600);
    await expect(tip).toBeHidden();
    return;
  }
  await page.locator("#tip-btn").hover();
  await expect(tip).toBeVisible();
  const b = await page.locator("#tip-btn").boundingBox(), t = await tip.boundingBox();
  // above its button, or below it when there is no room above (position-try)
  expect(t.y + t.height <= b.y + 1 || t.y >= b.y + b.height - 1).toBe(true);
  expect(t.x < b.x + b.width && t.x + t.width > b.x).toBe(true); // beside it, kept inside the viewport
  await page.mouse.move(600, 600);
  await expect(tip).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(tip).toBeVisible();
});

test("toast: shown, announced politely, hides itself", async ({ page }, info) => {
  await open(page, "examples/toast/toast.html");
  await page.clock.install({ time: new Date("2026-12-14T02:00:00Z") });
  await tapOrClick(info, page.locator("#show-toast"));
  const t = page.locator('ccp-toaster .toast[data-front]');
  await expect(t).toBeVisible();
  await expect(t).toContainText("Answer sent.");
  await expect(page.locator('ccp-toaster [role="status"]')).toHaveText("Answer sent.");
  await page.clock.runFor(8000);
  await expect(page.locator("ccp-toaster .toast", { hasText: "Answer sent." })).toHaveCount(0);
});

test("sortable table: sorts and says how", async ({ page }, info) => {
  test.skip(isPhone(info), "a narrow table is stacked cards; its headers (and sorting) are hidden");
  await open(page, "examples/table/sortable.html");
  const th = page.locator("th", { hasText: "Out" });
  await tapOrClick(info, th.locator("button"));
  await expect(th).toHaveAttribute("aria-sort", "ascending");
  const first = async () => (await page.locator("tbody tr").first().locator("td").first().textContent()).trim();
  expect(await first()).toBe("judge-small");
  await tapOrClick(info, th.locator("button"));
  await expect(th).toHaveAttribute("aria-sort", "descending");
  expect(await first()).toBe("claude-opus-5-5");
});

test("copy: puts the text on the clipboard and says so", async ({ page, context }, info) => {
  test.skip(engine(info) !== "chromium", "clipboard permissions are Chromium-only in Playwright");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "examples/code/code.html");
  await tapOrClick(info, page.locator("#copy-btn"));
  await expect(page.locator("ccp-copy")).toHaveAttribute("data-copied", "");
  await expect(page.locator("ccp-copy [role=status]")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("journalctl -u backup");
});

test("composer: grows; Enter sends with a keyboard, is a newline by touch", async ({ page }, info) => {
  await open(page, "examples/chat/composer.html");
  const field = page.locator("#say");
  const h0 = (await field.boundingBox()).height;
  await field.fill("one\ntwo\nthree\nfour");
  expect((await field.boundingBox()).height).toBeGreaterThan(h0 * 1.8);
  await field.fill("hello");
  await field.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  if (isPhone(info)) await expect(field).toHaveValue("hello\n");
  else await expect(page.locator("ccp-toaster")).toContainText("would post to /example/t/t-01/say");
});

test("shortcuts: ? opens the help, / focuses the composer", async ({ page }, info) => {
  test.skip(isPhone(info), "keyboard shortcuts are for keyboards");
  await open(page, "examples/aae/task.html");
  await page.locator("main").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("/");
  await expect(page.locator("#say")).toBeFocused();
  await page.locator("#say").press("Escape");
  await page.locator("h1").click();
  await page.keyboard.press("Shift+?");
  await expect(page.locator("#shortcuts")).toBeVisible();
});

test("time: relative to now, the full date as its title", async ({ page }) => {
  await open(page, "examples/time/relative.html");
  const t = page.locator("ccp-time time").nth(1);
  await expect(t).toHaveText(/13 min/);
  expect(await t.getAttribute("title")).toMatch(/2026/);
});

test("stream: appends, streams a message, replaces it, replays after a cut", async ({ page, request }, info) => {
  await request.post("/test/reset");
  await open(page, "examples/chat/thread.html");
  // point the example's thread at the test stream (the page doesn't use
  // one, so it doesn't import stream.js: import it, as an app's page would)
  await page.evaluate(async () => {
    await import("/dist/js/stream.js");
    const s = document.createElement("ccp-stream");
    s.setAttribute("src", "/test/stream");
    s.setAttribute("heartbeat", "1000");
    const t = document.querySelector(".thread");
    const parent = t.parentNode, next = t.nextSibling;
    s.append(t);
    parent.insertBefore(s, next);
  });
  await expect(page.locator("ccp-stream")).toHaveAttribute("data-state", "open");
  const emit = (type, data) => request.post(`/test/emit?type=${type}`, { data });
  await emit("append", '<li class="msg" data-by="agent" id="s1" aria-busy="true"><div class="msg-body"><p class="plain"></p></div></li>');
  await emit("delta", "s1 Hello");
  await emit("delta", "s1 , world");
  await expect(page.locator("#s1")).toContainText("Hello, world");
  await emit("replace", '<li class="msg" data-by="agent" id="s1"><div class="msg-body"><p>Hello, world.</p></div></li>');
  await expect(page.locator("#s1")).not.toHaveAttribute("aria-busy", "true");
  await request.post("/test/cut");
  await emit("append", '<li class="msg" data-by="system" id="s2"><span>after the cut</span></li>');
  await expect(page.locator("#s2")).toHaveCount(1);
  await page.waitForTimeout(300);
  await expect(page.locator("#s2")).toHaveCount(1); // replayed once, not twice
  // text an agent wrote, sent as a delta, is text, never markup
  await emit("append", '<li class="msg" data-by="agent" id="s3"><div class="msg-body"><p class="plain"></p></div></li>');
  await emit("delta", "s3 <img src=x onerror=alert(1)>");
  await expect(page.locator("#s3 img")).toHaveCount(0);
  await expect(page.locator("#s3")).toContainText("<img src=x");
});

test("pr-status: shows each standing as a word and an icon; src keeps it true", async ({ page }) => {
  await open(page, "examples/pr-status/standings.html");
  const badges = page.locator("ccp-pr-status:not([variant]) .badge");
  await expect(badges).toHaveCount(7);
  await expect(page.locator('ccp-pr-status:not([variant])[standing=feedback] .badge')).toHaveText("PR #1914 · Has feedback");
  await expect(page.locator('ccp-pr-status:not([variant])[standing=closed] .badge svg.icon use')).toHaveAttribute("href", /\/dist\/icons\.svg#git-pull-request-closed$/); // the sprite beside the kit's js, whatever the stylesheet is called
  // A read of src changes it, fires the event, and a failed read leaves it as it was.
  let ok = true;
  await page.route("**/status.json", (route) => ok
    ? route.fulfill({ json: { standing: "approved", number: 1912, url: "https://forge.example/o/r/pulls/1912" } })
    : route.fulfill({ status: 500, body: "no" }));
  const got = await page.evaluate(async () => {
    const el = document.querySelector("ccp-pr-status[standing=draft]");
    el.setAttribute("src", "status.json");
    const ev = new Promise((r) => el.addEventListener("ccp-pr-status-change", (e) => r(e.detail.standing), { once: true }));
    const s = await el.refresh();
    return { s, ev: await ev };
  });
  expect(got).toEqual({ s: "approved", ev: "approved" });
  await expect(page.locator('ccp-pr-status[src] .badge')).toHaveText("PR #1912 · Approved");
  // A pull request that can't be merged says so, by word and icon.
  await page.unroute("**/status.json");
  await page.route("**/status.json", (route) => route.fulfill({ json: { standing: "conflicts", number: 1912 } }));
  expect(await page.evaluate(() => document.querySelector("ccp-pr-status[src]").refresh())).toBe("conflicts");
  await expect(page.locator('ccp-pr-status[src] .badge')).toHaveText("PR #1912 · Conflicts");
  await expect(page.locator('ccp-pr-status[src] .badge svg.icon use')).toHaveAttribute("href", /icons\.svg#git-merge-conflict$/);
  await page.unroute("**/status.json");
  await page.route("**/status.json", (route) => route.fulfill({ status: 500, body: "no" }));
  await page.evaluate(() => document.querySelector("ccp-pr-status[src]").setAttribute("standing", "approved"));
  expect(await page.evaluate(() => document.querySelector("ccp-pr-status[src]").refresh())).toBeNull();
  await expect(page.locator('ccp-pr-status[src] .badge')).toHaveText("PR #1912 · Approved");
  // Only a web address makes it a link.
  await page.evaluate(() => document.querySelector("ccp-pr-status[src]").setAttribute("href", "javascript:alert(1)"));
  await expect(page.locator('ccp-pr-status[src] a')).toHaveCount(0);
});

test("pr-status chip: icon, title, number and standing in one link; the title comes from src too", async ({ page }) => {
  await open(page, "examples/pr-status/standings.html");
  const chip = page.locator('ccp-pr-status[variant=chip][number="58"] a.pr-chip');
  await expect(chip).toContainText("Show each pull request's standing");
  await expect(chip).toContainText("#58");
  await expect(chip.locator(".badge")).toHaveText("Approved");
  await expect(chip).toHaveAttribute("href", /pulls\/58$/);
  await page.route("**/pull.json", (route) => route.fulfill({ json: { standing: "merged", number: 58, title: "A title from the server", url: "https://forge.example/o/r/pulls/58" } }));
  await page.evaluate(() => {
    const el = document.querySelector('ccp-pr-status[variant=chip][number="58"]');
    el.setAttribute("src", "pull.json");
    return el.refresh();
  });
  await expect(chip).toContainText("A title from the server");
  await expect(chip.locator(".badge")).toHaveText("Merged");
});

test("avatar: xs and free sizes, a picture beside its name", async ({ page }) => {
  await open(page, "examples/avatar/avatar.html");
  const got = await page.evaluate(() => {
    const who = document.createElement("span");
    who.className = "avatar-who";
    who.innerHTML = '<span class="avatar" data-size="xs" data-shape="free"><img alt="" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3C/svg%3E"></span> Reviewer';
    document.body.append(who);
    const a = who.querySelector(".avatar"), c = getComputedStyle(a);
    return { w: a.getBoundingClientRect().width, h: a.getBoundingClientRect().height, radius: c.borderTopLeftRadius, bg: c.backgroundColor, fit: getComputedStyle(a.querySelector("img")).objectFit, flex: getComputedStyle(who).display, text: who.textContent.trim() };
  });
  expect(got).toEqual({ w: 20, h: 20, radius: "0px", bg: "rgba(0, 0, 0, 0)", fit: "contain", flex: "inline-flex", text: "Reviewer" });
});
