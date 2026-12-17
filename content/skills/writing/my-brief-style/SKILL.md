---
name: my-brief-style
description: >-
  Formats research findings, reports, or topic investigations into a concise
  one-page executive brief tailored for busy colleagues. Use when summarizing
  research documents, turning research queue topics into structured briefs, or
  generating a brief in this format (including for Google Docs export). Don't
  use for long-form design docs, RFCs, meeting minutes, or code reviews.
license: Apache-2.0
metadata:
  category: writing
  tags: "executive-brief, summarization, research, citations, documentation"
  author: Eric Schmidt (@telpirion)
  version: "1.0.0"
  updated: "2026-12-17"
  catalog: https://telpirion.com/skills
---

# My Brief Style

Turn research inputs into a concise, structured one-page brief for a busy
colleague -- plain language, strictly grounded with inline sources, and ending
in concrete next steps.

## Hard Constraints

Apply every constraint below; they keep briefs skimmable and prevent unsupported
claims from leaking into team shares:

- **Strict word ceiling (< 400 words):** Keep the entire brief -- headings
  through final bullet -- strictly under 400 words. Tight length forces
  prioritization of signal over background filler.
- **Plain language:** Explain any technical term or acronym inline on first
  use so a cross-functional colleague can read the brief without looking up
  jargon.
- **Strict factual grounding:** Rely exclusively on facts present in the
  provided research or verified sources gathered during the run. Attach an
  inline source citation next to every key fact (for example,
  `[Source Name](https://example.com)` or `[Source Name]`).
- **No guessing (`not found` rule):** If a required fact for any section is
  missing from the research, write `not found` rather than extrapolating or
  filling gaps from memory.
- **Purpose-aligned actions:** Tie the final three next steps directly to the
  stated purpose (for example, a `What I need it for` column in a research
  tracking sheet).

## Required Structure

Use this exact section order and heading hierarchy so downstream consumers (such
as tracking sheet updates that extract `Key Takeaways`) can parse the brief
consistently:

```markdown
# Brief: {topic}

## Summary

{Two sentences highlighting what matters most in the research.}

## Key Takeaways

- {Takeaway 1 -- single concise line}
- {Takeaway 2 -- single concise line}
- {Takeaway 3 -- single concise line}

## What it is

{Plain-language definition and scope of the topic, with inline source citations.}

## Why it matters for my team

{Direct relevance, impact, and implications for the team, with inline source citations.}

## What others are doing

{Industry context, peer/competitor approaches, or external benchmarks, with inline source citations.}

## Open questions

{Unresolved questions, risks, or areas needing further investigation.}

## So what for me

- {Next step 1 tied directly to the stated research purpose}
- {Next step 2 tied directly to the stated research purpose}
- {Next step 3 tied directly to the stated research purpose}
```

## Section Rules

- **Summary:** Write **exactly two sentences**. Do not expand to a paragraph or
  add a third sentence.
- **Key Takeaways:** Provide **exactly three bullets**, each on a single concise
  line (one sentence max per bullet). These double as the takeaway summary when
  updating tracking sheets.
- **Four core sections:** Keep each section to 2-3 tight sentences (or 2-3 short
  bullets for *Open questions*) so total length stays comfortably under 400
  words.
- **So what for me:** Provide **exactly three bullets** anchored to the user's
  concrete goal (for example, team meeting talking points, project decision, or
  follow-up experiment).

## Saving as a Google Doc (When Requested)

When producing a Google Doc brief:

1. Title the document `Brief: {topic}`.
2. Write the Markdown draft to a scratch file and verify all constraints below
   before uploading.
3. Import or paste the Markdown as formatted rich text rather than raw plain
   text so headings and bullets render cleanly.

## Pre-Output Verification Checklist

Verify every item before finalizing or exporting the brief:

- [ ] Total word count is strictly under 400 words.
- [ ] `Summary` has **exactly 2 sentences**.
- [ ] `Key Takeaways` has **exactly 3 single-line bullets**.
- [ ] All 4 core sections (*What it is*, *Why it matters for my team*, *What
  others are doing*, *Open questions*) are present.
- [ ] `So what for me` has **exactly 3 next steps** tied to the stated purpose.
- [ ] Every key fact carries an inline source citation, and missing facts
  explicitly state `not found`.
