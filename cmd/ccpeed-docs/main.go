// Command ccpeed-docs builds the kit's documentation site from its example
// pages: every examples/<component>/<variant>.html is shown live (in an
// iframe, under its own strict CSP) beside its source. The same files are
// the Playwright fixtures, so the docs cannot drift from what is tested.
//
// It writes site/ (index, one page per component, the mockups' gallery,
// copies of dist/ and examples/) and llms.txt at the repository's root.
package main

import (
	"bytes"
	"compress/gzip"
	"embed"
	"encoding/json"
	"flag"
	"fmt"
	"html/template"
	"io"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strings"
)

//go:embed templates/*.html templates/docs.css templates/docs.js
var tmplFS embed.FS

type Example struct {
	Path        string // examples/button/variants.html
	Component   string
	Title       string
	Description string
	Source      string // the body's markup, as written
	Height      string // a size class for the iframe
	Status      string // "native" (no module), "enhanced" (works without, better with) or "js" (needs a module)
	Modules     string // the modules it uses, e.g. "calendar.js"
}

type Component struct {
	Name     string
	Slug     string
	Examples []Example
}

// Status is the most script-dependent of its examples'.
func (c *Component) Status() string {
	rank := map[string]int{"native": 0, "enhanced": 1, "js": 2}
	st := "native"
	for _, e := range c.Examples {
		if rank[e.Status] > rank[st] {
			st = e.Status
		}
	}
	return st
}

// StatusLabel says the status in words.
func (c *Component) StatusLabel() string {
	return map[string]string{"native": "Native only", "enhanced": "Native, enhanced by JS", "js": "Needs JS"}[c.Status()]
}

// What each module is recognised by in an example, and whether the
// example still works without it (enhanced) or not (js).
var moduleUses = []struct {
	marker, module string
	required       bool
}{
	{"<ccp-stream", "stream.js", true}, {"<ccp-composer", "composer.js", false}, {"<ccp-copy", "copy.js", true},
	{"<ccp-sortable-table", "sortable-table.js", true}, {"<ccp-time", "time.js", false}, {"data-tooltip=", "tooltip.js", true},
	{"data-shortcut=", "shortcuts.js", true}, {"<ccp-command", "command.js", true}, {"<ccp-combobox", "command.js", false},
	{"<ccp-calendar", "calendar.js", true}, {`class="carousel`, "carousel.js", false}, {"resize-handle", "resizable.js", true},
	{"data-contextmenu=", "contextmenu.js", true}, {`class="menubar`, "roving.js", false}, {"<ccp-tags", "tags.js", false},
	{"<ccp-data-table", "data-table.js", false}, {"<ccp-kanban", "kanban.js", false}, {"data-sidebar-toggle", "shell.js", true},
	{`class="dropzone`, "dropzone.js", false}, {"data-demo-toast", "toast.js", true}, {`id="show-toast"`, "toast.js", true},
}

// Modules lists the modules its examples need, once each.
func (c *Component) Modules() string {
	seen := map[string]bool{}
	var out []string
	for _, e := range c.Examples {
		for _, m := range strings.Split(e.Modules, ",") {
			if m = strings.TrimSpace(m); m != "" && !seen[m] {
				seen[m] = true
				out = append(out, m)
			}
		}
	}
	return strings.Join(out, ", ")
}

type Module struct {
	Name      string
	Bytes, Gz int
	KB, GzKB  string
}

type Token struct {
	Name        string `json:"name"`
	Type        string `json:"type"`
	Light       string `json:"light"`
	Dark        string `json:"dark"`
	Description string `json:"description"`
}

var (
	reTitle   = regexp.MustCompile(`(?s)<title>(.*?)</title>`)
	reDesc    = regexp.MustCompile(`(?s)<meta name="description" content="(.*?)">`)
	reComp    = regexp.MustCompile(`(?s)<meta name="ccp-component" content="(.*?)">`)
	reStatus  = regexp.MustCompile(`(?s)<meta name="ccp-status" content="(.*?)">`)
	reBody    = regexp.MustCompile(`(?s)<body[^>]*>\n?(.*)</body>`)
	reSVG     = regexp.MustCompile(`(?s)<svg [^>]*>.*?</svg>`)
	unescaper = strings.NewReplacer("&amp;", "&", "&lt;", "<", "&gt;", ">", "&quot;", `"`, "&#39;", "'")
)

func main() {
	out := flag.String("out", "site", "the site to write")
	version := flag.String("version", "dev", "the release shown on every page (the flake passes version+commit)")
	flag.Parse()

	var comps []*Component
	byName := map[string]*Component{}
	var mockups []Example
	err := filepath.WalkDir("examples", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(p, ".html") {
			return err
		}
		if strings.HasPrefix(p, "examples/aae/") {
			if filepath.Base(p) != "index.html" {
				mockups = append(mockups, read(p))
			}
			return nil
		}
		ex := read(p)
		if ex.Component == "" {
			return nil
		}
		c := byName[ex.Component]
		if c == nil {
			c = &Component{Name: ex.Component, Slug: slug(ex.Component)}
			byName[ex.Component] = c
			comps = append(comps, c)
		}
		c.Examples = append(c.Examples, ex)
		return nil
	})
	must(err)
	// The shell first (every page starts there), then A to Z.
	sort.SliceStable(comps, func(i, j int) bool {
		if (comps[i].Name == "Shell") != (comps[j].Name == "Shell") {
			return comps[i].Name == "Shell"
		}
		return strings.ToLower(comps[i].Name) < strings.ToLower(comps[j].Name)
	})

	// The JS budget: every module's size, raw and gzipped.
	var mods []Module
	total := Module{Name: "Total"}
	jsFiles, err := filepath.Glob("dist/js/*.js")
	must(err)
	for _, f := range jsFiles {
		b, err := os.ReadFile(f)
		must(err)
		var z bytes.Buffer
		w, _ := gzip.NewWriterLevel(&z, gzip.BestCompression)
		_, _ = w.Write(b)
		_ = w.Close()
		m := Module{Name: filepath.Base(f), Bytes: len(b), Gz: z.Len()}
		total.Bytes += m.Bytes
		total.Gz += m.Gz
		mods = append(mods, m)
	}
	kb := func(n int) string { return fmt.Sprintf("%.1f KB", float64(n)/1024) }
	for i := range mods {
		mods[i].KB, mods[i].GzKB = kb(mods[i].Bytes), kb(mods[i].Gz)
	}
	total.KB, total.GzKB = kb(total.Bytes), kb(total.Gz)
	native := 0
	for _, c := range comps {
		if c.Status() == "native" {
			native++
		}
	}

	var tokens struct {
		Tokens []Token `json:"tokens"`
	}
	raw, err := os.ReadFile("dist/tokens.json")
	must(err)
	must(json.Unmarshal(raw, &tokens))

	must(os.RemoveAll(*out))
	must(os.MkdirAll(filepath.Join(*out, "components"), 0o755))
	must(copyTree("dist", filepath.Join(*out, "dist")))
	must(copyTree("examples", filepath.Join(*out, "examples")))
	for _, f := range []string{"docs.css", "docs.js"} {
		b, err := tmplFS.ReadFile("templates/" + f)
		must(err)
		must(os.WriteFile(filepath.Join(*out, f), b, 0o644))
	}
	// Swatches for the token table: classes, since style attributes are refused.
	var sw strings.Builder
	sw.WriteString("/* Generated by cmd/ccpeed-docs: one swatch class per colour token. */\n")
	for _, t := range tokens.Tokens {
		if t.Type == "color" {
			fmt.Fprintf(&sw, ".sw-%s { background: var(%s); }\n", strings.TrimPrefix(t.Name, "--"), t.Name)
		}
	}
	must(os.WriteFile(filepath.Join(*out, "swatches.css"), []byte(sw.String()), 0o644))

	tmpl := template.Must(template.New("").Funcs(template.FuncMap{
		"swatch": func(name string) string { return "sw-" + strings.TrimPrefix(name, "--") },
	}).ParseFS(tmplFS, "templates/*.html"))

	data := map[string]any{"Components": comps, "Tokens": tokens.Tokens, "Mockups": mockups, "Modules": mods, "Total": total, "Native": native, "Version": *version}
	write := func(name, page string, d map[string]any) {
		var b bytes.Buffer
		must(tmpl.ExecuteTemplate(&b, page, d))
		must(os.WriteFile(filepath.Join(*out, name), b.Bytes(), 0o644))
	}
	write("index.html", "index.html", merge(data, map[string]any{"Root": "", "Title": "CCPEED-uikit"}))
	write(filepath.Join("components", "index.html"), "components.html", merge(data, map[string]any{"Root": "../", "Title": "Components"}))
	for _, c := range comps {
		write(filepath.Join("components", c.Slug+".html"), "component.html", merge(data, map[string]any{"Root": "../", "Title": c.Name, "C": c}))
	}

	// llms.txt: discovery for agents (llmstxt.org).
	var l strings.Builder
	l.WriteString("# CCPEED-uikit\n\n> The Cooper Cameron Partnership for Enacting Exciting Design: a native-first, framework-agnostic design system. Plain CSS in cascade layers on the browser's own elements, shadcn/ui's token names, a few light-DOM custom elements. Works under script-src 'self'; style-src 'self'.\n\n")
	l.WriteString("Read AGENTS.md first: the rules (must, must not), invalid combinations, and the manual checks.\n\n## Reference\n\n")
	l.WriteString("- [AGENTS.md](AGENTS.md): rules for agents writing pages with the kit\n- [tokens.json](dist/tokens.json): every custom property, light and dark, with its use\n- [custom-elements.json](dist/custom-elements.json): the custom elements, attributes and events\n- [README.md](README.md): the name and the principles\n\n## Components (one canonical example each; the HTML is the documentation)\n\n")
	for _, c := range comps {
		for _, e := range c.Examples {
			st := map[string]string{"native": "native, no script", "enhanced": "works without script; enhanced by " + e.Modules, "js": "needs " + e.Modules}[e.Status]
			fmt.Fprintf(&l, "- [%s: %s](%s) (%s): %s\n", c.Name, e.Title, e.Path, st, e.Description)
		}
	}
	l.WriteString("\n## Mockups of the agents' page\n\n")
	for _, m := range mockups {
		fmt.Fprintf(&l, "- [%s](%s): %s\n", m.Title, m.Path, m.Description)
	}
	must(os.WriteFile("llms.txt", []byte(l.String()), 0o644))
	b, err := os.ReadFile("llms.txt")
	must(err)
	must(os.WriteFile(filepath.Join(*out, "llms.txt"), b, 0o644))
	log.Printf("site: %d components, %d mockups", len(comps), len(mockups))
}

func merge(a, b map[string]any) map[string]any {
	m := map[string]any{}
	for k, v := range a {
		m[k] = v
	}
	for k, v := range b {
		m[k] = v
	}
	return m
}

func read(p string) Example {
	b, err := os.ReadFile(p)
	must(err)
	s := string(b)
	ex := Example{Path: filepath.ToSlash(p)}
	if m := reTitle.FindStringSubmatch(s); m != nil {
		t := unescaper.Replace(m[1])
		t = strings.TrimSuffix(t, " · CCPEED-uikit")
		if i := strings.Index(t, ": "); i >= 0 {
			t = t[i+2:]
		}
		ex.Title = t
	}
	if m := reDesc.FindStringSubmatch(s); m != nil {
		ex.Description = unescaper.Replace(m[1])
	}
	if m := reComp.FindStringSubmatch(s); m != nil {
		ex.Component = m[1]
	}
	if m := reBody.FindStringSubmatch(s); m != nil {
		// Icons are noise in the source view: show them as <svg …/>.
		ex.Source = strings.TrimRight(reSVG.ReplaceAllString(m[1], `<svg …/>`), "\n")
	}
	ex.Status = "native"
	var mods []string
	for _, u := range moduleUses {
		if !strings.Contains(s, u.marker) || slices.Contains(mods, u.module) {
			continue
		}
		mods = append(mods, u.module)
		if u.required {
			ex.Status = "js"
		} else if ex.Status == "native" {
			ex.Status = "enhanced"
		}
	}
	ex.Modules = strings.Join(mods, ", ")
	if m := reStatus.FindStringSubmatch(s); m != nil {
		ex.Status = m[1]
	}
	ex.Height = "h-md"
	switch {
	case ex.Component == "Shell":
		ex.Height = "h-xl"
	case strings.Contains(ex.Source, `class="thread"`), ex.Component == "Approval", ex.Component == "Form":
		ex.Height = "h-lg"
	case ex.Component == "Badge", ex.Component == "Tooltip", ex.Component == "Toast", ex.Component == "Button":
		ex.Height = "h-sm"
	}
	return ex
}

func slug(s string) string { return strings.ToLower(strings.ReplaceAll(s, " ", "-")) }

func must(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func copyTree(src, dst string) error {
	return filepath.WalkDir(src, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel, _ := filepath.Rel(src, p)
		target := filepath.Join(dst, rel)
		if d.IsDir() {
			return os.MkdirAll(target, 0o755)
		}
		in, err := os.Open(p)
		if err != nil {
			return err
		}
		defer in.Close()
		o, err := os.Create(target)
		if err != nil {
			return err
		}
		defer o.Close()
		_, err = io.Copy(o, in)
		return err
	})
}
