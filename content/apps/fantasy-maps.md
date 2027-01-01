If you've ever downloaded a battlemap image from the internet for a virtual
tabletop (VTT) RPG session, you know the pain of eyeballing cell sizes and
counting squares by hand before your players can roll initiative.

**Fantasy Maps** is a web application for browsing tabletop battlemaps with
predicted gridlines overlaid, analyzing uploaded map images for gridlines,
manually calibrating grid alignments to curate ML training data, and exporting
ready-to-use VTT files.

<a href="https://fantasymaps-155166194724.us-west2.run.app/" class="button">See the app</a>

## About

The Fantasy Maps project began around 2021 after a Dungeons &amp; Dragons
session with friends at Google, when [Chris Sells][chris-sells] wished for an
automated way to extract gridlines from downloaded battlemap images. That
conversation kicked off a five-year journey across AutoML, [Vertex AI][vertex],
Vertex AI Pipelines, Reddit map scraping, and—most recently—an offline Apple
Silicon RT-DETR object detection model.

Along the way, I realized one of the hardest parts of building a gridline
detector was visually comparing model predictions against what my own eyes saw
on a map. I built **FantasyMapsWeb** (written in Go and hosted on [Google Cloud
Run][cloud-run]) to close that loop: you can inspect predicted gridlines right
on top of each map, drag a calibration box directly on the canvas to snap the
grid into place, export VTT files for your game, or save the verified labels
straight into a training dataset.

## Details

* Current version: v1.0.0
* Compatible with modern desktop and mobile browsers
* Requires signing in with a Google account (via [Firebase
  Authentication][firebase] with server-side RS256 ID token verification). On
  the live Cloud Run instance, signed-in visitors can browse stored maps with
  predicted gridlines and download VTT files, while image upload/parsing and
  writing new training documents are restricted to authorized admin accounts to
  prevent unforeseen storage or compute costs.

## Features

* **Browse Images:** View stored battlemaps with predicted gridlines rendered
  directly on an HTML5 canvas, with search filtering and grid/bounding-box
  toggles.
* **Download VTT Files:** Export either Fantasy Maps VTT JSON (`.vtt.json`) or
  Universal VTT (`.dd2vtt`, compatible with FoundryVTT, Roll20, and Owlbear
  Rodeo) with any manual grid adjustments applied.
* **Parse Image:** Upload a JPG, PNG, or GIF map to detect grid cell size,
  grid offset, and column/row dimensions automatically (available to authorized
  admins on the live deployment, or to anyone running locally). Supports a
  built-in pure-Go detector, a local Apple Silicon Hugging Face RT-DETR
  inference server, or a Vertex AI endpoint.
* **Manual Grid Calibration &amp; Training Data Export:** Draw a `1×1`–`4×4`
  calibration box or drag the grid origin directly on the map canvas, then click
  **Include Image in Training Data** (admin-enabled) to generate normalized
  Vertex AI JSONL annotations and persist them to [Firestore][firestore] and
  [Cloud Storage][gcs].

## Related Repositories &amp; Model Release

* [FantasyMaps][fantasymaps-repo]: Consolidated ML repository containing the
  `fantasy_maps` grid-accurate sharding and VTT Python library, Apple Silicon
  offline RT-DETR trainer, modernized Vertex AI KFP v2 pipelines, and training
  notebooks
* [RT-DETR Grid Detector v1.0.0 Release][model-release]: Pre-trained offline
  model bundle (`model.safetensors`, 71 MB `.tar.gz`) ready to run locally on
  Mac Silicon (MPS) or CPU
* [FantasyMapsWeb][web-repo]: Standalone Go web application and Cloud Run
  Dockerfile

[chris-sells]: https://www.linkedin.com/in/csells/
[cloud-run]: https://cloud.google.com/run/
[fantasymaps-repo]: https://github.com/telpirion/FantasyMaps
[firebase]: https://firebase.google.com/
[firestore]: https://cloud.google.com/firestore/
[gcs]: https://cloud.google.com/storage/
[model-release]: https://github.com/telpirion/FantasyMaps/releases/tag/model-v1.0.0
[vertex]: https://cloud.google.com/vertex-ai
[web-repo]: https://github.com/telpirion/FantasyMapsWeb
