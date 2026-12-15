Herodotus, often considered the ["Father of Historians,"][herodotus] was also a
prolific travel journalist. His Histories act as one of the very first travel
guides of the Ancient Mediterranean.

This project demonstrates how to create your own travel guide using 
[Gemini hosted on Google Cloud][gemini]--in effect, your very own Herodotus.

<a href="https://myherodotus-155166194724.us-west1.run.app/" class="button">See the app</a>

## About

In 2024, my team in Google Cloud Developer Relations decided to set goals for
individual up-skilling. One of the projects
discussed was to create an AI-powered travel guide. I decided to pursue this
project and I themed my web app after Herodotus, the ancient Greek historian.

The My Herodotus app demonstrates many fundamentals of generative AI and
ML engineering. The app itself is written in Go with Gin as the web platform.
The frontend is built using plain HTML and some light JavaScript; Bulma.io is
used for the styling. Additional features are implemented as microservices:
evaluation, monitoring, embeddings/vector database, and even a Reddit tool
using agent.

## Attributions

* Gemini is a product published by Google.
* [Bulma.io][bulma] is a free, open-source framework for CSS. It is available
  under the [MIT license][mit-license].
* Herodotus, *The Histories* (trans. George Rawlinson, public domain), via the
  [MIT Internet Classics Archive](https://classics.mit.edu/Herodotus/history.html).
* Pausanias, *Description of Greece* (trans. W.H.S. Jones &amp; H.A. Ormerod), via
  the [Perseus Digital Library](https://www.perseus.tufts.edu/)
  ([canonical-greekLit](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0525/tlg001/tlg0525.tlg001.perseus-eng2.xml),
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).

## Details

* Current version: v2.0.0
* Compatible with all browsers
* Requires signing the guestbook with a Google account (via Firebase Auth). This
  lets me see who stops by and helps keep bots from running up my Google Cloud bill.

## Features

* Provides a session-aware, back-and-forth conversation with an AI chatbot
* Gives travel recommendations based upon the user's input
* Provides multiple AI modes, selectable by the user:

  + Out-of-the-box Gemini (Vertex AI)
  + Gemini + Ancient Guides (Firestore cosine vector search over Herodotus's *Histories* and Pausanias's *Description of Greece*, with citations)
  + Gemini + Reddit agent (searches `r/travel` via function calling)
  + *Note: Tuned Gemma and tuned Gemini models are available upon request.*

+ Hosted on [Google Cloud Run][cloud-run]
+ Uses [Firebase][firebase] for authentication with server-side ID token verification
+ Uses [Firestore][firestore] for per-user conversation history and 768-dimension text embeddings
+ Uses Sensitive Data Protection (Cloud DLP) to redact PII before storing conversations

[bigquery]: https://cloud.google.com/bigquery/
[bulma]: https://bulma.io/
[cloud-run]: https://cloud.google.com/run/
[eventarc]: https://cloud.google.com/eventarc/
[firebase]: https://firebase.google.com/
[firestore]: https://cloud.google.com/firestore/
[gemini]: https://cloud.google.com/products/gemini?hl=en
[herodotus]: https://en.wikipedia.org/wiki/Herodotus
[logging]: https://cloud.google.com/logging/
[mit-license]: https://opensource.org/licenses/mit-license.php
