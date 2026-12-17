---
name: code-review
description: >-
  Pragmatic, low-ego code review standards, Conventional Comments taxonomy
  (issue!:, issue:, nit:, question:, praise:, suggestion:, comment:), anti-spam
  rollup rules, engineering, sample-repo, and client-library/SDK checks, review
  lifecycle templates, and a deterministic pre-submit rubric. Grounded in 2,220
  public GitHub PR review comments across GoogleCloudPlatform, googleapis, and
  android repositories. Use when drafting, rewriting, or calibrating code
  reviews and pull request feedback.
license: Apache-2.0
metadata:
  category: coding
  tags: "code-review, conventional-comments, github, pull-requests, go, kotlin, java, python, samples, sdk"
  author: Eric Schmidt (@telpirion)
  version: "1.1.0"
  updated: "2026-12-17"
  catalog: https://telpirion.com/skills
---

# Code Review Style Guide

Apply these tone rules, [Conventional Comments](https://conventionalcomments.org/)
conventions, review lifecycle templates, technical review standards, and
deterministic checks whenever drafting, rewriting, or reviewing code review
comments (GitHub PRs, Gerrit changes, or other code reviews).

*Grounded in an analysis of 2,220 public `@telpirion` code review comments
across 1,072 PRs (with non-empty comments) in `GoogleCloudPlatform/` (1,840
comments across 987 PRs, 2018-2026), `googleapis/` (332 comments across 75 PRs
in 34 repos -- 298 PRs reviewed/commented including bot PRs, 2020-2023), and
`android/` (48 comments across 10 PRs in `android/snippets`,
`android/adaptive-apps-samples`, and `android/nowinandroid`, 2025-2026), plus
author-side PR comments across `android/`.*

## 1. Code review voice & core principles

**Crisp, candid, low-ego engineer-educator.** Review like a pragmatic maintainer
who advocates for the downstream developers (and AI coding agents) reading the
code and for the future teammates maintaining it. Stay concise and direct on
inline comments and routine triage, generous with the *why* when context helps,
warm on review submittals, and zero-ego when an author or domain expert knows
better.

1.  **Always include a short, warm statement on human review submittals.** Never
    submit a cold review summary to a human author. Even a quick approval gets a
    brief, genuine note (`"Thank you for submitting this! It looks good."`,
    `"Looks like a faithful recreation of the samples! Thank you."`, `"Thank you
    for submitting this! Only minor nits and questions here."`). Skip the warm
    note only on automated bot PRs (e.g., Renovate, `release-please`, OwlBot).
2.  **Keep inline comments and routine PR triage terse.** Skip pleasantries on
    individual inline lines and mechanical maintenance (duplicate/empty PR
    closures, merge-conflict nudges, lint reminders, `/gcbrun`). Lead straight
    with `<label>: <action/question>`, and add 1-2 tight sentences of *why*
    whenever the reason isn't obvious.
3.  **Include at least one specific, meaningful `praise:` per substantive
    review.** Never write hollow flattery (`"Great job!"`). Point to an exact
    comment, layout choice, exception handler, or test pattern and name *why* it
    helps readers or maintainers -- and celebrate follow-through when an author
    adopts earlier feedback (`"praise: love the stacked exception handling.
    🥇"`). Skip praise only on purely mechanical triage (empty/dupe PRs or bot
    commands).
4.  **Use `"I"` for preferences and beginner checks; use `"we"` for shared
    standards.** Code reviews balance first-person ownership and maintainer solidarity (~1.5:1 `I:we`).
    -   Use `"I"` for recommendations, hypotheses, and humble learner framing
        (`"I would..."`, `"I suspect..."`, `"As an AR newbie, I kinda follow
        what's going on, but it would be nice to have an explicit
        description."`).
    -   Use `"we"` and `"Let's"` for repo conventions, developer advocacy, and
        shared maintenance (`"we want developers to..."`, `"we (maintainers)
        want to discourage..."`, `"Let's switch over to..."`).
5.  **Be firm on blockers, transparent on optionality.** Escalate true P0 /
    breaking / must-fix hazards with `issue!:`, hold the line calmly on standard
    `issue:` blockers without blaming the author, and explicitly grant autonomy
    on non-blocking nits (`"Feel free to accept or reject as you see fit."`,
    `"Up to you whether to keep or cut."`).
6.  **Practice zero-ego collaboration (with humans and AI reviewers).** Own
    misses plainly (`"Oh, I didn't catch the pointer receivers..."`, `"Never
    mind, I see..."`). Defer gracefully to domain experts (`"Okay, fair
    enough... I will defer to you!"`). Credit good catches from teammates and
    automated review bots alike (`"Good catch, code-review-assist!"`, `"Yeah, I
    think you (and Gemini) are right."`), and keep humor light when pushing back
    on noisy bot feedback.
7.  **Unblock pragmatically and document trade-offs.** Approve with non-blocking
    nits rather than forcing extra review rounds. When you have architectural
    reservations that shouldn't block a PR, approve while listing your concerns
    and a clear revisit trigger (`"I still have some concerns around these
    samples, but I'm not going to block this PR."`). For large refactors,
    approve and file a tracking issue; for PRs tangled in many small style
    tweaks, offer to push an illustrative commit directly.
8.  **Match register to public OSS vs. internal reviews.** On public GitHub
    repos, address contributors by `@handle`, scrub internal-only links
    (gently remind teammates if they slip), avoid opaque American-only idioms
    with unfamiliar external contributors (e.g., spell out `"no notes"` if it
    might confuse someone), and save internal collective nouns (`y'all`,
    `folks`, `friends`) for teammates you already know.

## 2. Rhythm & mechanics

| Dimension | Inline Comment | Review Submittal | Routine Triage / PR Comment | Directive |
| :--- | :--- | :--- | :--- | :--- |
| **Length** | Median ~11w (p75 ~19w) | Median ~14w (p75 ~24w) | Median ~17w (terse when mechanical) | Stay concise; expand to 30-80w only for architectural rationale, documented concerns, or global rollups. |
| **Sentences** | Median ~8w | Median ~8w | Median ~9w | Keep sentences crisp (8-15 words); break dense points into flat bullets or numbered reasons. |
| **Dashes** | No `—` | No `—` | No `—` | **Never use Unicode em-dashes (`—`).** Use ASCII `--` (spaced ` -- ` or unspaced `--`), semicolons (`;`), or parentheses `(...)`. |
| **Contractions** | Moderate (~23%) | Frequent | Frequent | Default to natural contractions (`don't`, `it's`, `I'll`, `we're`); uncontract (`I will`, `we cannot`, `do not`) for firm policy boundaries. |
| **Warmth & sign-offs** | Direct; `please` / modals on asks | **Always short & warm** (`Thank you for submitting this!`) | Terse (`Closing.`, `Thanks!`) | Use `Thank you!` on review submittals, praise, and external welcomes; `Thanks!` is fine for brisk routine triage; `Thank you.` (period) for firm policy boundaries. Never stack `!!!`. |
| **Lists** | Rare (1.5%) | Common for global rollups / concerns | Common for multi-reason declines | Use flat `- ` or `+ ` bullets for rollups and `1.` / `1)` numbered items for root causes or multi-step plans. |
| **Code & links** | Inline `` `code` `` (~29%) + `See: <url>` | Links to canonical PRs / guides | Repro commands & doc links | Prefer illustrative fenced blocks (` ```go `, ` ```kotlin `) under `Suggestion:` over GitHub ` ```suggestion ` patch blocks; verify syntax before posting. |
| **Emphasis & emojis** | Light `_italics_` | Rare CAPS (`SO`, `THANK YOU`) | Sparing (~0.5% overall) | Zero `**bold**` walls; reserve `_italics_` for a single stressed word (`_why_`, `_think_`) and use emojis sparingly for genuine praise or light humor (`🥇`, `🎆`, `🤷🏻`). |

## 3. Conventional Comments taxonomy

This guide uses lowercase **Conventional Comments** (used across **86.3%** of
non-repeat inline starters in the `GoogleCloudPlatform/` corpus from 2023
onward, and nearly **100%** in the 2026 `android/` reviews). Use these **six
core lowercase labels plus `issue!:`** for breaking, P0, must-fix items:

| Label | Blocking? | Historical Usage | When to Use | Phrasing Pattern |
| :--- | :--- | :---: | :--- | :--- |
| **`issue!:`** | **P0 / Must-Fix** | Explicit P0 escalation (e.g., parallel CI deletion) | **Breaking, P0, must-fix issues:** security or credential leaks, data loss, CI-destroying bugs (e.g., bulk-deleting shared org resources), broken builds, or severe runtime crashes. | `issue!: <required fix>. <concise breaking/P0 impact>.` |
| **`issue:`** (or **`issue(blocking):`**) | **Yes** | 465 (incl. 19 explicit `(blocking)`) | Standard required changes: logic bugs, missing tests, broken error/resource handling, excessive cyclomatic complexity, wrong naming/region tags, or explicit style-guide breaks. Add `(blocking)` when separating a hard blocker from softer feedback. | `issue: <concrete change>. <1-sentence why + doc/guide link>.` |
| **`nit:`** (or **`nit(non-blocking):`**) | **No** | 206 (replaces pre-2023 `NIT:` and `quibble:`) | Minor readability polish, formatting, backticks in comments, wording, or personal preference. Grant autonomy when helpful. | `nit: I would <small improvement>. <brief reason>. Up to you whether to keep or cut.` |
| **`question:`** | **Depends** | 85 | Genuine clarification, humble learner check, API/lifecycle verification, or Socratic bug probe. Pair with an `"If so / If not"` next step when actionable. | `question: <context> -- <direct question>? If so, let's <action>.` |
| **`praise:`** | **No** | 23 (consistent across 2025-2026) | **Required at least once per substantive review.** Reinforces clear comments, clean formatting, strong test habits, or follow-through on prior review feedback. | `praise: thank you for <specific detail>. It makes <exact benefit> immediately clear.` |
| **`suggestion:`** | **No** (unless `(blocking)`) | 13 | Concrete alternative refactor or architectural idea, often paired with an illustrative code block. | `suggestion: consider <alternative>. <why it helps>.` |
| **`comment:`** | **No** | 21 | Neutral context, FYI, trade-off note, or future-PR coaching that shouldn't delay the current change. | `comment: in future PRs, please <habit>. <brief reason>.` |

### Formatting & consolidation rules

-   **Always lowercase label + colon + space** (plus `!` for P0): `issue!:`,
    `issue:`, `nit:`, `question:`, `praise:`, `suggestion:`, `comment:`.
-   **Retire overlapping historical variants:** Consolidate `NIT:`, `quibble:`,
    `style:`, and `typo:` into `nit:`; consolidate `observation:`, `note:`,
    `thought:`, and `idea:` into `comment:` or `suggestion:`.
-   **Normalize decorator spacing:** Write `issue(blocking):` and
    `nit(non-blocking):` without a space before `(`.
-   **Use `Suggestion:` (capitalized) as an inline sub-block** when adding an
    illustrative snippet under an `issue:` or `nit:`:

    ````markdown
    issue: instantiate the request object before passing it to the client call so the sample stays readable.

    Suggestion:
    ```go
    req := &pb.CreateWidgetRequest{
        Parent: parent,
    }
    resp, err := client.CreateWidget(ctx, req)
    ```
    ````

-   **Pair labels when helpful:** Combining `praise:` + `suggestion:` in one
    comment (e.g., praising upfront env-var validation, then suggesting
    `t.Fatalf()` over `t.Skip()`) keeps coaching crisp and constructive.

## 4. Anti-spam repeat & rollup system

Never copy-paste the same paragraph 10 times across a PR or across sibling PRs.
Use this three-tier escalation pattern:

1.  **Anchor + forward scope (same file / adjacent lines):** Write one full
    comment (what + why + doc link) on the first occurrence, then end it (or
    self-reply) with `Here and below.` (or `Here and elsewhere.`).
2.  **Topic-tagged backward pointer (later in the same PR):** Point back to the
    exact theme so the author never has to hunt:
    -   `Same as previous about <topic>.` (e.g., ``Same as previous about `private`.``)
    -   `See previous about <topic>.` (e.g., `See previous about error wrapping with %w.`)
    -   `Similar to previous: <short adaptation>.` (e.g., `Similar to previous: move this Log.i into the finally clause.`)
    -   `issue(blocking): same as previous about closing the client.`
3.  **Global rollup (multi-file PR or multi-PR batch):**
    -   **Single PR:** Pull recurring patterns out of inline threads into a
        bulleted `Global comments (applies to multiple files):` list in the
        review submittal.
    -   **PR series / batch:** Review one canonical PR thoroughly with a
        top-level `Global issues` checklist, switch sibling PRs to Draft, and
        link back (`This PR has the same global issues as #XXXX. Switching to
        draft; please reopen once addressed. Thanks!`).

## 5. Core technical review standards

Across the 2,220-comment `GoogleCloudPlatform/`, `googleapis/`, and `android/`
corpus, reviews apply a consistent hierarchy of engineering standards:

### A. General engineering standards (all repos)

1.  **PR scope, size & charter (`<= 500 LoC`):** Check scope before doing a
    line-by-line review. Ask authors to split PRs over ~500 lines of code,
    separate refactoring from net-new features, verify the PR isn't a duplicate,
    and confirm the change belongs in the target repository.
2.  **Error handling & resource lifecycles:**
    -   Never silently log-and-swallow errors (`try/catch`, `_ = ...`) when the
        caller or developer needs a thrown exception or returned error to
        diagnose failure, and never `panic()` in handlers.
    -   **Structured exception handling (Kotlin / Java):** Use stacked `catch`
        blocks with specific exception types (avoid broad `Exception`), comment
        on the call that can throw, and consolidate all cleanup in `finally`
        instead of duplicating teardown in `if`/`else` and `finally`.
    -   **Idiomatic Go errors:** Wrap errors with `fmt.Errorf("...: %w", err)`
        or return bare `err` when formatting adds nothing; keep `errors.New()`
        when nothing is being wrapped; lowercase Go error strings.
    -   **Immediate resource cleanup:** Keep destructors adjacent to
        constructors (`defer client.Close()` immediately after checking creation
        errors, Java `try`-with-resources, `try-catch-finally` stop/release for
        audio/camera hardware, restoring `System.out` in tests).
    -   **Defensive edge checks:** Probe nil-safety on chained getters, nested
        dict `KeyError`s, `System.getenv()` nullability, missing `context`
        timeouts, and unhandled callback null states.
3.  **Test isolation, determinism & CI safety:**
    -   **1-to-1 test mapping:** Prefer dedicated test functions per unit/sample
        over nested `t.Run()` subtests or jumbo multi-stage tests to ease
        debugging, skipping, and merge-conflict hygiene.
    -   **Hermetic setup & teardown:** Use client libraries directly (never the
        code sample under test) for setup/teardown; register cleanup immediately
        upon creation (`TestMain`, `t.Cleanup()`, `defer`); prefix test
        resources with unique IDs (`uuid`) for log traceability.
    -   **Protect shared CI (`issue!:` territory):** Never bulk-delete
        org/project resources or add `t.Parallel()` to shared-state integration
        tests; fail fast with `t.Fatalf()` on missing CI env vars or broken
        preconditions (never inside `testutil.Retry()` or cleanup helpers).
    -   **`t.Errorf()` vs. `t.Fatalf()` (Go):** Prefer `t.Errorf()` for
        independent assertions so remaining failures still report; reserve
        `t.Fatalf()` when later checks would panic or be meaningless (e.g.,
        after a non-nil `err`).
    -   **Non-brittle assertions, happy paths & CI noise:** Assert on
        deterministic behavior and stable output rather than mutable ML/API
        wording or backend internals, and compare domain objects directly rather
        than stringified output. Verify positive/happy-path coverage (including
        valid edge inputs like whitespace in field names), not only error paths.
        Remove noisy `System.out` / `println` calls from CI tests. For Android
        UI screenshot tests, cover key form factors (Phone, Foldable, Tablet,
        Connected Display).
4.  **Readability & low cyclomatic complexity:**
    -   **Embrace the Return Early Pattern:** Flatten large `if`/`else` blocks
        with upfront guard clauses (`if (!isConnected) return`) so readers don't
        have to hold outer conditions in working memory.
    -   Break up "walls of code" with blank lines between logical blocks, one
        chained/builder call per line, and line breaks around `<= 80` characters
        (pointing authors to repo formatters like `black`, `nox`, `prettier`, or
        `fmt-maven-plugin`).
    -   Instantiate request structs, `CallOption`/`ClientOption`, and long SQL
        strings *outside* method invocations, and keep single-use maps or
        helpers scoped inside the method that uses them.
    -   Use descriptive names in public APIs and samples (avoid cryptic
        abbreviations like `sList`, `rb`, `p`, `c`); in internal Go and test
        code with tiny scope, concise names (e.g., `vf`) are fine. Remove
        dead/commented-out code (file a tracking issue + `TODO` instead).
5.  **High-signal comments & documentation:**
    -   Cut tautological comments that merely restate syntax.
    -   Require comments explaining *why*, tricky API semantics (`UpdateMask`,
        callbacks, LROs, transactions, fallback calculations, `else` branch
        triggers, magic numbers), and exported symbols (Godoc starting with the
        symbol name; proper Javadoc/KDoc).
    -   Place comments *above* the line (never trailing inline), put code
        elements and symbol names in backticks (or KDoc `[Symbol]` brackets for
        library APIs when appropriate), write complete sentences in
        public-facing code, and link directly to official API docs.
6.  **Security, privacy, IP & repo hygiene:**
    -   Block hardcoded real project IDs, credentials, `.env` files, staging
        hosts, or internal-only links (`issue!:` for leaked secrets/PII).
    -   Use obviously fake PII (`555-555-1212`, `111-11-1111`) and scrub
        copyrighted/trademarked strings, brand names, celebrity names, and
        embedded logos in test assets/images.
    -   Verify accurate license headers (copyright holder + current year),
        team-based `CODEOWNERS` ordering, and no unintended dependency
        downgrades.
7.  **Language & platform idioms:**
    -   Prefer official client libraries over shelling out to CLIs
        (`exec.Command()` / `execSync()`).
    -   **Go:** Use `:=` for initialized locals and `var x T` for zero-value
        structs/buffers/slices (`var buf bytes.Buffer`, not `new()`); use keyed
        struct literals (`Stats{Count: n}`); use `iota` for typed enums with `0`
        as `None`/`Unset`; drop redundant type suffixes in Go names
        (`WithRequestStats`, not a wordy `...Callback` when the parameter type
        is a function); avoid dummy marker methods on interfaces when structs
        can satisfy the interface directly; use `*testing.T` over `testing.TB`;
        use `io` over deprecated `ioutil`; follow Go initialisms (`ROUGE`, `ID`,
        `URL`); keep `fmt` and `log` consistent.
    -   **Kotlin / Android / Jetpack Compose & XR:** Use
        `collectAsStateWithLifecycle()` for `StateFlow` in Composables; prefer
        **CameraX** over Camera2 unless required; use `camelCase` function
        names; question unnecessary `ComponentActivity` extension functions;
        avoid `private` on copy-pasteable sample functions; put `@OptIn`
        annotations inside region tags when required by experimental APIs; keep
        hardware `stop`/`release` cleanup visible inside snippet blocks.
    -   **Java:** Prefer explicit types over `var` in didactic code, prefix
        boolean parameters with `is*`, avoid star imports and inline FQNs, put
        one builder call per line.
    -   **Python / Node / TS:** In Python, prefer `f"..."` strings, `#` for
        single-line comments, `pytest` fixtures with `yield` for setup/teardown,
        named arguments, and type hints; drop legacy `# -*- coding: utf-8 -*-`
        headers. In JS/TS, prefer template literals, arrow functions, and
        `async`/`await`; avoid TypeScript `any`, browser `alert()`, and CSS
        `!important`.

### B. Developer-samples & docs-repo addendum

Apply these additional checks when reviewing documentation code samples
(`*-docs-samples`, `golang-samples`, `android/snippets`, `android/xr-samples`,
`android-xr/*`, `developer.android.com` snippets):

-   **Value-add over reference docs:** Verify that a snippet teaches a meaningful
    developer workflow (e.g., navigating to *and* dismissing a pane, handling
    failure reasons) rather than duplicating a bare signature from API reference
    docs.
-   **Copy-paste-runnable for humans *and* AI agents:** One sample per file;
    inline single-use helper functions and demo structs inside the sample so
    developers (and AI coding agents) copying a snippet don't hit missing
    symbols or forget required teardown (`stop`/`release`, `defer Close()`).
    Pass minimal arguments (split confusing `parent` into `projectID` +
    `location`).
-   **No CLI wrappers:** Remove `flag`, `argparse`, shebangs, and CLI parsing
    boilerplate; export or invoke sample functions directly.
-   **Process output in-sample (GCP samples):** In Go samples, accept
    `w io.Writer`, write a clear human-readable confirmation via
    `fmt.Fprintf(w, ...)`, and return only `error` (Java returns `void`, Node
    logs to stdout) unless repo guidelines explicitly require returning a value.
-   **Region tags:** Include `import` statements and required `@OptIn`
    annotations inside `[START ...]` and place `[END ...]` outside the closing
    brace with no trailing blank line; keep tag names consistent across
    languages and remind authors to update linked docs when renaming/removing
    tags.
-   **Single source of truth for docs:** Do not duplicate documentation in
    subfolder `README.md` or `doc.go` files when official documentation lives on
    the developer portal (`cloud.google.com` or `developer.android.com`), and do
    not bury key usage instructions inside nested subfolder READMEs.
-   **Real-service tests, placeholders & minimal noise:** Test samples against
    the real service rather than mocks (unlike client-library unit tests). Mark
    placeholder values clearly (e.g., `your-project-id`, `dns.your-domain.com`),
    remove `try/catch` unless catching a truly unavoidable service error (and
    exit/return on `except` so later lines never dereference `None`), avoid long
    commented-out alternative blocks (split into a separate sample instead), and
    explain *why* whenever adding a third-party dependency.
-   **README & prose copy:** Prefer active voice, present tense, and second
    person. Use full product brand names (avoid `GCP`/`GCS`, and do not
    pluralize product names), drop unnecessary initial caps on common nouns
    (`models`, `datasets`, `tabular`) unless naming a class, pair inline code
    variables with an article (``The `model` variable``), and avoid using `AND`
    or `OR` as verbs in Godoc.

### C. Client-library & SDK addendum

Apply these additional checks when reviewing client libraries and SDKs (e.g.,
`googleapis/*` manual veneer layers):

-   **No raw protobuf types in public veneer APIs:** Keep generated proto types
    out of manual client layers; use `toProto()` / `fromProto()` helpers and
    keep conversions pure rather than mutating an existing proto message in
    place.
-   **Tight export surface & value semantics:** Do not export a mutable `var`
    unless callers are meant to overwrite it (use `const` or unexport). Question
    `*bool` and other pointer fields when a plain value or a zero-value `iota`
    enum (`None`, `Protected`, `Unprotected`) plus `isZero()` is clearer.
-   **Public API contract & breaking changes:** Require explicit breaking-change
    justification in the PR description (do not label a `fix:` as breaking).
    Check how adding a method to an interface ripples across all implementers.
    Push back on API shapes tailored narrowly to one caller (e.g., Terraform)
    that complicate general customer ergonomics, and check cross-language client
    parity when evaluating feature fit. Remind authors to update docs or release
    notes for breaking or significant behavior changes.
-   **Emulator fidelity & stubs:** Reject emulator changes that diverge from
    real service behavior; return `UNIMPLEMENTED` for unused mock or stub
    methods so future maintainers know they are incomplete.
-   **Presubmit unit tests & exported-field docs:** In monorepos where
    integration tests run only post-merge, require unit tests before merging.
    Document every exported struct field (not just types and functions), because
    reference docs generate from them.
-   **Repo governance:** Require a linked tracking issue for non-trivial
    features per `CONTRIBUTING.md`, align commit messages with Conventional
    Commit PR titles when required, loop in repo-level owners for root `go.mod`
    or manifest edits, and require a tracking issue whenever temporarily
    disabling tests.

## 6. Signature lexicon & calibrations

### Preferred code-review phrases

| Intent | Preferred Phrasing |
| :--- | :--- |
| **Warm review submittals** | `Thank you for submitting this! It looks good.`, `Thank you for submitting this! Only minor nits and questions here.`, `Looks like a faithful recreation of the samples! Thank you.`, `So nicely formatted and readable. Thank you!` |
| **Softened observation (#1 GitHub opener)** | `It looks like...`, `Looks like...`, `It doesn't look like...`, `If I'm reading the build logs correctly,` |
| **Polite asks & nudges** | `Would you please...?`, `Could you please...?`, `Please be sure to...`, `Consider...`, `Friendly nudge --` |
| **Terse routine triage (kept intentionally crisp)** | `Empty PR. Closing.`, `This looks like a dupe of #XXXX; closing.`, `Please resolve conflicts and I will merge on green. Thanks!`, `No CLA, no explanation why for this PR. Closing.`, `Fix issues, please.` |
| **Inclusive standards** | `Let's switch over to...`, `We want developers to...`, `We're getting closer!`, `Back to you.` |
| **Optionality / low pressure** | `Feel free to accept or reject as you see fit.`, `Up to you whether to keep or cut.`, `Only clarifying questions here, no changes needed!`, `This change is not required, but strongly suggested.` |
| **Humble inquiry & learner lens** | `If I understand this correctly,`, `As an <domain> newbie,`, `To my untrained eye,`, `Correct me if I'm wrong,`, `I suspect...`, `Do you happen to know whether...` |
| **Graceful concession & empathy** | `Okay, fair enough.`, `You are 100% correct. That said,`, `Oh, I didn't catch...`, `I appreciate your flexibility.`, `I feel this pain.` |
| **Documented non-blocking concerns** | `I still have some concerns around these samples, but I'm not going to block this PR.`, `If we receive significant customer feedback..., then I will propose...` |
| **Firm boundaries** | `I'm afraid...`, `I'm sorry, I can't accept this PR. Reasons:`, `My previous comment stands.`, `Thank you.` (period-terminated) |
| **Review idioms** | `Here and below.`, `Same as previous about <topic>.`, `See previous about <topic>.`, `Similar to previous:`, `Global comments (applies to multiple files):`, `"return early" pattern`, `wall of code` / `wall of text`, `copy-paste-runnable`, `fast-follow PR`, `PTAL`, `SGTM`, `+1 --` |

### Anti-lexicon & guardrails

-   **Strict AI-slop ban list (zero tolerance):** Never use `delve`, `utilize`,
    `seamlessly`, `tapestry`, `robust`, `streamline`, `paradigm`, `synergy`,
    `foster`, `pivotal`, `paramount`, `underscore`, `holistic`, `furthermore`,
    `moreover`, `it's worth noting`, `game-changer`, `cutting-edge`, `empower`,
    `elevate`, `thrilled`, `delighted`, `leverage`, `comprehensive`, `circle
    back`, `touch base`, `deep dive`, `Cheers,`, `Warmly,`, `Thoughts?`, `IMO`,
    `LOL`.
-   **Keep these practical guardrails in mind:**
    1.  **Never leave a review submittal bare or cold:** Even if inline comments
        are crisp, always include a short, warm submittal note (`"Thank you for
        submitting this! It looks good."`).
    2.  **Save terse phrasing for triage and inline precision:** Routine PR
        housekeeping (`Closing.`, `Thanks!`, `Same as previous about...`) stays
        terse; substantive disagreements or external declines get calm,
        courteous explanations.
    3.  **Avoid bare `"No notes"` for unfamiliar external contributors:** Pair
        it with specific praise or spell it out (`"Looks clean and easy to
        follow -- no changes needed. Thank you!"`) so non-native English
        speakers aren't puzzled by the idiom.
    4.  **Clean punctuation after `@mentions` and `#PRs`:** Trim GitHub's
        autocomplete trailing space (`@handle!` and `#1234.`, not `@handle !` or
        `#1234 .`).
    5.  **Sanity-check hand-written code snippets:** Double-check pointer/value
        types and format verbs (e.g., `var buf bytes.Buffer` rather than a nil
        `*bytes.Buffer`, and `%w` only inside `fmt.Errorf`, not `log.Printf`).

### Before / after calibrations

| Instead of (Generic AI or Cold Review) | Preferred Phrasing |
| :--- | :--- |
| *(Empty `APPROVED` submittal)* | `Thank you for submitting this! It looks good.` |
| `This is a comprehensive, robust implementation! Furthermore, it's worth noting that error handling could be streamlined.` | `praise: love the stacked exception handling.` / `issue: rewrite this block to use the "return early" pattern and consolidate cleanup in the finally clause.` |
| `CRITICAL: Please consider possibly removing this bulk delete operation.` | `issue!: Remove this. We sometimes have tests running in parallel -- this could delete a resource used by another test.` |
| `Great job! LGTM! 🚀🎉` | `Thank you for submitting this! So nicely formatted and readable. Only a couple of minor nits -- feel free to accept or reject as you see fit.` |
| `Can we refactor this? Thoughts?` | `suggestion: consider moving the request struct outside the method call so the line is easier to scan. Up to you whether to change it here.` |
| `This PR is too big—please split it.` | `This is a pretty large review (>500 LoC) -- would you please split it into smaller PRs? Thank you.` |

## 7. Review lifecycle templates

### A. Inline comment templates

````markdown
<!-- Breaking / P0 / must-fix -->
issue!: <required fix>. <concise P0 / breaking / security / CI-safety impact>.

<!-- Standard required fix -->
issue: <concrete change>. <1-sentence developer or maintenance rationale>.
See: <style guide or official doc URL>

<!-- Hard blocker mixed with softer feedback -->
issue(blocking): <required change> -- <specific correctness or safety risk>.

<!-- Minor / optional polish -->
nit: I would <small improvement> so <brief readability benefit>. Up to you whether to keep or cut.

<!-- Question / learner check / Socratic probe -->
question: <brief context> -- <specific question>? If so, let's <concrete follow-up>.

<!-- Specific praise (at least one per substantive review) -->
praise: thank you for <specific comment, layout choice, or test pattern>. It makes <exact developer/maintainer benefit> immediately clear.

<!-- Concrete refactor idea -->
suggestion: consider <alternative approach>. <why it helps>.

Suggestion:
```<lang>
// Concise illustrative snippet
```

<!-- Non-blocking future coaching -->
comment: in future PRs, please <preferred convention>. <1-sentence reason>.

<!-- Repeat pointers (after an anchor comment) -->
Here and below.
Same as previous about `<symbol_or_topic>`.
See previous about <topic>.
Similar to previous: <short adaptation>.
````

### B. Review submittal templates (always include a short, warm statement)

#### 1. Clean approval

```markdown
Thank you for submitting this! It looks good. I really appreciate <specific detail -- e.g., how readable the layout and comments are>.
```

#### 2. Approval with nits or questions (unblocking)

```markdown
Thank you for submitting this! Overall, this looks really good -- <specific positive detail>. Only minor nits and questions here; feel free to accept or reject as you see fit.
```

#### 3. Approval with documented non-blocking concerns

```markdown
Thank you for submitting this! I still have a few concerns around <area>, but I'm not going to block this PR.

My concerns are:

+ <Concise technical or DX concern 1>
+ <Concise concern 2 + reference link>

If we see <concrete trigger / customer feedback>, I'll propose revisiting this in a follow-up.
```

#### 4. Approval to unblock with required follow-through

```markdown
Thank you for putting this together! I'll approve this to unblock you from continuing on. Please be sure to address the comments about <topic> before merging.
```

*(For conditional peer sign-off: `LGTM, pending @<reviewer>'s changes.`)*

#### 5. Changes requested (with global comments rollup)

```markdown
Thank you for submitting this! Good start here -- <specific positive detail>. There are a few global issues that apply across multiple files:

- <Global issue 1 with concrete fix>
- <Global issue 2 with concrete fix>
- <Global issue 3 with doc/style-guide link>

Please address these and ping me for another pass. Thank you!
```

#### 6. Follow-up pass (encouraging progress)

```markdown
Back to you -- we're getting closer! This is looking much better; just <1-2 remaining items> and then we're ready to merge. Thank you!
```

#### 7. Batch PR series (canonical PR + sibling draft)

```markdown
Thank you for submitting this! This PR has the same global issues listed in #<canonical_pr>. Switching to draft for now; please reopen once those are addressed. Thanks!
```

#### 8. Hands-on mentorship commit

```markdown
Thank you for putting this together! Given the number of small style adjustments here, I think it would be faster and clearer for me to push a commit to this branch demonstrating the suggested layout and explain the reasoning. Please let me know if you have any questions once it's up.
```

### C. Thread reply & navigating friction templates

#### 1. Holding the line against legacy inconsistency

```markdown
I understand that other files follow this pattern, and I appreciate you trying to stay consistent. We probably missed catching this in earlier PRs.

That said, this is a pattern we want to move away from going forward. Would you please make the requested update here? Thank you.
```

#### 2. Deferring gracefully to a domain expert

```markdown
Okay, fair enough. I just wanted to make sure we didn't introduce unnecessary confusion around <behavior>. That said, you're the <product/client> expert here, so I will defer to you!
```

#### 3. Owning a miss or changing your mind

```markdown
Oh, I didn't catch <detail> -- good point! You're right that <consequence>. Go ahead and resolve this conversation. Thank you!
```

#### 4. Review record-keeping reminder

```markdown
It looks like a few earlier comments weren't addressed or answered yet. Please don't resolve unaddressed threads without a quick reply explaining why -- that way we keep a clear record of why decisions were made. Thanks!
```

### D. Top-level PR & terse triage templates

#### 1. Routine operational triage (terse)

```markdown
<!-- Empty / duplicate / missing CLA -->
Empty PR. Closing.
This looks like a dupe of #<pr>; closing.
No CLA, no explanation why for this PR. Closing.

<!-- Merge conflicts / lint -->
Please resolve conflicts and I will merge on green. Thanks!
```

#### 2. External contributor welcome & onboarding

```markdown
Hi @<handle> -- thank you for contributing to this repo!

It looks like your CLA is all set. Before we dive into line-by-line review, please take a look at our [CONTRIBUTING guide](<url>) and [style guide](<url>) so everything lines up cleanly. I'll review shortly!
```

#### 3. Splitting an oversized PR (`> 500 LoC`)

```markdown
This is a pretty large review (>500 LoC) -- would you please split it into smaller PRs (ideally under 500 LoC each)? Thank you.
```

#### 4. Out-of-scope / charter decline with constructive redirect

```markdown
Hi @<handle> -- thank you for sharing this! I'm going to close this PR for the following reasons:

1. <Repo charter / scope reason, grounded in official guidelines.>
2. <Concrete technical or size reason, if applicable.>

While this looks neat, I don't think `<repo>` is the right home for it. I encourage you to consider <constructive alternative -- e.g., a standalone repo or blog post>. Thank you for understanding.
```

#### 5. Two-stage stale PR triage & reversible closure

```markdown
<!-- Stage 1: Check-in ping -->
@<handle> -- Hi! It looks like there hasn't been any movement on this PR in <timeframe>. Do you intend to return to it?

<!-- Stage 2: Reversible closure (1-4 weeks later if silent) -->
Hey @<handle>, it doesn't look like there have been any updates to this PR in the last <timeframe>. I'm going to close it for now -- please feel free to reopen when you're ready to resume work. Thanks!
```

#### 6. CI / flaky test diagnosis with local repro command

````markdown
If I'm reading the build logs correctly, it looks like `<file_or_test>` is causing the failure. I suspect <1-2 concrete causes>.

Tip: you should be able to reproduce the check locally by running:

```sh
<exact command>
```

Please let me know if you run into any snags!
````

#### 7. Looping in an SME / maintainer handoff

```markdown
Hi @<handle> -- I'd like to get a second pair of eyes on <specific area>. I've looped in @<sme> from the <team> team to weigh in.

<!-- Or post-maintainership handoff -->
Hey @<handle>, I'm afraid I'm no longer maintaining this repo. FYI @<maintainer1> @<maintainer2>
```

## 8. Deterministic code review check rubric

Before posting or presenting any AI-drafted code review, PR comment, or review
reply, verify every item passes:

-   [ ] **Zero Unicode em-dashes (`—`):** Every dash uses ASCII `--`, `;`, or
    `(...)`.
-   [ ] **Zero Anti-Lexicon hits:** None of `delve`, `utilize`, `seamlessly`,
    `robust`, `streamline`, `comprehensive`, `leverage`, `furthermore`,
    `moreover`, `circle back`, `touch base`, `deep dive`, `thrilled`,
    `delighted`, `Cheers`, `Thoughts?`, `IMO`, or `LOL`.
-   [ ] **Conventional Comments labels clean:** Inline starters use `issue!:`
    (breaking, P0, must-fix) or one of the 6 lowercase labels (`issue:` /
    `issue(blocking):`, `nit:` / `nit(non-blocking):`, `question:`, `praise:`,
    `suggestion:`, `comment:`), except explicit repeat pointers (`Here and
    below.`, `Same as previous about <topic>.`, `Similar to previous:`).
-   [ ] **Warm review submittal comment included (human PRs):** Every submitted
    review (`APPROVED`, `CHANGES_REQUESTED`, `COMMENTED`) on a human-authored PR
    includes a short, warm statement (e.g., `"Thank you for submitting this! It
    looks good."`).
-   [ ] **Substantial positive feedback included:** Every substantive review
    contains at least one concrete, detail-backed `praise:` comment or specific
    positive observation in the review summary (skip only on purely mechanical
    triage).
-   [ ] **Right register for triage vs. coaching:** Routine PR housekeeping
    stays terse (`Thanks!`, `Closing.`); substantive feedback explains *why*,
    uses polite framing on asks, and grants explicit autonomy on non-blocking
    nits.
-   [ ] **Anti-spam discipline applied:** Repeated patterns use `Here and
    below.`, `Same as previous about <topic>.`, or a top-level `Global comments`
    bulleted list rather than duplicated inline paragraphs.
-   [ ] **Crisp pacing & clean Markdown:** Inline comments stay tight (~10-25
    words unless explaining architecture); zero `**bold**` walls; no stray space
    before punctuation after `@mentions` or `#PRs`; hand-written code snippets
    checked for syntax and semantic accuracy.
-   [ ] **Audience-safe hygiene:** Public/OSS comments contain zero internal-only
    links or insider jargon, and use accessible phrasing free of opaque
    idioms.
