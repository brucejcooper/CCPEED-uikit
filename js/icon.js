// Icons for the modules that draw their own: icon("check") is
// <svg class="icon" aria-hidden="true"><use href=".../icons.svg#check"/></svg>,
// the kit's sprite (dist/icons.svg) found beside js/. No side effects: it only
// exports a function.

const SPRITE = new URL("../icons.svg", import.meta.url).href;
const NS = "http://www.w3.org/2000/svg";

/** An icon from the kit's sprite, as an element ready to append. */
export function icon(name) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(NS, "use");
  use.setAttribute("href", `${SPRITE}#${name}`);
  svg.append(use);
  return svg;
}
