The Latin Reader brings classical Roman literature to Android phones, foldables,
and tablets. Read Caesar's *De Bello Gallico*, Vergil's *Aeneid*, Ovid's
*Metamorphoses*, Lucretius's *De Rerum Natura*, Livy's *Ab Urbe Condita*, and
more—paired with synced English translations, an offline 17,500+ entry Lewis
Latin-to-English dictionary, and *Allen & Greenough's New Latin Grammar*.

<a href="https://play.google.com/store/apps/details?id=com.ericmschmidt.latinreader" class="button">Get the app</a>

## About

In 2016, I started work at Google as a developer documentation writer for the
Android Frameworks. For my starter project, I decided to port my Latin Reader
app from Windows to Android. This project gave me the opportunity to learn the
Android API surface while also familiarizing myself with the Android developer
experience.

Over more than twenty releases, Latin Reader has evolved alongside the Android
platform—migrating to Kotlin, Jetpack Compose, Navigation 3, Material 3
Adaptive layouts for phones, foldables, and tablets, a Readium EPUB 3.3 reader,
and a pre-indexed SQLite dictionary that cuts the release APK footprint by more
than half while keeping every bundled text, grammar, and lexicon entry
offline-ready.

## Details

* Current version: v3.1.0 (`versionCode 23`)
* Supported Android versions: Android 7.0 (API 24) and higher
* Source code: [ClassicsReaderAndroid][repo]
* Privacy policy: [Privacy Policy][privacy] (free, ad-free, zero tracking)

## Features

* **5 bundled offline Latin classics:** Caesar (*De Bello Gallico*), Vergil
  (*Aeneid*), Ovid (*Metamorphoses*), Lucretius (*De Rerum Natura*), and Livy
  (*Ab Urbe Condita*, Books I–II).
* **6 additional free on-demand downloads:** Horace (*Carmina*), Petronius
  (*Satyricon*), Sallust (*Bellum Jugurthinum*), Seneca (*Apocolocyntosis*),
  Vergil (*Eclogues*), and Cicero (*In Catilinam* I–IV), downloaded over HTTPS
  with SHA-256 verification.
* **Readium EPUB 3.3 reader with synced English translations:** Open side-by-side
  or supporting-pane translations anchored to the passage you are reading, with
  filterable tables of contents and page-anchored study notes.
* **Offline Lewis Elementary Latin Dictionary (17,582 entries):** Long-press
  words while reading to look them up; supports accent/macron-insensitive
  search, partial-stem search (trailing `-`, e.g. `gall-`), homonym chips, and
  a collapsible A–Z 3-letter index.
* **Offline *Allen & Greenough's New Latin Grammar*:** Complete reference
  grammar with 1,603 indexed `§` sections, direct section jump bar, clickable
  cross-references, and scrollable paradigm tables.
* **Vocabulary practice & study notes:** Flashcards drawn from your lookup
  history or sampled randomly from the lexicon, plus passage-anchored notes.
* **Adaptive Material 3 design:** Tuned for phones, foldables, and tablets with
  adjustable text size and wavy progress slider or arrow page controls.

## Attributions

* All Latin and English classical texts, the Lewis Latin dictionary, and *Allen
  & Greenough's New Latin Grammar* are sourced from the
  [Perseus Digital Library][perseus] under
  [Creative Commons Attribution-ShareAlike (CC BY-SA)][tufts-license] licenses.
  Latin Reader is not affiliated with the Perseus Digital Library or Tufts
  University.

[repo]: https://github.com/telpirion/ClassicsReaderAndroid
[privacy]: https://github.com/telpirion/ClassicsReaderAndroid/blob/main/privacy-policy.md
[perseus]: https://www.perseus.tufts.edu/hopper/
[tufts-license]: https://www.perseus.tufts.edu/hopper/opensource
