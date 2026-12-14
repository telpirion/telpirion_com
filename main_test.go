package main

import (
	"bytes"
	"compress/gzip"
	"encoding/binary"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/telpirion/telpirion_com/internal"
)

func makeTestBlogs(n int) []internal.BlogMetadata {
	blogs := make([]internal.BlogMetadata, n)
	for i := range n {
		blogs[i] = internal.BlogMetadata{
			Title:       fmt.Sprintf("Post %02d", i+1),
			Slug:        fmt.Sprintf("post-%02d", i+1),
			Description: fmt.Sprintf("Description %02d", i+1),
		}
	}
	return blogs
}

func TestPaginateBlogs(t *testing.T) {
	tests := []struct {
		name       string
		total      int
		rawPage    string
		wantPage   int
		wantPages  int
		wantCount  int
		wantFirst  string
		wantPrev   string
		wantNext   string
	}{
		{name: "empty", total: 0, rawPage: "", wantPage: 1, wantPages: 1, wantCount: 0},
		{name: "exactly ten", total: 10, rawPage: "", wantPage: 1, wantPages: 1, wantCount: 10, wantFirst: "post-01"},
		{name: "eleven page 1", total: 11, rawPage: "", wantPage: 1, wantPages: 2, wantCount: 10, wantFirst: "post-01", wantNext: "/blog?page=2"},
		{name: "eleven page 2", total: 11, rawPage: "2", wantPage: 2, wantPages: 2, wantCount: 1, wantFirst: "post-11", wantPrev: "/blog"},
		{name: "twenty-five page 2", total: 25, rawPage: "2", wantPage: 2, wantPages: 3, wantCount: 10, wantFirst: "post-11", wantPrev: "/blog", wantNext: "/blog?page=3"},
		{name: "twenty-five page 3", total: 25, rawPage: "3", wantPage: 3, wantPages: 3, wantCount: 5, wantFirst: "post-21", wantPrev: "/blog?page=2"},
		{name: "clamps above max", total: 11, rawPage: "99", wantPage: 2, wantPages: 2, wantCount: 1, wantFirst: "post-11", wantPrev: "/blog"},
		{name: "defaults invalid page", total: 11, rawPage: "abc", wantPage: 1, wantPages: 2, wantCount: 10, wantFirst: "post-01", wantNext: "/blog?page=2"},
		{name: "defaults zero and negative", total: 11, rawPage: "-3", wantPage: 1, wantPages: 2, wantCount: 10, wantFirst: "post-01", wantNext: "/blog?page=2"},
		{name: "defaults overflow", total: 11, rawPage: "99999999999999999999999", wantPage: 1, wantPages: 2, wantCount: 10, wantFirst: "post-01", wantNext: "/blog?page=2"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := paginateBlogs(makeTestBlogs(tc.total), tc.rawPage, blogsPageSize)
			if got.Page != tc.wantPage || got.TotalPages != tc.wantPages || len(got.Items) != tc.wantCount {
				t.Fatalf("got page=%d/%d count=%d, want %d/%d count=%d", got.Page, got.TotalPages, len(got.Items), tc.wantPage, tc.wantPages, tc.wantCount)
			}
			if tc.wantFirst != "" && got.Items[0].Slug != tc.wantFirst {
				t.Fatalf("got first slug %q, want %q", got.Items[0].Slug, tc.wantFirst)
			}
			if got.PrevURL != tc.wantPrev || got.HasPrev != (tc.wantPrev != "") {
				t.Fatalf("got prev=(%t, %q), want (%t, %q)", got.HasPrev, got.PrevURL, tc.wantPrev != "", tc.wantPrev)
			}
			if got.NextURL != tc.wantNext || got.HasNext != (tc.wantNext != "") {
				t.Fatalf("got next=(%t, %q), want (%t, %q)", got.HasNext, got.NextURL, tc.wantNext != "", tc.wantNext)
			}
		})
	}
}

func TestBlogsHandlerPagination(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.LoadHTMLGlob("./templates/*.html")
	r.GET("/blog", blogsHandler)

	prevBlogs := blogsMetadata
	prevUI := uiStrings
	t.Cleanup(func() {
		blogMu.Lock()
		blogsMetadata = prevBlogs
		uiStrings = prevUI
		blogMu.Unlock()
	})

	blogMu.Lock()
	blogsMetadata = makeTestBlogs(21)
	uiStrings = internal.UIStrings{Title: "telpirion.com"}
	blogMu.Unlock()

	checks := []struct {
		target       string
		wantArticles int
		wantLazy     int
		wantContains []string
		wantAbsent   []string
	}{
		{
			target:       "/blog",
			wantArticles: 10,
			wantLazy:     7,
			wantContains: []string{`href="/blog/post-01"`, `href="/blog/post-10"`, `href="/blog?page=2" class="button" rel="next">Next</a>`, `width="416" height="256" decoding="async"`},
			wantAbsent:   []string{`href="/blog/post-11"`, `rel="prev"`},
		},
		{
			target:       "/blog?page=2",
			wantArticles: 10,
			wantLazy:     7,
			wantContains: []string{`href="/blog/post-11"`, `href="/blog/post-20"`, `href="/blog" class="button" rel="prev">Prev</a>`, `href="/blog?page=3" class="button" rel="next">Next</a>`},
			wantAbsent:   []string{`href="/blog/post-10"`, `href="/blog/post-21"`},
		},
		{
			target:       "/blog?page=3",
			wantArticles: 1,
			wantLazy:     0,
			wantContains: []string{`href="/blog/post-21"`, `href="/blog?page=2" class="button" rel="prev">Prev</a>`},
			wantAbsent:   []string{`href="/blog/post-20"`, `rel="next"`},
		},
	}

	for _, tc := range checks {
		t.Run(tc.target, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, tc.target, nil)
			rec := httptest.NewRecorder()
			r.ServeHTTP(rec, req)
			if rec.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200", rec.Code)
			}
			body := rec.Body.String()
			if got := strings.Count(body, "<article>"); got != tc.wantArticles {
				t.Fatalf("rendered %d <article> elements, want %d", got, tc.wantArticles)
			}
			if got := strings.Count(body, `loading="lazy"`); got != tc.wantLazy {
				t.Errorf("loading=lazy count = %d, want %d", got, tc.wantLazy)
			}
			if got := strings.Count(body, `decoding="async"`); got != tc.wantArticles {
				t.Errorf("decoding=async count = %d, want %d", got, tc.wantArticles)
			}
			for _, s := range tc.wantContains {
				if !strings.Contains(body, s) {
					t.Errorf("response missing %q", s)
				}
			}
			for _, s := range tc.wantAbsent {
				if strings.Contains(body, s) {
					t.Errorf("response unexpectedly contained %q", s)
				}
			}
		})
	}
}

func TestResolveBlogThumbnail(t *testing.T) {
	root := t.TempDir()
	thumbs := filepath.Join(root, "thumbs")
	if err := os.MkdirAll(thumbs, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(thumbs, "sample.webp"), []byte("webp"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(thumbs, "shot.webp"), []byte("webp"), 0o644); err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		in   string
		want string
	}{
		{"/images/sample.jpg", "/images/thumbs/sample.webp"},
		{"/images/shot.png", "/images/thumbs/shot.webp"},
		{"/images/missing.jpg", "/images/missing.jpg"},
		{"https://google.github.io/adk-docs/assets/agent-development-kit.png", "https://google.github.io/adk-docs/assets/agent-development-kit.png"},
		{"", ""},
		{"/images/../sample.jpg", "/images/../sample.jpg"},
		{"/images/sub/sample.jpg", "/images/sub/sample.jpg"},
		{"/images/.hidden.jpg", "/images/.hidden.jpg"},
		{"/images/sample.svg", "/images/sample.svg"},
	}
	for _, tc := range tests {
		if got := resolveBlogThumbnail(tc.in, root); got != tc.want {
			t.Errorf("resolveBlogThumbnail(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestPublishedBlogImagesResolve(t *testing.T) {
	snap, err := getBlogs("./content/blog")
	if err != nil {
		t.Fatalf("getBlogs failed: %v", err)
	}
	if snap.version == "" {
		t.Fatal("expected non-empty blog version")
	}
	if len(snap.published) == 0 {
		t.Fatal("expected published blog posts")
	}
	for _, b := range snap.published {
		if snap.rendered[b.Slug] == "" {
			t.Errorf("%s: expected cached rendered HTML", b.Slug)
		}
		if strings.HasPrefix(b.Image, "/images/") {
			if _, err := os.Stat("." + b.Image); err != nil {
				t.Errorf("%s: missing full image %s: %v", b.Slug, b.Image, err)
			}
			if !strings.HasPrefix(b.Thumbnail, "/images/thumbs/") || !strings.HasSuffix(b.Thumbnail, ".webp") {
				t.Errorf("%s: expected WebP thumbnail, got %q", b.Slug, b.Thumbnail)
			}
			if _, err := os.Stat("." + b.Thumbnail); err != nil {
				t.Errorf("%s: missing thumbnail %s: %v", b.Slug, b.Thumbnail, err)
			}
			if b.ThumbWidth <= 0 || b.ThumbHeight <= 0 {
				t.Errorf("%s: expected positive thumbnail dimensions, got %dx%d", b.Slug, b.ThumbWidth, b.ThumbHeight)
			}
		} else if b.Thumbnail != b.Image {
			t.Errorf("%s: external/empty thumbnail %q != image %q", b.Slug, b.Thumbnail, b.Image)
		}
	}
}

func TestReadLocalImageDimensions(t *testing.T) {
	checks := []struct {
		url   string
		wantW int
		wantH int
	}{
		{"/images/thumbs/blog-android-xr-surface-scanner.webp", 720, 405},
		{"/images/thumbs/decision-made.webp", 720, 720},
		{"/images/thumbs/latin-reader-new.webp", 495, 554},
		{"/images/pic01.jpg", 416, 256},
		{"/images/latin-reader-new.png", 495, 554},
		{"https://google.github.io/adk-docs/assets/agent-development-kit.png", 0, 0},
		{"/images/../images/pic01.jpg", 0, 0},
		{"/images/thumbs/../pic01.jpg", 0, 0},
	}
	for _, tc := range checks {
		w, h := readLocalImageDimensions(tc.url, "./images")
		if w != tc.wantW || h != tc.wantH {
			t.Errorf("readLocalImageDimensions(%q) = %dx%d, want %dx%d", tc.url, w, h, tc.wantW, tc.wantH)
		}
	}

	vp8l := make([]byte, 25)
	copy(vp8l[0:4], "RIFF")
	copy(vp8l[8:16], "WEBPVP8L")
	vp8l[20] = 0x2f
	binary.LittleEndian.PutUint32(vp8l[21:25], uint32(320-1)|uint32(240-1)<<14)
	if w, h := decodeWebPDimensions(bytes.NewReader(vp8l)); w != 320 || h != 240 {
		t.Errorf("VP8L = %dx%d, want 320x240", w, h)
	}

	vp8x := make([]byte, 30)
	copy(vp8x[0:4], "RIFF")
	copy(vp8x[8:16], "WEBPVP8X")
	binary.LittleEndian.PutUint16(vp8x[24:26], 640-1)
	binary.LittleEndian.PutUint16(vp8x[27:29], 480-1)
	if w, h := decodeWebPDimensions(bytes.NewReader(vp8x)); w != 640 || h != 480 {
		t.Errorf("VP8X = %dx%d, want 640x480", w, h)
	}
}

func TestStaticCacheHeaders(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	registerStaticWithCache(r, "/assets", "./static", assetsCacheControl)
	registerStaticWithCache(r, "/images", "./images", imagesCacheControl)

	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/images/pic01.jpg", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("image status = %d, want 200", rec.Code)
	}
	if got := rec.Header().Get("Cache-Control"); got != imagesCacheControl {
		t.Errorf("image Cache-Control = %q, want %q", got, imagesCacheControl)
	}
	lastMod := rec.Header().Get("Last-Modified")
	if lastMod == "" {
		t.Fatal("expected Last-Modified on image response")
	}

	req304 := httptest.NewRequest(http.MethodGet, "/images/pic01.jpg", nil)
	req304.Header.Set("If-Modified-Since", lastMod)
	rec304 := httptest.NewRecorder()
	r.ServeHTTP(rec304, req304)
	if rec304.Code != http.StatusNotModified {
		t.Fatalf("conditional image status = %d, want 304", rec304.Code)
	}
	if got := rec304.Header().Get("Cache-Control"); got != imagesCacheControl {
		t.Errorf("304 image Cache-Control = %q, want %q", got, imagesCacheControl)
	}

	recAsset := httptest.NewRecorder()
	r.ServeHTTP(recAsset, httptest.NewRequest(http.MethodGet, "/assets/css/my.css", nil))
	if recAsset.Code != http.StatusOK {
		t.Fatalf("asset status = %d, want 200", recAsset.Code)
	}
	if got := recAsset.Header().Get("Cache-Control"); got != assetsCacheControl {
		t.Errorf("asset Cache-Control = %q, want %q", got, assetsCacheControl)
	}

	rec404 := httptest.NewRecorder()
	r.ServeHTTP(rec404, httptest.NewRequest(http.MethodGet, "/images/does-not-exist.png", nil))
	if rec404.Code != http.StatusNotFound {
		t.Fatalf("missing image status = %d, want 404", rec404.Code)
	}
	if got := rec404.Header().Get("Cache-Control"); got != "" {
		t.Errorf("404 image unexpectedly set Cache-Control = %q", got)
	}
}

func TestBlogHTMLCacheAndETag(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.LoadHTMLGlob("./templates/*.html")
	r.GET("/blog", blogsHandler)
	r.GET("/blog/:slug", blogHandler)

	blogMu.Lock()
	prevMeta, prevDict, prevVer, prevUI := blogsMetadata, blogsDict, blogVersion, uiStrings
	uiStrings = internal.UIStrings{Title: "telpirion.com"}
	blogMu.Unlock()
	t.Cleanup(func() {
		blogMu.Lock()
		blogsMetadata, blogsDict, blogVersion, uiStrings = prevMeta, prevDict, prevVer, prevUI
		blogMu.Unlock()
	})
	if err := reloadBlogs(); err != nil {
		t.Fatalf("reloadBlogs failed: %v", err)
	}

	recList1 := httptest.NewRecorder()
	r.ServeHTTP(recList1, httptest.NewRequest(http.MethodGet, "/blog", nil))
	etag1 := recList1.Header().Get("ETag")
	if recList1.Code != http.StatusOK || !strings.HasPrefix(etag1, `W/"`) {
		t.Fatalf("/blog status=%d etag=%q", recList1.Code, etag1)
	}
	if got := recList1.Header().Get("Cache-Control"); got != blogHTMLCacheControl {
		t.Errorf("/blog Cache-Control = %q, want %q", got, blogHTMLCacheControl)
	}

	recList2 := httptest.NewRecorder()
	r.ServeHTTP(recList2, httptest.NewRequest(http.MethodGet, "/blog?page=2", nil))
	if recList2.Header().Get("ETag") == etag1 {
		t.Errorf("/blog?page=2 shared ETag %q with page 1", etag1)
	}

	reqList304 := httptest.NewRequest(http.MethodGet, "/blog", nil)
	reqList304.Header.Set("If-None-Match", `W/"other", `+etag1)
	recList304 := httptest.NewRecorder()
	r.ServeHTTP(recList304, reqList304)
	if recList304.Code != http.StatusNotModified || recList304.Body.Len() != 0 {
		t.Fatalf("/blog 304 check got status=%d bodyLen=%d", recList304.Code, recList304.Body.Len())
	}

	recPost := httptest.NewRecorder()
	r.ServeHTTP(recPost, httptest.NewRequest(http.MethodGet, "/blog/decision-made", nil))
	postETag := recPost.Header().Get("ETag")
	if recPost.Code != http.StatusOK || !strings.HasPrefix(postETag, `W/"`) {
		t.Fatalf("/blog/decision-made status=%d etag=%q", recPost.Code, postETag)
	}
	if got := recPost.Header().Get("Cache-Control"); got != blogHTMLCacheControl {
		t.Errorf("post Cache-Control = %q, want %q", got, blogHTMLCacheControl)
	}

	reqPost304 := httptest.NewRequest(http.MethodGet, "/blog/decision-made", nil)
	reqPost304.Header.Set("If-None-Match", postETag)
	recPost304 := httptest.NewRecorder()
	r.ServeHTTP(recPost304, reqPost304)
	if recPost304.Code != http.StatusNotModified || recPost304.Body.Len() != 0 {
		t.Fatalf("post 304 check got status=%d bodyLen=%d", recPost304.Code, recPost304.Body.Len())
	}

	rec404 := httptest.NewRecorder()
	r.ServeHTTP(rec404, httptest.NewRequest(http.MethodGet, "/blog/no-such-post", nil))
	if rec404.Code != http.StatusNotFound {
		t.Fatalf("missing post status = %d, want 404", rec404.Code)
	}
	if cc, et := rec404.Header().Get("Cache-Control"), rec404.Header().Get("ETag"); cc != "" || et != "" {
		t.Errorf("404 post set headers Cache-Control=%q ETag=%q", cc, et)
	}
}

func TestBlogHandlerServesCachedHTMLAfterFileRemoved(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.LoadHTMLGlob("./templates/*.html")
	r.GET("/blog/:slug", blogHandler)

	dir := t.TempDir()
	sep := strings.Repeat("-", 80)
	pubPath := filepath.Join(dir, "cached.md")
	pubContent := "title: Cached Post\nslug: cached-post\nstate: published\ndate: 2026-12-14\n" + sep + "\nHello **world**!\n"
	draftContent := "title: Draft Post\nslug: draft-post\nstate: unpublished\ndate: 2026-12-14\n" + sep + "\nSecret draft\n"
	if err := os.WriteFile(pubPath, []byte(pubContent), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "draft.md"), []byte(draftContent), 0o644); err != nil {
		t.Fatal(err)
	}

	blogMu.Lock()
	prevMeta, prevDict, prevHTML, prevVer, prevUI, prevDir := blogsMetadata, blogsDict, blogsHTML, blogVersion, uiStrings, blogDir
	uiStrings = internal.UIStrings{Title: "telpirion.com"}
	blogDir = dir
	blogMu.Unlock()
	t.Cleanup(func() {
		blogMu.Lock()
		blogsMetadata, blogsDict, blogsHTML, blogVersion, uiStrings, blogDir = prevMeta, prevDict, prevHTML, prevVer, prevUI, prevDir
		blogMu.Unlock()
	})
	if err := reloadBlogs(); err != nil {
		t.Fatalf("reloadBlogs failed: %v", err)
	}

	if err := os.Remove(pubPath); err != nil {
		t.Fatal(err)
	}
	if _, ok := blogsHTML["draft-post"]; ok {
		t.Fatal("unpublished draft was cached in blogsHTML")
	}

	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/blog/cached-post", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if !strings.Contains(rec.Body.String(), "<strong>world</strong>") {
		t.Errorf("response missing pre-rendered HTML body")
	}

	recDraft := httptest.NewRecorder()
	r.ServeHTTP(recDraft, httptest.NewRequest(http.MethodGet, "/blog/draft-post", nil))
	if recDraft.Code != http.StatusNotFound {
		t.Fatalf("draft status = %d, want 404", recDraft.Code)
	}

	if _, _, err := internal.ParseBlogFrontMatter([]byte("no separator here")); err == nil {
		t.Error("expected error on missing separator")
	}
	if _, _, err := internal.ParseBlogFrontMatter([]byte("title: [broken\n" + sep + "\nbody")); err == nil {
		t.Error("expected error on malformed YAML")
	}
}

func TestGetBlogSyncConfigStartupTimeout(t *testing.T) {
	t.Setenv("BLOG_SYNC_TIMEOUT", "")
	t.Setenv("BLOG_STARTUP_SYNC_TIMEOUT", "")
	_, startup, syncTO, _ := getBlogSyncConfig()
	if startup != 3*time.Second || syncTO != 10*time.Second {
		t.Fatalf("defaults = (%s, %s), want (3s, 10s)", startup, syncTO)
	}

	t.Setenv("BLOG_SYNC_TIMEOUT", "2s")
	_, startup, syncTO, _ = getBlogSyncConfig()
	if startup != 2*time.Second || syncTO != 2*time.Second {
		t.Fatalf("capped = (%s, %s), want (2s, 2s)", startup, syncTO)
	}

	t.Setenv("BLOG_STARTUP_SYNC_TIMEOUT", "5s")
	_, startup, syncTO, _ = getBlogSyncConfig()
	if startup != 5*time.Second || syncTO != 2*time.Second {
		t.Fatalf("explicit = (%s, %s), want (5s, 2s)", startup, syncTO)
	}
}

func TestGzipMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(gzipMiddleware())
	registerStaticWithCache(r, "/assets", "./static", assetsCacheControl)
	registerStaticWithCache(r, "/images", "./images", imagesCacheControl)

	reqCSS := httptest.NewRequest(http.MethodGet, "/assets/css/main.css", nil)
	reqCSS.Header.Set("Accept-Encoding", "gzip, br")
	recCSS := httptest.NewRecorder()
	r.ServeHTTP(recCSS, reqCSS)
	if recCSS.Code != http.StatusOK {
		t.Fatalf("css status = %d, want 200", recCSS.Code)
	}
	if got := recCSS.Header().Get("Content-Encoding"); got != "gzip" {
		t.Fatalf("css Content-Encoding = %q, want gzip", got)
	}
	if got := recCSS.Header().Get("Cache-Control"); got != assetsCacheControl {
		t.Errorf("css Cache-Control = %q, want %q", got, assetsCacheControl)
	}
	if !strings.Contains(strings.ToLower(recCSS.Header().Get("Vary")), "accept-encoding") {
		t.Errorf("css missing Vary: Accept-Encoding")
	}
	gr, err := gzip.NewReader(recCSS.Body)
	if err != nil {
		t.Fatalf("gzip.NewReader: %v", err)
	}
	plain, err := io.ReadAll(gr)
	_ = gr.Close()
	if err != nil || !strings.Contains(string(plain), "Editorial by HTML5 UP") {
		t.Fatalf("decompressed css mismatch: err=%v len=%d", err, len(plain))
	}

	reqImg := httptest.NewRequest(http.MethodGet, "/images/pic01.jpg", nil)
	reqImg.Header.Set("Accept-Encoding", "gzip")
	recImg := httptest.NewRecorder()
	r.ServeHTTP(recImg, reqImg)
	if got := recImg.Header().Get("Content-Encoding"); got != "" {
		t.Errorf("image unexpectedly compressed: %q", got)
	}

	reqQ0 := httptest.NewRequest(http.MethodGet, "/assets/css/my.css", nil)
	reqQ0.Header.Set("Accept-Encoding", "gzip;q=0")
	recQ0 := httptest.NewRecorder()
	r.ServeHTTP(recQ0, reqQ0)
	if got := recQ0.Header().Get("Content-Encoding"); got != "" {
		t.Errorf("q=0 unexpectedly compressed: %q", got)
	}
}
