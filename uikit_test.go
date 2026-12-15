package uikit

import (
	"bytes"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/base64"
	"encoding/json"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"runtime/debug"
	"strconv"
	"strings"
	"testing"
)

func TestFiles(t *testing.T) {
	for _, name := range []string{"ccpeed.css", "ccpeed.min.css", "tokens.json", "custom-elements.json", "importmap.json", "js/ccpeed.js", "js/stream.js"} {
		if _, err := fs.Stat(FS, name); err != nil {
			t.Errorf("%s: %v", name, err)
		}
	}
}

// Mounted at Path, every file resolves, with the immutable cache header.
func TestMount(t *testing.T) {
	mux := http.NewServeMux()
	base := Mount(mux, "/ui/")
	if base != "/ui/"+BuildVersion()+"/" || base != Path("/ui") {
		t.Fatalf("Mount: %q, Path: %q, BuildVersion: %q", base, Path("/ui"), BuildVersion())
	}
	srv := httptest.NewServer(mux)
	defer srv.Close()
	for path, ctype := range map[string]string{"ccpeed.css": "text/css", "js/ccpeed.js": "text/javascript", "importmap.json": "application/json"} {
		res, err := http.Get(srv.URL + base + path)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != 200 || !strings.HasPrefix(res.Header.Get("Content-Type"), ctype) {
			t.Errorf("%s: %d %s", path, res.StatusCode, res.Header.Get("Content-Type"))
		}
		if res.Header.Get("X-Content-Type-Options") != "nosniff" || res.Header.Get("Cache-Control") != "public, max-age=31536000, immutable" {
			t.Errorf("%s: headers %v", path, res.Header)
		}
	}
}

var reMap = regexp.MustCompile(`^<script type="importmap">(.*)</script>$`)

// The import map: its hash is of the tag's exact content, its URLs resolve
// under the mount, every module is in it, and every integrity value is the
// embedded file's.
func TestImportMap(t *testing.T) {
	mux := http.NewServeMux()
	base := Mount(mux, "/ui/")
	srv := httptest.NewServer(mux)
	defer srv.Close()
	tag, hash := ImportMap(base)
	m := reMap.FindStringSubmatch(string(tag))
	if m == nil {
		t.Fatalf("not one import map script: %s", tag)
	}
	sum := sha256.Sum256([]byte(m[1]))
	if want := "'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'"; hash != want {
		t.Errorf("hash %s, the content's is %s", hash, want)
	}
	var im struct {
		Imports   map[string]string `json:"imports"`
		Integrity map[string]string `json:"integrity"`
	}
	if err := json.Unmarshal([]byte(m[1]), &im); err != nil {
		t.Fatal(err)
	}
	mods, _ := fs.Glob(FS, "js/*.js")
	if len(im.Imports) != len(mods) || len(im.Integrity) != len(mods) {
		t.Errorf("%d modules, %d imports, %d integrity entries", len(mods), len(im.Imports), len(im.Integrity))
	}
	for _, f := range mods {
		name := strings.TrimPrefix(f, "js/")
		url := im.Imports["@ccpeed/uikit/"+name]
		if url != base+f {
			t.Errorf("@ccpeed/uikit/%s maps to %q, want %q", name, url, base+f)
		}
		b, _ := fs.ReadFile(FS, f)
		s := sha512.Sum384(b)
		if want := "sha384-" + base64.StdEncoding.EncodeToString(s[:]); im.Integrity[url] != want {
			t.Errorf("%s: integrity %q, the file's is %q", url, im.Integrity[url], want)
		}
		res, err := http.Get(srv.URL + url)
		if err != nil {
			t.Fatal(err)
		}
		got, _ := io.ReadAll(res.Body)
		res.Body.Close()
		if res.StatusCode != 200 || !bytes.Equal(got, b) {
			t.Errorf("%s: %d, %d bytes", url, res.StatusCode, len(got))
		}
	}
	// Relative imports between modules land on URLs the integrity covers.
	for _, f := range mods {
		b, _ := fs.ReadFile(FS, f)
		for _, rel := range regexp.MustCompile(`from "\./([\w.-]+\.js)"|import "\./([\w.-]+\.js)"`).FindAllStringSubmatch(string(b), -1) {
			dep := rel[1] + rel[2]
			if _, ok := im.Integrity[base+"js/"+dep]; !ok {
				t.Errorf("%s imports ./%s, which has no integrity entry", f, dep)
			}
		}
	}
	if strings.Contains(string(tag), "{base}") {
		t.Error("the placeholder is left in the tag")
	}
}

// One version everywhere: uikit.Version, package.json, the flake.
func TestVersionEverywhere(t *testing.T) {
	flake, err := os.ReadFile("flake.nix")
	if err != nil {
		t.Fatal(err)
	}
	if m := regexp.MustCompile(`(?m)^\s*version = "([^"]+)";`).FindSubmatch(flake); m == nil || string(m[1]) != Version {
		t.Errorf("flake.nix version %q, uikit.Version %q", m, Version)
	}
}

// A release is served at its version; anything else at a version of its own.
func TestBuildVersion(t *testing.T) {
	dep := func(v string) *debug.BuildInfo {
		return &debug.BuildInfo{Main: debug.Module{Path: "example.com/app"}, Deps: []*debug.Module{{Path: modulePath, Version: v}}}
	}
	main := func(v string, settings ...string) *debug.BuildInfo {
		bi := &debug.BuildInfo{Main: debug.Module{Path: modulePath, Version: v}}
		for i := 0; i+1 < len(settings); i += 2 {
			bi.Settings = append(bi.Settings, debug.BuildSetting{Key: settings[i], Value: settings[i+1]})
		}
		return bi
	}
	for _, c := range []struct {
		name string
		info *debug.BuildInfo
		want string
	}{
		{"no build info", nil, Version + "+dev"},
		{"the tagged release", dep("v" + Version), Version},
		{"a commit after it", dep("v0.7.3-0.20261214093000-abcdef123456"), Version + "+abcdef1"},
		{"a commit before a tag", dep("v0.0.0-20261214093000-0123456789ab"), Version + "+0123456"},
		{"a local replace", &debug.BuildInfo{Main: debug.Module{Path: "example.com/app"}, Deps: []*debug.Module{{Path: modulePath, Version: "v0.4.0", Replace: &debug.Module{Path: "../CCPEED-uikit"}}}}, Version + "+dev"},
		{"this repo at the tag", main("v" + Version), Version},
		{"this repo, dirty", main("v0.7.3-0.20261214093000-abcdef123456+dirty"), Version + "+abcdef1-dirty"},
		{"this repo, vcs settings", main("(devel)", "vcs.revision", "fedcba9876543210", "vcs.modified", "true"), Version + "+fedcba9-dirty"},
		{"go test", main(""), Version + "+dev"},
	} {
		got := versionFrom(c.info)
		if got != c.want {
			t.Errorf("%s: %q, want %q", c.name, got, c.want)
		}
		if strings.ContainsAny(got, " /?#%") {
			t.Errorf("%s: %q isn't safe in a path", c.name, got)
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

// Chroma's styles are opt-in: their own file, not in ccpeed.css.
func TestChromaOptIn(t *testing.T) {
	b, err := fs.ReadFile(FS, "chroma.css")
	if err != nil || !strings.Contains(string(b), ".chroma .kd") && !strings.Contains(string(b), ".chroma :is(") {
		t.Fatalf("chroma.css: %v", err)
	}
	for _, f := range []string{"ccpeed.css", "ccpeed.min.css"} {
		c, _ := fs.ReadFile(FS, f)
		if strings.Contains(string(c), ".chroma") {
			t.Errorf("%s has Chroma's styles; they are opt-in (chroma.css)", f)
		}
	}
}
