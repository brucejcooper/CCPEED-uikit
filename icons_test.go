package uikit

import (
	"encoding/xml"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"testing"
)

// iconSources are the icons/*.svg files by name, each as the shapes between
// its <svg> tags, as scripts/sprite.sh writes them into a symbol.
func iconSources(t *testing.T) map[string]string {
	t.Helper()
	files, err := filepath.Glob("icons/*.svg")
	if err != nil || len(files) == 0 {
		t.Fatalf("icons/*.svg: %v (%d files)", err, len(files))
	}
	m := map[string]string{}
	for _, f := range files {
		b, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		lines := strings.Split(strings.TrimRight(string(b), "\n"), "\n")
		m[strings.TrimSuffix(filepath.Base(f), ".svg")] = strings.Join(lines[1:len(lines)-1], "\n")
	}
	return m
}

// The sprite in dist/ is what icons/ makes: the same icons, the same shapes,
// in name order (scripts/sprite.sh, run by the build).
func TestIconSpriteIsCurrent(t *testing.T) {
	b, err := fs.ReadFile(FS, "icons.svg")
	if err != nil {
		t.Fatal(err)
	}
	sprite := string(b)
	src := iconSources(t)
	re := regexp.MustCompile(`(?s)<symbol id="([a-z0-9-]+)"[^>]*>\n(.*?)\n</symbol>`)
	var order []string
	for _, m := range re.FindAllStringSubmatch(sprite, -1) {
		order = append(order, m[1])
		want, ok := src[m[1]]
		switch {
		case !ok:
			t.Errorf("dist/icons.svg has %q, which is not in icons/: rebuild", m[1])
		case want != m[2]:
			t.Errorf("dist/icons.svg's %q differs from icons/%s.svg: rebuild", m[1], m[1])
		}
	}
	if len(order) != len(src) {
		t.Errorf("dist/icons.svg has %d icons, icons/ has %d: rebuild", len(order), len(src))
	}
	if !sort.StringsAreSorted(order) {
		t.Errorf("dist/icons.svg is not in name order: %v", order)
	}
	// The served sprite carries both licences in full (ISC for Lucide, MIT for
	// the Feather glyphs), so an unserved NOTICE is not the only copy.
	for _, want := range []string{"Lucide Icons and Contributors", "THE SOFTWARE IS PROVIDED \"AS IS\" AND THE AUTHOR DISCLAIMS", "Cole Bemis", "Permission is hereby granted, free of charge", "The above copyright notice and this permission notice shall be included in all"} {
		if !strings.Contains(sprite, want) {
			t.Errorf("dist/icons.svg must carry the full licence texts: missing %q", want)
		}
	}
	if err := xml.Unmarshal(b, new(struct{})); err != nil {
		t.Errorf("dist/icons.svg is not well-formed XML (a double hyphen in the comment?): %v", err)
	}
}

// Every icon a page, template, generator or module names is in the sprite.
func TestIconsUsedExist(t *testing.T) {
	src := iconSources(t)
	patterns := []*regexp.Regexp{
		regexp.MustCompile(`icons\.svg#([a-z0-9-]+)`),  // pages and templates
		regexp.MustCompile(`\bico ([a-z0-9-]+)\)`),     // scripts/icons.sh
		regexp.MustCompile(`\bicon\("([a-z0-9-]+)"\)`), // modules
	}
	toastIcons := regexp.MustCompile(`(?m)^const ICONS = \{(.*)\};`)
	toastValue := regexp.MustCompile(`: "([a-z0-9-]+)"`)
	used := 0
	for _, root := range []string{"examples", "cmd/ccpeed-docs/templates", "scripts", "js"} {
		_ = filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || p == "scripts/example-page.sh" || !strings.HasSuffix(p, ".html") && !strings.HasSuffix(p, ".sh") && !strings.HasSuffix(p, ".js") {
				return nil
			}
			b, _ := os.ReadFile(p)
			s := string(b)
			names := []string{}
			for _, re := range patterns {
				for _, m := range re.FindAllStringSubmatch(s, -1) {
					names = append(names, m[1])
				}
			}
			if p == "js/toast.js" {
				for _, m := range toastIcons.FindAllStringSubmatch(s, -1) {
					for _, v := range toastValue.FindAllStringSubmatch(m[1], -1) {
						names = append(names, v[1])
					}
				}
			}
			for _, n := range names {
				used++
				if _, ok := src[n]; !ok {
					t.Errorf("%s uses icon %q, which is not in icons/ (add it: see icons/README.md)", p, n)
				}
			}
			return nil
		})
	}
	if used < 100 {
		t.Errorf("found only %d icon uses: has the markup changed? update this test", used)
	}
}
