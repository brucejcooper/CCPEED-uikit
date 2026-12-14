// <ccp-carousel class="carousel">: buttons [data-carousel="prev|next"]
// scroll its .carousel-track by one slide; .carousel-status says "2 of 5";
// the buttons disable at the ends. The track itself scrolls by touch,
// trackpad, and arrow keys when focused (give it tabindex="0" and a label),
// so with no script it is still a scroll-snapping row.

export class CcpCarousel extends HTMLElement {
  connectedCallback() {
    const track = this.querySelector(".carousel-track");
    if (!track) return;
    this._ac = new AbortController();
    const signal = this._ac.signal;
    const prev = this.querySelector('[data-carousel="prev"]');
    const next = this.querySelector('[data-carousel="next"]');
    const status = this.querySelector(".carousel-status");
    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const slide = () => (track.firstElementChild?.getBoundingClientRect().width || track.clientWidth) + gap();
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
      if (status) {
        const i = Math.round(track.scrollLeft / slide()) + 1;
        status.textContent = `${Math.min(i, track.children.length)} of ${track.children.length}`;
      }
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    prev?.addEventListener("click", () => track.scrollBy({ left: -slide() }), { signal });
    next?.addEventListener("click", () => track.scrollBy({ left: slide() }), { signal });
    track.addEventListener("scroll", queue, { passive: true, signal });
    // The track's own size, not the window's: it also changes in a resized panel.
    this._ro = new ResizeObserver(queue);
    this._ro.observe(track);
    signal.addEventListener("abort", () => cancelAnimationFrame(frame));
    update();
  }
  disconnectedCallback() {
    this._ac?.abort();
    this._ro?.disconnect();
  }
}

if (!customElements.get("ccp-carousel")) customElements.define("ccp-carousel", CcpCarousel);
