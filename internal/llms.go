package internal

import (
	"fmt"
	"net/url"
	"sort"
	"strings"
)

const (
	defaultLLMsTitle   = "telpirion.com"
	defaultLLMsSummary = "Personal portfolio, technical blog, resume, and projects of Eric Schmidt (telpirion), a Senior Developer Relations Engineer at Google working on Android XR, adaptive Android apps, generative AI, and Google Cloud. All opinions expressed are his own."
)

// LLMsData holds the site snapshot used to render /llms.txt.
type LLMsData struct {
	Origin string
	Title  string
	Blogs  []BlogMetadata
	Apps   []ListItemMetadata
	Games  []GameMetadata
	Skills []SkillMetadata
	Study  []StudyMetadata
}

type externalLink struct {
	title       string
	url         string
	description string
}

var profileLinks = []externalLink{
	{
		title:       "GitHub",
		url:         "https://github.com/telpirion",
		description: "Open-source repositories, samples, and contributions.",
	},
	{
		title:       "Site Source",
		url:         "https://github.com/telpirion/telpirion_com",
		description: "Source code and release history for telpirion.com (Go and Gin on Cloud Run).",
	},
	{
		title:       "Agent Skills Repo",
		url:         "https://github.com/telpirion/skills",
		description: "Portable Agent Skills installable via npx skills add telpirion/skills.",
	},
	{
		title:       "LinkedIn",
		url:         "https://www.linkedin.com/in/eric-schmidt-692640/",
		description: "Professional profile and primary contact channel.",
	},
	{
		title:       "Stack Overflow",
		url:         "https://stackoverflow.com/users/2494271/eric-schmidt",
		description: "Developer Q&A profile.",
	},
	{
		title:       "YouTube",
		url:         "https://www.youtube.com/@telpir",
		description: "Videos and demos.",
	},
	{
		title:       "Instagram",
		url:         "https://www.instagram.com/telpirion/",
		description: "Personal social profile (@telpirion).",
	},
}

// SanitizeMarkdownInline collapses runs of whitespace (including newlines) into single spaces.
func SanitizeMarkdownInline(s string) string {
	return strings.Join(strings.Fields(s), " ")
}

var markdownURLReplacer = strings.NewReplacer("(", "%28", ")", "%29")

func escapePathSegment(seg string) string {
	return markdownURLReplacer.Replace(url.PathEscape(seg))
}

func escapeMarkdownLinkText(s string) string {
	cleaned := SanitizeMarkdownInline(s)
	replacer := strings.NewReplacer(`\`, `\\`, `[`, `\[`, `]`, `\]`)
	return replacer.Replace(cleaned)
}

func writeMarkdownLinkItem(b *strings.Builder, title, targetURL, description string) {
	label := escapeMarkdownLinkText(title)
	if label == "" || targetURL == "" {
		return
	}
	desc := SanitizeMarkdownInline(description)
	if desc != "" {
		fmt.Fprintf(b, "- [%s](%s): %s\n", label, targetURL, desc)
		return
	}
	fmt.Fprintf(b, "- [%s](%s)\n", label, targetURL)
}

// RenderLLMsTxt renders a curated Markdown index following https://llmstxt.org/.
func RenderLLMsTxt(data LLMsData) string {
	origin := strings.TrimRight(strings.TrimSpace(data.Origin), "/")
	title := SanitizeMarkdownInline(data.Title)
	if title == "" {
		title = defaultLLMsTitle
	}

	var b strings.Builder
	fmt.Fprintf(&b, "# %s\n\n", title)
	fmt.Fprintf(&b, "> %s\n\n", defaultLLMsSummary)
	b.WriteString("Markdown-backed pages (About, Resume, blog posts, and app/game write-ups) are also served directly as clean Markdown by appending `.md` to their path.\n")

	b.WriteString("\n## Core Pages\n\n")
	writeMarkdownLinkItem(&b, "About", origin+"/about.md", "Background on Eric Schmidt, the origin of the name \"Telpirion,\" and how this site is built and hosted.")
	writeMarkdownLinkItem(&b, "Resume", origin+"/resume.md", "Full resume covering Android XR, adaptive Android apps, generative AI and LLM evaluations, and Google Cloud.")
	writeMarkdownLinkItem(&b, "Blog", origin+"/blog", "Index of published technical blog posts, sorted newest first.")
	writeMarkdownLinkItem(&b, "AI Skills", origin+"/skills", "Catalog of portable Agent Skills for AI coding agents, installable via npx skills add telpirion/skills.")
	writeMarkdownLinkItem(&b, "Coding Study", origin+"/study", "Public language-specific practice repositories and coding study guides on GitHub.")
	writeMarkdownLinkItem(&b, "Projects", origin+"/projects", "Portfolio of public Android XR, Android, generative AI, and Google Cloud engineering and DevRel projects.")
	writeMarkdownLinkItem(&b, "Patents & Publications", origin+"/publications", "Allowed U.S. patent application (US20260134794A1) and published technical articles.")

	publishedBlogs := make([]BlogMetadata, 0, len(data.Blogs))
	for _, post := range data.Blogs {
		if post.Slug == "" {
			continue
		}
		if post.State != "" && !strings.EqualFold(post.State, "published") {
			continue
		}
		publishedBlogs = append(publishedBlogs, post)
	}
	if len(publishedBlogs) > 0 {
		b.WriteString("\n## Blog Posts\n\n")
		for _, post := range publishedBlogs {
			desc := SanitizeMarkdownInline(post.Description)
			date := SanitizeMarkdownInline(post.Date)
			switch {
			case desc != "" && date != "":
				desc = fmt.Sprintf("%s (%s)", desc, date)
			case date != "":
				desc = date
			}
			postURL := origin + "/blog/" + escapePathSegment(post.Slug) + ".md"
			writeMarkdownLinkItem(&b, post.Title, postURL, desc)
		}
	}

	if len(data.Apps) > 0 {
		b.WriteString("\n## Apps\n\n")
		for _, app := range data.Apps {
			if app.ID == "" {
				continue
			}
			appURL := origin + "/apps/" + escapePathSegment(app.ID)
			if strings.TrimSpace(app.About) != "" {
				appURL += "/about.md"
			}
			writeMarkdownLinkItem(&b, app.Title, appURL, app.Description)
		}
	}

	if len(data.Games) > 0 {
		games := make([]GameMetadata, 0, len(data.Games))
		for _, g := range data.Games {
			if g.ID != "" {
				games = append(games, g)
			}
		}
		sort.Slice(games, func(i, j int) bool {
			return games[i].ID < games[j].ID
		})
		if len(games) > 0 {
			b.WriteString("\n## Games\n\n")
			for _, g := range games {
				gameURL := origin + "/games/" + escapePathSegment(g.ID)
				if strings.TrimSpace(g.About) != "" {
					gameURL += "/about.md"
				}
				writeMarkdownLinkItem(&b, g.Title, gameURL, g.Description)
			}
		}
	}

	if len(data.Skills) > 0 {
		skills := make([]SkillMetadata, 0, len(data.Skills))
		for _, s := range data.Skills {
			if s.ID != "" {
				skills = append(skills, s)
			}
		}
		sort.Slice(skills, func(i, j int) bool {
			return skills[i].ID < skills[j].ID
		})
		if len(skills) > 0 {
			b.WriteString("\n## AI Skills\n\n")
			for _, s := range skills {
				skillURL := origin + "/skills/" + escapePathSegment(s.ID) + ".md"
				writeMarkdownLinkItem(&b, s.Name, skillURL, s.Description)
			}
		}
	}

	if len(data.Study) > 0 {
		b.WriteString("\n## Coding Study\n\n")
		for _, st := range data.Study {
			if st.Title == "" || st.Url == "" {
				continue
			}
			writeMarkdownLinkItem(&b, st.Title, st.Url, st.Description)
		}
	}

	b.WriteString("\n## Profiles & Source\n\n")
	for _, link := range profileLinks {
		writeMarkdownLinkItem(&b, link.title, link.url, link.description)
	}

	return b.String()
}

// FormatBlogMarkdown produces a standalone Markdown document (without custom YAML front matter)
// suitable for serving at /blog/<slug>.md.
func FormatBlogMarkdown(meta BlogMetadata, body []byte) string {
	var b strings.Builder
	if title := SanitizeMarkdownInline(meta.Title); title != "" {
		fmt.Fprintf(&b, "# %s\n\n", title)
	}
	if desc := SanitizeMarkdownInline(meta.Description); desc != "" {
		fmt.Fprintf(&b, "> %s\n\n", desc)
	}
	if date := SanitizeMarkdownInline(meta.Date); date != "" {
		fmt.Fprintf(&b, "Published: %s\n\n", date)
	}
	trimmed := strings.TrimSpace(string(body))
	if trimmed != "" {
		b.WriteString(trimmed)
		b.WriteByte('\n')
	}
	return b.String()
}
