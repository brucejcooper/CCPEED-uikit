package main

import (
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

// Every example imports exactly the modules its markup uses: a page imports
// only what it needs, and nothing it needs is missing.
func TestExamplesImportWhatTheyUse(t *testing.T) {
	root := filepath.Join("..", "..", "examples")
	n := 0
	err := filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(p, ".html") {
			return err
		}
		b, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		n++
		if strings.Contains(string(b), "dist/js/ccpeed.js") {
			t.Errorf("%s imports ccpeed.js (every module); import what it uses", p)
		}
		if fixImports(string(b)) != string(b) {
			t.Errorf("%s: its module scripts don't match what it uses; run scripts/imports.sh", p)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if n < 80 {
		t.Fatalf("only %d examples found", n)
	}
}

// Each module's imports are relative, and resolve.
func TestModuleImportsResolve(t *testing.T) {
	g := deps(filepath.Join("..", "..", "js"))
	for m, ds := range g {
		for _, d := range ds {
			if _, err := os.Stat(filepath.Join("..", "..", "js", d)); err != nil {
				t.Errorf("%s imports %s: %v", m, d, err)
			}
		}
	}
	if !strings.Contains(strings.Join(g["contextmenu.js"], ","), "menu.js") {
		t.Errorf("contextmenu.js should import menu.js; deps read: %v", g)
	}
}

// ccpeed.js (every module, for trying the kit out) really is every module,
// so the no-side-effects test that imports it covers them all.
func TestCcpeedImportsEveryModule(t *testing.T) {
	g := deps(filepath.Join("..", "..", "js"))
	files, err := filepath.Glob(filepath.Join("..", "..", "js", "*.js"))
	if err != nil {
		t.Fatal(err)
	}
	all := closure([]string{"ccpeed.js"}, g)
	for _, f := range files {
		if m := filepath.Base(f); !slices.Contains(all, m) {
			t.Errorf("ccpeed.js does not import %s (or anything that does)", m)
		}
	}
}
