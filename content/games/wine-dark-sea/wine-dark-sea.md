Command a Homeric black-prowed galley across the mythic Late Bronze Age Mediterranean—trade copper, tin, and Tyrian purple, lead d20 officers, and brave the coming storm of the Sea Peoples. Built with [Phaser 3][phaser].

<a href="/games/game-wine-dark-sea" class="button">Play the game</a>

## About

**The Wine-Dark Sea** is an in-browser naval RPG, trade simulator, and tactical adventure inspired by SSI's 1992 classic *Spelljammer: Pirates of Realmspace*, reimagined in the mythic Late Bronze Age Mediterranean of Homer's *Iliad* and *Odyssey* (c. 1200 BCE).

Built step-by-step on the same OGL 1.0a d20 rules foundation as [Modulus](/games/game-modulus) and rendered with [Phaser 3][phaser], the game blends real-time top-down sailing across an eight-port Mediterranean sea chart with regional Bronze Age commodity trading, shipyard upgrades, palace contracts, and a customizable crew of one to four Homeric officers.

## How to play

* **Assemble your crew:** Choose **Quick Start (4 Officers)** to sail with Diomedes (Myrmidon), Calchas (Hiereus), Meriones (Polytropos), and Hecamede (Pharmakis), or choose **Build Custom Crew** to roll one to four officers using 4d6 drop-lowest ability scores.
* **Sail the Wine-Dark Sea:**
  * Click anywhere on the Mediterranean sea chart—or click directly on a harbor—to plot a course, or steer manually with `WASD` / `Arrow keys`.
  * Watch the four Homeric winds (**Boreas**, **Euros**, **Notos**, **Zephyros**, plus the summer **Etesian Breeze**). Running downwind fills your sails; against the wind, your oarsmen carry the ship.
  * Press `E` or `Space` when near a harbor to **Dock**, or near a passing vessel to **Hail** it for live trade tips.
  * Press `C` at sea or in harbor to open **Rites & Supplies** for out-of-combat healing.
* **Trade & Palace Contracts:** Each of the eight Bronze Age harbors (**Pylos**, **Mycenae**, **Knossos**, **Ilion**, **Scheria**, **Alashiya**, **Ugarit**, and **Pharos**) has regional surpluses and shortages—carry Cypriot copper and Trojan tin to Mycenae, Lebanese cedar to Egypt, and olive oil across the Levant. Accept **Palace Contracts** for drachmae and party XP.
* **Shipyard & Crew:** Repair hull damage, outfit ship armaments (Cretan Bowmen, Rhodian Slingers, Pitch Fire-Pots, Bronze Beak Ram, Iron-Hooked Grapples), hire oarsmen, and upgrade hulls from a 30-oared **Triakonter** up to a legendary **Phaeacian Swift-Ship** at Scheria.

## Homeric classes and OGL d20 analogs

| Homeric Class | OGL Analog | Hit Die | Base AC | Role & Abilities |
| :--- | :--- | :--- | :--- | :--- |
| **Myrmidon** (`MYR`) | Fighter | d10 | 14 | Bronze-clad champion (`STR`). Learns **Spear Thrust** (Lv. 1) and **Achaean Sweep** (Lv. 3). |
| **Hiereus** (`HIE`) | Cleric | d8 | 13 | Priest & seer of Olympus (`WIS`). Learns **Paean of Healing** (Lv. 1), **Apollo's Shaft** (Lv. 1), **Aegis Blessing** (Lv. 3), and **Recall from Hades** (Lv. 4). |
| **Polytropos** (`POL`) | Rogue | d6 | 12 | Cunning Odyssean scout (`DEX`, crits 19–20). Learns **Cunning Strike** (Lv. 1, crits 17–20). |
| **Pharmakis** (`PHA`) | Mage | d4 | 10 | Wind-weaver & herbalist (`INT`). Learns **Zeus-Spark** (Lv. 1), **Boreas Gale** (Lv. 2), and **Forge-Fire** (Lv. 4). |

## Roadmap & Changelog

### Step 1 (v0.1) — Sea Chart, Port Hubs, Trade & OGL Crew
* Top-down 2D Mediterranean sea chart rendered with **Phaser 3** (`v3.90.0`), featuring full 2D landmass polygon collision with tangent sliding and coastal splash particles, eight Homeric harbors, live wind/day cycle, provisions, ambient sea traffic, and click-to-sail + keyboard controls.
* Full Port Hub (Commodity Market, Shipyard hulls & armaments, Harbor Symposium & Temple of Apollo, crew hiring, and Palace Contracts).
* Homeric OGL d20 officer creation, leveling, out-of-combat rites/supplies, and `localStorage` auto-save (`winedarksea_save_v1`).
* *Upcoming:* Step 2 (real-time ship-to-ship naval combat), Step 3 (turn-based deck boarding skirmishes), Step 4 (Late Bronze Age Collapse campaign arc), and custom artwork.

## License and attribution

### Phaser 3
*The Wine-Dark Sea* uses [**Phaser 3**][phaser] (`v3.90.0`), an open-source HTML5 game framework distributed under the **MIT License** (Copyright © Phaser Studio Inc. and Richard Davey / Photon Storm Ltd.).

### Open Game License (OGL 1.0a)
This game uses mechanics inspired by the **d20 System** distributed by Wizards of the Coast, Inc. under the **Open Game License (OGL) Version 1.0a**. Wizards of the Coast, Inc. is not affiliated with nor a sponsor of `telpirion.com`.

* *Section 15 Copyright Notice:* Open Game License v 1.0a Copyright 2000, Wizards of the Coast, Inc.; System Reference Document Copyright 2000-2003, Wizards of the Coast, Inc.; Modern System Reference Document Copyright 2002-2004, Wizards of the Coast, Inc.; *The Wine-Dark Sea* original code, maps, text, and artwork Copyright 2026 Eric Schmidt.

[phaser]: https://phaser.io/
