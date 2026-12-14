// Command ccpeed-serve serves a directory (the site, or the repository for
// the tests) with the strict CSP the kit is built for, and a test event
// stream at /test/stream for <ccp-stream>'s tests:
//
//	POST /test/emit?type=append  body: the event's data   adds an event to the log
//	POST /test/cut                                        drops every open stream
//	POST /test/reset                                      empties the log
//	GET  /test/stream                                     SSE, replaying after Last-Event-ID
package main

import (
	"flag"
	"fmt"
	"io"
	"log"
	"mime"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'"

type ev struct {
	id        int
	typ, data string
}

var (
	mu   sync.Mutex
	evs  []ev
	wake = make(chan struct{})
	cut  = make(chan struct{})
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8413", "listen address")
	dir := flag.String("dir", ".", "directory to serve")
	flag.Parse()
	_ = mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
	mux := http.NewServeMux()
	mux.Handle("/", http.FileServer(http.Dir(*dir)))
	mux.HandleFunc("GET /test/stream", stream)
	mux.HandleFunc("POST /test/emit", emit)
	mux.HandleFunc("POST /test/cut", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		close(cut)
		cut = make(chan struct{})
		mu.Unlock()
	})
	mux.HandleFunc("POST /test/reset", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		evs = nil
		close(cut)
		cut = make(chan struct{})
		mu.Unlock()
	})
	log.Printf("serving %s on http://%s", *dir, *addr)
	log.Fatal(http.ListenAndServe(*addr, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", csp)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "no-store")
		mux.ServeHTTP(w, r)
	})))
}

func emit(w http.ResponseWriter, r *http.Request) {
	b, _ := io.ReadAll(r.Body)
	mu.Lock()
	evs = append(evs, ev{id: len(evs) + 1, typ: r.URL.Query().Get("type"), data: string(b)})
	close(wake)
	wake = make(chan struct{})
	mu.Unlock()
}

func stream(w http.ResponseWriter, r *http.Request) {
	last, _ := strconv.Atoi(r.Header.Get("Last-Event-ID"))
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	rc := http.NewResponseController(w)
	fmt.Fprint(w, ": hello\n\n")
	_ = rc.Flush()
	tick := time.NewTicker(time.Second)
	defer tick.Stop()
	for {
		mu.Lock()
		var out []ev
		if last < len(evs) {
			out = append(out, evs[last:]...)
		}
		wk, ct := wake, cut
		mu.Unlock()
		for _, e := range out {
			fmt.Fprintf(w, "id: %d\nevent: %s\n", e.id, e.typ)
			for _, l := range strings.Split(e.data, "\n") {
				fmt.Fprintf(w, "data: %s\n", l)
			}
			fmt.Fprint(w, "\n")
			last = e.id
		}
		if err := rc.Flush(); err != nil {
			return
		}
		select {
		case <-r.Context().Done():
			return
		case <-ct:
			return
		case <-wk:
		case <-tick.C:
			fmt.Fprint(w, ": hb\n\n")
		}
	}
}
