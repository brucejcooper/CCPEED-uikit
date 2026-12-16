package uikit

import (
	"encoding/xml"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// iconSources are the symbols of icons/lucide.svg (Lucide's whole set) by id,
// each as the lines between its <symbol> tags, as scripts/sprite.sh copies them.
func iconSources(t *testing.T) (map[string]string, []string) {
	t.Helper()
	b, err := os.ReadFile("icons/lucide.svg")
	if err != nil {
		t.Fatal(err)
	}
	re := regexp.MustCompile(`(?s)<symbol id="([a-z0-9-]+)" viewBox="0 0 24 24">\n(.*?)\n\s*</symbol>`)
	m := map[string]string{}
	var order []string
	for _, s := range re.FindAllStringSubmatch(string(b), -1) {
		if _, dup := m[s[1]]; dup {
			t.Fatalf("icons/lucide.svg has %q twice", s[1])
		}
		m[s[1]] = s[2]
		order = append(order, s[1])
	}
	if len(m) < 1000 {
		t.Fatalf("icons/lucide.svg has only %d icons: is it Lucide's whole sprite?", len(m))
	}
	return m, order
}

// The sprite in dist/ is what icons/lucide.svg makes: every icon of Lucide, the
// same shapes, in the same order (scripts/sprite.sh, run by the build), with
// both licences in full.
func TestIconSpriteIsCurrent(t *testing.T) {
	b, err := fs.ReadFile(FS, "icons.svg")
	if err != nil {
		t.Fatal(err)
	}
	sprite := string(b)
	src, order := iconSources(t)
	re := regexp.MustCompile(`(?s)<symbol id="([a-z0-9-]+)" viewBox="0 0 24 24"[^>]*>\n(.*?)\n\s*</symbol>`)
	var got []string
	for _, m := range re.FindAllStringSubmatch(sprite, -1) {
		got = append(got, m[1])
		want, ok := src[m[1]]
		switch {
		case !ok:
			t.Errorf("dist/icons.svg has %q, which is not in icons/lucide.svg: rebuild", m[1])
		case want != m[2]:
			t.Errorf("dist/icons.svg's %q differs from icons/lucide.svg: rebuild", m[1])
		}
	}
	if strings.Join(got, " ") != strings.Join(order, " ") {
		t.Errorf("dist/icons.svg has %d icons, icons/lucide.svg has %d (or in another order): rebuild", len(got), len(order))
	}
	// The served sprite carries both licences in full (ISC for Lucide, MIT for
	// the Feather glyphs), so an unserved NOTICE is not the only copy.
	for _, want := range []string{"Lucide Icons and Contributors", "THE SOFTWARE IS PROVIDED \"AS IS\" AND THE AUTHOR DISCLAIMS", "Cole Bemis", "Permission is hereby granted, free of charge", "The above copyright notice and this permission notice shall be included in all", "airplay, alert-circle"} {
		if !strings.Contains(sprite, want) {
			t.Errorf("dist/icons.svg must carry the full licence texts: missing %q", want)
		}
	}
	if err := xml.Unmarshal(b, new(struct{})); err != nil {
		t.Errorf("dist/icons.svg is not well-formed XML (a double hyphen in the comment?): %v", err)
	}
	// An alias is a symbol that uses another: its target must exist.
	for _, m := range regexp.MustCompile(`<use href="#([a-z0-9-]+)"`).FindAllStringSubmatch(sprite, -1) {
		if _, ok := src[m[1]]; !ok {
			t.Errorf("an icon uses #%s, which is not in the sprite", m[1])
		}
	}
}

// Every icon a page, template, generator or module names is in the sprite.
func TestIconsUsedExist(t *testing.T) {
	src, _ := iconSources(t)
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
					t.Errorf("%s uses icon %q, which is not in Lucide's set (icons/lucide.svg; names at lucide.dev/icons)", p, n)
				}
			}
			return nil
		})
	}
	if used < 100 {
		t.Errorf("found only %d icon uses: has the markup changed? update this test", used)
	}
}
