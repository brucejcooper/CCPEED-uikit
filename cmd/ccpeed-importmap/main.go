// Command ccpeed-importmap writes dist/importmap.json: an import map naming
// every module @ccpeed/uikit/<module>.js, with the integrity (sha384) of
// each, under a placeholder base that uikit.ImportMap fills in. Every module
// is listed, so the integrity also covers modules reached by a relative
// import from another (they resolve to the same URLs).
//
//	ccpeed-importmap -dir dist
package main

import (
	"crypto/sha512"
	"encoding/base64"
	"encoding/json"
	"flag"
	"log"
	"os"
	"path/filepath"
)

// Base is the placeholder for where the kit is served (no trailing slash).
const Base = "{base}"

type importMap struct {
	Imports   map[string]string `json:"imports"`
	Integrity map[string]string `json:"integrity"`
}

func main() {
	dir := flag.String("dir", "dist", "the built kit")
	flag.Parse()
	files, err := filepath.Glob(filepath.Join(*dir, "js", "*.js"))
	if err != nil || len(files) == 0 {
		log.Fatalf("no modules in %s/js: %v", *dir, err)
	}
	m := importMap{Imports: map[string]string{}, Integrity: map[string]string{}}
	for _, f := range files {
		b, err := os.ReadFile(f)
		if err != nil {
			log.Fatal(err)
		}
		name := filepath.Base(f)
		url := Base + "/js/" + name
		sum := sha512.Sum384(b)
		m.Imports["@ccpeed/uikit/"+name] = url
		m.Integrity[url] = "sha384-" + base64.StdEncoding.EncodeToString(sum[:])
	}
	out, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		log.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(*dir, "importmap.json"), append(out, '\n'), 0o644); err != nil {
		log.Fatal(err)
	}
}
