package internal

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"cloud.google.com/go/storage"
	"google.golang.org/api/googleapi"
)

const (
	DefaultBlogManifestName       = "manifest.json"
	DefaultBlogStartupSyncTimeout = 3 * time.Second
	DefaultBlogSyncTimeout        = 10 * time.Second
	DefaultBlogSyncInterval       = 24 * time.Hour

	maxBlogSyncConcurrency = 6
	maxManifestBytes       = 1 << 20 // 1 MiB
	maxBlogPostBytes       = 5 << 20 // 5 MiB
)

// BlogManifest is the authoritative JSON index of blog posts stored in GCS
// and mirrored locally inside the blog cache directory.
type BlogManifest struct {
	Posts []BlogManifestEntry `json:"posts"`
}

// BlogManifestEntry describes a single Markdown blog post in BlogManifest.
type BlogManifestEntry struct {
	File     string `json:"file"`
	Slug     string `json:"slug"`
	Date     string `json:"date"`
	State    string `json:"state"`
	Synced   bool   `json:"synced"`
	SyncedAt string `json:"syncedAt,omitempty"`
}

// BlogSyncConfig configures synchronization between a GCS bucket and local disk.
type BlogSyncConfig struct {
	Bucket         string
	ManifestObject string
	ObjectPrefix   string
	LocalDir       string
	LocalManifest  string
}

// BlogSyncResult summarizes the outcome of a single SyncBlogs run.
type BlogSyncResult struct {
	Downloaded    int
	Removed       int
	MarkedSynced  int
	RemoteUpdated bool
	FailedPosts   int
	UsedCacheOnly bool
}

// BlogStore abstracts GCS reads and conditional manifest writes for testability.
type BlogStore interface {
	ReadManifest(ctx context.Context, object string) ([]byte, int64, error)
	ReadObject(ctx context.Context, object string) ([]byte, error)
	WriteManifest(ctx context.Context, object string, data []byte, expectedGeneration int64) error
}

// GCSBlogStore implements BlogStore backed by Google Cloud Storage using ADC.
type GCSBlogStore struct {
	bucket *storage.BucketHandle
}

// NewGCSBlogStore returns a BlogStore targeting bucketName via an initialized storage.Client.
func NewGCSBlogStore(client *storage.Client, bucketName string) *GCSBlogStore {
	return &GCSBlogStore{bucket: client.Bucket(bucketName)}
}

func (g *GCSBlogStore) ReadManifest(ctx context.Context, object string) ([]byte, int64, error) {
	r, err := g.bucket.Object(object).NewReader(ctx)
	if err != nil {
		return nil, 0, err
	}
	defer r.Close()

	data, err := readBounded(r, maxManifestBytes)
	if err != nil {
		return nil, 0, err
	}
	return data, r.Attrs.Generation, nil
}

func (g *GCSBlogStore) ReadObject(ctx context.Context, object string) ([]byte, error) {
	r, err := g.bucket.Object(object).NewReader(ctx)
	if err != nil {
		return nil, err
	}
	defer r.Close()

	return readBounded(r, maxBlogPostBytes)
}

func (g *GCSBlogStore) WriteManifest(ctx context.Context, object string, data []byte, expectedGeneration int64) error {
	w := g.bucket.Object(object).If(storage.Conditions{GenerationMatch: expectedGeneration}).NewWriter(ctx)
	w.ContentType = "application/json"
	if _, err := w.Write(data); err != nil {
		_ = w.Close()
		return err
	}
	return w.Close()
}

// SyncBlogs reconciles cfg.LocalDir against the remote manifest in store.
// The remote manifest is treated as the single source of truth whenever it is
// readable and valid. Any storage or validation error is logged with full
// diagnostic details (without credentials) and falls back cleanly to the last
// cached local blog posts without aborting the server.
func SyncBlogs(ctx context.Context, store BlogStore, cfg BlogSyncConfig, logger *log.Logger) BlogSyncResult {
	if logger == nil {
		logger = log.Default()
	}

	absDir, err := filepath.Abs(cfg.LocalDir)
	if err != nil {
		logger.Printf("ERROR: blog sync failed [op=resolve-local-dir dir=%q]: %v (type=%T) -- serving last cached blog posts", cfg.LocalDir, err, err)
		return BlogSyncResult{UsedCacheOnly: true}
	}
	if err := os.MkdirAll(absDir, 0o755); err != nil {
		logger.Printf("ERROR: blog sync failed [op=ensure-local-dir dir=%q]: %v (type=%T) -- serving last cached blog posts", absDir, err, err)
		return BlogSyncResult{UsedCacheOnly: true}
	}

	manifestName := strings.TrimSpace(cfg.ManifestObject)
	if manifestName == "" {
		manifestName = DefaultBlogManifestName
	}
	manifestObj := joinObjectPath(cfg.ObjectPrefix, manifestName)

	localManifestPath := cfg.LocalManifest
	if localManifestPath == "" {
		localManifestPath = filepath.Join(absDir, DefaultBlogManifestName)
	}

	remoteBytes, remoteGen, err := store.ReadManifest(ctx, manifestObj)
	if err != nil {
		logger.Printf("ERROR: %s -- serving last cached blog posts", FormatSyncError("read-manifest", cfg.Bucket, manifestObj, err))
		return BlogSyncResult{UsedCacheOnly: true}
	}

	var remoteManifest BlogManifest
	if err := json.Unmarshal(remoteBytes, &remoteManifest); err != nil {
		logger.Printf("ERROR: blog sync failed [op=parse-remote-manifest bucket=%q object=%q generation=%d]: %v -- serving last cached blog posts", cfg.Bucket, manifestObj, remoteGen, err)
		return BlogSyncResult{UsedCacheOnly: true}
	}
	if remoteManifest.Posts == nil {
		logger.Printf("ERROR: blog sync failed [op=validate-remote-manifest bucket=%q object=%q generation=%d]: missing required \"posts\" array -- serving last cached blog posts", cfg.Bucket, manifestObj, remoteGen)
		return BlogSyncResult{UsedCacheOnly: true}
	}

	localManifest, localRaw := loadLocalManifest(localManifestPath, logger)
	localByFile := make(map[string]BlogManifestEntry, len(localManifest.Posts))
	for _, entry := range localManifest.Posts {
		localByFile[entry.File] = entry
	}

	type syncSlot struct {
		keep  bool
		entry BlogManifestEntry
	}
	type downloadTask struct {
		index      int
		postObj    string
		destPath   string
		local      BlogManifestEntry
		hasLocal   bool
		fileExists bool
	}
	type downloadOutcome struct {
		ok     bool
		errMsg string
	}

	var res BlogSyncResult
	seenFiles := make(map[string]bool, len(remoteManifest.Posts))
	activeFiles := make(map[string]bool, len(remoteManifest.Posts))
	slots := make([]syncSlot, len(remoteManifest.Posts))
	var tasks []downloadTask
	nowUTC := time.Now().UTC().Format(time.RFC3339)

	for i := range remoteManifest.Posts {
		remote := &remoteManifest.Posts[i]
		destPath, err := safeLocalBlogPath(absDir, remote.File)
		if err != nil {
			logger.Printf("ERROR: blog sync skipped invalid manifest entry [bucket=%q index=%d file=%q]: %v", cfg.Bucket, i, remote.File, err)
			res.FailedPosts++
			continue
		}
		if seenFiles[remote.File] {
			logger.Printf("WARN: blog sync skipped duplicate manifest entry [bucket=%q file=%q]", cfg.Bucket, remote.File)
			continue
		}
		seenFiles[remote.File] = true
		if !strings.EqualFold(strings.TrimSpace(remote.State), "published") {
			continue
		}
		activeFiles[remote.File] = true

		local, hasLocal := localByFile[remote.File]
		_, statErr := os.Stat(destPath)
		fileExists := statErr == nil

		needsDownload := !hasLocal ||
			local.Date != remote.Date ||
			local.State != remote.State ||
			local.Slug != remote.Slug ||
			!remote.Synced ||
			!fileExists

		if !needsDownload {
			slots[i] = syncSlot{keep: true, entry: local}
			continue
		}

		tasks = append(tasks, downloadTask{
			index:      i,
			postObj:    joinObjectPath(cfg.ObjectPrefix, remote.File),
			destPath:   destPath,
			local:      local,
			hasLocal:   hasLocal,
			fileExists: fileExists,
		})
	}

	if len(tasks) > 0 {
		outcomes := make([]downloadOutcome, len(tasks))
		workers := min(maxBlogSyncConcurrency, len(tasks))
		jobs := make(chan int, len(tasks))
		for ti := range tasks {
			jobs <- ti
		}
		close(jobs)

		var wg sync.WaitGroup
		wg.Add(workers)
		for range workers {
			go func() {
				defer wg.Done()
				for ti := range jobs {
					task := tasks[ti]
					postBytes, err := store.ReadObject(ctx, task.postObj)
					if err != nil {
						outcomes[ti] = downloadOutcome{errMsg: fmt.Sprintf("ERROR: %s -- keeping cached copy if present", FormatSyncError("download-post", cfg.Bucket, task.postObj, err))}
						continue
					}
					if _, _, err := ParseBlogFrontMatter(postBytes); err != nil {
						outcomes[ti] = downloadOutcome{errMsg: fmt.Sprintf("ERROR: blog sync rejected invalid markdown post [bucket=%q object=%q]: %v -- keeping cached copy if present", cfg.Bucket, task.postObj, err)}
						continue
					}
					if err := writeFileAtomic(absDir, task.destPath, postBytes, 0o644); err != nil {
						outcomes[ti] = downloadOutcome{errMsg: fmt.Sprintf("ERROR: blog sync failed writing local cache [file=%q]: %v -- keeping cached copy if present", task.destPath, err)}
						continue
					}
					outcomes[ti] = downloadOutcome{ok: true}
				}
			}()
		}
		wg.Wait()

		for ti, task := range tasks {
			out := outcomes[ti]
			if !out.ok {
				logger.Print(out.errMsg)
				res.FailedPosts++
				if task.hasLocal && task.fileExists {
					slots[task.index] = syncSlot{keep: true, entry: task.local}
				}
				continue
			}

			remote := &remoteManifest.Posts[task.index]
			res.Downloaded++
			syncedEntry := *remote
			syncedEntry.Synced = true
			if syncedEntry.SyncedAt == "" || !remote.Synced {
				syncedEntry.SyncedAt = nowUTC
			}
			slots[task.index] = syncSlot{keep: true, entry: syncedEntry}

			if !remote.Synced {
				remote.Synced = true
				remote.SyncedAt = nowUTC
				res.MarkedSynced++
			}
		}
	}

	nextLocalPosts := make([]BlogManifestEntry, 0, len(remoteManifest.Posts))
	for _, slot := range slots {
		if slot.keep {
			nextLocalPosts = append(nextLocalPosts, slot.entry)
		}
	}

	// Mirror removals so the remote manifest remains the single source of truth.
	dirEntries, err := os.ReadDir(absDir)
	if err != nil {
		logger.Printf("ERROR: blog sync failed listing local dir for cleanup [dir=%q]: %v", absDir, err)
	} else {
		for _, de := range dirEntries {
			if de.IsDir() || !strings.EqualFold(filepath.Ext(de.Name()), ".md") || strings.HasPrefix(de.Name(), ".") {
				continue
			}
			if activeFiles[de.Name()] {
				continue
			}
			stalePath, err := safeLocalBlogPath(absDir, de.Name())
			if err != nil {
				continue
			}
			if err := os.Remove(stalePath); err != nil {
				logger.Printf("ERROR: blog sync failed removing stale post [file=%q]: %v", stalePath, err)
				continue
			}
			logger.Printf("INFO: blog sync removed stale cached post not in remote manifest [file=%q]", de.Name())
			res.Removed++
		}
	}

	localOut, err := marshalManifest(BlogManifest{Posts: nextLocalPosts})
	if err != nil {
		logger.Printf("ERROR: blog sync failed encoding local manifest: %v", err)
	} else if !bytes.Equal(localRaw, localOut) {
		localManifestDir := filepath.Dir(localManifestPath)
		if err := writeFileAtomic(localManifestDir, localManifestPath, localOut, 0o644); err != nil {
			logger.Printf("ERROR: blog sync failed writing local manifest [path=%q]: %v", localManifestPath, err)
		}
	}

	if res.MarkedSynced > 0 {
		remoteOut, err := marshalManifest(remoteManifest)
		if err != nil {
			logger.Printf("ERROR: blog sync failed encoding updated remote manifest: %v", err)
		} else if err := store.WriteManifest(ctx, manifestObj, remoteOut, remoteGen); err != nil {
			logger.Printf("ERROR: %s -- local cache remains updated; remote synced tags will be retried on next sync", FormatSyncError("write-manifest", cfg.Bucket, manifestObj, err))
		} else {
			res.RemoteUpdated = true
		}
	}

	return res
}

// FormatSyncError returns a detailed diagnostic string for GCS errors without
// exposing authentication headers or secret tokens.
func FormatSyncError(op, bucket, object string, err error) string {
	var details []string
	if errors.Is(err, context.DeadlineExceeded) {
		details = append(details, "hint=request timed out")
	} else if errors.Is(err, context.Canceled) {
		details = append(details, "hint=request canceled")
	} else if errors.Is(err, storage.ErrBucketNotExist) {
		details = append(details, "hint=bucket does not exist")
	} else if errors.Is(err, storage.ErrObjectNotExist) {
		details = append(details, "hint=object does not exist")
	}

	var apiErr *googleapi.Error
	if errors.As(err, &apiErr) {
		details = append(details, fmt.Sprintf("httpStatus=%d", apiErr.Code))
		if len(apiErr.Errors) > 0 {
			details = append(details, fmt.Sprintf("reason=%q", apiErr.Errors[0].Reason))
		}
		switch apiErr.Code {
		case 401, 403:
			details = append(details, "hint=check Application Default Credentials and bucket IAM roles")
		case 412:
			details = append(details, "hint=remote manifest changed concurrently (generation mismatch)")
		}
	}

	suffix := ""
	if len(details) > 0 {
		suffix = " [" + strings.Join(details, " ") + "]"
	}
	return fmt.Sprintf("blog sync failed [op=%s bucket=%q object=%q type=%T]: %v%s", op, bucket, object, err, err, suffix)
}

func loadLocalManifest(manifestPath string, logger *log.Logger) (BlogManifest, []byte) {
	data, err := os.ReadFile(manifestPath)
	if err != nil {
		if !errors.Is(err, os.ErrNotExist) {
			logger.Printf("WARN: could not read local blog manifest [path=%q]: %v -- treating local manifest as empty", manifestPath, err)
		}
		return BlogManifest{}, nil
	}
	var m BlogManifest
	if err := json.Unmarshal(data, &m); err != nil {
		logger.Printf("WARN: could not parse local blog manifest [path=%q]: %v -- treating local manifest as empty", manifestPath, err)
		return BlogManifest{}, nil
	}
	return m, data
}

func marshalManifest(m BlogManifest) ([]byte, error) {
	if m.Posts == nil {
		m.Posts = []BlogManifestEntry{}
	}
	b, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return nil, err
	}
	return append(b, '\n'), nil
}

func readBounded(r io.Reader, limit int64) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(r, limit+1))
	if err != nil {
		return nil, err
	}
	if int64(len(data)) > limit {
		return nil, fmt.Errorf("object exceeds maximum allowed size of %d bytes", limit)
	}
	return data, nil
}

func validateBlogFilename(name string) error {
	if name == "" || len(name) > 255 {
		return fmt.Errorf("filename must be between 1 and 255 characters")
	}
	if strings.ContainsAny(name, "/\\\x00") || strings.Contains(name, "..") {
		return fmt.Errorf("filename contains disallowed path characters")
	}
	if strings.HasPrefix(name, ".") {
		return fmt.Errorf("filename must not start with a dot")
	}
	if filepath.Base(name) != name {
		return fmt.Errorf("filename must be a bare basename")
	}
	if !strings.EqualFold(filepath.Ext(name), ".md") {
		return fmt.Errorf("filename must have a .md extension")
	}
	return nil
}

func safeLocalBlogPath(absDir, name string) (string, error) {
	if err := validateBlogFilename(name); err != nil {
		return "", err
	}
	absPath, err := filepath.Abs(filepath.Join(absDir, name))
	if err != nil {
		return "", err
	}
	prefix := absDir + string(filepath.Separator)
	if !strings.HasPrefix(absPath, prefix) {
		return "", fmt.Errorf("resolved path escapes blog directory")
	}
	return absPath, nil
}

func joinObjectPath(prefix, name string) string {
	cleanPrefix := strings.Trim(strings.ReplaceAll(prefix, "\\", "/"), "/")
	cleanName := strings.TrimLeft(strings.ReplaceAll(name, "\\", "/"), "/")
	if cleanPrefix == "" {
		return cleanName
	}
	return path.Join(cleanPrefix, cleanName)
}

func writeFileAtomic(dir, destPath string, data []byte, perm os.FileMode) error {
	tmp, err := os.CreateTemp(dir, ".blog-sync-*.tmp")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpPath)
		}
	}()

	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Chmod(perm); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Rename(tmpPath, destPath); err != nil {
		return err
	}
	cleanup = false
	return nil
}
