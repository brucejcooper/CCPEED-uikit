package uikit

import (
	"encoding/json"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"
)

func TestFiles(t *testing.T) {
	for _, name := range []string{"ccpeed.css", "ccpeed.min.css", "tokens.json", "custom-elements.json", "js/ccpeed.js", "js/stream.js"} {
		if _, err := fs.Stat(FS, name); err != nil {
			t.Errorf("%s: %v", name, err)
		}
	}
}

func TestHandler(t *testing.T) {
	srv := httptest.NewServer(http.StripPrefix("/ui/v0", Handler()))
	defer srv.Close()
	for path, ctype := range map[string]string{"/ui/v0/ccpeed.css": "text/css", "/ui/v0/js/ccpeed.js": "text/javascript"} {
		res, err := http.Get(srv.URL + path)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != 200 || !strings.HasPrefix(res.Header.Get("Content-Type"), ctype) {
			t.Errorf("%s: %d %s", path, res.StatusCode, res.Header.Get("Content-Type"))
		}
		if res.Header.Get("X-Content-Type-Options") != "nosniff" {
			t.Errorf("%s: no nosniff", path)
		}
	}
}

// The CSS must never need what the CSP forbids, and the JS never eval.
func TestNothingTheCSPForbids(t *testing.T) {
	_ = fs.WalkDir(FS, ".", func(p string, d fs.DirEntry, err error) error {
		if d.IsDir() {
			return nil
		}
		b, _ := fs.ReadFile(FS, p)
		s := string(b)
		for _, bad := range []string{"eval(", "new Function", "setAttribute(\"style\"", ".innerHTML = `", "document.write"} {
			if strings.HasSuffix(p, ".js") && strings.Contains(s, bad) {
				t.Errorf("%s contains %q", p, bad)
			}
		}
		return nil
	})
}

// No "fingernails": never a single-side accent border (a thick coloured
// bar down one edge of a card, callout, quote, banner, toast or nav item).
// Things are told apart by the whole surface: a uniform 1px border, the
// background, a badge, an icon, weight. This fails on any one-side border
// wider than 1px, and on an inset shadow that draws one on the left or right.
func TestNoSingleSideAccentBorders(t *testing.T) {
	side := regexp.MustCompile(`border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?\s*:\s*([^;}]+)`)
	width := regexp.MustCompile(`(?:^|\s)(\d*\.?\d+)(px|rem|em)\b|(?:^|\s)(thin|medium|thick)\b`)
	inset := regexp.MustCompile(`inset\s+(-?\d*\.?\d+)(px|rem)\s+0(?:px)?\s+0`)
	for _, name := range []string{"ccpeed.css", "ccpeed.min.css"} {
		b, err := fs.ReadFile(FS, name)
		if err != nil {
			t.Fatal(err)
		}
		css := string(b)
		for _, m := range side.FindAllStringSubmatch(css, -1) {
			for _, w := range width.FindAllStringSubmatch(m[1], -1) {
				px := 0.0
				switch {
				case w[3] == "medium":
					px = 3
				case w[3] == "thick":
					px = 5
				case w[3] == "thin":
					px = 1
				default:
					v, _ := strconv.ParseFloat(w[1], 64)
					px = v
					if w[2] != "px" {
						px = v * 16
					}
				}
				if px > 1 {
					t.Errorf("%s: single-side border wider than 1px: %q", name, m[0])
				}
			}
		}
		for _, m := range inset.FindAllStringSubmatch(css, -1) {
			if v, _ := strconv.ParseFloat(m[1], 64); v != 0 {
				t.Errorf("%s: inset shadow drawing a side bar: %q", name, m[0])
			}
		}
	}
}

// package.json names the kit @ccpeed/uikit (every JS name is under
// @ccpeed/), is never published, and carries the same version.
func TestPackageJSON(t *testing.T) {
	b, err := os.ReadFile("package.json")
	if err != nil {
		t.Fatal(err)
	}
	var p struct {
		Name    string `json:"name"`
		Version string `json:"version"`
		Private bool   `json:"private"`
	}
	if err := json.Unmarshal(b, &p); err != nil {
		t.Fatal(err)
	}
	if p.Name != "@ccpeed/uikit" || !p.Private || p.Version != Version {
		t.Errorf("package.json: %+v; want @ccpeed/uikit, private, version %s", p, Version)
	}
}
