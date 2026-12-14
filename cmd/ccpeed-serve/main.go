// Command ccpeed-serve serves a directory (the site, or the repository for
// the tests) with the strict CSP the kit is built for, and a test event
// stream at /test/stream for <ccp-stream>'s tests:
//
//	POST /test/emit?type=append  body: the event's data   adds an event to the log
//	POST /test/cut                                        drops every open stream
//	POST /test/reset                                      empties the log
//	GET  /test/stream                                     SSE, replaying after Last-Event-ID
//
// and the embedded kit as a Go server serves it (uikit.Mount at /ui/), with
// a page that loads it through uikit.ImportMap, its hash in the CSP:
//
//	GET  /test/importmap          contextmenu.js by <script src>; menu.js and roving.js by its relative imports
//	GET  /test/importmap?tamper   the same with roving.js's integrity wrong: the module graph must not run
package main

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"html/template"
	"io"
	"log"
	"mime"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	uikit "git.8bitcloud.com/bruce/CCPEED-uikit"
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
	base := uikit.Mount(mux, "/ui/")
	mux.HandleFunc("GET /test/importmap", func(w http.ResponseWriter, r *http.Request) { importMapPage(w, r, base) })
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

func importMapPage(w http.ResponseWriter, r *http.Request, base string) {
	tag, hash := uikit.ImportMap(base)
	if r.URL.Query().Has("tamper") {
		content := strings.TrimSuffix(strings.TrimPrefix(string(tag), `<script type="importmap">`), `</script>`)
		var m map[string]map[string]string
		if err := json.Unmarshal([]byte(content), &m); err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		m["integrity"][base+"js/roving.js"] = "sha384-" + base64.StdEncoding.EncodeToString(make([]byte, 48))
		b, _ := json.Marshal(m)
		sum := sha256.Sum256(b)
		tag = `<script type="importmap">` + template.HTML(b) + `</script>`
		hash = "'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'"
	}
	w.Header().Set("Content-Security-Policy", strings.Replace(csp, "script-src 'self'", "script-src 'self' "+hash, 1))
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	fmt.Fprintf(w, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The kit through its import map</title>
%s
<link rel="stylesheet" href="%sccpeed.css">
<script type="module" src="%sjs/contextmenu.js"></script>
</head>
<body>
<p data-version="%s">Served at %s</p>
</body>
</html>
`, tag, base, base, uikit.BuildVersion(), base)
}
