// Command server is the prototype's test server: it serves the prototype's
// pages under a strict CSP and streams one conversation over Server-Sent
// Events with event ids, a replay log, and heartbeats.
//
// Throwaway: it answers the research's open questions and nothing else.
package main

import (
	"flag"
	"fmt"
	"html"
	"log"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"

type event struct {
	id   int
	name string
	data string // a trusted HTML fragment, or plain text for "delta"
}

type conv struct {
	mu      sync.Mutex
	log     []event
	wake    chan struct{} // closed and replaced on every append
	kill    chan struct{} // closed and replaced to drop every open stream
	stalled bool          // when true, open streams stop writing (a dead connection that looks alive)
}

func newConv() *conv { return &conv{wake: make(chan struct{}), kill: make(chan struct{})} }

func (c *conv) add(name, data string) {
	c.mu.Lock()
	c.log = append(c.log, event{id: len(c.log) + 1, name: name, data: data})
	close(c.wake)
	c.wake = make(chan struct{})
	c.mu.Unlock()
}

func (c *conv) since(id int) ([]event, chan struct{}, chan struct{}, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	var out []event
	if id < len(c.log) {
		out = append(out, c.log[id:]...)
	}
	return out, c.wake, c.kill, c.stalled
}

var c = newConv()

func main() {
	addr := flag.String("addr", "127.0.0.1:8411", "listen address")
	dir := flag.String("dir", ".", "the prototype's directory")
	flag.Parse()

	files := http.FileServer(http.Dir(*dir))
	mux := http.NewServeMux()
	mux.Handle("/", files)
	mux.HandleFunc("GET /stream", stream)
	mux.HandleFunc("POST /send", send)
	mux.HandleFunc("POST /agent", agent)     // stream an agent message: ?words=n&ms=delay
	mux.HandleFunc("POST /kill", killAll)    // drop every open stream (the server restarts, a proxy cuts)
	mux.HandleFunc("POST /stall", stall)     // ?on=1: streams go silent but stay open
	mux.HandleFunc("POST /reset", reset)     // empty the log
	mux.HandleFunc("GET /count", count)      // how many streams have been opened
	log.Printf("prototype on http://%s", *addr)
	log.Fatal(http.ListenAndServe(*addr, headers(mux)))
}

func headers(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", csp)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if strings.HasSuffix(r.URL.Path, ".js") {
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		}
		w.Header().Set("Cache-Control", "no-store")
		h.ServeHTTP(w, r)
	})
}

var (
	opened   int
	openedMu sync.Mutex
)

func count(w http.ResponseWriter, r *http.Request) {
	openedMu.Lock()
	defer openedMu.Unlock()
	fmt.Fprint(w, opened)
}

// stream writes every event after Last-Event-ID (header, or ?last= for the
// first connection), then follows the log, with a heartbeat comment every
// ?hb= milliseconds (default 15 s).
func stream(w http.ResponseWriter, r *http.Request) {
	openedMu.Lock()
	opened++
	openedMu.Unlock()
	last, _ := strconv.Atoi(r.Header.Get("Last-Event-ID"))
	if last == 0 {
		last, _ = strconv.Atoi(r.URL.Query().Get("last"))
	}
	hb := 15 * time.Second
	if ms, err := strconv.Atoi(r.URL.Query().Get("hb")); err == nil && ms > 0 {
		hb = time.Duration(ms) * time.Millisecond
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("X-Accel-Buffering", "no")
	rc := http.NewResponseController(w)
	_ = rc.SetWriteDeadline(time.Time{})
	fmt.Fprintf(w, "retry: 1000\n\n")
	_ = rc.Flush()
	tick := time.NewTicker(hb)
	defer tick.Stop()
	for {
		evs, wake, kill, stalled := c.since(last)
		if !stalled {
			for _, e := range evs {
				fmt.Fprintf(w, "id: %d\nevent: %s\n", e.id, e.name)
				for _, line := range strings.Split(e.data, "\n") {
					fmt.Fprintf(w, "data: %s\n", line)
				}
				fmt.Fprint(w, "\n")
				last = e.id
			}
			if len(evs) > 0 {
				if err := rc.Flush(); err != nil {
					return
				}
			}
		}
		select {
		case <-r.Context().Done():
			return
		case <-kill:
			return
		case <-wake:
		case <-tick.C:
			if !stalled {
				fmt.Fprint(w, ": hb\n\n")
				if err := rc.Flush(); err != nil {
					return
				}
			}
		}
	}
}

func send(w http.ResponseWriter, r *http.Request) {
	text := strings.TrimSpace(r.FormValue("text"))
	if text == "" {
		http.Error(w, "empty", http.StatusBadRequest)
		return
	}
	c.add("message", `<li class="msg" data-by="person"><p>`+html.EscapeString(text)+`</p></li>`)
	if r.Header.Get("Accept") == "text/html" || r.FormValue("js") == "" {
		http.Redirect(w, r, "/", http.StatusSeeOther)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// agent streams a reply word by word: a "start" event opens the message,
// "delta" events carry plain text, and "done" replaces it with rendered HTML.
func agent(w http.ResponseWriter, r *http.Request) {
	words, _ := strconv.Atoi(r.URL.Query().Get("words"))
	if words <= 0 {
		words = 40
	}
	ms, _ := strconv.Atoi(r.URL.Query().Get("ms"))
	if ms <= 0 {
		ms = 30
	}
	n := len(c.log) + 1
	id := fmt.Sprintf("m%d", n)
	c.add("start", `<li class="msg" data-by="agent" id="`+id+`" aria-busy="true"><p class="streaming"></p></li>`)
	go func() {
		var b strings.Builder
		for i := 0; i < words; i++ {
			word := fmt.Sprintf("word%d ", i+1)
			if i%12 == 11 {
				word += "\n"
			}
			b.WriteString(word)
			c.add("delta", id+" "+strings.ReplaceAll(word, "\n", "\\n"))
			time.Sleep(time.Duration(ms) * time.Millisecond)
		}
		c.add("done", `<li class="msg" data-by="agent" id="`+id+`"><p>`+html.EscapeString(b.String())+`</p></li>`)
	}()
	w.WriteHeader(http.StatusAccepted)
}

func killAll(w http.ResponseWriter, r *http.Request) {
	c.mu.Lock()
	close(c.kill)
	c.kill = make(chan struct{})
	c.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

func stall(w http.ResponseWriter, r *http.Request) {
	c.mu.Lock()
	c.stalled = r.URL.Query().Get("on") == "1"
	if !c.stalled { // wake the stalled streams so they catch up
		close(c.wake)
		c.wake = make(chan struct{})
	}
	c.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

func reset(w http.ResponseWriter, r *http.Request) {
	c.mu.Lock()
	c.log = nil
	close(c.kill)
	c.kill = make(chan struct{})
	c.mu.Unlock()
	openedMu.Lock()
	opened = 0
	openedMu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}
