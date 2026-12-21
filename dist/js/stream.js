// <ccp-stream src="/t/ID/events" last-event-id="42" heartbeat="15000" role="log" aria-label="Conversation">
//   <ol class="thread">…server-rendered messages…</ol>
// </ccp-stream>
//
// Follows a conversation over Server-Sent Events, read with fetch (not
// EventSource) so it can reconnect on our terms:
//   - every event has an id; a reconnect sends Last-Event-ID and the server
//     replays what was missed; ids already seen are dropped;
//   - silence longer than twice the heartbeat means a dead connection that
//     looks alive (iOS after resume): it is closed and reopened;
//   - hidden pages close the stream; visible, pageshow and online reopen it;
//   - errors back off, jittered, up to 15 s.
// Events (the server's HTML is trusted: it renders and sanitises every
// message, so nothing an agent wrote reaches here as markup):
//   append   data: an HTML fragment, appended to the thread
//   replace  data: an HTML fragment whose id replaces the element with that id (or appends)
//   delta    data: "<message id> <text>"; plain text appended to that message's last block
//   remove   data: an element id
//   anything else is re-dispatched as a "ccp-stream" CustomEvent {type, data, id}.
// While the reader is at the bottom it follows new content; when they
// scroll up it stops and shows "Jump to latest (n new)".
// data-state on the element: connecting | open | closed | paused.

let policy = null;
function trusted(html) {
  if (window.trustedTypes && !policy) policy = window.trustedTypes.createPolicy("ccpeed", { createHTML: (s) => s });
  return policy ? policy.createHTML(html) : html;
}

function fragment(html) {
  const t = document.createElement("template");
  t.innerHTML = trusted(html);
  return t.content;
}

export class CcpStream extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.thread = this.querySelector(".thread") || this;
    // Kept across a move, so a reconnect resumes where it was.
    this.lastId ??= this.getAttribute("last-event-id") || "";
    this.seen ??= new Set();
    this.backoff = 500;
    this.ctrl = null;
    this.stuck = true;
    this.unseen = 0;
    this.pinned = 0;

    if (!this.jump) {
      this.jump = document.createElement("button");
      this.jump.type = "button";
      this.jump.className = "jump-latest";
      this.jump.hidden = true;
      this.jump.dataset.size = "sm";
      this.jump.textContent = "Jump to latest";
      this.jump.addEventListener("click", () => { this.stuck = true; this.unseen = 0; this.jump.hidden = true; this.pin(); });
      this.append(this.jump);
    }

    this.onScroll = (e) => {
      // Scroll events don't bubble: this listens in the capture phase on the
      // document, and answers only the scroller that is in use now.
      if (e.target !== this.scroller && !(e.target === document && this.scroller === document.scrollingElement)) return;
      // Scroll events land a frame late, after more text may have grown the
      // thread: only a scroll above where we pinned it unsticks.
      if (this.stuck && this.scroller.scrollTop >= this.pinned - 2) return;
      this.stuck = this.near();
      if (this.stuck) { this.unseen = 0; this.jump.hidden = true; }
    };
    document.addEventListener("scroll", this.onScroll, { capture: true, passive: true });

    this.onVisibility = () => {
      if (document.visibilityState === "visible") this.reconnect("visible");
      else this.pause();
    };
    this.onPageShow = (e) => { if (e.persisted) this.reconnect("pageshow"); };
    this.onOnline = () => this.reconnect("online");
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("pageshow", this.onPageShow);
    window.addEventListener("online", this.onOnline);

    requestAnimationFrame(() => this.pin());
    if (this.getAttribute("src")) this.connect();
  }

  disconnectedCallback() {
    this.pause();
    document.removeEventListener("scroll", this.onScroll, { capture: true });
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("pageshow", this.onPageShow);
    window.removeEventListener("online", this.onOnline);
    this._ready = false;
  }

  get heartbeat() { return Number(this.getAttribute("heartbeat")) || 15000; }

  setState(s) { this.dataset.state = s; }

  // The element that scrolls it, found again each time: itself (scroller="self"),
  // else the nearest ancestor that scrolls (the shell's main beside a detail
  // pane, from 80rem; the phone's), else the document.
  get scroller() {
    if (this.getAttribute("scroller") === "self") return this;
    for (let e = this.parentElement; e && e !== document.body; e = e.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
    }
    return document.scrollingElement;
  }

  near() { const s = this.scroller; return s.scrollHeight - s.scrollTop - s.clientHeight < 64; }
  pin() { const s = this.scroller; s.scrollTop = s.scrollHeight; this.pinned = s.scrollTop; }
  follow() {
    if (this.stuck) { this.pin(); return; }
    this.unseen++;
    this.jump.hidden = false;
    this.jump.textContent = `Jump to latest (${this.unseen} new)`;
  }

  arm() {
    clearTimeout(this.watchdog);
    this.watchdog = setTimeout(() => this.reconnect("silent"), this.heartbeat * 2 + 1000);
  }

  pause() {
    clearTimeout(this.watchdog);
    clearTimeout(this.retry);
    if (this.ctrl) this.ctrl.abort();
    this.ctrl = null;
    this.setState("paused");
  }

  reconnect(reason) {
    this.lastReason = reason;
    this.pause();
    this.connect();
  }

  async connect() {
    if (this.ctrl || document.visibilityState === "hidden") return;
    const ctrl = new AbortController();
    this.ctrl = ctrl;
    this.setState("connecting");
    try {
      const headers = { Accept: "text/event-stream" };
      if (this.lastId) headers["Last-Event-ID"] = this.lastId;
      const res = await fetch(this.getAttribute("src"), { headers, signal: ctrl.signal, cache: "no-store", credentials: "same-origin" });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      this.setState("open");
      this.backoff = 500;
      this.arm();
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        this.arm();
        buf += value.replace(/\r\n?/g, "\n");
        let i;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          this.dispatch(buf.slice(0, i));
          buf = buf.slice(i + 2);
        }
      }
      throw new Error("closed");
    } catch (err) {
      if (ctrl.signal.aborted) return;
      clearTimeout(this.watchdog);
      this.ctrl = null;
      this.setState("closed");
      const wait = Math.min(this.backoff * (1 + Math.random() * 0.3), 15000);
      this.backoff = Math.min(this.backoff * 2, 15000);
      this.retry = setTimeout(() => this.connect(), wait);
    }
  }

  dispatch(block) {
    let id = "", type = "message";
    const data = [];
    for (const line of block.split("\n")) {
      if (!line || line.startsWith(":")) continue;
      const k = line.indexOf(":");
      const field = k < 0 ? line : line.slice(0, k);
      const val = k < 0 ? "" : line.slice(k + 1).replace(/^ /, "");
      if (field === "id") id = val;
      else if (field === "event") type = val;
      else if (field === "data") data.push(val);
      else if (field === "retry" && /^\d+$/.test(val)) this.backoff = Number(val);
    }
    if (id) {
      if (this.seen.has(id)) return;
      this.seen.add(id);
      this.lastId = id;
    }
    if (!data.length) return;
    this.apply(type, data.join("\n"), id);
  }

  apply(type, data, id) {
    switch (type) {
      case "append":
        this.thread.append(fragment(data));
        break;
      case "replace": {
        const f = fragment(data);
        const fresh = f.firstElementChild;
        const old = fresh && fresh.id && document.getElementById(fresh.id);
        if (old) old.replaceWith(f); else this.thread.append(f);
        break;
      }
      case "delta": {
        const sp = data.indexOf(" ");
        const msg = document.getElementById(sp < 0 ? data : data.slice(0, sp));
        if (!msg) return;
        const body = msg.querySelector(".msg-body") || msg;
        const target = body.lastElementChild || body;
        target.append(sp < 0 ? "" : data.slice(sp + 1));
        break;
      }
      case "remove":
        document.getElementById(data)?.remove();
        break;
      default:
        this.dispatchEvent(new CustomEvent("ccp-stream", { bubbles: true, detail: { type, data, id } }));
        return;
    }
    this.follow();
  }
}
if (!customElements.get("ccp-stream")) customElements.define("ccp-stream", CcpStream);
