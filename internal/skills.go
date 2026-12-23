package internal

import (
	"bytes"
	"encoding/json"
	"fmt"
	"html/template"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"gopkg.in/yaml.v2"
)

const skillsRepoBaseURL = "https://github.com/telpirion/skills"

var (
	skillIDPattern   = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
	docSlugPattern   = regexp.MustCompile(`^[a-zA-Z0-9._-]+$`)
	categoryLabelMap = map[string]string{
		"writing":   "Writing",
		"workflows": "Workflows",
		"coding":    "Engineering",
		"design":    "Design",
		"game-dev":  "Games",
		"media":     "GenAI",
	}
)

type rawSkillFrontMatter struct {
	Name        string `yaml:"name"`
	Description string `yaml:"description"`
	License     string `yaml:"license"`
	Metadata    struct {
		Category string `yaml:"category"`
		Tags     string `yaml:"tags"`
		Author   string `yaml:"author"`
		Version  string `yaml:"version"`
		Updated  string `yaml:"updated"`
		Catalog  string `yaml:"catalog"`
	} `yaml:"metadata"`
}

// SkillDoc represents a companion Markdown reference file shipped beside SKILL.md.
type SkillDoc struct {
	Slug      string
	Filename  string
	Title     string
	Filepath  string
	URL       string
	RawURL    string
	GitHubURL string
	Rendered  template.HTML
}

// SkillMetadata stores parsed frontmatter, links, and pre-rendered HTML for one Agent Skill.
type SkillMetadata struct {
	ID            string
	Name          string
	Title         string
	Description   string
	License       string
	Category      string
	CategoryLabel string
	Tags          []string
	SearchText    string
	Author        string
	Version       string
	Updated       string
	Catalog       string
	Filepath      string
	URL           string
	RawURL        string
	GitHubURL     string
	InstallCmd    string
	Rendered      template.HTML
	Docs          []SkillDoc
	DocsBySlug    map[string]SkillDoc
}

// StudyMetadata describes a language-specific coding study repository listed on /study.
type StudyMetadata struct {
	ListItemMetadata
	Language      string `json:"language"`
	Status        string `json:"status,omitempty"`
	GuideUrl      string `json:"guideUrl,omitempty"`
	CloudShellUrl string `json:"cloudShellUrl,omitempty"`
	SearchText    string `json:"-"`
}

// FilterOption is a value/label pair used for catalog filter pills.
type FilterOption struct {
	Value string
	Label string
}

func formatCategoryLabel(cat string) string {
	key := strings.ToLower(strings.TrimSpace(cat))
	if label, ok := categoryLabelMap[key]; ok {
		return label
	}
	parts := strings.FieldsFunc(key, func(r rune) bool { return r == '-' || r == '_' })
	for i, p := range parts {
		if p != "" {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	if len(parts) == 0 {
		return "General"
	}
	return strings.Join(parts, " ")
}

// splitYAMLFrontMatter splits a standard --- delimited YAML frontmatter block from its body.
func splitYAMLFrontMatter(raw []byte) ([]byte, []byte, error) {
	normalized := bytes.ReplaceAll(raw, []byte("\r\n"), []byte("\n"))
	if !bytes.HasPrefix(normalized, []byte("---\n")) {
		return nil, nil, fmt.Errorf("missing opening YAML frontmatter delimiter")
	}
	rest := normalized[4:]
	idx := bytes.Index(rest, []byte("\n---\n"))
	if idx == -1 {
		if bytes.HasSuffix(rest, []byte("\n---")) {
			return rest[:len(rest)-4], nil, nil
		}
		return nil, nil, fmt.Errorf("missing closing YAML frontmatter delimiter")
	}
	return rest[:idx], rest[idx+5:], nil
}

// extractAndStripLeadingH1 returns the first top-level Markdown heading and the body without it.
func extractAndStripLeadingH1(body []byte, fallback string) (string, []byte) {
	trimmed := bytes.TrimLeft(body, "\n")
	if bytes.HasPrefix(trimmed, []byte("# ")) {
		nl := bytes.IndexByte(trimmed, '\n')
		if nl == -1 {
			title := strings.TrimSpace(string(trimmed[2:]))
			if title != "" {
				return title, nil
			}
			return fallback, nil
		}
		title := strings.TrimSpace(string(trimmed[2:nl]))
		rest := bytes.TrimLeft(trimmed[nl+1:], "\n")
		if title != "" {
			return title, rest
		}
		return fallback, rest
	}
	return fallback, body
}

func rewriteRelativeSkillLinks(body []byte, skillURL string, siblingFilenames []string) []byte {
	pairs := make([]string, 0, (len(siblingFilenames)+1)*4)
	pairs = append(pairs, "](SKILL.md)", "]("+skillURL+")")
	pairs = append(pairs, "](./SKILL.md)", "]("+skillURL+")")
	for _, fn := range siblingFilenames {
		slug := strings.TrimSuffix(fn, filepath.Ext(fn))
		target := skillURL + "/" + escapePathSegment(slug)
		pairs = append(pairs, "]("+fn+")", "]("+target+")")
		pairs = append(pairs, "](./"+fn+")", "]("+target+")")
	}
	return []byte(strings.NewReplacer(pairs...).Replace(string(body)))
}

// LoadSkills walks rootDir for SKILL.md bundles and pre-renders their HTML.
func LoadSkills(rootDir string) (map[string]SkillMetadata, []SkillMetadata, error) {
	byID := map[string]SkillMetadata{}
	var list []SkillMetadata

	if _, err := os.Stat(rootDir); os.IsNotExist(err) {
		return byID, list, nil
	}

	err := filepath.WalkDir(rootDir, func(p string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if d.IsDir() {
			if p != rootDir && strings.HasPrefix(d.Name(), ".") {
				return filepath.SkipDir
			}
			return nil
		}
		if d.Name() != "SKILL.md" {
			return nil
		}

		raw, err := os.ReadFile(p)
		if err != nil {
			return fmt.Errorf("read %s: %w", p, err)
		}
		fmBytes, body, err := splitYAMLFrontMatter(raw)
		if err != nil {
			return fmt.Errorf("parse %s: %w", p, err)
		}
		var fm rawSkillFrontMatter
		if err := yaml.Unmarshal(fmBytes, &fm); err != nil {
			return fmt.Errorf("unmarshal frontmatter in %s: %w", p, err)
		}

		id := strings.TrimSpace(fm.Name)
		if !skillIDPattern.MatchString(id) {
			return fmt.Errorf("invalid skill name %q in %s", fm.Name, p)
		}
		if _, dup := byID[id]; dup {
			return fmt.Errorf("duplicate skill name %q in %s", id, p)
		}

		skillDir := filepath.Dir(p)
		category := strings.ToLower(strings.TrimSpace(fm.Metadata.Category))
		if category == "" {
			category = strings.ToLower(filepath.Base(filepath.Dir(skillDir)))
		}
		if !skillIDPattern.MatchString(category) {
			category = "general"
		}

		var tags []string
		for _, part := range strings.Split(fm.Metadata.Tags, ",") {
			if t := strings.TrimSpace(part); t != "" {
				tags = append(tags, t)
			}
		}

		entries, err := os.ReadDir(skillDir)
		if err != nil {
			return fmt.Errorf("readdir %s: %w", skillDir, err)
		}
		var siblingNames []string
		for _, e := range entries {
			if e.IsDir() || e.Name() == "SKILL.md" || strings.HasPrefix(e.Name(), ".") {
				continue
			}
			if strings.EqualFold(filepath.Ext(e.Name()), ".md") && docSlugPattern.MatchString(e.Name()) {
				siblingNames = append(siblingNames, e.Name())
			}
		}
		sort.Strings(siblingNames)

		skillURL := "/skills/" + escapePathSegment(id)
		ghBase := skillsRepoBaseURL + "/blob/main/" + escapePathSegment(category) + "/" + escapePathSegment(id)
		ghTree := skillsRepoBaseURL + "/tree/main/" + escapePathSegment(category) + "/" + escapePathSegment(id)

		docs := make([]SkillDoc, 0, len(siblingNames))
		docsBySlug := make(map[string]SkillDoc, len(siblingNames))
		for _, fn := range siblingNames {
			docPath := filepath.Join(skillDir, fn)
			docRaw, err := os.ReadFile(docPath)
			if err != nil {
				return fmt.Errorf("read companion doc %s: %w", docPath, err)
			}
			slug := strings.TrimSuffix(fn, filepath.Ext(fn))
			docTitle, docBody := extractAndStripLeadingH1(docRaw, fn)
			rewritten := rewriteRelativeSkillLinks(docBody, skillURL, siblingNames)
			// TODO(security): Skill Markdown is owned and synced from the curated telpirion/skills repo.
			// Add HTML sanitization (e.g., bluemonday) if untrusted contributors are ever synced automatically.
			doc := SkillDoc{
				Slug:      slug,
				Filename:  fn,
				Title:     docTitle,
				Filepath:  docPath,
				URL:       skillURL + "/" + escapePathSegment(slug),
				RawURL:    skillURL + "/" + escapePathSegment(fn),
				GitHubURL: ghBase + "/" + escapePathSegment(fn),
				Rendered:  template.HTML(string(Markdown(rewritten))),
			}
			docs = append(docs, doc)
			docsBySlug[slug] = doc
		}

		title, mainBody := extractAndStripLeadingH1(body, id)
		rewrittenMain := rewriteRelativeSkillLinks(mainBody, skillURL, siblingNames)
		desc := SanitizeMarkdownInline(fm.Description)
		catLabel := formatCategoryLabel(category)
		searchParts := []string{id, title, desc, category, catLabel, strings.Join(tags, " ")}

		skill := SkillMetadata{
			ID:            id,
			Name:          id,
			Title:         title,
			Description:   desc,
			License:       strings.TrimSpace(fm.License),
			Category:      category,
			CategoryLabel: catLabel,
			Tags:          tags,
			SearchText:    strings.ToLower(strings.Join(searchParts, " ")),
			Author:        strings.TrimSpace(fm.Metadata.Author),
			Version:       strings.TrimSpace(fm.Metadata.Version),
			Updated:       strings.TrimSpace(fm.Metadata.Updated),
			Catalog:       strings.TrimSpace(fm.Metadata.Catalog),
			Filepath:      p,
			URL:           skillURL,
			RawURL:        skillURL + ".md",
			GitHubURL:     ghTree,
			InstallCmd:    fmt.Sprintf("npx skills add telpirion/skills --skill %s -y", id),
			Rendered:      template.HTML(string(Markdown(rewrittenMain))),
			Docs:          docs,
			DocsBySlug:    docsBySlug,
		}
		byID[id] = skill
		list = append(list, skill)
		return nil
	})
	if err != nil {
		return nil, nil, err
	}

	sort.Slice(list, func(i, j int) bool {
		if list[i].CategoryLabel != list[j].CategoryLabel {
			return list[i].CategoryLabel < list[j].CategoryLabel
		}
		return list[i].ID < list[j].ID
	})
	return byID, list, nil
}

// SkillCategories returns sorted unique category filter options for the skills list.
func SkillCategories(skills []SkillMetadata) []FilterOption {
	seen := map[string]string{}
	for _, s := range skills {
		if s.Category != "" {
			seen[s.Category] = s.CategoryLabel
		}
	}
	out := make([]FilterOption, 0, len(seen))
	for k, v := range seen {
		out = append(out, FilterOption{Value: k, Label: v})
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].Label < out[j].Label
	})
	return out
}

// LoadStudyItems reads a JSONL manifest of public coding study repositories.
func LoadStudyItems(path string) ([]StudyMetadata, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var out []StudyMetadata
	for _, line := range strings.Split(string(raw), "\n") {
		if strings.TrimSpace(line) == "" {
			continue
		}
		var item StudyMetadata
		if err := json.Unmarshal([]byte(line), &item); err != nil {
			return nil, err
		}
		if item.GuideUrl != "" && !strings.HasPrefix(item.GuideUrl, "https://") && !strings.HasPrefix(item.GuideUrl, "http://") {
			item.GuideUrl = ""
		}
		if item.CloudShellUrl != "" && !strings.HasPrefix(item.CloudShellUrl, "https://shell.cloud.google.com/") {
			item.CloudShellUrl = ""
		}
		item.SearchText = strings.ToLower(strings.Join([]string{
			item.Title, item.Description, item.Language, item.Status, strings.Join(item.Tags, " "),
		}, " "))
		out = append(out, item)
	}
	return out, nil
}

// StudyLanguages returns sorted unique language filter options for the study list.
func StudyLanguages(items []StudyMetadata) []FilterOption {
	seen := map[string]string{}
	for _, it := range items {
		lang := strings.TrimSpace(it.Language)
		if lang != "" {
			seen[strings.ToLower(lang)] = lang
		}
	}
	out := make([]FilterOption, 0, len(seen))
	for k, v := range seen {
		out = append(out, FilterOption{Value: k, Label: v})
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].Label < out[j].Label
	})
	return out
}
