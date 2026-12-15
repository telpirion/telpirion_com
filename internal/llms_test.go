package internal

import (
	"strings"
	"testing"
)

func TestRenderLLMsTxt(t *testing.T) {
	out := RenderLLMsTxt(LLMsData{
		Origin: "https://example.com/",
		Title:  "telpirion.com\n",
		Blogs: []BlogMetadata{
			{
				Title:       "Hello [World]",
				Description: "First line\n  second line",
				Date:        "2026-12-14",
				Slug:        "hello-(world)",
				State:       "published",
			},
			{
				Title: "Secret Draft",
				Slug:  "secret-draft",
				State: "unpublished",
			},
			{
				Title: "Missing Slug",
				State: "published",
			},
		},
		Apps: []ListItemMetadata{
			{ID: "app-one", Title: "App One", Description: "Has about", About: "./content/apps/one.md"},
			{ID: "app-two", Title: "App Two", Description: "No about"},
		},
		Games: []GameMetadata{
			{ListItemMetadata: ListItemMetadata{ID: "game-zeta", Title: "Zeta", Description: "Last"}, About: "./content/games/z.md"},
			{ListItemMetadata: ListItemMetadata{ID: "game-alpha", Title: "Alpha", Description: "First"}, About: "./content/games/a.md"},
		},
	})

	lines := strings.Split(out, "\n")
	if lines[0] != "# telpirion.com" {
		t.Fatalf("first line = %q, want %q", lines[0], "# telpirion.com")
	}
	if !strings.HasPrefix(lines[2], "> ") {
		t.Fatalf("third line = %q, expected blockquote summary", lines[2])
	}

	wantSubstrings := []string{
		"## Core Pages",
		"- [About](https://example.com/about.md):",
		"- [Resume](https://example.com/resume.md):",
		"## Blog Posts",
		"- [Hello \\[World\\]](https://example.com/blog/hello-%28world%29.md): First line second line (2026-12-14)",
		"## Apps",
		"- [App One](https://example.com/apps/app-one/about.md): Has about",
		"- [App Two](https://example.com/apps/app-two): No about",
		"## Games",
		"## Profiles & Source",
		"https://github.com/telpirion",
	}
	for _, want := range wantSubstrings {
		if !strings.Contains(out, want) {
			t.Errorf("output missing %q\nfull output:\n%s", want, out)
		}
	}

	for _, forbidden := range []string{"Secret Draft", "secret-draft", "Missing Slug"} {
		if strings.Contains(out, forbidden) {
			t.Errorf("output unexpectedly contained %q", forbidden)
		}
	}

	alphaIdx := strings.Index(out, "game-alpha")
	zetaIdx := strings.Index(out, "game-zeta")
	if alphaIdx == -1 || zetaIdx == -1 || alphaIdx >= zetaIdx {
		t.Errorf("expected games sorted by ID (alpha=%d, zeta=%d)", alphaIdx, zetaIdx)
	}
}

func TestRenderLLMsTxtDefaultsAndEmptySections(t *testing.T) {
	out := RenderLLMsTxt(LLMsData{Origin: "https://example.com"})
	if !strings.HasPrefix(out, "# telpirion.com\n\n> ") {
		t.Fatalf("unexpected header:\n%s", out)
	}
	for _, emptyHeading := range []string{"## Blog Posts", "## Apps", "## Games"} {
		if strings.Contains(out, emptyHeading) {
			t.Errorf("unexpected empty section %q", emptyHeading)
		}
	}
}

func TestFormatBlogMarkdown(t *testing.T) {
	meta := BlogMetadata{
		Title:       "My Post",
		Description: "Line one\nline two",
		Date:        "2026-12-15",
	}
	got := FormatBlogMarkdown(meta, []byte("\n\nBody **text**.\n\n"))
	want := "# My Post\n\n> Line one line two\n\nPublished: 2026-12-15\n\nBody **text**.\n"
	if got != want {
		t.Fatalf("got:\n%q\nwant:\n%q", got, want)
	}
}
