/*
	  Main / server for telpirion.com site.

	  @author Eric Schmidt
	  @version 2.0 2025/05/16
	  @copyright Eric Schmidt

	 	Routes in this application:
	 	/
		/about
		/apps
		/apps/[id]
		/blog
		/blog/[slug]
		/games
		/games/[id]
		/games/[id]/about
		/projects
		/publications
		/resume
*/
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"html/template"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	minify "github.com/tdewolff/minify/v2"
	"github.com/tdewolff/minify/v2/js"
	"github.com/telpirion/telpirion_com/internal"

	"github.com/gin-gonic/gin"
)

var (
	uiStrings     internal.UIStrings
	appsDict      = map[string]internal.ListItemMetadata{}
	appsList      = []internal.ListItemMetadata{}
	blogsMetadata = []internal.BlogMetadata{}
	blogsDict     = map[string]internal.BlogMetadata{}
	gamesDict     = map[string]internal.GameMetadata{}
	projectsDict  = map[string]internal.ListItemMetadata{}
	projectsList  = []internal.ListItemMetadata{}
	pubsDict      = map[string]internal.ListItemMetadata{}
	pubsList      = []internal.ListItemMetadata{}
	logger        = log.Default()
)

func main() {

	setup()

	r := gin.Default()
	r.LoadHTMLGlob("./templates/*.html")
	r.Static("/assets", "./static")
	r.Static("/images", "./images")
	r.StaticFile("/favicon.ico", "./favicon.ico")
	r.StaticFile("/robots.txt", "./robots.txt")
	r.StaticFile("/sitemap.txt", "./sitemap.txt")

	r.GET("/home", homeHandler)
	r.GET("/", homeHandler)
	r.GET("/about", aboutHandler)
	r.GET("/apps", appsHandler)
	r.GET("/apps/:id", appHandler)
	r.GET("/apps/:id/about", appAboutHandler)
	r.GET("/blog", blogsHandler)
	r.GET("/blog/:slug", blogHandler)
	r.GET("/games", gamesHandler)
	r.GET("/games/:id", gameHandler)
	r.GET("games/:id/about", gameAboutHandler)
	r.GET("/projects", projectsHandler)
	r.GET("/publications", publicationsHandler)
	r.GET("/resume", resumeHandler)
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

	logger.Println("Reading blogs...")
	blogs, err := getBlogs("./content/blog")
	if err != nil {
		log.Fatal(err)
	}
	var tmpBlogs []internal.BlogMetadata
	for _, blog := range blogs {
		if strings.ToLower(blog.State) == "published" {
			tmpBlogs = append(tmpBlogs, blog)
		}
	}
	blogsMetadata = tmpBlogs

	feedLimit := 3
	if len(blogsMetadata) < feedLimit {
		feedLimit = len(blogsMetadata)
	}
	if feedLimit > 0 {
		feedItems := make([]internal.FeedItem, 0, feedLimit)
		for _, blog := range blogsMetadata[:feedLimit] {
			feedItems = append(feedItems, internal.FeedItem{
				Title:       blog.Title,
				Image:       blog.Image,
				Description: blog.Description,
				Date:        blog.Date,
				Link:        "/blog/" + blog.Slug,
			})
		}
		uiStrings.Sidebar.Feed.Items = feedItems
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

	logger.Println("Minifying games...")
	minifyGames()
}

func buildPageMeta(c *gin.Context, title, description, ogType, imagePath, publishedTime string) internal.PageMeta {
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
	if host == "" || strings.ContainsAny(host, " \t\r\n\"'<>\\") {
		host = "base-image-jq6kqb2l4q-uw.a.run.app"
	}

	origin := scheme + "://" + host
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

func homeHandler(c *gin.Context) {
	c.HTML(200, "index.html", gin.H{
		"Home":    uiStrings.Home,
		"Blogs":   blogsMetadata[0:2],
		"Sidebar": uiStrings.Sidebar,
		"Meta":    buildPageMeta(c, "telpirion.com | Eric Schmidt", uiStrings.Home.AboutMe, "website", uiStrings.Home.HeroImageSrc, ""),
	})
}

func aboutHandler(c *gin.Context) {

	md, err := os.ReadFile("./content/about.md")
	if err != nil {
		log.Fatal(err)
	}

	html := internal.Markdown(md)
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    "About",
		"Image":    "/images/telpirion-tree.png",
		"ImageAlt": "AI-generated image of Telperion, tree from the Silmarillion.",
		"Content":  template.HTML(string(html)),
		"Sidebar":  uiStrings.Sidebar,
		"Meta":     buildPageMeta(c, "About | telpirion.com", uiStrings.Home.AboutMe, "website", "/images/telpirion-tree.png", ""),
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
			"Sidebar":  uiStrings.Sidebar,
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
		"Sidebar":     uiStrings.Sidebar,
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
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    fmt.Sprintf("About %s", app.Title),
		"Image":    app.Image,
		"ImageAlt": "App thumbnail image",
		"Content":  template.HTML(string(html)),
		"Sidebar":  uiStrings.Sidebar,
		"Meta":     buildPageMeta(c, fmt.Sprintf("About %s | telpirion.com", app.Title), app.Description, "website", app.Image, ""),
	})

}

func blogsHandler(c *gin.Context) {
	c.HTML(200, "blogs.html", gin.H{
		"Title":   "Blog",
		"Items":   blogsMetadata,
		"Subpath": "blog",
		"Sidebar": uiStrings.Sidebar,
		"Meta":    buildPageMeta(c, "Blog | telpirion.com", "Blog posts by Eric Schmidt on Android XR, AI/ML, Go, and software engineering.", "website", "", ""),
	})
}

func blogHandler(c *gin.Context) {

	id := c.Param("slug")
	log.Println(id)

	blog := blogsDict[id]

	md, err := os.ReadFile(blog.Filepath)
	if err != nil {
		log.Fatal(err)
	}

	html, metadata, err := internal.ParseBlog(md)
	if err != nil {
		log.Fatal(err)
	}

	c.HTML(200, "blog.html", gin.H{
		"Title":   metadata.Title,
		"Date":    metadata.Date,
		"Subpath": "blog",
		"Content": template.HTML(string(html)),
		"Sidebar": uiStrings.Sidebar,
		"Meta":    buildPageMeta(c, metadata.Title, metadata.Description, "article", metadata.Image, metadata.Date),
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
		"Sidebar":  uiStrings.Sidebar,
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
		"Sidebar": uiStrings.Sidebar,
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
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    fmt.Sprintf("About %s", game.Title),
		"Image":    game.Image,
		"ImageAlt": "Game thumbnail image",
		"Content":  template.HTML(string(html)),
		"Sidebar":  uiStrings.Sidebar,
		"Meta":     buildPageMeta(c, fmt.Sprintf("About %s | telpirion.com", game.Title), game.Description, "website", game.Image, ""),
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
		"Sidebar": uiStrings.Sidebar,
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
		"Sidebar": uiStrings.Sidebar,
		"Meta":    buildPageMeta(c, "Patents & Publications | telpirion.com", "Patents, technical articles, and publications by Eric Schmidt.", "website", "", ""),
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
	c.HTML(200, "markdown-info.html", gin.H{
		"Title":    "Resume",
		"Image":    "/images/with-artemis.jpeg",
		"ImageAlt": "The very best daughter a dad can have.",
		"Content":  template.HTML(string(html)),
		"Sidebar":  uiStrings.Sidebar,
		"Meta":     buildPageMeta(c, "Resume | telpirion.com", "Eric Schmidt's software engineering and Developer Relations resume.", "website", "/images/with-artemis.jpeg", ""),
	})
}

func searchHandler(c *gin.Context) {
	query := c.PostForm("query")
	lowerQuery := strings.ToLower(query)
	var results []internal.ListItemMetadata

	// Search blogs
	for _, blog := range blogsMetadata {
		if matchesQuery(blog.Title, blog.Description, blog.Tags, lowerQuery) {
			results = append(results, internal.ListItemMetadata{
				Title:       blog.Title,
				Description: blog.Description,
				Image:       blog.Image,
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

	c.HTML(200, "search-results.html", gin.H{
		"Title":   "Search Results",
		"Query":   query,
		"Items":   results,
		"Sidebar": uiStrings.Sidebar,
		"View":    "View",
		"Code":    "Code",
		"Meta":    buildPageMeta(c, "Search Results | telpirion.com", "Search results on telpirion.com.", "website", "", ""),
	})
}

func getBlogs(path string) ([]internal.BlogMetadata, error) {
	var blogs []internal.BlogMetadata

	err := filepath.Walk(path, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if info.IsDir() {
			return nil
		}

		fs, err := os.ReadFile(path)
		if err != nil {
			return err
		}

		_, metadata, err := internal.ParseBlog(fs)
		if err != nil {
			return err
		}
		metadata.Filepath = path

		blogs = append(blogs, *metadata)
		sort.Slice(blogs, func(i, j int) bool {
			return blogs[i].Date > blogs[j].Date
		})
		blogsDict[metadata.Slug] = *metadata

		return nil
	})
	return blogs, err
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
