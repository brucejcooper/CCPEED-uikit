// Carousel controls: in a .carousel, buttons [data-carousel="prev|next"]
// scroll the .carousel-track by one slide; .carousel-status says "2 of 5";
// the buttons disable at the ends. The track itself scrolls by touch,
// trackpad, and arrow keys when focused (give it tabindex="0" and a label).

function setup(c) {
  if (c._ccp) return;
  c._ccp = true;
  const track = c.querySelector(".carousel-track");
  if (!track) return;
  const prev = c.querySelector('[data-carousel="prev"]');
  const next = c.querySelector('[data-carousel="next"]');
  const status = c.querySelector(".carousel-status");
  const slide = () => track.firstElementChild?.getBoundingClientRect().width || track.clientWidth;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max;
    if (status) {
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const i = Math.round(track.scrollLeft / (slide() + gap)) + 1;
      status.textContent = `${Math.min(i, track.children.length)} of ${track.children.length}`;
    }
  };
  const by = (dir) => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (slide() + gap) });
  };
  prev?.addEventListener("click", () => by(-1));
  next?.addEventListener("click", () => by(1));
  track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  addEventListener("resize", update);
  update();
}

const init = () => document.querySelectorAll(".carousel").forEach(setup);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
let queued = false;
new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; init(); }); } }).observe(document.documentElement, { childList: true, subtree: true });
