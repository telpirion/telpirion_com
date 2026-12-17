/*
	  Main / server for telpirion.com site.

	  @author Eric Schmidt
	  @version 2.0 2025/05/16
	  @copyright Eric Schmidt

	 	Routes in this application:
	 	/
		/about
		/about.md
		/apps
		/apps/[id]
		/apps/[id]/about
		/apps/[id]/about.md
		/blog
		/blog/[slug]
		/blog/[slug].md
		/games
		/games/[id]
		/games/[id]/about
		/games/[id]/about.md
		/llms.txt
		/projects
		/publications
		/resume
		/resume.md
*/
package main

import (
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"flag"
	"fmt"
	"html/template"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	_ "time/tzdata"

	"cloud.google.com/go/storage"
	minify "github.com/tdewolff/minify/v2"
	"github.com/tdewolff/minify/v2/js"
	"github.com/telpirion/telpirion_com/internal"

	"github.com/gin-gonic/gin"
)

const (
	blogsPageSize        = 10
	blogTimeZone         = "America/Los_Angeles"
	defaultSiteHost      = "telpirion.com"
	imagesCacheControl   = "public, max-age=60, must-revalidate"
	assetsCacheControl   = "public, max-age=86400"
	blogHTMLCacheControl = "public, max-age=300, stale-while-revalidate=3600"
	plainTextContentType = "text/plain; charset=utf-8"
	markdownContentType  = "text/markdown; charset=utf-8"
)

var (
	uiStrings     internal.UIStrings
	appsDict      = map[string]internal.ListItemMetadata{}
	appsList      = []internal.ListItemMetadata{}
	blogsMetadata = []internal.BlogMetadata{}
	blogsDict     = map[string]internal.BlogMetadata{}
	blogsHTML     = map[string]template.HTML{}
	blogsMarkdown = map[string]string{}
	blogVersion   string
	blogMu        sync.RWMutex
	blogSyncMu    sync.Mutex
	blogDir       = "./content/blog"
	imagesDir     = "./images"
	gamesDict     = map[string]internal.GameMetadata{}
	projectsDict  = map[string]internal.ListItemMetadata{}
	projectsList  = []internal.ListItemMetadata{}
	pubsDict          = map[string]internal.ListItemMetadata{}
	pubsList          = []internal.ListItemMetadata{}
	skillsDict        = map[string]internal.SkillMetadata{}
	skillsList        = []internal.SkillMetadata{}
	skillsDir         = "./content/skills"
	studyList         = []internal.StudyMetadata{}
	studyManifestPath = "./content/study/manifest.jsonl"
	logger            = log.Default()
)

func main() {
	writeLLMs := flag.Bool("write-llms", false, "write rendered llms.txt from local content and exit")
	flag.Parse()
	if *writeLLMs {
		if err := writeStaticLLMsTxt("./llms.txt", "https://"+defaultSiteHost); err != nil {
			log.Fatal(err)
		}
		return
	}

	setup()

	r := gin.Default()
	r.Use(gzipMiddleware())
	r.LoadHTMLGlob("./templates/*.html")
	registerStaticWithCache(r, "/assets", "./static", assetsCacheControl)
	registerStaticWithCache(r, "/images", "./images", imagesCacheControl)
	r.StaticFile("/favicon.ico", "./favicon.ico")
	r.StaticFile("/robots.txt", "./robots.txt")
	r.StaticFile("/sitemap.txt", "./sitemap.txt")
	r.GET("/llms.txt", llmsTxtHandler)
	r.HEAD("/llms.txt", llmsTxtHandler)

	r.GET("/home", homeHandler)
	r.GET("/", homeHandler)
	r.GET("/about", aboutHandler)
	aboutMDHandler := staticMarkdownHandler("./content", "./content/about.md", "About")
	r.GET("/about.md", aboutMDHandler)
	r.HEAD("/about.md", aboutMDHandler)
	r.GET("/apps", appsHandler)
	r.GET("/apps/:id", appHandler)
	r.GET("/apps/:id/about", appAboutHandler)
	r.GET("/apps/:id/about.md", appAboutMarkdownHandler)
	r.HEAD("/apps/:id/about.md", appAboutMarkdownHandler)
	r.GET("/blog", blogsHandler)
	r.GET("/blog/:slug", blogHandler)
	r.HEAD("/blog/:slug", blogHandler)
	r.GET("/games", gamesHandler)
	r.GET("/games/:id", gameHandler)
	r.GET("games/:id/about", gameAboutHandler)
	r.GET("/games/:id/about.md", gameAboutMarkdownHandler)
	r.HEAD("/games/:id/about.md", gameAboutMarkdownHandler)
	r.GET("/projects", projectsHandler)
	r.GET("/publications", publicationsHandler)
	r.GET("/resume", resumeHandler)
	resumeMDHandler := staticMarkdownHandler("./content", "./content/resume.md", "Resume")
	r.GET("/resume.md", resumeMDHandler)
	r.HEAD("/resume.md", resumeMDHandler)
	r.GET("/skills", skillsHandler)
	r.GET("/skills/:id", skillHandler)
	r.HEAD("/skills/:id", skillHandler)
	r.GET("/skills/:id/:doc", skillDocHandler)
	r.HEAD("/skills/:id/:doc", skillDocHandler)
	r.GET("/study", studyHandler)
	r.POST("/search", searchHandler)

	r.NoRoute(func(c *gin.Context) {
		c.File("./src/index.html")
	})
	addr := os.Getenv("ADDR")
	if addr == "" {
		addr = ":8080"
	}
	log.Fatal(r.Run(addr))
}

func setup() {
	// Read the text strings
	jsonFile, err := os.ReadFile("./content/strings.json")
	if err != nil {
		log.Fatal(err)
	}

	err = json.Unmarshal(jsonFile, &uiStrings)
	if err != nil {
		log.Fatal(err)
	}

	syncCfg, startupTimeout, syncTimeout, syncInterval := getBlogSyncConfig()
	if syncCfg.Bucket != "" {
		logger.Printf("Syncing blogs from gs://%s...", syncCfg.Bucket)
		syncBlogsFromBucket(syncCfg, startupTimeout)
	} else {
		logger.Println("BLOG_BUCKET is not set; skipping Cloud Storage sync and serving local cached blog posts.")
	}

	logger.Println("Reading blogs...")
	if err := reloadBlogs(); err != nil {
		logger.Printf("ERROR: failed loading local blog posts [dir=%q]: %v -- continuing with empty blog list to keep site available", blogDir, err)
	}

	if syncCfg.Bucket != "" && syncInterval > 0 {
		startPeriodicBlogSync(syncCfg, syncTimeout, syncInterval)
	}

	logger.Println("Reading publications...")
	pubsDict, pubsList, err = getJSONLItems("./content/publications/old.jsonl")
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Reading apps...")
	appsDict, appsList, err = getJSONLItems("./content/apps/old.jsonl")
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Reading projects...")
	projectsDict, projectsList, err = getJSONLItems("./content/projects/old.jsonl")
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Reading games...")
	gamesDict, err = getGamesData("./content/games/manifest.jsonl")
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Reading skills...")
	skillsDict, skillsList, err = internal.LoadSkills(skillsDir)
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Reading study repos...")
	studyList, err = internal.LoadStudyItems(studyManifestPath)
	if err != nil {
		log.Fatal(err)
	}

	logger.Println("Minifying games...")
	minifyGames()
}

func isValidRequestHost(host string) bool {
	if len(host) == 0 || len(host) > 255 {
		return false
	}
	for i := 0; i < len(host); i++ {
		ch := host[i]
		isAlpha := (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')
		isDigit := ch >= '0' && ch <= '9'
		isAllowed := isAlpha || isDigit || ch == '.' || ch == '-' || ch == ':' || ch == '[' || ch == ']'
		if !isAllowed {
			return false
		}
	}
	return true
}

func requestOrigin(c *gin.Context) string {
	scheme := strings.ToLower(strings.TrimSpace(c.GetHeader("X-Forwarded-Proto")))
	if scheme != "http" && scheme != "https" {
		if c.Request.TLS != nil {
			scheme = "https"
		} else if strings.HasPrefix(c.Request.Host, "127.0.0.1") || strings.HasPrefix(c.Request.Host, "localhost") {
			scheme = "http"
		} else {
			scheme = "https"
		}
	}

	host := strings.TrimSpace(c.Request.Host)
	if !isValidRequestHost(host) {
		host = defaultSiteHost
	}

	return scheme + "://" + host
}

func buildPageMeta(c *gin.Context, title, description, ogType, imagePath, publishedTime string) internal.PageMeta {
	origin := requestOrigin(c)
	pageURL := origin + c.Request.URL.Path

	if imagePath == "" {
		imagePath = uiStrings.Home.HeroImageSrc
	}
	imageURL := imagePath
	if !strings.HasPrefix(imageURL, "http://") && !strings.HasPrefix(imageURL, "https://") {
		if !strings.HasPrefix(imageURL, "/") {
			imageURL = "/" + imageURL
		}
		imageURL = origin + imageURL
	}

	if description == "" {
		description = uiStrings.Home.AboutMe
	}
	if ogType == "" {
		ogType = "website"
	}
	if title == "" {
		title = uiStrings.Title
	}

	return internal.PageMeta{
		Title:         title,
		Description:   description,
		Type:          ogType,
		URL:           pageURL,
		Image:         imageURL,
		SiteName:      uiStrings.Title,
		PublishedTime: publishedTime,
	}
}

func getBlogSyncConfig() (internal.BlogSyncConfig, time.Duration, time.Duration, time.Duration) {
	cfg := internal.BlogSyncConfig{
		Bucket:         strings.TrimSpace(os.Getenv("BLOG_BUCKET")),
		ManifestObject: strings.TrimSpace(os.Getenv("BLOG_MANIFEST_OBJECT")),
		ObjectPrefix:   strings.TrimSpace(os.Getenv("BLOG_OBJECT_PREFIX")),
		LocalDir:       blogDir,
	}
	if cfg.ManifestObject == "" {
		cfg.ManifestObject = internal.DefaultBlogManifestName
	}

	timeout := internal.DefaultBlogSyncTimeout
	if raw := strings.TrimSpace(os.Getenv("BLOG_SYNC_TIMEOUT")); raw != "" {
		if d, err := time.ParseDuration(raw); err == nil && d > 0 {
			timeout = d
		} else {
			logger.Printf("WARN: invalid BLOG_SYNC_TIMEOUT=%q; using default %s", raw, timeout)
		}
	}

	startupTimeout := min(internal.DefaultBlogStartupSyncTimeout, timeout)
	if raw := strings.TrimSpace(os.Getenv("BLOG_STARTUP_SYNC_TIMEOUT")); raw != "" {
		if d, err := time.ParseDuration(raw); err == nil && d > 0 {
			startupTimeout = d
		} else {
			logger.Printf("WARN: invalid BLOG_STARTUP_SYNC_TIMEOUT=%q; using default %s", raw, startupTimeout)
		}
	}

	interval := internal.DefaultBlogSyncInterval
	if raw := strings.TrimSpace(os.Getenv("BLOG_SYNC_INTERVAL")); raw != "" {
		if raw == "0" {
			interval = 0
		} else if d, err := time.ParseDuration(raw); err == nil && d >= 0 {
			interval = d
		} else {
			logger.Printf("WARN: invalid BLOG_SYNC_INTERVAL=%q; using default %s", raw, interval)
		}
	}

	return cfg, startupTimeout, timeout, interval
}

func syncBlogsFromBucket(cfg internal.BlogSyncConfig, timeout time.Duration) internal.BlogSyncResult {
	blogSyncMu.Lock()
	defer blogSyncMu.Unlock()

	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()

	client, err := storage.NewClient(ctx)
	if err != nil {
		logger.Printf("ERROR: %s -- serving last cached blog posts", internal.FormatSyncError("init-client", cfg.Bucket, cfg.ManifestObject, err))
		return internal.BlogSyncResult{UsedCacheOnly: true}
	}
	defer client.Close()

	store := internal.NewGCSBlogStore(client, cfg.Bucket)
	res := internal.SyncBlogs(ctx, store, cfg, logger)
	if !res.UsedCacheOnly {
		logger.Printf("INFO: blog sync completed [bucket=%q downloaded=%d removed=%d markedSynced=%d remoteUpdated=%t failed=%d]",
			cfg.Bucket, res.Downloaded, res.Removed, res.MarkedSynced, res.RemoteUpdated, res.FailedPosts)
	}
	return res
}

func blogToday(now time.Time) string {
	loc, err := time.LoadLocation(blogTimeZone)
	if err != nil {
		loc = time.UTC
	}
	return now.In(loc).Format(time.DateOnly)
}

func isBlogPublishDateReached(rawDate string, now time.Time) bool {
	trimmed := strings.TrimSpace(rawDate)
	if trimmed == "" {
		return true
	}
	if _, err := time.Parse(time.DateOnly, trimmed); err != nil {
		logger.Printf("WARN: unparseable blog date %q; treating as publishable", rawDate)
		return true
	}
	return trimmed <= blogToday(now)
}

func startPeriodicBlogSync(cfg internal.BlogSyncConfig, timeout, interval time.Duration) {
	logger.Printf("INFO: scheduling periodic blog sync every %s from gs://%s", interval, cfg.Bucket)
	lastDate := blogToday(time.Now())
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for range ticker.C {
			res := syncBlogsFromBucket(cfg, timeout)
			today := blogToday(time.Now())
			if res.Downloaded > 0 || res.Removed > 0 || today != lastDate {
				if err := reloadBlogs(); err != nil {
					logger.Printf("ERROR: failed reloading blogs after periodic sync: %v -- keeping previous in-memory cache", err)
				} else {
					lastDate = today
				}
			}
		}
	}()
}

type blogSnapshot struct {
	published []internal.BlogMetadata
	bySlug    map[string]internal.BlogMetadata
	rendered  map[string]template.HTML
	markdown  map[string]string
	version   string
}

func reloadBlogs() error {
	snap, err := getBlogs(blogDir)
	if err != nil {
		return err
	}

	feedLimit := 3
	if len(snap.published) < feedLimit {
		feedLimit = len(snap.published)
	}
	feedItems := make([]internal.FeedItem, 0, feedLimit)
	for _, blog := range snap.published[:feedLimit] {
		feedItems = append(feedItems, internal.FeedItem{
			Title:       blog.Title,
			Image:       blog.Thumbnail,
			ImageWidth:  blog.ThumbWidth,
			ImageHeight: blog.ThumbHeight,
			Description: blog.Description,
			Date:        blog.Date,
			Link:        "/blog/" + blog.Slug,
		})
	}

	blogMu.Lock()
	blogsMetadata = snap.published
	blogsDict = snap.bySlug
	blogsHTML = snap.rendered
	blogsMarkdown = snap.markdown
	blogVersion = snap.version
	uiStrings.Sidebar.Feed.Items = feedItems
	blogMu.Unlock()
	return nil
}

func getSidebarSnapshot() internal.SidebarConfig {
	blogMu.RLock()
	defer blogMu.RUnlock()
	return uiStrings.Sidebar
}

func getBlogsSnapshot() []internal.BlogMetadata {
	blogMu.RLock()
	defer blogMu.RUnlock()
	return blogsMetadata
}

func getBlogsSnapshotWithVersion() ([]internal.BlogMetadata, string) {
	blogMu.RLock()
	defer blogMu.RUnlock()
	return blogsMetadata, blogVersion
}

func getBlogBySlug(slug string) (internal.BlogMetadata, template.HTML, string, bool) {
	blogMu.RLock()
	defer blogMu.RUnlock()
	blog, ok := blogsDict[slug]
	return blog, blogsHTML[slug], blogVersion, ok
}

func getBlogMarkdownBySlug(slug string) (string, string, bool) {
	blogMu.RLock()
	defer blogMu.RUnlock()
	md, ok := blogsMarkdown[slug]
	return md, blogVersion, ok
}

func buildContentETag(contentType, body string) string {
	h := sha256.New()
	fmt.Fprintf(h, "%s\x00%s", contentType, body)
	return fmt.Sprintf(`W/"%x"`, h.Sum(nil)[:8])
}

func writeTextWithETag(c *gin.Context, contentType, body, etag string) {
	if etag == "" {
		etag = buildContentETag(contentType, body)
	}
	c.Header("X-Content-Type-Options", "nosniff")
	if writeBlogNotModified(c, etag) {
		return
	}
	c.Header("ETag", etag)
	c.Header("Cache-Control", blogHTMLCacheControl)
	if c.Request.Method == http.MethodHead {
		c.Header("Content-Type", contentType)
		c.Header("Content-Length", strconv.Itoa(len(body)))
		c.Status(http.StatusOK)
		return
	}
	c.Data(http.StatusOK, contentType, []byte(body))
}

// TODO(security): /llms.txt and the companion *.md routes are intentionally public, read-only endpoints
// serving published site content only; site-wide rate limiting and CSP headers are tracked separately.
func llmsTxtHandler(c *gin.Context) {
	blogMu.RLock()
	blogs := blogsMetadata
	title := uiStrings.Title
	blogMu.RUnlock()

	games := make([]internal.GameMetadata, 0, len(gamesDict))
	for _, g := range gamesDict {
		games = append(games, g)
	}
	body := internal.RenderLLMsTxt(internal.LLMsData{
		Origin: requestOrigin(c),
		Title:  title,
		Blogs:  blogs,
		Apps:   appsList,
		Games:  games,
		Skills: skillsList,
		Study:  studyList,
	})
	writeTextWithETag(c, plainTextContentType, body, "")
}

func renderLocalLLMsTxt(origin string) (string, error) {
	jsonFile, err := os.ReadFile("./content/strings.json")
	if err != nil {
		return "", err
	}
	var stringsCfg internal.UIStrings
	if err := json.Unmarshal(jsonFile, &stringsCfg); err != nil {
		return "", err
	}
	snap, err := getBlogs(blogDir)
	if err != nil {
		return "", err
	}
	_, apps, err := getJSONLItems("./content/apps/old.jsonl")
	if err != nil {
		return "", err
	}
	gamesMap, err := getGamesData("./content/games/manifest.jsonl")
	if err != nil {
		return "", err
	}
	games := make([]internal.GameMetadata, 0, len(gamesMap))
	for _, g := range gamesMap {
		games = append(games, g)
	}
	_, skills, err := internal.LoadSkills(skillsDir)
	if err != nil {
		return "", err
	}
	study, err := internal.LoadStudyItems(studyManifestPath)
	if err != nil {
		return "", err
	}
	return internal.RenderLLMsTxt(internal.LLMsData{
		Origin: origin,
		Title:  stringsCfg.Title,
		Blogs:  snap.published,
		Apps:   apps,
		Games:  games,
		Skills: skills,
		Study:  study,
	}), nil
}

func writeStaticLLMsTxt(path, origin string) error {
	body, err := renderLocalLLMsTxt(origin)
	if err != nil {
		return err
	}
	return os.WriteFile(path, []byte(body), 0o644)
}

func serveContainedMarkdownFile(c *gin.Context, rootDir, filePath, heading string) {
	absRoot, err := filepath.Abs(rootDir)
	if err != nil {
		c.String(http.StatusNotFound, "Markdown document not found.")
		return
	}
	realRoot, err := filepath.EvalSymlinks(absRoot)
	if err != nil {
		c.String(http.StatusNotFound, "Markdown document not found.")
		return
	}
	absPath, err := filepath.Abs(filePath)
	if err != nil {
		c.String(http.StatusNotFound, "Markdown document not found.")
		return
	}
	realPath, err := filepath.EvalSymlinks(absPath)
	if err != nil || !strings.HasPrefix(realPath, realRoot+string(filepath.Separator)) || !strings.EqualFold(filepath.Ext(realPath), ".md") {
		c.String(http.StatusNotFound, "Markdown document not found.")
		return
	}
	raw, err := os.ReadFile(realPath)
	if err != nil {
		c.String(http.StatusNotFound, "Markdown document not found.")
		return
	}
	trimmed := strings.TrimSpace(string(raw))
	var body string
	if h := internal.SanitizeMarkdownInline(heading); h != "" && !strings.HasPrefix(trimmed, "# ") {
		body = fmt.Sprintf("# %s\n\n%s\n", h, trimmed)
	} else {
		body = trimmed + "\n"
	}
	writeTextWithETag(c, markdownContentType, body, "")
}

func staticMarkdownHandler(rootDir, filePath, heading string) gin.HandlerFunc {
	return func(c *gin.Context) {
		serveContainedMarkdownFile(c, rootDir, filePath, heading)
	}
}

func appAboutMarkdownHandler(c *gin.Context) {
	app, ok := appsDict[c.Param("id")]
	if !ok || strings.TrimSpace(app.About) == "" {
		c.String(http.StatusNotFound, "App not found.")
		return
	}
	serveContainedMarkdownFile(c, "./content/apps", app.About, app.Title)
}

func gameAboutMarkdownHandler(c *gin.Context) {
	game, ok := gamesDict[c.Param("id")]
	if !ok || strings.TrimSpace(game.About) == "" {
		c.String(http.StatusNotFound, "Game not found.")
		return
	}
	serveContainedMarkdownFile(c, "./content/games", game.About, game.Title)
}

func homeHandler(c *gin.Context) {
	blogs := getBlogsSnapshot()
	if len(blogs) > 2 {
		blogs = blogs[:2]
	}
	c.HTML(200, "index.html", gin.H{
		"Home":    uiStrings.Home,
		"Blogs":   blogs,
		"Sidebar": getSidebarSnapshot(),
		"Meta":    buildPageMeta(c, "telpirion.com | Eric Schmidt", uiStrings.Home.AboutMe, "website", uiStrings.Home.HeroImageSrc, ""),
	})
}

func aboutHandler(c *gin.Context) {

	md, err := os.ReadFile("./content/about.md")
	if err != nil {
		log.Fatal(err)
	}

	html := internal.Markdown(md)
	meta := buildPageMeta(c, "About | telpirion.com", uiStrings.Home.AboutMe, "website", "/images/telpirion-tree.png", "")
	meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    "About",
		"Image":    "/images/telpirion-tree.png",
		"ImageAlt": "AI-generated image of Telperion, tree from the Silmarillion.",
		"Content":  template.HTML(string(html)),
		"Sidebar":  getSidebarSnapshot(),
		"Meta":     meta,
	})
}

func appsHandler(c *gin.Context) {
	c.HTML(200, "list.html",
		gin.H{
			"Title":    "Apps",
			"Items":    appsList,
			"Position": "right",
			"View":     "View",
			"Code":     "Code",
			"Sidebar":  getSidebarSnapshot(),
			"Subpath":  "apps",
			"Meta":     buildPageMeta(c, "Apps | telpirion.com", "Apps built by Eric Schmidt.", "website", "", ""),
		})
}

func appHandler(c *gin.Context) {
	id := c.Param("id")
	log.Println(id)
	app := appsDict[id]

	log.Println(app)

	c.HTML(200, "app.html", gin.H{
		"Title":       app.Title,
		"Description": app.Description,
		"Url":         app.Url,
		"Image":       app.Image,
		"Sidebar":     getSidebarSnapshot(),
		"Meta":        buildPageMeta(c, app.Title+" | telpirion.com", app.Description, "website", app.Image, ""),
	})
}

func appAboutHandler(c *gin.Context) {
	id := c.Param("id")
	log.Println(id)
	app := appsDict[id]

	md, err := os.ReadFile(app.About)
	if err != nil {
		logger.Fatal(err)
	}

	html := internal.Markdown(md)
	meta := buildPageMeta(c, fmt.Sprintf("About %s | telpirion.com", app.Title), app.Description, "website", app.Image, "")
	if strings.TrimSpace(app.About) != "" {
		meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	}
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    fmt.Sprintf("About %s", app.Title),
		"Image":    app.Image,
		"ImageAlt": "App thumbnail image",
		"Content":  template.HTML(string(html)),
		"Sidebar":  getSidebarSnapshot(),
		"Meta":     meta,
	})

}

type blogPage struct {
	Items      []internal.BlogMetadata
	Page       int
	TotalPages int
	HasPrev    bool
	HasNext    bool
	PrevURL    string
	NextURL    string
}

func blogPageURL(page int) string {
	if page <= 1 {
		return "/blog"
	}
	return fmt.Sprintf("/blog?page=%d", page)
}

func paginateBlogs(blogs []internal.BlogMetadata, rawPage string, pageSize int) blogPage {
	if pageSize <= 0 {
		pageSize = blogsPageSize
	}
	page, err := strconv.Atoi(strings.TrimSpace(rawPage))
	if err != nil || page < 1 {
		page = 1
	}

	totalPages := 1
	if len(blogs) > 0 {
		totalPages = (len(blogs) + pageSize - 1) / pageSize
	}
	if page > totalPages {
		page = totalPages
	}

	start := (page - 1) * pageSize
	end := start + pageSize
	if end > len(blogs) {
		end = len(blogs)
	}

	res := blogPage{
		Items:      blogs[start:end],
		Page:       page,
		TotalPages: totalPages,
		HasPrev:    page > 1,
		HasNext:    page < totalPages,
	}
	if res.HasPrev {
		res.PrevURL = blogPageURL(page - 1)
	}
	if res.HasNext {
		res.NextURL = blogPageURL(page + 1)
	}
	return res
}

type cacheControlWriter struct {
	gin.ResponseWriter
	cacheControl string
}

func (w *cacheControlWriter) applyHeader(code int) {
	if w.Written() {
		return
	}
	if (code >= http.StatusOK && code < http.StatusMultipleChoices) || code == http.StatusNotModified {
		w.Header().Set("Cache-Control", w.cacheControl)
	} else {
		w.Header().Del("Cache-Control")
	}
}

func (w *cacheControlWriter) WriteHeader(code int) {
	w.applyHeader(code)
	w.ResponseWriter.WriteHeader(code)
}

func (w *cacheControlWriter) WriteHeaderNow() {
	w.applyHeader(w.Status())
	w.ResponseWriter.WriteHeaderNow()
}

func (w *cacheControlWriter) Write(b []byte) (int, error) {
	if !w.Written() {
		w.applyHeader(w.Status())
	}
	return w.ResponseWriter.Write(b)
}

var gzipWriterPool = sync.Pool{
	New: func() any {
		return gzip.NewWriter(io.Discard)
	},
}

func acceptsGzip(header string) bool {
	for rest := header; rest != ""; {
		var part string
		part, rest, _ = strings.Cut(rest, ",")
		enc, params, hasParams := strings.Cut(part, ";")
		enc = strings.ToLower(strings.TrimSpace(enc))
		if enc != "gzip" {
			continue
		}
		if hasParams && isZeroQuality(params) {
			return false
		}
		return true
	}
	return false
}

func isZeroQuality(params string) bool {
	for rest := params; rest != ""; {
		var p string
		p, rest, _ = strings.Cut(rest, ";")
		k, v, ok := strings.Cut(p, "=")
		if ok && strings.EqualFold(strings.TrimSpace(k), "q") {
			q := strings.TrimSpace(v)
			return q == "0" || q == "0.0" || q == "0.00" || q == "0.000"
		}
	}
	return false
}

func isCompressibleContentType(ct string) bool {
	media, _, _ := strings.Cut(ct, ";")
	media = strings.ToLower(strings.TrimSpace(media))
	return strings.HasPrefix(media, "text/") ||
		media == "application/javascript" ||
		media == "application/json" ||
		media == "image/svg+xml"
}

type gzipResponseWriter struct {
	gin.ResponseWriter
	decided bool
	gz      *gzip.Writer
}

func (w *gzipResponseWriter) Write(b []byte) (int, error) {
	if !w.decided {
		w.decided = true
		ct := w.Header().Get("Content-Type")
		if ct == "" {
			ct = http.DetectContentType(b)
			w.Header().Set("Content-Type", ct)
		}
		status := w.Status()
		if len(b) > 0 && status != http.StatusNoContent && status != http.StatusNotModified &&
			w.Header().Get("Content-Encoding") == "" && isCompressibleContentType(ct) {
			w.Header().Del("Content-Length")
			w.Header().Del("Accept-Ranges")
			w.Header().Set("Content-Encoding", "gzip")
			if !strings.Contains(strings.ToLower(w.Header().Get("Vary")), "accept-encoding") {
				w.Header().Add("Vary", "Accept-Encoding")
			}
			gz := gzipWriterPool.Get().(*gzip.Writer)
			gz.Reset(w.ResponseWriter)
			w.gz = gz
		}
	}
	if w.gz != nil {
		return w.gz.Write(b)
	}
	return w.ResponseWriter.Write(b)
}

func (w *gzipResponseWriter) WriteString(s string) (int, error) {
	return w.Write([]byte(s))
}

func (w *gzipResponseWriter) close() {
	if w.gz != nil {
		_ = w.gz.Close()
		w.gz.Reset(io.Discard)
		gzipWriterPool.Put(w.gz)
		w.gz = nil
	}
}

func gzipMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Method != http.MethodGet || c.GetHeader("Range") != "" ||
			strings.HasPrefix(c.Request.URL.Path, "/images/") || !acceptsGzip(c.GetHeader("Accept-Encoding")) {
			c.Next()
			return
		}
		gw := &gzipResponseWriter{ResponseWriter: c.Writer}
		c.Writer = gw
		defer gw.close()
		c.Next()
	}
}

func registerStaticWithCache(r *gin.Engine, relativePath, root, cacheControl string) {
	g := r.Group(relativePath, func(c *gin.Context) {
		if c.Request.Method == http.MethodGet || c.Request.Method == http.MethodHead {
			c.Writer = &cacheControlWriter{ResponseWriter: c.Writer, cacheControl: cacheControl}
		}
		c.Next()
	})
	g.Static("", root)
}

func buildBlogETag(version, kind, key, pageURL string) string {
	if version == "" {
		return ""
	}
	h := sha256.New()
	fmt.Fprintf(h, "%s\x00%s\x00%s\x00%s", version, kind, key, pageURL)
	return fmt.Sprintf(`W/"%x"`, h.Sum(nil)[:8])
}

func etagMatches(ifNoneMatch, etag string) bool {
	if ifNoneMatch == "" || etag == "" {
		return false
	}
	target := strings.TrimPrefix(etag, "W/")
	for rest := ifNoneMatch; rest != ""; {
		var token string
		token, rest, _ = strings.Cut(rest, ",")
		token = strings.TrimSpace(token)
		if token == "*" || strings.TrimPrefix(token, "W/") == target {
			return true
		}
	}
	return false
}

func writeBlogNotModified(c *gin.Context, etag string) bool {
	if etag == "" || !etagMatches(c.GetHeader("If-None-Match"), etag) {
		return false
	}
	c.Header("ETag", etag)
	c.Header("Cache-Control", blogHTMLCacheControl)
	c.Status(http.StatusNotModified)
	return true
}

func blogsHandler(c *gin.Context) {
	blogs, version := getBlogsSnapshotWithVersion()
	page := paginateBlogs(blogs, c.Query("page"), blogsPageSize)
	meta := buildPageMeta(c, "Blog | telpirion.com", "Blog posts by Eric Schmidt on Android XR, AI/ML, Go, and software engineering.", "website", "", "")
	etag := buildBlogETag(version, "list", strconv.Itoa(page.Page), meta.URL)
	if writeBlogNotModified(c, etag) {
		return
	}
	if etag != "" {
		c.Header("ETag", etag)
	}
	c.Header("Cache-Control", blogHTMLCacheControl)
	c.HTML(200, "blogs.html", gin.H{
		"Title":   "Blog",
		"Items":   page.Items,
		"Subpath": "blog",
		"HasPrev": page.HasPrev,
		"HasNext": page.HasNext,
		"PrevURL": page.PrevURL,
		"NextURL": page.NextURL,
		"Sidebar": getSidebarSnapshot(),
		"Meta":    meta,
	})
}

func blogHandler(c *gin.Context) {
	id := c.Param("slug")
	blog, content, version, ok := getBlogBySlug(id)
	if !ok && strings.HasSuffix(id, ".md") {
		slug := strings.TrimSuffix(id, ".md")
		if md, mdVersion, mdOK := getBlogMarkdownBySlug(slug); mdOK {
			etag := buildBlogETag(mdVersion, "post-md", slug, requestOrigin(c)+"/blog/"+id)
			writeTextWithETag(c, markdownContentType, md, etag)
			return
		}
	}
	if !ok {
		c.String(http.StatusNotFound, "Blog post not found.")
		return
	}

	meta := buildPageMeta(c, blog.Title, blog.Description, "article", blog.Image, blog.Date)
	meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	etag := buildBlogETag(version, "post", id, meta.URL)
	if writeBlogNotModified(c, etag) {
		return
	}

	if etag != "" {
		c.Header("ETag", etag)
	}
	c.Header("Cache-Control", blogHTMLCacheControl)
	c.HTML(200, "blog.html", gin.H{
		"Title":   blog.Title,
		"Date":    blog.Date,
		"Subpath": "blog",
		"Content": content,
		"Sidebar": getSidebarSnapshot(),
		"Meta":    meta,
	})
}

func gamesHandler(c *gin.Context) {
	var gameSlice []internal.GameMetadata
	for _, item := range gamesDict {
		gameSlice = append(gameSlice, item)
	}

	c.HTML(200, "list.html", gin.H{
		"Title":    "Games",
		"Items":    gameSlice,
		"Position": "right",
		"View":     "Play",
		"Code":     "Code",
		"Sidebar":  getSidebarSnapshot(),
		"Subpath":  "games",
		"Meta":     buildPageMeta(c, "Games | telpirion.com", "JavaScript and P5.js games by Eric Schmidt.", "website", "", ""),
	})
}

func gameHandler(c *gin.Context) {
	id := c.Param("id")
	log.Println(id)
	game := gamesDict[id]

	c.HTML(200, "game.html", gin.H{
		"Title":   game.Title,
		"Subpath": "games",
		"ID":      game.ID,
		"Sidebar": getSidebarSnapshot(),
		"Meta":    buildPageMeta(c, game.Title+" | telpirion.com", game.Description, "website", game.Image, ""),
	})
}

func gameAboutHandler(c *gin.Context) {
	id := c.Param("id")
	log.Println(id)
	game := gamesDict[id]

	md, err := os.ReadFile(game.About)
	if err != nil {
		logger.Fatal(err)
	}

	html := internal.Markdown(md)
	meta := buildPageMeta(c, fmt.Sprintf("About %s | telpirion.com", game.Title), game.Description, "website", game.Image, "")
	if strings.TrimSpace(game.About) != "" {
		meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	}
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    fmt.Sprintf("About %s", game.Title),
		"Image":    game.Image,
		"ImageAlt": "Game thumbnail image",
		"Content":  template.HTML(string(html)),
		"Sidebar":  getSidebarSnapshot(),
		"Meta":     meta,
	})
}

func projectsHandler(c *gin.Context) {
	var projectsSlice []internal.ProjectMetadata
	for _, item := range projectsList {
		proj := internal.ProjectMetadata{ListItemMetadata: item}
		projectsSlice = append(projectsSlice, proj)
	}

	c.HTML(200, "list.html", gin.H{
		"Title":   "Projects",
		"Items":   projectsSlice,
		"View":    "View",
		"Sidebar": getSidebarSnapshot(),
		"Meta":    buildPageMeta(c, "Projects | telpirion.com", "Public software, Android XR, AI/ML, and developer relations projects by Eric Schmidt.", "website", "", ""),
	})
}

func publicationsHandler(c *gin.Context) {
	var pubsSlice []internal.PublicationMetadata
	for _, item := range pubsList {
		pub := internal.PublicationMetadata{ListItemMetadata: item}
		pubsSlice = append(pubsSlice, pub)
	}

	c.HTML(200, "list.html", gin.H{
		"Title":   "Publications",
		"Items":   pubsSlice,
		"View":    "Read",
		"Sidebar": getSidebarSnapshot(),
		"Meta":    buildPageMeta(c, "Patents & Publications | telpirion.com", "Patents, technical articles, and publications by Eric Schmidt.", "website", "", ""),
	})
}

func skillsHandler(c *gin.Context) {
	c.HTML(http.StatusOK, "skills.html", gin.H{
		"Title":      "AI Skills",
		"Items":      skillsList,
		"Categories": internal.SkillCategories(skillsList),
		"Sidebar":    getSidebarSnapshot(),
		"Meta":       buildPageMeta(c, "AI Skills | telpirion.com", "Portable Agent Skills curated by Eric Schmidt, installable via npx skills add telpirion/skills.", "website", "", ""),
	})
}

func skillHandler(c *gin.Context) {
	rawID := c.Param("id")
	if strings.HasSuffix(rawID, ".md") {
		id := strings.TrimSuffix(rawID, ".md")
		skill, ok := skillsDict[id]
		if !ok {
			c.String(http.StatusNotFound, "Skill not found.")
			return
		}
		serveContainedMarkdownFile(c, skillsDir, skill.Filepath, "")
		return
	}
	skill, ok := skillsDict[rawID]
	if !ok {
		c.String(http.StatusNotFound, "Skill not found.")
		return
	}
	meta := buildPageMeta(c, skill.Name+" | AI Skills | telpirion.com", skill.Description, "article", "", "")
	meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	c.HTML(http.StatusOK, "skill.html", gin.H{
		"PageTitle": skill.Title,
		"Skill":     skill,
		"Doc":       nil,
		"Content":   skill.Rendered,
		"SourceURL": skill.GitHubURL,
		"RawURL":    skill.RawURL,
		"Sidebar":   getSidebarSnapshot(),
		"Meta":      meta,
	})
}

func skillDocHandler(c *gin.Context) {
	skill, ok := skillsDict[c.Param("id")]
	if !ok {
		c.String(http.StatusNotFound, "Skill not found.")
		return
	}
	rawDoc := c.Param("doc")
	if strings.HasSuffix(rawDoc, ".md") {
		slug := strings.TrimSuffix(rawDoc, ".md")
		doc, found := skill.DocsBySlug[slug]
		if !found {
			c.String(http.StatusNotFound, "Skill document not found.")
			return
		}
		serveContainedMarkdownFile(c, skillsDir, doc.Filepath, "")
		return
	}
	doc, found := skill.DocsBySlug[rawDoc]
	if !found {
		c.String(http.StatusNotFound, "Skill document not found.")
		return
	}
	meta := buildPageMeta(c, doc.Title+" | "+skill.Name+" | telpirion.com", "Companion reference guide for the "+skill.Name+" Agent Skill.", "article", "", "")
	meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	c.HTML(http.StatusOK, "skill.html", gin.H{
		"PageTitle": doc.Title,
		"Skill":     skill,
		"Doc":       &doc,
		"Content":   doc.Rendered,
		"SourceURL": doc.GitHubURL,
		"RawURL":    doc.RawURL,
		"Sidebar":   getSidebarSnapshot(),
		"Meta":      meta,
	})
}

func studyHandler(c *gin.Context) {
	c.HTML(http.StatusOK, "study.html", gin.H{
		"Title":     "Coding Study",
		"Items":     studyList,
		"Languages": internal.StudyLanguages(studyList),
		"Sidebar":   getSidebarSnapshot(),
		"Meta":      buildPageMeta(c, "Coding Study | telpirion.com", "Public language-specific GitHub practice repositories and study guides by Eric Schmidt.", "website", "", ""),
	})
}

func resumeHandler(c *gin.Context) {
	md, err := os.ReadFile("./content/resume.md")
	if err != nil {
		log.Fatal(err)
	}

	html := internal.Markdown(md)
	if err != nil {
		log.Fatal(err)
	}
	meta := buildPageMeta(c, "Resume | telpirion.com", "Eric Schmidt's software engineering and Developer Relations resume.", "website", "/images/with-artemis.jpeg", "")
	meta.MarkdownURL = strings.TrimRight(meta.URL, "/") + ".md"
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    "Resume",
		"Image":    "/images/with-artemis.jpeg",
		"ImageAlt": "The very best daughter a dad can have.",
		"Content":  template.HTML(string(html)),
		"Sidebar":  getSidebarSnapshot(),
		"Meta":     meta,
	})
}

func searchHandler(c *gin.Context) {
	query := c.PostForm("query")
	lowerQuery := strings.ToLower(query)
	var results []internal.ListItemMetadata

	// Search blogs
	for _, blog := range getBlogsSnapshot() {
		if matchesQuery(blog.Title, blog.Description, blog.Tags, lowerQuery) {
			results = append(results, internal.ListItemMetadata{
				Title:       blog.Title,
				Description: blog.Description,
				Image:       blog.Thumbnail,
				Url:         "/blog/" + blog.Slug,
				Tags:        blog.Tags,
			})
		}
	}

	// Search apps
	for _, app := range appsList {
		if matchesQuery(app.Title, app.Description, app.Tags, lowerQuery) {
			results = append(results, app)
		}
	}

	// Search games
	for _, game := range gamesDict {
		if matchesQuery(game.Title, game.Description, game.Tags, lowerQuery) {
			results = append(results, game.ListItemMetadata)
		}
	}

	// Search projects
	for _, proj := range projectsList {
		if matchesQuery(proj.Title, proj.Description, proj.Tags, lowerQuery) {
			results = append(results, proj)
		}
	}

	// Search publications
	for _, pub := range pubsList {
		if matchesQuery(pub.Title, pub.Description, pub.Tags, lowerQuery) {
			results = append(results, pub)
		}
	}

	// Search AI skills
	for _, skill := range skillsList {
		if matchesQuery(skill.Name+" "+skill.Title, skill.Description, skill.Tags, lowerQuery) {
			results = append(results, internal.ListItemMetadata{
				Title:       skill.Name + " (AI Skill)",
				Description: skill.Description,
				Url:         skill.URL,
				Tags:        skill.Tags,
			})
		}
	}

	// Search coding study repos
	for _, st := range studyList {
		if matchesQuery(st.Title, st.Description, st.Tags, lowerQuery) {
			results = append(results, st.ListItemMetadata)
		}
	}

	c.HTML(200, "search-results.html", gin.H{
		"Title":   "Search Results",
		"Query":   query,
		"Items":   results,
		"Sidebar": getSidebarSnapshot(),
		"View":    "View",
		"Code":    "Code",
		"Meta":    buildPageMeta(c, "Search Results | telpirion.com", "Search results on telpirion.com.", "website", "", ""),
	})
}

func resolveBlogThumbnail(imageURL, imagesRoot string) string {
	const prefix = "/images/"
	if !strings.HasPrefix(imageURL, prefix) {
		return imageURL
	}
	rel := strings.TrimPrefix(imageURL, prefix)
	if rel == "" || strings.HasPrefix(rel, ".") || strings.ContainsAny(rel, "/\\\x00") || strings.Contains(rel, "..") || filepath.Base(rel) != rel {
		return imageURL
	}
	ext := filepath.Ext(rel)
	switch strings.ToLower(ext) {
	case ".jpg", ".jpeg", ".png":
	default:
		return imageURL
	}
	stem := strings.TrimSuffix(rel, ext)
	if stem == "" {
		return imageURL
	}
	info, err := os.Stat(filepath.Join(imagesRoot, "thumbs", stem+".webp"))
	if err != nil || info.IsDir() {
		return imageURL
	}
	return "/images/thumbs/" + stem + ".webp"
}

func safeLocalImagePath(imageURL, imagesRoot string) (string, bool) {
	const prefix = "/images/"
	if !strings.HasPrefix(imageURL, prefix) {
		return "", false
	}
	rel := strings.TrimPrefix(imageURL, prefix)
	sub := ""
	if strings.HasPrefix(rel, "thumbs/") {
		sub = "thumbs"
		rel = strings.TrimPrefix(rel, "thumbs/")
	}
	if rel == "" || strings.HasPrefix(rel, ".") || strings.ContainsAny(rel, "/\\\x00") || strings.Contains(rel, "..") || filepath.Base(rel) != rel {
		return "", false
	}
	if sub != "" {
		return filepath.Join(imagesRoot, sub, rel), true
	}
	return filepath.Join(imagesRoot, rel), true
}

func readLocalImageDimensions(imageURL, imagesRoot string) (int, int) {
	p, ok := safeLocalImagePath(imageURL, imagesRoot)
	if !ok {
		return 0, 0
	}
	f, err := os.Open(p)
	if err != nil {
		return 0, 0
	}
	defer f.Close()

	if strings.EqualFold(filepath.Ext(p), ".webp") {
		return decodeWebPDimensions(f)
	}
	cfg, _, err := image.DecodeConfig(f)
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 {
		return 0, 0
	}
	return cfg.Width, cfg.Height
}

func decodeWebPDimensions(r io.Reader) (int, int) {
	var buf [30]byte
	n, err := io.ReadAtLeast(r, buf[:], 25)
	if err != nil || string(buf[0:4]) != "RIFF" || string(buf[8:12]) != "WEBP" {
		return 0, 0
	}
	switch string(buf[12:16]) {
	case "VP8 ":
		if n < 30 || buf[23] != 0x9d || buf[24] != 0x01 || buf[25] != 0x2a {
			return 0, 0
		}
		return int(binary.LittleEndian.Uint16(buf[26:28]) & 0x3fff), int(binary.LittleEndian.Uint16(buf[28:30]) & 0x3fff)
	case "VP8L":
		if buf[20] != 0x2f {
			return 0, 0
		}
		bits := binary.LittleEndian.Uint32(buf[21:25])
		return int(bits&0x3fff) + 1, int((bits>>14)&0x3fff) + 1
	case "VP8X":
		if n < 30 {
			return 0, 0
		}
		w := int(buf[24]) | int(buf[25])<<8 | int(buf[26])<<16
		h := int(buf[27]) | int(buf[28])<<8 | int(buf[29])<<16
		return w + 1, h + 1
	default:
		return 0, 0
	}
}

func getBlogs(dir string) (blogSnapshot, error) {
	return getBlogsWithNow(dir, time.Now())
}

func getBlogsWithNow(dir string, now time.Time) (blogSnapshot, error) {
	var published []internal.BlogMetadata
	bySlug := map[string]internal.BlogMetadata{}
	rendered := map[string]template.HTML{}
	markdownDocs := map[string]string{}
	fileHashes := map[string][32]byte{}

	err := filepath.Walk(dir, func(p string, info os.FileInfo, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if info.IsDir() || strings.HasPrefix(info.Name(), ".") || !strings.EqualFold(filepath.Ext(info.Name()), ".md") {
			return nil
		}

		fs, err := os.ReadFile(p)
		if err != nil {
			logger.Printf("ERROR: skipping unreadable blog file [path=%q]: %v", p, err)
			return nil
		}

		body, metadata, err := internal.ParseBlogFrontMatter(fs)
		if err != nil {
			logger.Printf("ERROR: skipping malformed blog file [path=%q]: %v", p, err)
			return nil
		}
		if strings.ToLower(metadata.State) != "published" || !isBlogPublishDateReached(metadata.Date, now) {
			return nil
		}
		metadata.Filepath = p
		if metadata.Thumbnail == "" {
			metadata.Thumbnail = resolveBlogThumbnail(metadata.Image, imagesDir)
		}
		metadata.ThumbWidth, metadata.ThumbHeight = readLocalImageDimensions(metadata.Thumbnail, imagesDir)
		// TODO(security): Markdown from the private blog bucket/repo is trusted and rendered via template.HTML.
		// Add HTML sanitization (e.g., bluemonday) if untrusted authors are ever granted write access.
		rendered[metadata.Slug] = template.HTML(string(internal.Markdown(body)))
		markdownDocs[metadata.Slug] = internal.FormatBlogMarkdown(*metadata, body)
		published = append(published, *metadata)
		bySlug[metadata.Slug] = *metadata
		fileHashes[metadata.Slug] = sha256.Sum256(fs)
		return nil
	})
	if err != nil {
		return blogSnapshot{}, err
	}

	sort.Slice(published, func(i, j int) bool {
		if published[i].Date != published[j].Date {
			return published[i].Date > published[j].Date
		}
		return published[i].Slug < published[j].Slug
	})
	h := sha256.New()
	fmt.Fprintf(h, "%s\x00", os.Getenv("K_REVISION"))
	for _, b := range published {
		sum := fileHashes[b.Slug]
		fmt.Fprintf(h, "%s\x00%s\x00%d\x00%d\x00%x\x00", b.Slug, b.Thumbnail, b.ThumbWidth, b.ThumbHeight, sum)
	}
	return blogSnapshot{
		published: published,
		bySlug:    bySlug,
		rendered:  rendered,
		markdown:  markdownDocs,
		version:   fmt.Sprintf("%x", h.Sum(nil)[:8]),
	}, nil
}

func matchesQuery(title, description string, tags []string, lowerQuery string) bool {
	if strings.Contains(strings.ToLower(title), lowerQuery) || strings.Contains(strings.ToLower(description), lowerQuery) {
		return true
	}
	for _, tag := range tags {
		if strings.Contains(strings.ToLower(tag), lowerQuery) {
			return true
		}
	}
	return false
}

func getJSONLItems(path string) (map[string]internal.ListItemMetadata, []internal.ListItemMetadata, error) {

	var itemsDict = map[string]internal.ListItemMetadata{}
	var itemsList []internal.ListItemMetadata
	fs, err := os.ReadFile(path)
	if err != nil {
		return itemsDict, itemsList, err
	}

	itemStrs := strings.Split(string(fs), "\n")
	for _, pubStr := range itemStrs {
		if strings.TrimSpace(pubStr) == "" {
			continue
		}

		item := internal.ListItemMetadata{}
		err = json.Unmarshal([]byte(pubStr), &item)
		if err != nil {
			return itemsDict, itemsList, err
		}

		itemsDict[item.ID] = item
		itemsList = append(itemsList, item)
	}

	return itemsDict, itemsList, nil
}

func getGamesData(path string) (map[string]internal.GameMetadata, error) {
	games := make(map[string]internal.GameMetadata)

	fs, err := os.ReadFile(path)
	if err != nil {
		return games, err
	}

	items := strings.Split(string(fs), "\n")
	for _, item := range items {
		if item == "" {
			continue
		}

		game := internal.GameMetadata{}
		err = json.Unmarshal([]byte(item), &game)
		if err != nil {
			return games, err
		}
		logger.Println(game.ID)

		games[game.ID] = game
	}
	return games, nil
}

func minifyGames() {
	extensions := []string{".js", ".css"}
	logger.Println("Start minifying games...")
	for _, root := range gamesDict {

		var buf bytes.Buffer
		m := minify.New()
		m.AddFuncRegexp(regexp.MustCompile("^(application|text)/(x-)?(java|ecma)script$"), js.Minify)

		logger.Println(root.JS)

		filepath.WalkDir(root.JS, func(path string, d os.DirEntry, err error) error {
			if err != nil {
				return err
			}
			if !d.IsDir() {
				for _, ext := range extensions {
					if strings.HasSuffix(path, ext) {
						log.Println(path)
						s, err := os.ReadFile(path)
						if err != nil {
							return err
						}
						buf.Write(s)
						buf.WriteString("\n")
					}
				}
			}
			return nil
		})
		var out bytes.Buffer
		jsPath := fmt.Sprintf("static/js/%s.js", root.ID)

		logger.Println("writing: " + jsPath)

		m.Minify("text/javascript", &out, bytes.NewReader(buf.Bytes()))
		os.WriteFile(jsPath, out.Bytes(), os.ModePerm)

		buf.Reset()

		cssPath := fmt.Sprintf("static/css/%s.css", root.ID)
		css, err := os.ReadFile(root.CSS)
		if err != nil {
			return
		}
		os.WriteFile(cssPath, css, os.ModePerm)

		htmlPath := fmt.Sprintf("static/html/%s.html", root.ID)
		html, err := os.ReadFile(root.HTML)
		if err != nil {
			return
		}
		os.WriteFile(htmlPath, html, os.ModePerm)
	}
}
