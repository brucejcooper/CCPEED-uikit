// Package uikit is CCPEED-uikit's built files (dist/) for Go servers: the
// CSS, the JS modules, their import map, tokens.json and
// custom-elements.json, embedded.
//
// The kit is served at its exact version, so the files can be cached
// forever and only the import map changes with a release:
//
//	base := uikit.Mount(mux, "/ui/")      // serves it at "/ui/0.7.3/", returns that
//	tag, hash := uikit.ImportMap(base)    // the page's import map, and its CSP source
//	w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self' "+hash+"; style-src 'self'; …")
//
// then, in the page's <head> (the import map before any module script):
//
//	{{.ImportMap}}
//	<link rel="stylesheet" href="/ui/0.7.3/ccpeed.css">
//	<script type="module" src="/ui/0.7.3/js/shell.js"></script>
//
// A build that is not a tagged release has a version of its own
// ("0.7.3+abc1234", "0.7.3+abc1234-dirty"), so it is never served at a
// release's path and can't overwrite what browsers cached for it.
package uikit

import (
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/base64"
	"encoding/json"
	"html/template"
	"io/fs"
	"mime"
	"net/http"
	"regexp"
	"runtime/debug"
	"strings"
	"sync"
)

// Version is the release this source is. It follows the repository's
// semver tags (v0.7.3), package.json and the flake.
const Version = "0.7.3"

// modulePath is this module's import path, to find it in the build info.
const modulePath = "git.8bitcloud.com/bruce/CCPEED-uikit"

//go:embed dist
var dist embed.FS

// FS is dist/ with the prefix removed: ccpeed.css, ccpeed.min.css,
// icons.svg, js/*.js, importmap.json, tokens.json, custom-elements.json.
var FS fs.FS

func init() {
	var err error
	FS, err = fs.Sub(dist, "dist")
	if err != nil {
		panic(err)
	}
	_ = mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
}

var buildVersion = sync.OnceValue(func() string {
	info, _ := debug.ReadBuildInfo()
	return versionFrom(info)
})

// BuildVersion is the version of the kit this program was built with:
// Version for the tagged release (the module at v0.7.3), else
// Version+"+"+the commit's short hash, with "-dirty" for uncommitted
// changes, or Version+"+dev" when the build doesn't say (go test, a local
// replace). It is safe in a URL path as it is.
func BuildVersion() string { return buildVersion() }

var rePseudo = regexp.MustCompile(`\d{14}-([0-9a-f]{12})$`)

func versionFrom(info *debug.BuildInfo) string {
	if info == nil {
		return Version + "+dev"
	}
	m := &info.Main
	for _, d := range info.Deps {
		if d.Path == modulePath {
			m = d
			if d.Replace != nil {
				m = d.Replace
			}
		}
	}
	v, dirty := m.Version, ""
	if s, ok := strings.CutSuffix(v, "+dirty"); ok {
		v, dirty = s, "-dirty"
	}
	switch p := rePseudo.FindStringSubmatch(v); {
	case v == "v"+Version && dirty == "":
		return Version
	case p != nil:
		return Version + "+" + p[1][:7] + dirty
	}
	if m == &info.Main && m.Path == modulePath {
		var rev string
		for _, s := range info.Settings {
			switch s.Key {
			case "vcs.revision":
				rev = s.Value
			case "vcs.modified":
				if s.Value == "true" {
					dirty = "-dirty"
				}
			}
		}
		if len(rev) >= 7 {
			return Version + "+" + rev[:7] + dirty
		}
	}
	return Version + "+dev"
}

// Path is where to mount the kit under prefix: prefix + BuildVersion() + "/",
// e.g. Path("/ui/") is "/ui/0.7.3/".
func Path(prefix string) string {
	return strings.TrimSuffix(prefix, "/") + "/" + BuildVersion() + "/"
}

// Handler serves FS with the immutable cache header and nosniff: the files
// at a version's path never change. Mount it at Path(prefix) with
// http.StripPrefix, or use Mount.
func Handler() http.Handler {
	files := http.FileServerFS(FS)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		files.ServeHTTP(w, r)
	})
}

// Mount serves the kit on mux at Path(prefix) and returns that path: the
// base for ImportMap and the page's links.
func Mount(mux *http.ServeMux, prefix string) string {
	base := Path(prefix)
	mux.Handle(base, http.StripPrefix(strings.TrimSuffix(base, "/"), Handler()))
	return base
}

// The placeholder base in dist/importmap.json (cmd/ccpeed-importmap).
const placeholder = "{base}"

type importMap struct {
	Imports   map[string]string `json:"imports"`
	Integrity map[string]string `json:"integrity"`
}

// ImportMap is the page's import map for the kit served at base (e.g.
// Path("/ui/")): tag is the inline <script type="importmap"> mapping
// @ccpeed/uikit/<module>.js to base+"js/<module>.js" with every module's
// integrity (sha384), to put in the <head> before any module script;
// cspHash is its source for the CSP's script-src, e.g. 'sha256-…'
// (quotes included).
func ImportMap(base string) (tag template.HTML, cspHash string) {
	raw, err := fs.ReadFile(FS, "importmap.json")
	if err != nil {
		panic("uikit: no importmap.json in dist: " + err.Error())
	}
	var m importMap
	if err := json.Unmarshal(raw, &m); err != nil {
		panic("uikit: importmap.json: " + err.Error())
	}
	b := strings.TrimSuffix(base, "/")
	out := importMap{Imports: map[string]string{}, Integrity: map[string]string{}}
	for k, v := range m.Imports {
		out.Imports[k] = strings.Replace(v, placeholder, b, 1)
	}
	for k, v := range m.Integrity {
		out.Integrity[strings.Replace(k, placeholder, b, 1)] = v
	}
	// json.Marshal escapes <, > and &, so the content can't close the script;
	// its map keys come out sorted, so the bytes (and the hash) are stable.
	content, err := json.Marshal(out)
	if err != nil {
		panic(err)
	}
	sum := sha256.Sum256(content)
	var t bytes.Buffer
	t.WriteString(`<script type="importmap">`)
	t.Write(content)
	t.WriteString(`</script>`)
	return template.HTML(t.String()), "'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'"
}
