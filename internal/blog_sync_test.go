package internal

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"google.golang.org/api/googleapi"
)

type fakeBlogStore struct {
	manifestData []byte
	manifestGen  int64
	manifestErr  error
	objects      map[string][]byte
	objectErrs   map[string]error
	writeErr     error
	writeCalls   int
	writtenData  []byte
	writtenGen   int64
}

func (f *fakeBlogStore) ReadManifest(_ context.Context, _ string) ([]byte, int64, error) {
	if f.manifestErr != nil {
		return nil, 0, f.manifestErr
	}
	return f.manifestData, f.manifestGen, nil
}

func (f *fakeBlogStore) ReadObject(_ context.Context, object string) ([]byte, error) {
	if err, ok := f.objectErrs[object]; ok {
		return nil, err
	}
	data, ok := f.objects[object]
	if !ok {
		return nil, errors.New("not found")
	}
	return data, nil
}

func (f *fakeBlogStore) WriteManifest(_ context.Context, _ string, data []byte, expectedGen int64) error {
	f.writeCalls++
	f.writtenData = append([]byte(nil), data...)
	f.writtenGen = expectedGen
	if f.writeErr != nil {
		return f.writeErr
	}
	f.manifestData = append([]byte(nil), data...)
	f.manifestGen++
	return nil
}

func sampleMarkdown(title, slug, date string) []byte {
	return []byte("title: " + title + "\nslug: " + slug + "\nstate: published\ndate: " + date + "\n\n" + separator + "\n\nHello " + title + ".\n")
}

func mustJSON(t *testing.T, v any) []byte {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	return b
}

func TestSyncBlogsDownloadsNewAndUpdatedAndTagsRemoteSynced(t *testing.T) {
	dir := t.TempDir()
	// Seed existing unchanged post and an outdated post plus a stale post to remove.
	if err := os.WriteFile(filepath.Join(dir, "keep.md"), sampleMarkdown("Keep", "keep", "2026-01-01"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "update.md"), sampleMarkdown("Old", "update", "2026-01-02"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "removed.md"), sampleMarkdown("Removed", "removed", "2026-01-03"), 0o644); err != nil {
		t.Fatal(err)
	}
	localManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "keep.md", Slug: "keep", Date: "2026-01-01", State: "published", Synced: true},
		{File: "update.md", Slug: "update", Date: "2026-01-02", State: "published", Synced: true},
		{File: "removed.md", Slug: "removed", Date: "2026-01-03", State: "published", Synced: true},
	}}
	if err := os.WriteFile(filepath.Join(dir, DefaultBlogManifestName), mustJSON(t, localManifest), 0o644); err != nil {
		t.Fatal(err)
	}

	remoteManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "keep.md", Slug: "keep", Date: "2026-01-01", State: "published", Synced: true},
		{File: "update.md", Slug: "update", Date: "2026-02-02", State: "published", Synced: false},
		{File: "new.md", Slug: "new-post", Date: "2026-03-01", State: "published", Synced: false},
	}}
	store := &fakeBlogStore{
		manifestData: mustJSON(t, remoteManifest),
		manifestGen:  42,
		objects: map[string][]byte{
			"blog/update.md": sampleMarkdown("Updated", "update", "2026-02-02"),
			"blog/new.md":    sampleMarkdown("New", "new-post", "2026-03-01"),
		},
	}

	var logBuf bytes.Buffer
	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:       "telpirion-com-blog",
		ObjectPrefix: "blog/",
		LocalDir:     dir,
	}, log.New(&logBuf, "", 0))

	if res.UsedCacheOnly || res.FailedPosts != 0 {
		t.Fatalf("unexpected failure: %+v logs=%s", res, logBuf.String())
	}
	if res.Downloaded != 2 || res.Removed != 1 || res.MarkedSynced != 2 || !res.RemoteUpdated {
		t.Fatalf("unexpected sync result: %+v", res)
	}
	if store.writeCalls != 1 || store.writtenGen != 42 {
		t.Fatalf("expected 1 conditional write at gen 42, got calls=%d gen=%d", store.writeCalls, store.writtenGen)
	}

	// Verify updated content on disk and stale file deleted.
	gotNew, err := os.ReadFile(filepath.Join(dir, "new.md"))
	if err != nil || !strings.Contains(string(gotNew), "Hello New.") {
		t.Fatalf("new.md missing or wrong content: err=%v body=%q", err, string(gotNew))
	}
	gotUpd, err := os.ReadFile(filepath.Join(dir, "update.md"))
	if err != nil || !strings.Contains(string(gotUpd), "Hello Updated.") {
		t.Fatalf("update.md not updated: err=%v body=%q", err, string(gotUpd))
	}
	if _, err := os.Stat(filepath.Join(dir, "removed.md")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected removed.md to be deleted, stat err=%v", err)
	}

	// Verify all remote entries are marked synced.
	var writtenRemote BlogManifest
	if err := json.Unmarshal(store.writtenData, &writtenRemote); err != nil {
		t.Fatalf("unmarshal written remote: %v", err)
	}
	for _, p := range writtenRemote.Posts {
		if !p.Synced {
			t.Errorf("expected remote entry %q to be marked synced", p.File)
		}
	}

	// Second sync should be a complete no-op with zero downloads, zero remote writes,
	// and without rewriting the local manifest file.
	localManifestPath := filepath.Join(dir, DefaultBlogManifestName)
	past := time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC)
	if err := os.Chtimes(localManifestPath, past, past); err != nil {
		t.Fatal(err)
	}
	res2 := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:       "telpirion-com-blog",
		ObjectPrefix: "blog/",
		LocalDir:     dir,
	}, log.New(&logBuf, "", 0))
	if res2.Downloaded != 0 || res2.Removed != 0 || res2.RemoteUpdated || store.writeCalls != 1 {
		t.Fatalf("expected no-op second sync, got %+v writeCalls=%d", res2, store.writeCalls)
	}
	info, err := os.Stat(localManifestPath)
	if err != nil {
		t.Fatal(err)
	}
	if !info.ModTime().Equal(past) {
		t.Fatalf("expected local manifest not to be rewritten on no-op sync, modtime=%v", info.ModTime())
	}
}

func TestSyncBlogsColdStartDownloadsAlreadySyncedRemotePostsWithoutRewriting(t *testing.T) {
	dir := t.TempDir()
	remoteManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "fresh.md", Slug: "fresh", Date: "2026-04-01", State: "published", Synced: true, SyncedAt: "2026-04-01T00:00:00Z"},
	}}
	store := &fakeBlogStore{
		manifestData: mustJSON(t, remoteManifest),
		manifestGen:  7,
		objects: map[string][]byte{
			"fresh.md": sampleMarkdown("Fresh", "fresh", "2026-04-01"),
		},
	}

	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))

	if res.Downloaded != 1 || res.RemoteUpdated || store.writeCalls != 0 {
		t.Fatalf("expected 1 download and 0 remote writes on cold start, got %+v writeCalls=%d", res, store.writeCalls)
	}
	if _, err := os.Stat(filepath.Join(dir, "fresh.md")); err != nil {
		t.Fatalf("expected fresh.md on disk: %v", err)
	}
}

func TestSyncBlogsBucketUnreachablePreservesCacheAndLogsDetails(t *testing.T) {
	dir := t.TempDir()
	cached := sampleMarkdown("Cached", "cached", "2026-01-01")
	if err := os.WriteFile(filepath.Join(dir, "cached.md"), cached, 0o644); err != nil {
		t.Fatal(err)
	}
	store := &fakeBlogStore{
		manifestErr: &googleapi.Error{
			Code:    403,
			Message: "caller does not have storage.objects.get access",
			Errors:  []googleapi.ErrorItem{{Reason: "forbidden"}},
		},
	}

	var logBuf bytes.Buffer
	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&logBuf, "", 0))

	if !res.UsedCacheOnly {
		t.Fatalf("expected UsedCacheOnly=true, got %+v", res)
	}
	got, err := os.ReadFile(filepath.Join(dir, "cached.md"))
	if err != nil || !bytes.Equal(got, cached) {
		t.Fatalf("cached post altered or missing: err=%v", err)
	}
	logged := logBuf.String()
	for _, want := range []string{"read-manifest", "telpirion-com-blog", "httpStatus=403", "forbidden", "IAM"} {
		if !strings.Contains(logged, want) {
			t.Errorf("expected detailed log containing %q, got: %s", want, logged)
		}
	}
}

func TestSyncBlogsRejectsPathTraversalAndMalformedPostsAndKeepsCache(t *testing.T) {
	dir := t.TempDir()
	goodCached := sampleMarkdown("GoodOld", "broken", "2026-01-01")
	if err := os.WriteFile(filepath.Join(dir, "broken.md"), goodCached, 0o644); err != nil {
		t.Fatal(err)
	}
	localManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "broken.md", Slug: "broken", Date: "2026-01-01", State: "published", Synced: true},
	}}
	if err := os.WriteFile(filepath.Join(dir, DefaultBlogManifestName), mustJSON(t, localManifest), 0o644); err != nil {
		t.Fatal(err)
	}

	remoteManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "../escape.md", Slug: "escape", Date: "2026-05-01", State: "published", Synced: false},
		{File: "sub/nested.md", Slug: "nested", Date: "2026-05-01", State: "published", Synced: false},
		{File: "evil.txt", Slug: "evil", Date: "2026-05-01", State: "published", Synced: false},
		{File: "broken.md", Slug: "broken", Date: "2026-05-01", State: "published", Synced: false},
		{File: "missing.md", Slug: "missing", Date: "2026-05-01", State: "published", Synced: false},
	}}
	store := &fakeBlogStore{
		manifestData: mustJSON(t, remoteManifest),
		manifestGen:  1,
		objects: map[string][]byte{
			"broken.md": []byte("no front matter separator here"),
		},
		objectErrs: map[string]error{
			"missing.md": errors.New("boom"),
		},
	}

	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))

	if res.Downloaded != 0 || res.FailedPosts != 5 || res.RemoteUpdated {
		t.Fatalf("expected 5 failed posts and 0 remote updates, got %+v", res)
	}
	got, err := os.ReadFile(filepath.Join(dir, "broken.md"))
	if err != nil || !bytes.Equal(got, goodCached) {
		t.Fatalf("expected cached broken.md preserved, err=%v", err)
	}
}

func TestSyncBlogsRejectsEmptyObjectManifest(t *testing.T) {
	dir := t.TempDir()
	cached := sampleMarkdown("Safe", "safe", "2026-01-01")
	if err := os.WriteFile(filepath.Join(dir, "safe.md"), cached, 0o644); err != nil {
		t.Fatal(err)
	}
	store := &fakeBlogStore{manifestData: []byte(`{}`), manifestGen: 1}
	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))
	if !res.UsedCacheOnly {
		t.Fatalf("expected UsedCacheOnly=true for manifest missing posts array")
	}
	if _, err := os.Stat(filepath.Join(dir, "safe.md")); err != nil {
		t.Fatalf("expected safe.md preserved when manifest lacks posts array: %v", err)
	}
}

type concurrentBlogStore struct {
	*fakeBlogStore
	mu          sync.Mutex
	inFlight    int
	maxInFlight int
	releaseAt   int
	released    bool
	gate        chan struct{}
}

func (s *concurrentBlogStore) ReadObject(ctx context.Context, object string) ([]byte, error) {
	s.mu.Lock()
	s.inFlight++
	if s.inFlight > s.maxInFlight {
		s.maxInFlight = s.inFlight
	}
	if !s.released && s.inFlight >= s.releaseAt {
		s.released = true
		close(s.gate)
	}
	s.mu.Unlock()

	defer func() {
		s.mu.Lock()
		s.inFlight--
		s.mu.Unlock()
	}()

	select {
	case <-s.gate:
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	return s.fakeBlogStore.ReadObject(ctx, object)
}

func TestSyncBlogsDownloadsConcurrentlyAndPreservesOrder(t *testing.T) {
	dir := t.TempDir()
	const count = 10
	entries := make([]BlogManifestEntry, count)
	objects := make(map[string][]byte, count)
	for i := range count {
		file := fmt.Sprintf("post-%02d.md", i)
		slug := fmt.Sprintf("post-%02d", i)
		date := fmt.Sprintf("2026-06-%02d", count-i)
		entries[i] = BlogManifestEntry{File: file, Slug: slug, Date: date, State: "published", Synced: false}
		objects[file] = sampleMarkdown(slug, slug, date)
	}

	store := &concurrentBlogStore{
		fakeBlogStore: &fakeBlogStore{
			manifestData: mustJSON(t, BlogManifest{Posts: entries}),
			manifestGen:  3,
			objects:      objects,
		},
		releaseAt: maxBlogSyncConcurrency,
		gate:      make(chan struct{}),
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	res := SyncBlogs(ctx, store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))

	if res.Downloaded != count || res.FailedPosts != 0 || res.MarkedSynced != count || !res.RemoteUpdated {
		t.Fatalf("unexpected sync result: %+v", res)
	}
	if store.maxInFlight != maxBlogSyncConcurrency {
		t.Fatalf("maxInFlight = %d, want %d", store.maxInFlight, maxBlogSyncConcurrency)
	}

	raw, err := os.ReadFile(filepath.Join(dir, DefaultBlogManifestName))
	if err != nil {
		t.Fatal(err)
	}
	var saved BlogManifest
	if err := json.Unmarshal(raw, &saved); err != nil {
		t.Fatal(err)
	}
	if len(saved.Posts) != count {
		t.Fatalf("saved %d posts, want %d", len(saved.Posts), count)
	}
	for i, p := range saved.Posts {
		want := fmt.Sprintf("post-%02d.md", i)
		if p.File != want || !p.Synced {
			t.Errorf("saved[%d] = %+v, want file=%q synced=true", i, p, want)
		}
	}
}

func TestSyncBlogsSkipsUnpublishedAndRemovesUnpublishedCachedPost(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "live.md"), sampleMarkdown("Live", "live", "2026-01-01"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "pulled.md"), sampleMarkdown("Pulled", "pulled", "2026-01-02"), 0o644); err != nil {
		t.Fatal(err)
	}
	localManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "live.md", Slug: "live", Date: "2026-01-01", State: "published", Synced: true},
		{File: "pulled.md", Slug: "pulled", Date: "2026-01-02", State: "published", Synced: true},
	}}
	if err := os.WriteFile(filepath.Join(dir, DefaultBlogManifestName), mustJSON(t, localManifest), 0o644); err != nil {
		t.Fatal(err)
	}

	remoteManifest := BlogManifest{Posts: []BlogManifestEntry{
		{File: "live.md", Slug: "live", Date: "2026-01-01", State: "published", Synced: true},
		{File: "pulled.md", Slug: "pulled", Date: "2026-01-02", State: "unpublished", Synced: false},
		{File: "draft.md", Slug: "draft", Date: "2026-06-01", State: "unpublished", Synced: false},
	}}
	store := &fakeBlogStore{
		manifestData: mustJSON(t, remoteManifest),
		manifestGen:  5,
		objects: map[string][]byte{
			"draft.md": sampleMarkdown("Draft", "draft", "2026-06-01"),
		},
		objectErrs: map[string]error{
			"draft.md":  errors.New("should not download draft"),
			"pulled.md": errors.New("should not download unpublished post"),
		},
	}

	res := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))

	if res.Downloaded != 0 || res.Removed != 1 || res.FailedPosts != 0 || res.MarkedSynced != 0 || res.RemoteUpdated {
		t.Fatalf("unexpected sync result: %+v", res)
	}
	if _, err := os.Stat(filepath.Join(dir, "draft.md")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected draft.md not downloaded, err=%v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, "pulled.md")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected pulled.md removed when unpublished, err=%v", err)
	}

	// Flipping draft.md to published downloads it cleanly on the next sync.
	remoteManifest.Posts[2].State = "published"
	store.manifestData = mustJSON(t, remoteManifest)
	delete(store.objectErrs, "draft.md")
	res2 := SyncBlogs(context.Background(), store, BlogSyncConfig{
		Bucket:   "telpirion-com-blog",
		LocalDir: dir,
	}, log.New(&bytes.Buffer{}, "", 0))
	if res2.Downloaded != 1 || res2.MarkedSynced != 1 || !res2.RemoteUpdated || res2.FailedPosts != 0 {
		t.Fatalf("unexpected publish sync result: %+v", res2)
	}
}
