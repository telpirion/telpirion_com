package internal

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLoadSkills(t *testing.T) {
	tmp := t.TempDir()
	skillDir := filepath.Join(tmp, "writing", "sample-skill")
	if err := os.MkdirAll(skillDir, 0o755); err != nil {
		t.Fatal(err)
	}
	skillMD := "---\r\n" +
		"name: sample-skill\r\n" +
		"description: >-\r\n" +
		"  A concise sample\r\n" +
		"  skill description.\r\n" +
		"license: Apache-2.0\r\n" +
		"metadata:\r\n" +
		"  category: writing\r\n" +
		"  tags: \"docs, voice\"\r\n" +
		"  author: Eric Schmidt (@telpirion)\r\n" +
		"  version: \"1.0.0\"\r\n" +
		"  updated: \"2026-12-17\"\r\n" +
		"  catalog: https://telpirion.com/skills\r\n" +
		"---\r\n\r\n" +
		"# Sample Skill\r\n\r\n" +
		"See [guide.md](guide.md) for details.\r\n"
	if err := os.WriteFile(filepath.Join(skillDir, "SKILL.md"), []byte(skillMD), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(skillDir, "guide.md"), []byte("# Guide\n\nBack to [SKILL.md](SKILL.md).\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	byID, list, err := LoadSkills(tmp)
	if err != nil {
		t.Fatalf("LoadSkills failed: %v", err)
	}
	if len(list) != 1 {
		t.Fatalf("len(list) = %d, want 1", len(list))
	}
	s, ok := byID["sample-skill"]
	if !ok {
		t.Fatalf("missing sample-skill in map")
	}
	if s.Title != "Sample Skill" || s.CategoryLabel != "Writing" || s.Description != "A concise sample skill description." {
		t.Fatalf("unexpected skill metadata: %+v", s)
	}
	if s.InstallCmd != "npx skills add telpirion/skills --skill sample-skill -y" {
		t.Fatalf("unexpected InstallCmd: %q", s.InstallCmd)
	}
	if strings.Contains(string(s.Rendered), "<h1") {
		t.Errorf("expected leading H1 to be stripped from rendered body, got %q", string(s.Rendered))
	}
	if !strings.Contains(string(s.Rendered), `/skills/sample-skill/guide`) {
		t.Errorf("expected relative guide.md link to be rewritten, got %q", string(s.Rendered))
	}
	doc, ok := s.DocsBySlug["guide"]
	if !ok {
		t.Fatalf("missing companion doc 'guide'")
	}
	if !strings.Contains(string(doc.Rendered), `href="/skills/sample-skill"`) {
		t.Errorf("expected SKILL.md back-link to be rewritten, got %q", string(doc.Rendered))
	}
}

func TestLoadSkillsRejectsInvalidName(t *testing.T) {
	tmp := t.TempDir()
	dir := filepath.Join(tmp, "writing", "bad")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "SKILL.md"), []byte("---\nname: ../escape\n---\n# Bad\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, _, err := LoadSkills(tmp); err == nil {
		t.Fatalf("expected error for invalid skill name")
	}
}

func TestRenderLLMsTxtIncludesSkillsAndStudy(t *testing.T) {
	out := RenderLLMsTxt(LLMsData{
		Origin: "https://example.com",
		Skills: []SkillMetadata{
			{ID: "my-brief-style", Name: "my-brief-style", Description: "Short brief."},
		},
		Study: []StudyMetadata{
			{ListItemMetadata: ListItemMetadata{Title: "GoPractice", Url: "https://github.com/telpirion/GoPractice", Description: "Go katas."}, Language: "Go"},
		},
	})
	for _, want := range []string{
		"- [AI Skills](https://example.com/skills):",
		"- [Coding Study](https://example.com/study):",
		"## AI Skills",
		"- [my-brief-style](https://example.com/skills/my-brief-style.md): Short brief.",
		"## Coding Study",
		"- [GoPractice](https://github.com/telpirion/GoPractice): Go katas.",
		"https://github.com/telpirion/skills",
	} {
		if !strings.Contains(out, want) {
			t.Errorf("missing %q in:\n%s", want, out)
		}
	}
}

func TestLoadStudyItemsValidatesOptionalURLs(t *testing.T) {
	tmp := t.TempDir()
	manifest := filepath.Join(tmp, "manifest.jsonl")
	content := `{"id":"ok","title":"GoPractice","language":"Go","url":"https://github.com/telpirion/GoPractice","guideUrl":"https://telpirion.github.io/GoPractice/","cloudShellUrl":"https://shell.cloud.google.com/?cloudshell_git_repo=https://github.com/telpirion/GoPractice&page=editor"}` + "\n" +
		`{"id":"bad","title":"Bad","language":"Go","url":"https://github.com/telpirion/Bad","guideUrl":"javascript:alert(1)","cloudShellUrl":"https://evil.example/?cloudshell_git_repo=foo"}` + "\n"
	if err := os.WriteFile(manifest, []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
	items, err := LoadStudyItems(manifest)
	if err != nil {
		t.Fatalf("LoadStudyItems: %v", err)
	}
	if len(items) != 2 {
		t.Fatalf("len(items) = %d, want 2", len(items))
	}
	if items[0].GuideUrl == "" || items[0].CloudShellUrl == "" {
		t.Errorf("expected valid optional URLs to be preserved: %+v", items[0])
	}
	if items[1].GuideUrl != "" || items[1].CloudShellUrl != "" {
		t.Errorf("expected unsafe optional URLs to be stripped: %+v", items[1])
	}
}
