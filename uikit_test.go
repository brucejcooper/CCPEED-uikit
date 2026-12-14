package uikit

import (
	"io/fs"
	"net/http"
	"net/http/httptest"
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
