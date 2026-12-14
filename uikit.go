// Package uikit is CCPEED-uikit's built files (dist/) for Go servers: the
// CSS, the JS modules, tokens.json and custom-elements.json, embedded.
//
//	mux.Handle("/ui/v0/", http.StripPrefix("/ui/v0", uikit.Handler()))
//
// then, in a page served with script-src 'self'; style-src 'self':
//
//	<link rel="stylesheet" href="/ui/v0/ccpeed.css">
//	<script type="module" src="/ui/v0/js/ccpeed.js"></script>
//
// Serve it under a path that names the major version, and treat a change
// of version as a change of path: the files are cached immutably.
package uikit

import (
	"embed"
	"io/fs"
	"mime"
	"net/http"
)

// Version is the kit's version; it follows the repository's semver tags.
const Version = "0.3.0"

//go:embed dist
var dist embed.FS

// FS is dist/ with the prefix removed: ccpeed.css, ccpeed.min.css,
// js/*.js, tokens.json, custom-elements.json.
var FS fs.FS

func init() {
	var err error
	FS, err = fs.Sub(dist, "dist")
	if err != nil {
		panic(err)
	}
	_ = mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
}

// Handler serves FS with long-lived caching and nosniff. Mount it under a
// versioned path with http.StripPrefix.
func Handler() http.Handler {
	files := http.FileServerFS(FS)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		files.ServeHTTP(w, r)
	})
}
