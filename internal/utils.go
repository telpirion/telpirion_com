package internal

import (
	"bytes"
	"encoding/json"
	"fmt"

	"github.com/gomarkdown/markdown"
	"github.com/gomarkdown/markdown/html"
	"github.com/gomarkdown/markdown/parser"
	"gopkg.in/yaml.v2"
)

func ParseBlogFrontMatter(md []byte) ([]byte, *BlogMetadata, error) {
	parts := bytes.SplitN(md, []byte(separator), 3)
	if len(parts) < 2 {
		return nil, nil, fmt.Errorf("missing blog front-matter separator")
	}

	metadata := BlogMetadata{}
	if err := yaml.Unmarshal(parts[0], &metadata); err != nil {
		return nil, nil, err
	}
	return parts[1], &metadata, nil
}

func ParseBlog(md []byte) (string, *BlogMetadata, error) {
	body, metadata, err := ParseBlogFrontMatter(md)
	if err != nil {
		return "", nil, err
	}
	return string(Markdown(body)), metadata, nil
}

func ParsePublication(pub string) ([]PublicationMetadata, error) {
	var publications []PublicationMetadata

	err := json.Unmarshal([]byte(pub), &publications)
	if err != nil {
		return nil, err
	}

	return publications, nil
}

func Markdown(md []byte) []byte {
	// Create markdown parser with extensions
	extensions := parser.CommonExtensions | parser.AutoHeadingIDs | parser.NoEmptyLineBeforeBlock | parser.Mmark
	p := parser.NewWithExtensions(extensions)
	doc := p.Parse(md)

	// Create HTML renderer with extensions
	htmlFlags := html.CommonFlags | html.HrefTargetBlank
	opts := html.RendererOptions{Flags: htmlFlags}
	renderer := html.NewRenderer(opts)

	return markdown.Render(doc, renderer)
}
