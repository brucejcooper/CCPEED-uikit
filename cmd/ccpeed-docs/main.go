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
	Status      string // "native" (no module), "enhanced" (works without, better with) or "js" (needs a custom element)
	Modules     string // the modules it imports, e.g. "calendar.js"
}

// release is the kit's version (package.json): the path apps serve it at.
var release = func() string {
	var p struct {
		Version string `json:"version"`
	}
	if b, err := os.ReadFile("package.json"); err == nil {
		_ = json.Unmarshal(b, &p)
	}
	if p.Version == "" {
		return "0.0.0"
	}
	return p.Version
}()

// Scripts are the exact lines an app's page adds for this example, with the
// kit served at /ui/<release>/ (uikit.Mount).
func (e Example) Scripts() string {
	if e.Modules == "" {
		return ""
	}
	var b strings.Builder
	for _, m := range strings.Split(e.Modules, ", ") {
		fmt.Fprintf(&b, "<script type=\"module\" src=\"/ui/%s/js/%s\"></script>\n", release, m)
	}
	return strings.TrimRight(b.String(), "\n")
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
	return map[string]string{"native": "Native only", "enhanced": "Native + opt-in enhancement", "js": "Custom element"}[c.Status()]
}

// What each module is recognised by in a page, and whether the page still
// works without it (enhanced: native, the element or attribute opts in to
// more) or not (js: the custom element does the work). A page imports
// exactly the modules its markers name; each module imports its own
// dependencies.
var moduleUses = []struct {
	marker, module string
	required       bool
}{
	{"<ccp-stream", "stream.js", true}, {"<ccp-composer", "composer.js", false}, {"<ccp-copy", "copy.js", true},
	{"<ccp-sortable-table", "sortable-table.js", true}, {"<ccp-time", "time.js", false}, {"<ccp-tooltip", "tooltip.js", true},
	{"<ccp-shortcuts", "shortcuts.js", true}, {"<ccp-command", "command.js", true}, {"<ccp-combobox", "command.js", false},
	{"<ccp-calendar", "calendar.js", true}, {"<ccp-carousel", "carousel.js", false}, {"<ccp-resizable", "resizable.js", true},
	{"<ccp-context-menu", "contextmenu.js", true}, {"<ccp-menu", "menu.js", false}, {"<ccp-toolbar", "menu.js", false},
	{"<ccp-fan", "fan.js", false},
	{"<ccp-tags", "tags.js", false}, {"<ccp-data-table", "data-table.js", false}, {"<ccp-kanban", "kanban.js", false},
	{"data-sidebar-toggle", "shell.js", true}, {"<ccp-shell", "shell.js", false}, {"<ccp-dropzone", "dropzone.js", false},
	{"<ccp-toaster", "toast.js", true}, {"data-ccp-dialog", "dialog.js", false}, {"<ccp-pr-status", "pr-status.js", false},
}

// modulesFor says which modules a page's markup needs (sorted), and its status.
func modulesFor(s string) (mods []string, status string) {
	status = "native"
	for _, u := range moduleUses {
		if !strings.Contains(s, u.marker) {
			continue
		}
		if !slices.Contains(mods, u.module) {
			mods = append(mods, u.module)
		}
		if u.required {
			status = "js"
		} else if status == "native" {
			status = "enhanced"
		}
	}
	sort.Strings(mods)
	return mods, status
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
	Path      string // a page's (the per-page budget)
	Files     string // a page's modules, with their imports
	Bytes, Gz int
	KB, GzKB  string
}

var reImport = regexp.MustCompile(`(?m)^(?:import|export)\b[^;\n]*?["']\./([\w.-]+\.js)["']`)

// deps reads each module's imports of the others.
func deps(dir string) map[string][]string {
	g := map[string][]string{}
	files, err := filepath.Glob(filepath.Join(dir, "*.js"))
	must(err)
	for _, f := range files {
		b, err := os.ReadFile(f)
		must(err)
		for _, m := range reImport.FindAllStringSubmatch(string(b), -1) {
			g[filepath.Base(f)] = append(g[filepath.Base(f)], m[1])
		}
	}
	return g
}

// closure is mods and everything they import, sorted.
func closure(mods []string, g map[string][]string) []string {
	seen := map[string]bool{}
	var walk func(string)
	walk = func(m string) {
		if seen[m] {
			return
		}
		seen[m] = true
		for _, d := range g[m] {
			walk(d)
		}
	}
	for _, m := range mods {
		walk(m)
	}
	out := make([]string, 0, len(seen))
	for m := range seen {
		out = append(out, m)
	}
	sort.Strings(out)
	return out
}

var (
	reKitScript = regexp.MustCompile(`(?m)^<script type="module" src="(?:\.\./)*dist/js/[\w.-]+"></script>\n`)
	reRoot      = regexp.MustCompile(`href="((?:\.\./)*)dist/ccpeed\.css"`)
)

// fixImports makes an example page import exactly the modules its body uses,
// one <script type="module"> each, before examples/example.js (or </head>).
func fixImports(s string) string {
	m := reRoot.FindStringSubmatch(s)
	b := reBody.FindStringSubmatch(s)
	if m == nil || b == nil {
		return s
	}
	mods, _ := modulesFor(b[1])
	var lines strings.Builder
	for _, mod := range mods {
		fmt.Fprintf(&lines, "<script type=\"module\" src=\"%sdist/js/%s\"></script>\n", m[1], mod)
	}
	s = reKitScript.ReplaceAllString(s, "")
	at := strings.Index(s, `<script type="module" src="`+m[1]+`examples/example.js">`)
	if at < 0 {
		at = strings.Index(s, "</head>")
	}
	return s[:at] + lines.String() + s[at:]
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
	imports := flag.Bool("imports", false, "rewrite each example's module scripts to what its markup uses, and stop")
	flag.Parse()

	if *imports {
		n := 0
		must(filepath.WalkDir("examples", func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || !strings.HasSuffix(p, ".html") {
				return err
			}
			b, err := os.ReadFile(p)
			if err != nil {
				return err
			}
			if fixed := fixImports(string(b)); fixed != string(b) {
				n++
				return os.WriteFile(p, []byte(fixed), 0o644)
			}
			return nil
		}))
		log.Printf("imports: %d pages rewritten", n)
		return
	}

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
	byFile := map[string]Module{}
	for _, m := range mods {
		byFile[m.Name] = m
	}
	graph := deps("dist/js")
	// What each mockup of the agents' page loads: its modules and theirs.
	var pages []Module
	for _, m := range mockups {
		b, err := os.ReadFile(m.Path)
		must(err)
		body := string(b)
		if mm := reBody.FindStringSubmatch(body); mm != nil {
			body = mm[1]
		}
		direct, _ := modulesFor(body)
		all := closure(direct, graph)
		pg := Module{Name: m.Title, Path: m.Path, Files: strings.Join(all, ", ")}
		for _, f := range all {
			pg.Bytes += byFile[f].Bytes
			pg.Gz += byFile[f].Gz
		}
		pg.KB, pg.GzKB = kb(pg.Bytes), kb(pg.Gz)
		pages = append(pages, pg)
	}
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

	data := map[string]any{"Components": comps, "Tokens": tokens.Tokens, "Mockups": mockups, "Modules": mods, "Total": total, "Native": native, "Version": *version, "Pages": pages, "Release": release}
	write := func(name, page string, d map[string]any) {
		var b bytes.Buffer
		must(tmpl.ExecuteTemplate(&b, page, d))
		// The page imports only what it uses, like an app's page would.
		html := b.String()
		used, _ := modulesFor(html)
		var sc strings.Builder
		for _, m := range used {
			fmt.Fprintf(&sc, "<script type=\"module\" src=\"%sdist/js/%s\"></script>\n", d["Root"], m)
		}
		html = strings.Replace(html, "<meta name=\"ccp-scripts\">\n", sc.String(), 1)
		must(os.WriteFile(filepath.Join(*out, name), []byte(html), 0o644))
	}
	write("index.html", "index.html", merge(data, map[string]any{"Root": "", "Title": "CCPEED-uikit"}))
	write("go.html", "go.html", merge(data, map[string]any{"Root": "", "Title": "Using the kit from a Go server"}))
	write("scripts.html", "scripts.html", merge(data, map[string]any{"Root": "", "Title": "Using it with plain script tags"}))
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
			st := map[string]string{"native": "native, no script", "enhanced": "native, with an opt-in enhancement: " + e.Modules, "js": "a custom element: " + e.Modules}[e.Status]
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
	body := s
	if m := reBody.FindStringSubmatch(s); m != nil {
		body = m[1]
	}
	mods, status := modulesFor(body)
	ex.Status = status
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
