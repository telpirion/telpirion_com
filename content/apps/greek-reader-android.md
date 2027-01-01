The Greek Reader brings classical Ancient Greek literature to Android phones,
foldables, and tablets in crisp polytonic Unicode. Read Homer's *Iliad* and
*Odyssey*, Aristotle's *Politics*, Xenophon's *Anabasis*, Lysias's *Speeches*,
and more—paired with synced English translations, an offline 36,000+ entry
Middle Liddell & Scott Greek-English lexicon, and *Smyth's Greek Grammar*.

<a href="https://play.google.com/store/apps/details?id=com.ericmschmidt.greekreader" class="button">Get the app</a>

![Greek Reader for Android showing Homer's Iliad alongside a synced English translation on a tablet](/images/greek-reader-android.png)

## About

Built as the companion app to [Latin Reader for Android](/apps/app-latin-reader-android/about),
**Greek Reader** shares the same modern multi-module Jetpack Compose, Navigation
3, Material 3 Adaptive, and Readium EPUB 3.3 architecture inside
[ClassicsReaderAndroid][repo].

Every Greek text, grammar citation, and dictionary headword is normalized to
precomposed 1-to-1 UTF-8 Unicode (NFC) polytonic Greek—no Beta Code artifacts,
no custom decoders—while still letting you type Beta Code or plain ASCII into
the dictionary search bar for quick lookups on mobile keyboards.

Designed to adapt gracefully across compact phones, unfolded foldables, and
tablets, Greek Reader gives students and readers an offline-first way to study
Ancient Greek without ads, accounts, or tracking.

## Details

* Current version: v2.2.0 (`versionCode 4`)
* Supported Android versions: Android 7.0 (API 24) and higher
* Source code: [ClassicsReaderAndroid][repo]
* Privacy policy: [Privacy Policy][privacy] (free, ad-free, zero tracking)

## Features

* **5 bundled offline Ancient Greek classics:** Homer (*Iliad*, *Odyssey*),
  Aristotle (*Politics*), Xenophon (*Anabasis*), and Lysias (*Speeches*).
* **6 additional free on-demand downloads:** Herodotus (*Histories*), Plato
  (*Republic* and *Euthyphro, Apology, Crito, Phaedo*), Sophocles (*Antigone*),
  Euripides (*Bacchae*), and Hesiod (*Works and Days*), downloaded over HTTPS
  with SHA-256 verification.
* **Readium EPUB 3.3 reader with synced English translations:** Open side-by-side
  or supporting-pane translations anchored to the passage you are reading, with
  filterable tables of contents and page-anchored study notes.
* **Offline Middle Liddell & Scott Greek-English Lexicon (36,490 entries):**
  Long-press words while reading to look them up; search with polytonic Greek,
  unaccented Greek, or Beta Code (with live Greek preview), partial-stem search
  (trailing `-`), homonym chips, and a collapsible Α–Ω 3-letter index.
* **Offline *Smyth's Greek Grammar*:** Complete 100-chapter reference grammar
  with 3,048 indexed `§` sections, direct section jump bar, clickable
  cross-references, and scrollable paradigm tables.
* **Vocabulary practice:** Flashcards drawn from your lookup history or sampled
  randomly from the lexicon.
* **Adaptive Material 3 design:** Tuned for phones, foldables, and tablets with
  adjustable text size and progress slider or arrow page controls.

## Attributions

* All Ancient Greek and English classical texts, *Smyth's Greek Grammar*, and
  the Middle Liddell & Scott lexicon are sourced from the
  [Perseus Digital Library][perseus] and
  [PerseusDL/canonical-greekLit][canonical-greek] under
  [Creative Commons Attribution-ShareAlike (CC BY-SA)][tufts-license] licenses.
  Greek Reader is not affiliated with the Perseus Digital Library or Tufts
  University.

[repo]: https://github.com/telpirion/ClassicsReaderAndroid
[privacy]: https://github.com/telpirion/ClassicsReaderAndroid/blob/main/privacy-policy.md
[perseus]: https://www.perseus.tufts.edu/hopper/
[canonical-greek]: https://github.com/PerseusDL/canonical-greekLit
[tufts-license]: https://www.perseus.tufts.edu/hopper/opensource
