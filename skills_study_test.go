package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/telpirion/telpirion_com/internal"
)

func TestSkillsAndStudyRoutes(t *testing.T) {
	gin.SetMode(gin.TestMode)

	rawStrings, err := os.ReadFile("./content/strings.json")
	if err != nil {
		t.Fatalf("read strings.json: %v", err)
	}
	if err := json.Unmarshal(rawStrings, &uiStrings); err != nil {
		t.Fatalf("unmarshal strings.json: %v", err)
	}
	if len(uiStrings.Sidebar.Nav.Items) != 6 {
		t.Fatalf("nav top-level item count = %d, want 6", len(uiStrings.Sidebar.Nav.Items))
	}

	sd, sl, err := internal.LoadSkills(skillsDir)
	if err != nil {
		t.Fatalf("LoadSkills: %v", err)
	}
	skillsDict, skillsList = sd, sl
	if len(skillsList) < 3 {
		t.Fatalf("len(skillsList) = %d, want >= 3", len(skillsList))
	}

	st, err := internal.LoadStudyItems(studyManifestPath)
	if err != nil {
		t.Fatalf("LoadStudyItems: %v", err)
	}
	studyList = st
	if len(studyList) < 5 {
		t.Fatalf("len(studyList) = %d, want >= 5", len(studyList))
	}

	r := gin.New()
	r.LoadHTMLGlob("./templates/*.html")
	r.GET("/skills", skillsHandler)
	r.GET("/skills/:id", skillHandler)
	r.HEAD("/skills/:id", skillHandler)
	r.GET("/skills/:id/:doc", skillDocHandler)
	r.HEAD("/skills/:id/:doc", skillDocHandler)
	r.GET("/study", studyHandler)

	cases := []struct {
		method      string
		path        string
		wantCode    int
		wantContain string
	}{
		{http.MethodGet, "/skills", http.StatusOK, "code-review"},
		{http.MethodGet, "/skills", http.StatusOK, "my-brief-style"},
		{http.MethodGet, "/skills", http.StatusOK, "agent-bus"},
		{http.MethodGet, "/skills", http.StatusOK, "microsoft-personal-graph"},
		{http.MethodGet, "/skills", http.StatusOK, "npx skills add telpirion/skills -y"},
		{http.MethodGet, "/skills/code-review", http.StatusOK, "Conventional Comments taxonomy"},
		{http.MethodGet, "/skills/code-review", http.StatusOK, "Client-library &amp; SDK addendum"},
		{http.MethodGet, "/skills/code-review.md", http.StatusOK, "version: \"1.1.0\""},
		{http.MethodGet, "/skills/my-brief-style", http.StatusOK, "Pre-Output Verification Checklist"},
		{http.MethodGet, "/skills/my-brief-style.md", http.StatusOK, "license: Apache-2.0"},
		{http.MethodHead, "/skills/my-brief-style.md", http.StatusOK, ""},
		{http.MethodGet, "/skills/agent-bus", http.StatusOK, "Two-Machine Google Drive Handoff"},
		{http.MethodGet, "/skills/microsoft-personal-graph", http.StatusOK, "OneDrive Commands"},
		{http.MethodGet, "/skills/microsoft-personal-graph/entra-setup", http.StatusOK, "AADSTS700016"},
		{http.MethodGet, "/skills/microsoft-personal-graph.md", http.StatusOK, "Files.ReadWrite"},
		{http.MethodGet, "/skills/my-writing-style", http.StatusNotFound, ""},
		{http.MethodGet, "/skills/my-writing-style.md", http.StatusNotFound, ""},
		{http.MethodGet, "/skills/does-not-exist", http.StatusNotFound, ""},
		{http.MethodGet, "/skills/does-not-exist.md", http.StatusNotFound, ""},
		{http.MethodGet, "/skills/my-brief-style/nope", http.StatusNotFound, ""},
		{http.MethodGet, "/skills/my-brief-style/nope.md", http.StatusNotFound, ""},
		{http.MethodGet, "/study", http.StatusOK, "GoPractice"},
		{http.MethodGet, "/study", http.StatusOK, "11 lessons &#43; guide"},
		{http.MethodGet, "/study", http.StatusOK, "https://telpirion.github.io/GoPractice/"},
		{http.MethodGet, "/study", http.StatusOK, "PythonPractice"},
		{http.MethodGet, "/study", http.StatusOK, "8 lessons &#43; guide"},
		{http.MethodGet, "/study", http.StatusOK, "https://telpirion.github.io/PythonPractice/"},
		{http.MethodGet, "/study", http.StatusOK, "CPPPractice"},
		{http.MethodGet, "/study", http.StatusOK, "19 lessons &#43; guide"},
		{http.MethodGet, "/study", http.StatusOK, "https://telpirion.github.io/CPPPractice/"},
		{http.MethodGet, "/study", http.StatusOK, "CSharpPractice"},
		{http.MethodGet, "/study", http.StatusOK, "15 lessons &#43; guide"},
		{http.MethodGet, "/study", http.StatusOK, "https://telpirion.github.io/CSharpPractice/"},
		{http.MethodGet, "/study", http.StatusOK, "Open in Cloud Shell"},
		{http.MethodGet, "/study", http.StatusOK, "https://shell.cloud.google.com/?cloudshell_git_repo=https://github.com/telpirion/CSharpPractice"},
		{http.MethodGet, "/study", http.StatusOK, "https://shell.cloud.google.com/?cloudshell_git_repo=https://github.com/telpirion/GoPractice"},
	}

	for _, tc := range cases {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(tc.method, tc.path, nil)
		r.ServeHTTP(rec, req)
		if rec.Code != tc.wantCode {
			t.Errorf("%s %s: status = %d, want %d (body: %.120s)", tc.method, tc.path, rec.Code, tc.wantCode, rec.Body.String())
		}
		if tc.wantContain != "" && !strings.Contains(rec.Body.String(), tc.wantContain) {
			t.Errorf("%s %s: missing %q", tc.method, tc.path, tc.wantContain)
		}
		if strings.HasSuffix(tc.path, ".md") && tc.wantCode == http.StatusOK {
			if ct := rec.Header().Get("Content-Type"); ct != markdownContentType {
				t.Errorf("%s %s: Content-Type = %q, want %q", tc.method, tc.path, ct, markdownContentType)
			}
			if nosniff := rec.Header().Get("X-Content-Type-Options"); nosniff != "nosniff" {
				t.Errorf("%s %s: X-Content-Type-Options = %q, want nosniff", tc.method, tc.path, nosniff)
			}
		}
	}

	// Ensure grouped nav does not emit dummy "All Work" or "All Learn" links.
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/skills", nil))
	body := rec.Body.String()
	for _, forbidden := range []string{"All Work", "All Learn"} {
		if strings.Contains(body, forbidden) {
			t.Errorf("sidebar unexpectedly contained %q", forbidden)
		}
	}
	// Ensure consolidated C++ repos are no longer listed separately on /study.
	studyRec := httptest.NewRecorder()
	r.ServeHTTP(studyRec, httptest.NewRequest(http.MethodGet, "/study", nil))
	studyBody := studyRec.Body.String()
	for _, removed := range []string{"CMakePractice", "CPPVideoGame"} {
		if strings.Contains(studyBody, removed) {
			t.Errorf("/study unexpectedly contained merged repo %q", removed)
		}
	}
}
