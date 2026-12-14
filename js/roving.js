// Roving focus: the arrow-key helpers that <ccp-menu>, <ccp-menubar> and
// <ccp-toolbar> share. No side effects: it only exports functions.

/** The focusable items directly in a group (a menubar's are its menu buttons). */
export const items = (box) => [...box.querySelectorAll(":scope > :is(button, a[href], [tabindex]):not(:disabled, [hidden]), :scope > .menubar-item > button")];

/** The arrow keys' steps; Home and End go to the ends. */
export const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity };

/** Move focus from current by delta through list (wrapping); returns the new item. */
export function move(list, current, delta) {
  if (!list.length) return null;
  let i = list.indexOf(current);
  i = delta === Infinity ? list.length - 1 : delta === -Infinity ? 0 : (i + delta + list.length) % list.length;
  list[i].focus();
  return list[i];
}

/** A menu's items. */
export const menuItems = (menu) => [...menu.querySelectorAll(":scope > :is(button, a[href]):not(:disabled)")];
