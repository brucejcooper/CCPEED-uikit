// iOS Safari's on-screen keyboard covers the page without resizing it (and
// ignores interactive-widget), so a pinned composer would sit under it.
// This writes the keyboard's height to --keyboard-inset on :root (a CSSOM
// write, which style-src 'self' allows); .composer pads by it. Elsewhere
// the inset stays 0.

const vv = window.visualViewport;
if (vv) {
  let last = -1;
  const update = () => {
    const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    if (inset === last) return;
    last = inset;
    document.documentElement.style.setProperty("--keyboard-inset", inset + "px");
    document.documentElement.toggleAttribute("data-keyboard", inset > 80);
  };
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  update();
}
