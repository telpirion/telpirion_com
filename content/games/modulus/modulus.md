Lead a party of one to four adventurers through a first-person, d20-inspired dungeon crawler and reclaim the Modulus Relic from Archon Malakor.

<a href="/games/game-modulus" class="button">Play the game</a>

## About

Modulus is a turn-based, grid-stepping RPG modeled on the early *Wizardry* games.
You explore three hand-crafted 10x10 stone floors in first-person perspective,
map every doorway and dead end on an automap, fight through random encounters in
tactical turn-based combat, and return to **The Bastion** to rest, revive fallen
allies, buy supplies, or adjust your roster.

You can jump straight in with the preset four-hero party (Aldric, Bram, Vex, and
Lyra) or roll a custom group of one to four adventurers using classic 4d6
drop-lowest ability scores. Your progress saves automatically in your browser's
`localStorage`.

## Development history

Modulus started in March 2015 on my old *Shamepile Software* site as an
experiment in turning tabletop d20 rules into a browser RPG. The first commit on
March 28, 2015 (`08c4904`) lived inside the ASP.NET Web Forms v2 site and paired
AngularJS with TypeScript. Two months later, on May 17, 2015 (`de9abc9`), I
ported it into the *Shamepile Software* v3 ASP.NET MVC 5 rewrite with
`ModulusController.cs`, `d20.ts`, `ModulusControllers.ts`, and an `About.cshtml`
page crediting the d20 System and Open Game License 1.0a.

Unlike *Yahtzy*, *Vikings!!!*, and *Space Marauders*, Modulus never made it past
a prototype before I moved on to `telpirion.com`. In the last archived snapshot
from December 27, 2018 (`d77607f`), it supported rolling a **Fighter** (d10) or
**Mage** (d4), saving a single character to `localStorage`, and running a basic
one-on-one arena fight with attack (1d6), defend (halving 1d3 enemy damage), and
`takePotion` (1d8). `Goblin` and `Skeleton` existed as enums, and
`Levels/levels.html` was still an empty stub.

Reading back through that 2015 TypeScript turned up a few classic early-project
gems: `d20.ts` called `Utilities.getStat(this._level, this._charClass.hitDice)`
instead of `getHitPoints` (with `max` and `min` swapped), `CharacterSelectController`
had an `$injext` typo, `ModulusResources.ts` asked players whether to `"Keep this
chararacter"`, and a comment simply admitted:
`// Getting the character back out of the root scope is _hard_.`

In December 2026, I teamed up with Gemini to finally finish Modulus as a
published game on `telpirion.com` (`v1.0`, site `v6.12.0`). I dropped AngularJS
and ASP.NET MVC for plain vanilla JavaScript and an HTML5 Canvas first-person
corridor renderer, expanded the roster to four classes and one to four party
slots, added three dungeon floors with a town hub and automap, generated custom
16-bit pixel-art portraits for six monsters plus Archon Malakor, and wrapped the
whole interface in the site's Editorial theme.

## How to play

* **Start or resume:** On the title screen, choose **Quick Start (4 Heroes)**
  for a balanced preset party, **Build Custom Party** to roll one to four
  adventurers (4d6 drop lowest), or **Continue Saved Game** to pick up where you
  left off.
* **The Bastion (town):** Before heading down, rest at the **Hearthstone Inn**
  (`10g`, or free if you're broke) to refill HP, MP, and dungeon fountains; visit
  the **Shrine of Mending** (`25g` per fallen hero, or free if broke) to revive
  downed allies; stock up at the **Apothecary** (Healing Potion, Ether Vial,
  Phoenix Dust, Smoke Bomb); or recruit and reorder your party. Once you reach
  the stairs down on a floor, you can jump straight back to that floor from town.
* **Front and back row:** Slots 1 and 2 form the front row and draw roughly
  three times as much melee aggro as slots 3 and 4. Use the `↑` and `↓` buttons
  on each party card to adjust formation outside of combat.
* **Exploring:** Move with the on-screen buttons or keyboard:
  * `W` / `↑` -- step forward
  * `S` / `↓` -- step backward
  * `A` / `←` -- turn left
  * `D` / `→` -- turn right
  * `E` / `Space` -- interact with stairs, chests, or healing fountains
  * `C` -- open or close **Camp** to cast out-of-combat healing spells or use
    items
* **Combat:** On each living hero's turn, pick **Attack** (`1`),
  **Skill / Spell** (`2`), **Defend** (`3`, `+2` AC and half damage until the
  next round), **Item** (`4`), or **Flee** (`5`, DEX check; disabled against the
  boss). Click any enemy portrait or press `Tab` to switch targets, and press
  `Escape` to close a submenu.
* **Goal:** Explore **B1: The Sunken Hall**, **B2: The Ossuary**, and **B3: The
  Archon's Sanctum**. Open chests to upgrade the whole party's weapons and armor,
  then defeat **Archon Malakor** on B3 to claim the Modulus Relic. Solo and duo
  parties get modest non-boss monster HP scaling so smaller groups stay playable.
* **Defeat:** If the whole party falls, a rescue patrol brings everyone back to
  The Bastion at half HP and MP. You keep your levels, gear, unlocked floors, and
  automap, and drop 20% of your gold.

## Classes and spells

| Class | Hit die | Base AC | Role & skills |
| :--- | :--- | :--- | :--- |
| **Fighter** (`FTR`) | d10 | 14 | Sturdy front-liner (`STR`). Learns **Power Strike** (Lv. 1) and **Whirlwind** (Lv. 3). |
| **Cleric** (`CLR`) | d8 | 13 | Armored healer (`WIS`). Learns **Mend** (Lv. 1), **Radiant Smite** (Lv. 1, bonus vs. undead), **Sanctuary** (Lv. 3), and **Raise Ally** (Lv. 4). |
| **Rogue** (`ROG`) | d6 | 12 | Agile skirmisher (`DEX`, crits on 19-20). Learns **Backstab** (Lv. 1, crits on 17-20). |
| **Mage** (`MGE`) | d4 | 10 | Arcane caster (`INT`). Learns **Spark Bolt** (Lv. 1), **Frost Nova** (Lv. 2), and **Fireburst** (Lv. 4). |

## Known issues

* Saves are stored locally in your browser's `localStorage` (`modulus_save_v1`)
  as a single slot. Clearing site data removes your save, and progress does not
  sync across devices.
* There is no background music or sound effects yet.
* Only one weapon tier and armor tier track exists across the party (upgraded
  via dungeon chests) rather than per-slot inventory gear.

## Changelog

### 2026-12-17 -- v1.0 (site `v6.12.0`)
* **First published release on `telpirion.com`:** Rebuilt Modulus from scratch in
  vanilla JavaScript (IIFE modules concatenated and minified via
  `tdewolff/minify`), HTML5 Canvas, and Editorial-themed CSS with no external
  JavaScript dependencies.
* **Rules and party system:** Fixed the 2015 level-1 HP calculation bug and
  expanded the d20-inspired engine to four classes (Fighter, Cleric, Rogue,
  Mage), ten spells and skills, XP/leveling through level 10, AC, critical hits,
  a preset four-hero party, a custom 1-4 hero 4d6 party builder, front/back row
  formation weighting, and strictly validated `localStorage` auto-saving.
* **Dungeon, town, and combat:** Added a first-person shaded stone corridor
  renderer (depths 0-4 with torches, doors, stairs, chests, fountains, and boss
  altar), a live 10x10 automap, three hand-crafted floors (*The Sunken Hall*,
  *The Ossuary*, and *The Archon's Sanctum*), **The Bastion** town hub (inn,
  shrine, apothecary, unlocked-floor shortcuts, guild recruitment), camp
  healing, turn-based combat with keyboard and click targeting, and victory and
  defeat recovery screens.
* **Bestiary and art:** Added custom 16-bit pixel-art portraits for six monsters
  (Goblin Scout, Crypt Skeleton, Ochre Slime, Ironhide Orc, Ashen Wraith, and
  Rune Golem), the final boss (Archon Malakor), and new `/games` promo art.

### 2015-05-17 to 2018-12-27 -- MVC 5 prototype (*Shamepile Software* v3)
* Ported the unfinished prototype into the ASP.NET MVC 5 version of *Shamepile
  Software* (`2015-05-17`, `de9abc9`) with `ModulusController.cs`, `d20.ts`,
  `ModulusControllers.ts`, and `About.cshtml` (OGL 1.0a notice).
* Preserved in the archived `shamepilesoftware_v3` snapshot (`2018-12-27`,
  `d77607f`) with Fighter and Mage creation, `localStorage` save, a one-on-one
  arena prototype, and a `Levels/levels.html` stub.

### 2015-03-28 -- Initial prototype (*Shamepile Software* v2)
* Created the first Modulus prototype (`08c4904`) using ASP.NET Web Forms,
  AngularJS, and TypeScript.

## License and attribution

This game uses mechanics inspired by the **d20 System** distributed by Wizards
of the Coast, Inc. under the **Open Game License (OGL) Version 1.0a**. Wizards
of the Coast, Inc. is not affiliated with nor a sponsor of `telpirion.com` (I
simply use their gaming system because it's awesome).

* *Section 15 Copyright Notice:* Open Game License v 1.0a Copyright 2000,
  Wizards of the Coast, Inc.; System Reference Document Copyright 2000-2003,
  Wizards of the Coast, Inc.; Modern System Reference Document Copyright
  2002-2004, Wizards of the Coast, Inc.; *Modulus* original code, maps, text,
  and artwork Copyright 2015-2026 Eric Schmidt.
