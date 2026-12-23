// Behaviour of the v0.3 components, by mouse and keyboard on a desktop and
// by touch on a phone.
const { test, expect } = require("@playwright/test");
const { open, isPhone, engine } = require("./helpers");

const press = (info, loc) => (isPhone(info) ? loc.tap() : loc.click());
const desktopOnly = (info, why) => test.skip(isPhone(info), why);

test("accordion: one open at a time, natively", async ({ page }, info) => {
  await open(page, "examples/accordion/accordion.html");
  const d = page.locator(".accordion > details");
  await expect(d.nth(0)).toHaveAttribute("open", "");
  await press(info, d.nth(1).locator("summary"));
  await expect(d.nth(1)).toHaveAttribute("open", "");
  await expect(d.nth(0)).not.toHaveAttribute("open", "");
});

test("toggle and toggle group are form controls", async ({ page }, info) => {
  await open(page, "examples/toggle/toggle-group.html");
  const centre = page.locator('input[name="align"][value="c"]');
  await press(info, centre.locator(".."));
  await expect(centre).toBeChecked();
  await expect(page.locator('input[name="align"][value="l"]')).not.toBeChecked();
});

test("command palette: Ctrl+K opens, typing filters, Enter runs", async ({ page }, info) => {
  desktopOnly(info, "a keyboard shortcut");
  await open(page, "examples/command/command.html");
  await page.keyboard.press("Control+k");
  const dialog = page.locator("#cmdk");
  await expect(dialog).toBeVisible();
  const input = dialog.locator("input");
  await expect(input).toBeFocused();
  await input.fill("board");
  // "homelab" and "melissacameron.net" carry no "board" in their text, the Boards group label does not count
  await input.fill("melissa");
  await expect(dialog.locator('[role="option"]:visible')).toHaveCount(1);
  await expect(dialog.locator('[role="group"]:visible')).toHaveCount(1);
  await input.fill("zzz");
  await expect(dialog.locator(".command-empty")).toBeVisible();
  await input.fill("inbox"); // matched by its keywords
  await expect(dialog.locator('[role="option"]:visible')).toHaveText(/Waiting on me/);
  await input.press("Enter");
  await expect(page).toHaveURL(/#waiting$/);
  await expect(dialog).toBeHidden();
});

test("command palette: opened by its button too", async ({ page }, info) => {
  await open(page, "examples/command/command.html");
  await press(info, page.locator("#open-command"));
  await expect(page.locator("#cmdk")).toBeVisible();
});

// A dialog's toggle event comes a task after it has opened and has the focus:
// what is typed before then stays.
test("command palette: what is typed as it opens is kept", async ({ page }) => {
  await open(page, "examples/command/command.html");
  const type = (text) => page.evaluate((text) => new Promise((done) => {
    const dialog = document.getElementById("cmdk"), input = dialog.querySelector("input");
    dialog.addEventListener("toggle", () => setTimeout(done), { once: true });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    if (document.activeElement !== input) throw new Error("the input hasn't the focus");
    if (input.value !== "") throw new Error(`opened with ${input.value}`);
    if (text) document.execCommand("insertText", false, text);
  }), text);
  const input = page.locator("#cmdk input"), options = page.locator('#cmdk [role="option"]:visible');
  await type("melissa");
  await expect(input).toHaveValue("melissa");
  await expect(options).toHaveCount(1);
  // Opened again, it starts afresh.
  await page.locator("#cmdk").evaluate((d) => d.close());
  await type("");
  await expect(input).toHaveValue("");
  await expect(options).toHaveCount(6);
  await expect(options.first()).toHaveAttribute("data-active", "");
});

test("combobox: left and come back to, its list stays open", async ({ page }) => {
  await open(page, "examples/combobox/combobox.html");
  const still = await page.evaluate(async () => {
    const input = document.getElementById("cb-host"), list = document.querySelector(".combobox-list");
    input.focus(); input.click(); input.blur(); input.focus();
    document.execCommand("insertText", false, "ma");
    if (!list.matches(":popover-open")) throw new Error("typing didn't open it");
    await new Promise((r) => setTimeout(r, 400)); // past the wait after which leaving closes it
    return list.matches(":popover-open");
  });
  expect(still).toBe(true);
  await page.evaluate(() => document.getElementById("cb-host").blur());
  await expect(page.locator(".combobox-list")).toBeHidden();
});

test("combobox: filter, arrow, Enter picks; the hidden field gets the value", async ({ page }, info) => {
  await open(page, "examples/combobox/combobox.html");
  const input = page.locator("#cb-host");
  await press(info, input);
  await input.fill("ma");
  const list = page.locator(".combobox-list");
  await expect(list).toBeVisible();
  await expect(list.locator('[role="option"]:visible')).toHaveCount(2); // mail, matrix
  if (isPhone(info)) await list.locator('[role="option"]', { hasText: "matrix" }).tap();
  else { await input.press("ArrowDown"); await input.press("Enter"); }
  await expect(list).toBeHidden();
  const want = "matrix";
  await expect(input).toHaveValue(want);
  await expect(page.locator('input[type="hidden"][name="host"]')).toHaveValue(want);
});

test("calendar: arrows move one tab stop; picking fills the input", async ({ page }, info) => {
  await open(page, "examples/calendar/calendar.html");
  const day = (d) => page.locator(`button[data-date="${d}"]`);
  await expect(day("2026-12-18")).toHaveAttribute("tabindex", "0");
  if (!isPhone(info)) {
    await day("2026-12-18").focus();
    await page.keyboard.press("ArrowRight");
    await expect(day("2026-12-19")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(day("2026-12-26")).toBeFocused();
  }
  await press(info, day("2026-12-22"));
  await expect(day("2026-12-22")).toHaveAttribute("aria-pressed", "true");
  await expect(day("2026-12-18")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#cal-day")).toHaveValue("2026-12-22");
});

test("date picker: the popover calendar fills the field and closes", async ({ page }, info) => {
  await open(page, "examples/date-picker/date-picker.html");
  await press(info, page.locator('[popovertarget="dp-pop"]'));
  const pop = page.locator("#dp-pop");
  await expect(pop).toBeVisible();
  await press(info, pop.locator('button[data-date="2026-12-24"]'));
  await expect(pop).toBeHidden();
  await expect(page.locator("#dp-due")).toHaveValue("2026-12-24");
});

test("carousel: next and previous, with its position", async ({ page }, info) => {
  await open(page, "examples/carousel/carousel.html");
  const prev = page.locator('[data-carousel="prev"]'), next = page.locator('[data-carousel="next"]');
  await expect(prev).toBeDisabled();
  await press(info, next);
  await expect(page.locator(".carousel-status")).toHaveText(/^2 of 4$/);
  await expect(prev).toBeEnabled();
});

test("context menu: right-click opens at the pointer; Shift+F10 at the element", async ({ page }, info) => {
  desktopOnly(info, "right-click and Shift+F10");
  await open(page, "examples/context-menu/context-menu.html");
  const area = page.locator("#ctx-area");
  const box = await area.boundingBox();
  await page.mouse.click(box.x + 100, box.y + 30, { button: "right" });
  const menu = page.locator("#ctx");
  await expect(menu).toBeVisible();
  const m = await menu.boundingBox();
  expect(Math.abs(m.x - (box.x + 100))).toBeLessThan(10); // it scales in from 96%
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await area.focus();
  await page.keyboard.press("Shift+F10");
  await expect(menu).toBeVisible();
  await expect(menu.locator("button").first()).toBeFocused();
});

test("menubar: arrows move between menus and inside them", async ({ page }, info) => {
  desktopOnly(info, "keyboard movement");
  await open(page, "examples/menubar/menubar.html");
  const file = page.locator('[popovertarget="mb-file"]');
  await file.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('[popovertarget="mb-edit"]')).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#mb-edit")).toBeVisible();
  await expect(page.locator("#mb-edit button").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#mb-edit button").nth(1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#mb-edit")).toBeHidden();
  await expect(page.locator("#mb-view")).toBeVisible();
});

test("toolbar: arrows move between its buttons, Home and End to the ends", async ({ page }, info) => {
  desktopOnly(info, "keyboard movement");
  await open(page, "examples/menubar/menubar.html");
  const b = page.locator("ccp-toolbar button");
  await b.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(b.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(b.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(b.nth(0)).toBeFocused();
});

test("dialog: only a dialog that opts in (data-ccp-dialog) is enhanced", async ({ page }) => {
  await open(page, "examples/dialog/dialog.html");
  const r = await page.evaluate(async () => {
    const make = (opt) => {
      const d = document.createElement("dialog");
      if (opt) d.setAttribute("data-ccp-dialog", "");
      d.innerHTML = "<div><p>Hi</p></div>";
      document.body.append(d);
      d.showModal();
      d.dispatchEvent(new Event("cancel", { cancelable: true }));
      return d;
    };
    const plain = make(false);
    const plainClosing = plain.hasAttribute("data-closing");
    plain.close();
    const opted = make(true);
    return { plainClosing, optedClosing: opted.hasAttribute("data-closing") };
  });
  expect(r).toEqual({ plainClosing: false, optedClosing: !(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)) });
});

test("resizable: arrow keys move the divider", async ({ page }, info) => {
  desktopOnly(info, "keyboard; dragging is the same code");
  await open(page, "examples/resizable/resizable.html");
  const h = page.locator(".resize-handle").first();
  const first = page.locator(".resizable").first().locator("section").first();
  const w0 = (await first.boundingBox()).width;
  await h.focus();
  await page.keyboard.press("ArrowRight");
  await expect(h).toHaveAttribute("aria-valuenow", "40");
  expect((await first.boundingBox()).width).toBeGreaterThan(w0);
  await page.keyboard.press("End");
  await expect(h).toHaveAttribute("aria-valuenow", "80");
});

test("data table: pages, filter, selection, columns", async ({ page }, info) => {
  await open(page, "examples/data-table/data-table.html");
  const rows = page.locator("tbody tr:visible");
  await expect(rows).toHaveCount(5);
  await expect(page.locator("[data-table-summary]")).toHaveText("1–5 of 8");
  await press(info, page.locator('[data-table-pages] button[aria-label="Page 2"]'));
  await expect(rows).toHaveCount(3);
  await page.locator("input[data-table-filter]").fill("dkim");
  await expect(rows).toHaveCount(1);
  // A narrow table is stacked cards with no header row: select rows one by one.
  await press(info, isPhone(info) ? page.locator("tbody tr:visible input[data-select-row]") : page.locator("input[data-select-all]"));
  await expect(page.locator("[data-selected-count]")).toHaveText("1 selected");
  await page.locator("input[data-table-filter]").fill("");
  await press(info, page.locator(isPhone(info) ? ".data-table-facet-toggle" : "th .data-table-facet-button"));
  await press(info, page.locator('input[data-table-facet][value="done-accepted"]'));
  await expect(page.locator("[data-table-summary]")).toHaveText("1–3 of 3");
  await expect(page.locator("[data-table-chips] [data-chip]")).toHaveText("State: Done ×");
  await press(info, page.locator("[data-table-chips] [data-chip]"));
  await expect(page.locator("[data-table-summary]")).toHaveText("1–5 of 8");
  await expect(page.locator("[data-table-chips] [data-chip]")).toHaveCount(0);
  await expect(page.locator("input[data-select-all]")).toHaveJSProperty("indeterminate", true);
  await press(info, page.locator('[popovertarget="dt-cols"]'));
  await press(info, page.locator('input[data-column="3"]'));
  await expect(page.locator("tbody tr:visible").first().locator("td").nth(3)).toBeHidden();
});

test("tag input: Enter adds, Backspace removes, each posts", async ({ page }, info) => {
  await open(page, "examples/tags/tags.html");
  const input = page.locator("#tg-in");
  await input.fill("zfs");
  await input.press("Enter");
  await expect(page.locator(".tag")).toHaveCount(3);
  await expect(page.locator('input[type="hidden"][name="labels"][value="zfs"]')).toHaveCount(1);
  await expect(input).not.toHaveAttribute("name", /.+/);
  await input.press("Backspace");
  await expect(page.locator(".tag")).toHaveCount(2);
  await press(info, page.locator('.tag button[aria-label="Remove nixos"]'));
  await expect(page.locator(".tag")).toHaveCount(1);
});

test("kanban: keyboard pick up, move, drop; WIP follows", async ({ page }, info) => {
  desktopOnly(info, "the keyboard path; touch uses the Move form");
  await open(page, "examples/kanban/swimlanes.html");
  const wip = page.locator('.kanban-wip[data-column="working"]');
  await expect(wip).toHaveText("4 / 3");
  await expect(wip).toHaveAttribute("data-over", "");
  const card = page.locator('.kanban-card[data-id="k1"]');
  await card.focus();
  await page.keyboard.press("Space");
  await expect(card).toHaveAttribute("data-grabbed", "");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(page.locator('[data-lane="bruce"] .kanban-cell[data-column="working"] .kanban-card[data-id="k1"]')).toHaveCount(1);
  await expect(wip).toHaveText("5 / 3");
  await expect(card).toBeFocused();
  // Escape puts it back
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-lane="bruce"] .kanban-cell[data-column="working"] .kanban-card[data-id="k1"]')).toHaveCount(1);
});

test("kanban: drag and drop", async ({ page }, info) => {
  desktopOnly(info, "mouse drag");
  test.skip(engine(info) === "webkit", "Playwright's WebKit does not deliver HTML drag and drop");
  await open(page, "examples/kanban/swimlanes.html");
  await page.locator('.kanban-card[data-id="k5"]').dragTo(page.locator('[data-lane="melissa"] .kanban-cell[data-column="review"]'));
  await expect(page.locator('[data-lane="melissa"] .kanban-cell[data-column="review"] .kanban-card[data-id="k5"]')).toHaveCount(1);
  await expect(page.locator('.kanban-wip[data-column="review"]')).toHaveText("3 / 2");
});

test("kanban: the Move form is there for touch and no-script", async ({ page }) => {
  await open(page, "examples/kanban/swimlanes.html");
  await expect(page.locator('.kanban-card[data-id="k1"] form.kanban-move select')).toHaveValue("todo|bruce");
});

test("kanban: a page that draws its own cards cancels the move and gets the card back", async ({ page }, info) => {
  desktopOnly(info, "mouse and keyboard");
  await open(page, "examples/kanban/columns.html");
  // Every node, text and comment included: a template's markers sit there.
  await page.evaluate(() => {
    const k = document.querySelector("ccp-kanban");
    window.moves = []; window.ends = 0;
    window.nodes = [...k.querySelectorAll(".kanban-cell")].map((c) => [...c.childNodes]);
    window.same = () => [...k.querySelectorAll(".kanban-cell")].every((c, i) => c.childNodes.length === window.nodes[i].length && [...c.childNodes].every((n, j) => n === window.nodes[i][j]));
    k.addEventListener("ccp-move", (e) => { window.moves.push(e.detail); e.preventDefault(); });
    k.addEventListener("ccp-move-end", () => { window.ends++; });
  });
  const card = page.locator('.kanban-card[data-id="c1"]');
  await card.focus();
  await page.keyboard.press("Space");
  expect(await page.evaluate(() => document.querySelector("ccp-kanban").moving)).toBe(true);
  await page.keyboard.press("ArrowRight");
  expect(await page.evaluate(() => window.same())).toBe(false);
  await page.keyboard.press("Space");
  expect(await page.evaluate(() => [window.moves, window.ends, window.same(), document.querySelector("ccp-kanban").moving]))
    .toEqual([[{ id: "c1", column: "working", index: 1 }], 1, true, false]);
  await expect(card).toBeFocused(); // put back, it keeps the focus
  // Within the column, then a pick up and Escape, which moves nothing.
  for (const k of ["Space", "ArrowDown", "Space", "Space", "ArrowDown", "Escape"]) await page.keyboard.press(k);
  expect(await page.evaluate(() => [window.moves.length, window.moves[1].index, window.ends, window.same()])).toEqual([2, 1, 3, true]);
  if (engine(info) === "webkit") return; // it does not deliver HTML drag and drop
  await page.locator('.kanban-card[data-id="c2"] footer').dragTo(page.locator('.kanban-cell[data-column="done"]'));
  expect(await page.evaluate(() => [window.moves[2].id, window.moves[2].column, window.ends, window.same()])).toEqual(["c2", "done", 4, true]);
});

test("kanban: a gap shows where a dragged card would land", async ({ page }, info) => {
  desktopOnly(info, "a mouse");
  if (engine(info) === "webkit") return; // it does not deliver HTML drag and drop
  await open(page, "examples/kanban/columns.html");
  await page.evaluate(() => {
    document.querySelector('[data-column="done"]').setAttribute("data-unordered", "");
    window.moves = [];
    document.querySelector("ccp-kanban").addEventListener("ccp-move", (e) => window.moves.push(e.detail));
  });
  const ids = (c) => page.locator(`.kanban-cell[data-column="${c}"] .kanban-card`).evaluateAll((l) => l.map((x) => x.dataset.id + (x.hasAttribute("data-dragging") ? "*" : "")));
  const at = async (sel, part) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height * part]; };
  const c1 = '.kanban-card[data-id="c1"]';
  const grab = async () => { await page.mouse.move(...await at(c1, 0.85)); await page.mouse.down(); };
  const to = async ([x, y]) => { await page.mouse.move(x, y, { steps: 6 }); await page.waitForTimeout(120); await page.mouse.move(x + 1, y); await page.waitForTimeout(80); };
  await grab();
  await to(await at('.kanban-card[data-id="c2"]', 0.8));
  expect(await ids("backlog")).toEqual(["c2", "c1*", "c3"]);
  expect(await page.locator(`${c1} > header`).evaluate((e) => getComputedStyle(e).visibility)).toBe("hidden");
  await to(await at('.kanban-card[data-id="c3"]', 0.9));
  expect(await ids("backlog")).toEqual(["c2", "c3", "c1*"]);
  await to(await at('.kanban-card[data-id="c4"]', 0.1));
  expect(await ids("working")).toEqual(["c1*", "c4"]);
  // No place of its own there: the column is marked, the card shown at home.
  await to(await at('.kanban-cell[data-column="done"]', 0.5));
  expect(await ids("done")).toEqual(["c5"]);
  expect(await ids("backlog")).toEqual(["c1*", "c2", "c3"]);
  await expect(page.locator('.kanban-cell[data-column="done"]')).toHaveAttribute("data-over", "");
  // Let go off the board: nothing moved.
  await to(await at('.kanban-card[data-id="c3"]', 0.9));
  const b = await page.locator("ccp-kanban").boundingBox();
  await to([b.x + 200, b.y + b.height + 60]);
  expect(await ids("backlog")).toEqual(["c1*", "c2", "c3"]);
  await page.mouse.up();
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.moves)).toEqual([]);
  expect(await ids("backlog")).toEqual(["c1", "c2", "c3"]);
  // What was shown is what a drop does, on a heading too.
  await grab();
  await to(await at('.kanban-card[data-id="c2"]', 0.8));
  await page.mouse.up();
  await page.waitForTimeout(100);
  expect(await ids("backlog")).toEqual(["c2", "c1", "c3"]);
  expect(await page.evaluate(() => window.moves.map((m) => [m.column, m.index]))).toEqual([["backlog", 1]]);
});

test("kanban: columns stand one above the other when narrow", async ({ page }, info) => {
  await open(page, "examples/kanban/columns.html");
  const [a, b] = [await page.locator(".kanban-col").nth(0).boundingBox(), await page.locator(".kanban-col").nth(1).boundingBox()];
  if (info.project.name.includes("iphone")) expect(b.y).toBeGreaterThan(a.y + a.height - 1);
  else expect(Math.abs(a.y - b.y)).toBeLessThan(1);
});

test("sidebar: collapses to icons and remembers", async ({ page }, info) => {
  desktopOnly(info, "the sidebar is a drawer on a phone");
  await open(page, "examples/sidebar/sidebar.html");
  const nav = page.locator("#app-nav");
  expect((await nav.boundingBox()).width).toBeGreaterThan(200);
  await page.locator("[data-sidebar-toggle]").click();
  await expect(page.locator(".app")).toHaveAttribute("data-sidebar", "icons");
  await expect(page.locator("[data-sidebar-toggle]")).toHaveAttribute("aria-pressed", "true");
  expect((await nav.boundingBox()).width).toBeLessThan(64);
  await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute("title", /Waiting on me/);
  await page.reload();
  await expect(page.locator(".app")).toHaveAttribute("data-sidebar", "icons");
});

test("sidebar: a drawer on a phone, with nested groups", async ({ page }, info) => {
  test.skip(!isPhone(info), "phone layout");
  await open(page, "examples/sidebar/sidebar.html");
  await page.locator(".app-menu").tap();
  await expect(page.locator("#app-nav")).toBeVisible();
  await expect(page.locator("#app-nav details")).toHaveAttribute("open", "");
});

test("hover card: on hover, and stays while the pointer is in it", async ({ page }, info) => {
  desktopOnly(info, "hover");
  await open(page, "examples/hover-card/hover-card.html");
  await page.locator("#hc-link").hover();
  const card = page.locator("#hc-bruce");
  await expect(card).toBeVisible();
  await card.hover();
  await page.waitForTimeout(400);
  await expect(card).toBeVisible();
  await page.mouse.move(5, 600);
  await expect(card).toBeHidden();
});

test("dropzone: lists the chosen files", async ({ page }) => {
  await open(page, "examples/upload/dropzone.html");
  await page.locator('.dropzone input[type="file"]').setInputFiles([{ name: "pbs-journal.txt", mimeType: "text/plain", buffer: Buffer.from("x".repeat(2048)) }]);
  await expect(page.locator(".dropzone-files li")).toHaveText(/pbs-journal\.txt\s*2 KB/);
});

test("alert dialog: focus on the safe choice", async ({ page }, info) => {
  await open(page, "examples/dialog/alert-dialog.html");
  await press(info, page.locator("#open-alert"));
  await expect(page.locator("#confirm-delete")).toBeVisible();
  await expect(page.locator('#confirm-delete button:has-text("Cancel")')).toBeFocused();
});

// ccp-composer only holds back its own send while empty; other submitters
// pass, and data-fetch honours their formaction and formmethod.
test("composer: an empty field blocks only the send; formaction and formmethod are honoured", async ({ page }) => {
  await open(page, "examples/chat/composer.html");
  const seen = [];
  await page.route("**/x/**", (route) => { const r = route.request(); seen.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`); route.fulfill({ status: 200, body: "ok" }); });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", `
      <ccp-composer id="cf"><form class="composer" method="post" action="/x/say" data-fetch><div class="composer-box">
        <textarea name="text" aria-label="Message"></textarea>
        <div class="composer-bar">
          <button data-variant="primary" id="cf-send" name="op" value="send">Send</button>
          <button id="cf-close" formaction="/x/close" name="op" value="close">Close</button>
          <button id="cf-find" formaction="/x/find" formmethod="get" name="op" value="find">Find</button>
        </div></div></form></ccp-composer>
      <ccp-composer id="cn"><form class="composer" method="post" action="/x/plain"><div class="composer-box">
        <textarea name="text" aria-label="Message"></textarea>
        <div class="composer-bar"><button id="cn-send">Send</button><button id="cn-close" formaction="/x/plain-close">Close</button></div></div></form></ccp-composer>`);
  });
  await page.locator("#cf-send").click();
  await page.waitForTimeout(200);
  expect(seen).toEqual([]); // empty: the send is held back
  await page.locator("#cf-close").click();
  await expect.poll(() => seen).toEqual(["POST /x/close"]);
  await page.locator("#cf-find").click();
  await expect.poll(() => seen.at(-1)).toMatch(/^GET \/x\/find\?text=&op=find$/);
  await page.locator("#cf textarea").fill("Hello");
  await page.locator("#cf-send").click();
  await expect.poll(() => seen.at(-1)).toBe("POST /x/say");
  await expect(page.locator("#cf textarea")).toHaveValue("");
  // Without data-fetch: the other submitter's native submit isn't blocked
  // (the examples' own handler then says where it would post).
  expect(await page.evaluate(() => {
    const c = document.querySelector("#cn");
    return [c.isSend(null), c.isSend(document.querySelector("#cn-send")), c.isSend(document.querySelector("#cn-close"))];
  })).toEqual([true, true, false]);
  await page.locator("#cn-close").click();
  await expect(page.locator("ccp-toaster")).toContainText("would post to /x/plain-close");
});

test("badge: the backlog and queued states, neutral", async ({ page }) => {
  await open(page, "examples/badge/task-states.html");
  const dot = (s) => page.locator(`.badge[data-state="${s}"]`).evaluate((b) => { const c = getComputedStyle(b, "::before"); return { bg: c.backgroundColor, border: c.borderTopStyle, tone: getComputedStyle(b).getPropertyValue("--tone").trim() }; });
  const backlog = await dot("backlog");
  const queued = await dot("queued");
  expect(backlog.border).toBe("solid");
  expect(backlog.bg).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  expect(queued.bg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  expect(queued.tone).toBe(backlog.tone);
  await expect(page.locator('.badge[data-state="queued"]')).toHaveText("Queued");
});

for (const scheme of ["light", "dark"]) {
  test(`chroma: opt-in, neutral and stark (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, "examples/code/chroma.html");
    const r = await page.evaluate(() => {
      const rgb = (c) => { const x = document.createElement("canvas").getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const st = (sel) => getComputedStyle(document.querySelector(`.chroma ${sel}`));
      const muted = getComputedStyle(document.body).getPropertyValue("--muted-foreground");
      const probe = document.createElement("span");
      probe.style.setProperty("color", "var(--muted-foreground)");
      document.body.append(probe);
      return { keyword: st(".kd").fontWeight, comment: st(".c1").color, commentStyle: st(".c1").fontStyle, mutedColor: getComputedStyle(probe).color, string: rgb(st(".s").color), fg: st(".nx").color, body: getComputedStyle(document.body).color, removed: st(".gd").color, added: st(".gi").color, muted };
    });
    expect(Number(r.keyword)).toBeGreaterThanOrEqual(600);
    expect(r.comment).toBe(r.mutedColor);
    expect(r.commentStyle).toBe("italic");
    expect(r.fg).toBe(r.body);
    const [red, , blue] = r.string;
    expect(blue, `strings are cool, not warm: ${r.string}`).toBeGreaterThan(red);
    expect(r.removed).not.toBe(r.added);
  });
}

test("track: a long pill at either end stays inside its track at every width", async ({ page }) => {
  await page.goto("/examples/track/track.html");
  // Its own words made long, at both ends; the page's padding off, so that a pill that runs out is seen to.
  await page.evaluate(() => {
    const [a, b] = document.querySelectorAll(".track");
    for (const [track, li, words] of [[a, a.firstElementChild, "Needs disk space"], [b, b.lastElementChild, "A later check"]]) {
      const now = track.querySelector("[aria-current]");
      now.removeAttribute("aria-current");
      li.removeAttribute("data-state");
      li.setAttribute("aria-current", "step");
      li.append(now.querySelector("b"));
      li.querySelector("b").textContent = words;
    }
  });
  const out = await page.evaluate(() => {
    const box = document.querySelector(".cq"), wrong = [];
    for (let w = 300; w <= 900; w += 10) {
      box.style.setProperty("width", `${w}px`);
      for (const t of [...document.querySelectorAll(".track")].slice(0, 2)) {
        const r = t.getBoundingClientRect(), p = t.querySelector("b").getBoundingClientRect(), li = t.querySelector("[aria-current]").getBoundingClientRect();
        if (p.left < r.left - 0.5 || p.right > r.right + 0.5) wrong.push(`${w}: out by ${Math.max(r.left - p.left, p.right - r.right)}`);
        // Where it fits its stage it is in the middle of it, under the head's word.
        if (p.width <= li.width && Math.abs(p.left + p.right - li.left - li.right) > 2) wrong.push(`${w}: off its stage's middle`);
      }
    }
    return wrong;
  });
  expect(out).toEqual([]);
});

// The chip's ground is muted whatever is around it, so its ink is the page's own:
// the colour around it (red in a destructive alert) can fall under 4.5:1 on it.
test("inline code: its own ink on its ground, in a link too", async ({ page }) => {
  await open(page, "examples/alert/alert.html");
  const ink = await page.evaluate(() => {
    const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
    const p = document.querySelector('.alert[data-variant="destructive"] p');
    const plain = el("code", "forge/merge"), a = el("a", ""), linked = el("code", "forge/issue");
    a.href = "#";
    a.append(linked);
    p.append(" ", plain, " ", a);
    const of = (x) => getComputedStyle(x).color;
    return { plain: of(plain), page: of(document.body), linked: of(linked), around: of(p) };
  });
  expect(ink.around, "the alert colours its text").not.toBe(ink.page);
  expect(ink.plain).toBe(ink.page);
  expect(ink.linked).toBe(ink.page);
});
