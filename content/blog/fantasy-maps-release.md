title: "Wrapping Up Fantasy Maps: A Five-Year Quest to Detect Battlemap Gridlines"
description:
    The five-year story behind Fantasy Maps—from a 2021 D&D chat with Chris
    Sells through AutoML, Vertex AI Pipelines, and Reddit scraping to a new
    Apple Silicon RT-DETR model release and Cloud Run web app.
slug: fantasy-maps-gridline-detection-release
image: /images/blog-fantasy-maps.jpg
state: published
date: 2026-12-31
tags:
- AI
- Machine Learning
- Vertex AI
- PyTorch
- Go
- Cloud Run
- Side Projects

--------------------------------------------------------------------------------

Circa 2021, I had the pleasure of playing Dungeons &amp; Dragons with a group of
friends at Google, including [Chris Sells][chris-sells]. One day while we were
chatting, Chris mentioned that he wished there were an automated way to detect
gridlines on battlemap images downloaded from the internet—the kind of tedious
pixel-counting and grid-alignment work every virtual tabletop (VTT) Dungeon
Master dreads before game night.

"I think we could use AutoML to do that," I told him.

Famous last words. Thus began a five-year sojourn.

## Five Years of Pivots, Pipelines, and Pixel Math

Over the years, Fantasy Maps grew from a quick proof-of-concept into a
multi-repo tour of how my ML engineering interests evolved:

1. **AutoML to Vertex AI.** The first major pivot was migrating the early
   AutoML object detection experiments onto Google Cloud's [Vertex AI][vertex]
   platform.
2. **Jupyter notebooks to Vertex AI Pipelines.** Once I started working heavily
   with Vertex AI Pipelines, I wanted to automate the retraining loop. Instead
   of manually re-executing a chain of Jupyter notebooks every time new maps
   arrived, I could kick off a single pipeline run.
3. **Scraping Reddit for training data.** A model is only as good as its
   dataset, so I added a scraper to pull community battlemaps (complete with
   `NxM` grid dimensions in the post titles) from subreddits like
   `r/battlemaps`. The scraping code worked great; getting the early model to
   reliably auto-filter those Reddit images worked a bit less great. Oh well.

Along the way, I also ran headfirst into all the messy, real-world details that
never show up in textbook ML tutorials:

+ **Non-zero grid offsets.** My earliest code assumed every map's grid started
  cleanly at `(0, 0)` in the top-left corner. Plenty of real maps have
  decorative borders or uneven margins, which threw off every downstream
  bounding box.
+ **Gridline thickness.** Figuring out how to account for the pixel width of
  the drawn gridlines themselves—so bounding boxes sit around each cell rather
  than cutting through the lines—took more trial and error than I care to
  admit.
+ **Copyrighted training data.** Many of the maps in my very first training
  tranche turned out to be copyrighted, which meant tossing that dataset and
  starting over with community-shared, public-use maps once the pipeline code
  solidified.
+ **Sharding drift and hidden pipeline bugs.** Vertex AI caps object detection
  annotations at 500 bounding boxes per image, so large maps have to be cut
  into smaller shards. Truncating cell widths to integers introduced cumulative
  pixel drift on maps whose dimensions didn't divide evenly, and several bugs
  lurked in the pipeline's sharding and JSONL serialization steps.
+ **Seeing what the model sees.** Above all, I struggled to visually compare
  raw bounding-box predictions against what I could see on a map with my own
  eyes. That frustration is what led me to start building **FantasyMapsWeb**—a
  web app designed to visualize predictions and help curate clean training
  data.

## What's Shipping Today

To close out 2026 (as part of [wrapping up old coding projects][wrap-up-post]),
I audited the whole stack, squashed the long-standing bugs, consolidated the
codebase down to two clean repositories—[FantasyMaps][fantasymaps-repo] for ML
training and prediction, and [FantasyMapsWeb][web-repo] for the web app—and
shipped three pieces together:

### 1. A Fixed Sharding &amp; Image Library (`fantasy_maps`)

Merged directly into [FantasyMaps][fantasymaps-repo], the `fantasy_maps` Python
library now computes image sharding and bounding-box math using exact
floating-point cell dimensions, honors non-zero `cellOffsetX` and
`cellOffsetY`, auto-detects swapped `Rows x Cols` Reddit titles, generates
clean shard paths without duplicating parent dimensions, and drops the
unmaintained `imgaug` dependency in favor of Pillow.

### 2. Modernized Vertex AI Pipelines &amp; an Apple Silicon Offline Model (`v1.0.0`)

In the same [FantasyMaps repository][fantasymaps-repo], I upgraded the Vertex
AI ingest, sharding, and training/deployment pipelines to modern KFP v2 and
`google-cloud-pipeline-components` v2 (fixing the single-quoted JSONL bug and
wiring the sharding step cleanly into the ingest pipeline).

I also replaced the old CUDA-only Hugging Face experiment with a standalone
**Apple Silicon (MPS / CPU) offline training app** powered by PyTorch and
Hugging Face Transformers (`PekingU/rtdetr_r18vd`). Training on 244 sharded
battlemap samples took just 3.5 minutes natively on Mac Silicon, and the
resulting offline model bundle is now published as a GitHub Release so
collaborators can run it locally without any GPU or cloud billing:

+ **Download the model release:** [Fantasy Maps RT-DETR Grid Detector
  (`model-v1.0.0`)][model-release] (71 MB `.tar.gz` with `model.safetensors`,
  config, and SHA-256 checksum)

### 3. The Deployed Fantasy Maps Web App (`FantasyMapsWeb`)

Finally, I finished and deployed the standalone Go web application
([FantasyMapsWeb][web-repo]) to Google Cloud Run. You can read the full details
on the [Fantasy Maps app page][app-page] or jump straight into the live app:

+ **Try the web app:** [Fantasy Maps on Cloud Run][live-app]

The web app brings together the features I originally wished I had while
curating datasets:

+ **Browse Images:** Inspect stored battlemaps with predicted gridlines
  overlaid directly on an HTML5 canvas.
+ **Download VTT Files:** Export either Fantasy Maps VTT JSON (`.vtt.json`) or
  Universal VTT (`.dd2vtt`, ready for FoundryVTT, Roll20, and Owlbear Rodeo).
+ **Parse Image:** Upload a map image to detect gridlines using the built-in
  detector, a local Apple Silicon RT-DETR server, or a Vertex AI endpoint.
+ **Manual Grid Calibration &amp; "Include Image in Training Data":** Click and
  drag across a `1×1`–`4×4` block of cells (or drag the grid origin) right on
  the canvas until the lines snap into place, then save the image and its
  verified gridlines directly as a training document in Firestore and Cloud
  Storage.

To keep Cloud Run costs near zero, the deployed service scales to zero when
idle, runs without an always-on Vertex AI online endpoint, gates access behind
Firebase Authentication (Google Sign-In with server-side ID token
verification), and restricts image parsing and training-data writes to
authorized admin accounts while allowing signed-in visitors to browse maps and
download VTT files.

You can also find the full project history in my [Projects
collection][projects]—and Chris, five years later, your battlemap gridline
detector is finally live!

[app-page]: /apps/app-fantasy-maps/about
[chris-sells]: https://www.linkedin.com/in/csells/
[fantasymaps-repo]: https://github.com/telpirion/FantasyMaps
[live-app]: https://fantasymaps-155166194724.us-west2.run.app/
[model-release]: https://github.com/telpirion/FantasyMaps/releases/tag/model-v1.0.0
[projects]: /projects
[vertex]: https://cloud.google.com/vertex-ai
[web-repo]: https://github.com/telpirion/FantasyMapsWeb
[wrap-up-post]: /blog/wrapping-up-old-coding-projects-with-gemini
