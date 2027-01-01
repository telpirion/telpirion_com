The Latin Reader brings classical Roman literature to Windows 10 and Windows 11
in a modern multi-panel study workspace. Read Caesar's *De Bello Gallico*,
Vergil's *Aeneid*, Ovid's *Metamorphoses*, Lucretius's *De Rerum Natura*, Livy's
*Ab Urbe Condita*, and more—alongside synced English translations, a complete
offline 17,500+ entry Lewis Latin-to-English dictionary, and *Allen &
Greenough's New Latin Grammar*.

<a href="https://apps.microsoft.com/detail/9wzdncrfjjc0?hl=en-US&gl=US" class="button">Get the app</a>

![Latin Reader for Windows multi-panel workspace showing Caesar's De Bello Gallico, synced English translation, and Lewis dictionary](/images/latin-reader-windows-multipanel.png)

## About

In 2013, I started working as a Programmer-Writer on the Windows SDK team in
the Operating Systems division at Microsoft. The Windows 8.1 release was on
the horizon and the [JavaScript API for Windows (aka "WinJS")][js-api] needed
documentation. I joined the team specifically to assist writing the Windows 8.1
documentation for WinJS. As I started the gig, I realized that I needed to build
my own app to understand the API surface in a credible way.

The question was: what kind of app to create?

One day I was riding on the bus to work, trying to brush up on my Latin
reading skills. The bus bounced and jounced down the freeway, sending my book
and dictionary all over the place. I thought to myself, "If only I had an app
that allowed me to read my source work, look up words in the dictionary, AND
view an English translation of the work."

Thus, the concept for the Latin Reader was born.

### Rebuilt for Windows 10 & 11 with Kotlin Multiplatform (v3.2.0)

After more than a decade on the original Windows 8.1 WinJS codebase (archived
at [ClassicsReaderWindows][legacy-repo]), I rebuilt Latin Reader for Windows
from the ground up using **Kotlin Multiplatform (KMP)** and **Compose
Multiplatform Desktop**, sharing its core EPUB 3.3 reader, SQLite dictionary
engine, catalog downloader, and study tools directly with the Android edition
in [ClassicsReaderAndroid][repo].

Packaged as a self-contained MSIX for Windows 10 and Windows 11, v3.2.0 takes
full advantage of wide desktop displays with a multi-panel workspace where the
Latin text, synced English translation, filterable table of contents, docked
dictionary, reference grammar, and study notes can stay open side-by-side.

## Details

* Current version: v3.2.0.0
* Supported Windows versions: Windows 10 (build 19041+) and Windows 11 (x64)
* Source code: [ClassicsReaderAndroid][repo] (legacy WinJS v1.4 archive: [ClassicsReaderWindows][legacy-repo])
* Privacy policy: [Privacy Policy][privacy] (free, ad-free, zero tracking)

## Features

* **5 bundled offline Latin classics:** Caesar (*De Bello Gallico*), Vergil
  (*Aeneid*), Ovid (*Metamorphoses*), Lucretius (*De Rerum Natura*), and Livy
  (*Ab Urbe Condita*, Books I–II).
* **6 additional free on-demand downloads:** Horace (*Carmina*), Petronius
  (*Satyricon*), Sallust (*Bellum Jugurthinum*), Seneca (*Apocolocyntosis*),
  Vergil (*Eclogues*), and Cicero (*In Catilinam* I–IV), verified over HTTPS
  with SHA-256 checksums.
* **Multi-panel desktop workspace:** Open Latin source text, synced English
  translation, Table of Contents, Dictionary, Grammar, and Notes simultaneously.
* **Offline Lewis Elementary Latin Dictionary (17,582 entries):** Single-click
  any word in the text to look it up in place; supports accent/macron-insensitive
  lookup, partial-stem search (trailing `-`, e.g. `gall-`), homonym chips, and
  a collapsible A–Z index.
* **Offline *Allen & Greenough's New Latin Grammar*:** Complete reference
  grammar with direct `§` section jump (e.g. `§145`), clickable cross-references,
  and paradigm tables.
* **Vocabulary practice & study notes:** Flashcard review drawn from your
  lookup history or random lexicon entries, plus passage-anchored study notes.
* **Light & Dark Material 3 themes** with adjustable reading text size and
  List/Grid library views.

## Attributions

* All Latin and English classical texts, the Lewis Latin dictionary, and *Allen
  & Greenough's New Latin Grammar* are sourced from the
  [Perseus Digital Library][perseus] under
  [Creative Commons Attribution-ShareAlike (CC BY-SA)][tufts-license] licenses.
  Latin Reader is not affiliated with the Perseus Digital Library or Tufts
  University.

[js-api]: https://learn.microsoft.com/en-us/previous-versions/windows/apps/mt502392(v=win.10)
[repo]: https://github.com/telpirion/ClassicsReaderAndroid
[legacy-repo]: https://github.com/telpirion/ClassicsReaderWindows
[privacy]: https://github.com/telpirion/ClassicsReaderAndroid/blob/main/privacy-policy.md
[perseus]: https://www.perseus.tufts.edu/hopper/
[tufts-license]: https://www.perseus.tufts.edu/hopper/opensource
