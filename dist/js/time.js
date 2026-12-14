// <ccp-time> shows the <time datetime> inside it relative to now ("3 min
// ago", "yesterday"), in the reader's language and zone, with the full
// local date as its title. The server's text stays as the fallback.
//   <ccp-time><time datetime="2026-12-14T01:30:00Z">14 Dec 2026, 09:30</time></ccp-time>
// format="datetime" shows the local date and time instead.

const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
// One timer and one visibilitychange listener for all of them, there only
// while at least one is in the page.
const all = new Set();
let timer = 0;
const tick = () => { if (!document.hidden) for (const t of all) t.render(); };

export function relative(date, now = Date.now(), locale) {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const s = Math.round((date.getTime() - now) / 1000);
  const a = Math.abs(s);
  if (a < 45) return rtf.format(0, "second");
  for (const [u, sec] of units) if (a >= sec) return rtf.format(Math.round(s / sec), u);
  return rtf.format(Math.round(s / 60), "minute");
}

export class CcpTime extends HTMLElement {
  connectedCallback() {
    all.add(this);
    this.render();
    if (!timer) {
      timer = setInterval(tick, 30000);
      document.addEventListener("visibilitychange", tick);
    }
  }
  disconnectedCallback() {
    all.delete(this);
    if (all.size || !timer) return;
    clearInterval(timer);
    timer = 0;
    document.removeEventListener("visibilitychange", tick);
  }
  render() {
    const t = this.querySelector("time[datetime]");
    if (!t) return;
    const d = new Date(t.getAttribute("datetime"));
    if (isNaN(d)) return;
    const full = d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    t.title = full;
    t.textContent = this.getAttribute("format") === "datetime" ? full : relative(d);
  }
}
if (!customElements.get("ccp-time")) customElements.define("ccp-time", CcpTime);
