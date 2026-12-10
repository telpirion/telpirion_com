## Eric M. Schmidt

_Senior Developer Relations Engineer_

Cell number, address, and email available upon request. Contact me through
[LinkedIn](https://www.linkedin.com/in/eric-schmidt-692640/) or
[GitHub](https://github.com/telpirion/).

**Table of contents**:

* [Professional Summary](#professional-summary)
* [Professional Sites](#professional-sites)
* [Work Experience](#work-experience)
* [Teaching and Mentorship](#teaching-and-mentorship)
* [Programming Languages](#programming-languages)
* [Apps, Publications, and Projects](#apps-publications-and-projects)
* [Education](#education)
* [Other Work Experience](#other-work-experience)

<hr class="major" />

## Professional Summary

Senior Developer Relations Engineer at Google with deep experience spanning
Android XR and OpenXR game engines (Unity, Unreal Engine, Godot), adaptive
Android apps (Kotlin, Jetpack Compose), generative AI and LLM evaluations
(Gemini, Vertex AI, PyTorch, Firebase Genkit, Android Bench), and Google Cloud
databases and open-source client libraries (Go, Python, Java, Node.js, C#).
Passionate about learning new crafts hands-on, shipping open-source code and
developer documentation, and helping developers build great software.

<hr class="major" />

## Professional Sites

* [telpirion.com (here!)](https://telpirion.com)
* [GitHub](https://github.com/telpirion/)
* [LinkedIn](https://www.linkedin.com/in/eric-schmidt-692640/)

<hr class="major" />

## Work Experience

+ Senior Developer Relations Engineer -- Android Developer Relations<br/>
  _Google, August 2025 – Present_
  * Technologies: Android XR, OpenXR, Jetpack XR, Kotlin, Jetpack Compose, Unity, Unreal Engine, Godot, Wear OS, Gemini in Android Studio, Android Bench
  * Supported the Android XR ecosystem, XREAL AURA wired XR glasses launch, Jetpack XR 1.0 Stable SDK, and [Android XR Engine Hub](https://developer.android.com/xr/engine-hub) across documentation, partner guidance, ADS 2026 scripts and OpenXR Engines co-presentation, XR AMA hosting, and early access developer support
  * Co-led the information architecture redesign and Google I/O 2026 launch of the [Adaptive App Development Hub](https://developer.android.com/develop/ui/compose/layouts/adaptive/support-different-screen-sizes) on `developer.android.com`, served as Demo Lead for the Adaptive Apps booth at Google I/O 2026, and modernized open-source Jetpack Compose adaptive samples (`android/snippets`, `android/adaptive-apps-samples`, `android/nowinandroid`)
  * Contributed adaptive layout tasks to Google's public [Android Bench](https://developer.android.com/bench) LLM benchmark and helped shape multi-form-factor AI coding evaluations for Gemini in Android Studio
  * Modernized open-source *Latin Reader & Greek Reader for Android* ([`ClassicsReaderAndroid`](https://github.com/telpirion/ClassicsReaderAndroid)) to Kotlin, Jetpack Compose, and adaptive layouts

+ Senior Developer Relations Engineer -- Cloud DevRel Engineering<br/>
  _Google, August 2024 – August 2025_
  * Technologies: Go, Java, Python, Gemini 2.0, Vertex AI, Firebase Genkit, Cloud Run, Cloud Build, Docker, Cloud Firestore, BigQuery, Eventarc, GitHub Actions
  * Led open-source maintenance for Google Cloud's Go ([`golang-samples`](https://github.com/GoogleCloudPlatform/golang-samples/pulls?q=is%3Apr+is%3Amerged+assignee%3Atelpirion), 514 PRs reviewed and merged) and Java ([`java-docs-samples`](https://github.com/GoogleCloudPlatform/java-docs-samples/pulls?q=is%3Apr+is%3Amerged+assignee%3Atelpirion), 104 PRs reviewed and merged) code sample repositories through the Gemini 2.0 launch; resolved critical Eventarc and Cloud Storage integration issues
  * Contributed recitation detection and citation extraction upstream to open-source [Firebase Genkit](https://github.com/firebase/genkit/pull/2302) alongside building internal AI-assisted multi-language code sample validation tooling
  * Built and deployed [My Herodotus](https://github.com/telpirion/MyHerodotus), a full-stack generative AI travel RAG web app on Cloud Run using Go/Gin, Python microservices, Gemini, tuned Gemma, Firestore vector embeddings, BigQuery, Eventarc, and Firebase Auth

+ Senior Software Technical Writer<br/>
  _Anduril Industries, May 2024 – August 2024_
  * Technologies: Docker, AWS Container Registry, protobuf, Python gRPC, `pyproject.toml`, Docusaurus, React.js
  * Built veneer layer for Python gRPC library
  * Created offline documentation site for packaging with software image
  * Wrote post-build Docusaurus script for cleaning search indices

+ Senior Developer Relations Engineer -- Duet AI Enablement<br/>
  _Google, October 2023 – April 2024_
  * Technologies: Go, gRPC, Python, Generative AI, LLMs, Google Cloud Databases
  * Supported Google Cloud engineering teams building generative AI capabilities across data and database products through orchestration tooling, Go/gRPC reference architectures, and developer evaluation guides

+ Senior Developer Programs Engineer -- Data & AI Developer Enablement Engineering<br/>
  _Google, November 2022 – October 2023_
  * Technologies: Go, Python, Java, Node.js, PyTorch, Vertex AI, Vertex AI Pipelines, Terraform, Cloud Workflows, Cloud Firestore, Cloud Storage FUSE, BigQuery, Earth Engine, GitHub Actions
  * Shipped customer-facing Google Cloud Jump Start Solutions for [Generative AI Document Summarization](https://github.com/GoogleCloudPlatform/terraform-genai-doc-summarization), [Generative AI Extractive Q&A](https://github.com/GoogleCloudPlatform/terraform-genai-knowledge-base), and [Large Data Sharing (Java & Go)](https://github.com/GoogleCloudPlatform/app-large-data-sharing-golang)
  * Refactored and released the Stable Diffusion 2.0 PyTorch serving notebook and PyTorch + Cloud Storage FUSE training notebook on Vertex AI, co-authoring two Google Cloud Blog posts; authored Vertex AI Extensions guides, GenAI samples (Node.js, Go), and ML pipeline notebooks
  * Served as Go Samples Repo Lead (`golang-samples`, 164 PRs reviewed and merged), authored Speech-to-Text v2 and Firestore/Datastore query samples, and led the migration of seven Cloud Data & AI sample repositories into unified language monorepos

+ Senior Developer Programs Engineer -- Cloud Native Databases<br/>
  _Google, October 2021 – November 2022_
  * Technologies: Go, Node.js, Cloud Firestore, Cloud Datastore, Cloud Bigtable, gRPC, Protocol Buffers, Git/GitHub
  * Implemented production Go and Node.js client library features across Cloud Firestore, Cloud Datastore, and Cloud Bigtable, including Firestore [`BulkWriter`](https://github.com/googleapis/google-cloud-go/pull/5946) (~600 LOC), `COUNT()` aggregations, Snapshot Reads (`ReadTime`), `IN`/`NOT_IN`/`!=` query operators, multi-database support, and configurable Bigtable autoscaler storage targets
  * Designed and built the Cloud Bigtable Go Client Behavioral Test Proxy (~800 LOC) and cross-language conformance tests
  * Refactored and migrated the Cloud Bigtable [`cbt` CLI](https://github.com/googleapis/cloud-bigtable-cbt-cli) (~500 LOC) to a standalone open-source repository with CI/CD release automation and implemented ~1,500 LOC of features (Protocol Buffer/JSON pretty-printing, keys-only filtering)
  * Reduced Google Cloud Go database client bug and technical debt by 5% and led the Google Cloud Product-Neutral Client Library Guides working group

+ Developer Programs Engineer -- Cloud AI & Industry Solutions<br/>
  _Google, January 2020 – October 2021_
  * Technologies: Python, Node.js, Java, Vertex AI, Vertex AI Vizier, Dialogflow, Speech-to-Text, Text-to-Speech, Document AI, Jupyter Notebooks, Protocol Buffers, Git/GitHub, Bazel
  * Earned Google's 2021 Feats of Engineering Award for designing and implementing enhanced client libraries in Python, Node.js, and Java for the Vertex AI launch
  * Wrote 30+ launch code samples and Jupyter notebooks for Vertex AI and Pipelines and supported Vertex AI Vizier GA
  * Maintained open-source client and sample repositories across eight Google Cloud AI services (Speech-to-Text, Text-to-Speech, Translation, Natural Language, AutoML, Document AI, Video Intelligence, Cloud Vision)

+ Technical Writer -- Google Cloud Developer Documentation<br/>
  _Google, February 2018 – January 2020_
  * Technologies: C# / .NET, Python, REST / `curl`, Cloud Speech-to-Text, Cloud Text-to-Speech, Cloud Video Intelligence, Cloud Translation, Document AI, AutoML, BigQuery
  * Led the ML APIs Documentation team (7 full-time writers) as TL and authored launch guides and `curl` REST samples for 25+ GA, Beta, and Alpha product launches across five Cloud AI/ML APIs
  * Built Python automation tooling generating the public [Cloud Text-to-Speech voices reference](https://cloud.google.com/text-to-speech/docs/voices) and playable audio examples; authored the Google Cloud Next 2018 Cloud Text-to-Speech Qwiklabs codelab
  * Wrote 35+ C# code samples in [`dotnet-docs-samples`](https://github.com/GoogleCloudPlatform/dotnet-docs-samples/pulls?q=is%3Apr+is%3Amerged+author%3Atelpirion+) across Cloud Vision Product Search, Cloud Text-to-Speech GA, Speech-to-Text, Video Intelligence, AutoML Translation, and BigQuery

+ Technical Writer (DPE Rotation) -- G Suite (Google Workspace) Developer Relations<br/>
  _Google, June 2017 – January 2018_
  * Technologies: Python, Java, JavaScript, Google Apps Script, Google Chat, Google App Engine, Google Drive API
  * Created 5 of 8 official launch bot samples in Python, Java, and JavaScript on App Engine for Google Chat (formerly Hangouts Chat), authored three quickstart guides, and published the [Google Chat Apps Script Bot Codelab](https://github.com/googlecodelabs/hangouts-chat-apps-script/)
  * Rewrote the Google Drive for Android developer documentation set for the connectionless client API architecture

+ Technical Writer -- Android Frameworks Documentation<br/>
  _Google, January 2016 – June 2017_
  * Technologies: Android, Java, Android Instant Apps, Firebase Analytics, Quick Settings API
  * Planned, authored, and published Google I/O launch documentation for Android Instant Apps and built its official [Firebase Analytics sample app](https://github.com/googlesamples/android-instant-apps/tree/master/analytics)
  * Created the Android N Quick Settings Tile API codelab (#10 most popular codelab at Google I/O 2016), overhauled *Reducing APK Size* and *Manage Your App's Memory* performance documentation, delivered Android N carrier and OEM partner technical briefings, and launched *Latin Reader for Android* on Google Play

+ Instructor<br/>
  _North Seattle Community College, March 2019 – June 2019_
  * Technologies: Android Studio, Gradle, Android, Git/GitHub
  * Taught the AD340 "Mobile Applications" course on Android development to 20 students in the Application Development track
  * Built course materials, Canvas coursework, 12 in-person lectures, and 10 video tutorials; graded homework, quizzes, and exams

+ Software Engineer 2<br/>
  _Microsoft, March 2015 – January 2016_
  * Technologies: Angular, Visual Studio, Selenium, Appium, Git
  * Built listview widget and settings page for PowerApps web portal (TypeScript, AngularJS)
  * Configured Appium test suite for testing PowerApps web portal on mobile devices
  * Integrated Appium tests and test/production machines into Jenkins CI

+ Content Engineer 2<br/>
  _Microsoft, June 2014 – March 2015_
  * Technologies: WinJS, XAML, Universal Windows Apps, Visual Studio, Perforce
  * Refactored "Help+Tips" App v1 for Windows Phone (JavaScript, WinJS) and built v2 (C#, XAML)
  * Built video player and horizontal scrollview widget for Windows Get Started App (C#, XAML)

+ Programmer-Writer<br/>
  _Microsoft, January 2011 – June 2014_
  * Technologies: WinJS, Visio, jQuery, OfficeJS, XML, Office Open File Formats
  * Directed team and created documentation for WinJS on Windows 8.1
  * Designed architecture demonstrating performance optimization and error handling with WinJS
  * Created the Latin Reader app for Windows and Windows Phone 8

<hr class="major" />

## Teaching and Mentorship

+ Google Computer Science Summer Institute (CSSI)<br/>
  _Instructor, Teaching Assistant & Staff Facilitator, 2016 – 2022 (7 consecutive summers)_
  * Taught incoming college freshmen computer science fundamentals, JavaScript, p5.js, Firebase, Google App Engine, and Cloud Datastore across in-person Seattle and online cohorts (24--60 students)
  * Facilitated multi-day Train-the-Trainer instructor workshops and built playable p5.js demo games (*Space Marauders* and *Snake*, available on [my games page](/games))

+ Engineering Education, Mentorship & Technical Interviewing<br/>
  _Google, 2017 – Present_
  * Taught computer science, Python/OOP, and technical documentation workshops to engineers and technical writers, including a 12-week CS 101/102 bootcamp (~100 participants) and an 8-week Intro to Python course
  * Provided ongoing 1:1 mentorship and mock technical interviews across Cloud and Android DevRel; conducted DevRel engineering and technical writing interviews and rubric calibrations

<hr class="major" />

## Programming Languages

* Go
* Kotlin
* Python
* Java
* JavaScript / TypeScript
* C#
* C++ / C

<hr class="major" />

## Apps, Publications, and Projects

+ For apps, go to my [apps page](/apps).
+ For code and public deliverables, go to my [projects page](/projects).
+ For publications and patents, go to my [publications page](/publications).

<hr class="major" />

## Education

* Graduate Certificate in Software Development & Design,<br/>
  _University of Washington - 2023_
* Master of Arts in the Humanities,<br/>
  _University of Chicago - 2006_
* Bachelor of Arts,<br/>
  _Northwestern University - 2001_

<hr class="major" />

## Other Work Experience

+ Technical Writer, UX<br/>
  _Microsoft, June 2008 – January 2011_

+ Instructional Designer<br/>
  _Michael D. Schmidt & Associates, June 2001 – June 2008_
