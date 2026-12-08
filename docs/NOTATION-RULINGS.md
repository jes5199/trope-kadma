# Kinnor notation rulings (Task 3)

The machine-readable table is `data-rulings/notation-rulings.json`. This document is its prose
companion. It quotes no verse text: evidence is cited as `book ch:v wN` (1-based word index after
splitting the verse on spaces) plus short notation fragments.

## Method

1. **Inventory.** `npx tsx scripts/inventory-notation.ts > local/NOTATION-INVENTORY.md` lists every
   symbol, digit run, `]x` bigram, `*`/`**` context and special character in the 12,144 real verses
   of `readings.jsonl`, with examples. The inventory quotes Kinnor verses, so it stays in gitignored
   `local/`.
2. **WLC alignment.** `scripts/fetch-wlc.sh all` fetches the public-domain OSHB morphhb WLC XML into
   `local/wlc/`. `npx tsx scripts/align-wlc.ts > local/WLC-ALIGNMENT.md` builds space-separated words
   on both sides: WLC `<w>` elements are joined by maqqef, ketiv and qere become separate words, and
   pe/samekh become the words `P`/`S`. It aligns the two word lists per verse by consonant skeleton
   (Needleman-Wunsch). For the **130,610** word pairs whose skeletons match exactly (out of 136,751
   Kinnor words in 12,011 verses), it pairs letters 1:1 and tallies which WLC combining marks sit on
   the letter that carries each Kinnor code. It also compares `]x` codes with WLC `<note n=…>` and
   with `x-large`/`x-small`/`x-suspended` segments on the same word.
3. **Screenshots.** Both Genesis 1 screenshots in the sibling repo's `docs/evidence/` were checked
   for line breaks, the enlarged bet, the paseq and the petucha.
4. **Dispatch.** Trope names come from the executable's dispatch table
   (`../tropetrainer-revival/docs/TROPE-TO-VOICE.md` §2).

Counts use Task 4's scan order: `]` plus one char first, then digit runs split into 2-digit codes.

## Headline findings

- **`?` is the display line break.** All 6 row breaks in the Genesis 1 screenshot fall exactly at a
  `?`. In the Torah, `?` reproduces the standard Torah-scroll layout: 42 lines per column in 239 of 245
  columns.
- **`!` is a Torah-scroll column break.** It occurs 244 times, which is 245 columns minus 1, and always
  right after a `?`. 239 of the 244 following words begin with vav (the scribal "vavei ha-amudim"
  rule). Nothing needs to be drawn for it.
- **Code `25` is solved.** It is an invisible stress-position companion. It occurs only in Psalms
  (1,297 times), and every word that has it also has prepositive dechi `13` or postpositive tsinnor
  `02`. WLC has no mark at its position 1,279 of 1,297 times. Psalms dechi words *without* `25` are
  exactly the words whose stress already falls on the dechi letter: monosyllables, and
  first-syllable-stressed words such as `13MELEK:`.
- **The same companion pattern** holds for `24` (with `04`), `31` (with `01`), `44` (with `14`), and
  `82` outside Psalms (with `02`). WLC shows none of them. `33` (with `03`) is the one companion that
  WLC does show, encoded in OSHB as U+05A8.
- **Display override for `31`, `24`, `44` (owner request, 2026-12-05: "both like the original").** The
  rulings below stay `invisible`: they are the WLC reading, and the WLC check renders with them. The
  app's DISPLAY draws these three stress copies by default, as the original does (Gen 1:7 את־הרקיע:
  a grey segol over the last letter and a black one over the stressed ק; docs/OBSERVED.md batch 11):
  `31` as U+0592, `24` as U+05A9, `44` as U+05A0, and the positional copy (`01`, `04`, `14`) grey. The
  What you see option "Show doubled accents once" (off by default) keeps the WLC rendering. Code:
  symbols.ts DOUBLED_STRESS, render.ts RenderOptions.doubledOnce, colors.ts markColor; bead tt-woc.
  The telisha doubles are drawn the same way, as observed (b7: Gen 2:7 וַיִּיצֶר 24+04, the grey copy at the
  left end; Gen 1:30 הָאָרֶץ 14+44, the grey copy at the right start). Their pausal colours stay UNVERIFIED.
- **`52`/`53`** are the puncta extraordinaria dots U+05C4/U+05C5. `]4` is the matching WLC note
  marker.
- **`]x` codes are mostly WLC-style editorial note markers** (`]1 ]2 ]4 ]9 ]q ]a ]y ]m`). They are
  invisible in the text. `]5`, `]6`, `]7` and `]8` are the large, small and suspended letters and the
  inverted nun. `]+`/`]-` are pronunciation hints. Three codes have no meaning yet: `]3`, `]N`, `]L`.
- **`*`/`**` are ketiv/qere** (they match OSHB x-ketiv/x-qere). What the original app *displays*
  for them is still open.
- **`=`** is mostly a standalone stichographic gap word in Psalms. Inside a word it is an invisible
  delimiter. **`_`** keeps the next vowel on the previous letter: it marks Jerusalem's hiriq, which
  has no yod. **`@`** marks fixed line starts in the Torah-scroll layout around the Song of the Sea.
  **`#`** is the unpointed shin (Issachar). **`,`** is rafe (Decalogue).

## Consequences for Task 4 (tokenizer)

1. **Prepositive attachment is per maqaf sub-word, not per word.** A digit run with no consonant yet
   in the current sub-word attaches to the *next* consonant. This covers word start, right after `-`
   (11 ×224, 13 ×209, 14 ×84), after `-?` (10), after `*`/`**`, and across `=` (`11=`). With only
   word-start attachment, 11/13/14 land on the wrong letter 527 times; with sub-word attachment, 7.
2. **A bracket token must not end mark attachment.** In `X]574` (est 1:6 w1) and `H]5A` (deu 32:6
   w1), the accent or vowel after `]5` still belongs to the letter before it.
3. **`?` can occur mid-word** (1,577 `-?`, plus `?]N`/`?]L`/`?!` orders), so a word can have a line
   break inside a maqaf compound.
4. **Whole-word specials:** `P`/`S` (paragraph markers, 590/955), `=` (gap, 3,376) and `N]8`
   (inverted nun, 9) need word-level handling. Without it, `P` would become the letter pe (final ף)
   and `=` would be an empty token.
5. **`_`, `@`, `!`, `=`** need tokens or must be skipped explicitly. They must not become `unknown`.
   `=` inside a word ends a digit run (`04=05` is 04 then 05) but does not end the prepositive
   context.
6. Lowercase letters and the digits after `]` occur **only** as bracket codes.

## Consequences for Task 5 (renderer)

These Task 5 accent mappings disagree with WLC and are changed here:

| code | plan said | ruling | why |
|---|---|---|---|
| `33` | U+0599 | **U+05A8** | OSHB encodes the stress-position pashta as U+05A8 in 1,783/1,787 cases |
| `24` | U+05A9 | **invisible** (display: drawn by default, owner request) | companion of `04`, WLC none 123/128 |
| `31` | U+0592 | **invisible** (display: drawn by default, owner request) | companion of `01`, WLC none 91/93 |
| `44` | U+05A0 | **invisible** (display: drawn by default, owner request) | companion of `14`, WLC none 337/338 |
| `82` | U+0598 | **U+0598 in Psalms only, else invisible** (equivalently: invisible when the word has `02`) | Psalms 157/157 U+0598; elsewhere it is the companion of `02`, WLC none 79/81 |
| `25` | (unknown-hidden) | **invisible** (resolved) | see above |

All other mappings are confirmed at 97–100% agreement (table below). `35` stays U+05BD, but
Leningrad lacks most of these metegs (WLC has U+05BD at only 49 of 942). Task 6 strips meteg on both
sides, so this causes no diffs.

The renderer also needs:

- final forms at the end of a maqaf sub-word (unchanged)
- `]5`/`]6` to enlarge or shrink the nearest preceding consonant
- `]7` to suspend the ayin in psa 80:14 w3 (not positional)
- `N]8` to render as U+05C6
- `P`/`S` words not drawn as letters; the screenshot shows nothing after gen 1:5's last word
- `RenderedWord.lineBreakAfter` to represent breaks *inside* a maqaf compound (`-?`)

The renderer must also keep `unknown-hidden` codes (`]3`, `]N`, `]L`) invisible unless the dev toggle
is on.

## Still unknown

| item | what was tried |
|---|---|
| `]3` (250) | WLC alignment: 189/236 have no WLC note; the rest scatter over notes c/C/1/U/k/v/P. Always word-final. Probably an older WLC note number |
| `]N` (1,674) | No WLC correlate (1,654/1,657 none). 96% after zaqef/revia, never verse-final. Probably a Kinnor chant/phrasing hint |
| `]L` (274) | No WLC correlate (265/265 none). After pashta, tipcha, tevir and others. Includes Decalogue words |
| meaning of `]2`, `]9`, `]m` | They co-occur with WLC notes (1/U; q/n/y; F/a), so they are editorial, but which note numbering is not established |
| ketiv/qere display | No screenshot shows one. Kinnor ketiv words carry partial pointing (WLC ketiv is unpointed) |
| whether the original draws `35` metegs, the `=` gap, or anything for `!`/`@` | Not visible in the available screenshots |
| `]+`/`]-` exact semantics | The shewa reading (vocal/silent) is well supported; the qamats reading (`F]+` = qatan) rests on examples, not on code |

## Tables

### Characters

| symbol | count | ruling | unicode | role | strength | evidence |
|---|---|---|---|---|---|---|
| `)` | 48,559 | consonant | U+05D0 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `B` | 31,359 | consonant | U+05D1 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `G` | 4,793 | consonant | U+05D2 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `D` | 15,148 | consonant | U+05D3 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `H` | 51,514 | consonant | U+05D4 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `W` | 61,997 | consonant | U+05D5 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `Z` | 4,470 | consonant | U+05D6 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `X` | 13,835 | consonant | U+05D7 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `+` | 3,561 | consonant | U+05D8 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `Y` | 66,487 | consonant | U+05D9 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `K` | 24,435 | consonant | U+05DB |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `L` | 42,405 | consonant | U+05DC |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `M` | 49,290 | consonant | U+05DE |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `N` | 27,390 | consonant | U+05E0 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `S` | 5,080 | consonant | U+05E1 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `(` | 22,224 | consonant | U+05E2 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `P` | 10,131 | consonant | U+05E4 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `C` | 7,847 | consonant | U+05E6 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `Q` | 8,794 | consonant | U+05E7 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `R` | 34,295 | consonant | U+05E8 |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `$` | 22,829 | consonant | U+05E9 U+05C1 | shin (shin dot) | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `&` | 6,126 | consonant | U+05E9 U+05C2 | sin (sin dot) | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `#` | 20 | consonant | U+05E9 | unpointed shin/sin (no dot) | strong | MC '#' = unpointed shin; all 20 are the silent second shin of Issachar (e.g. gen 30:18 w11 `&.F#K`); aligned WLC letter carries no shin/sin dot 20/20 |
| `T` | 33,350 | consonant | U+05EA |  | strong | MC consonant; consonant skeletons match WLC in 130,610 of 132,917 aligned word pairs (scripts/align-wlc.ts) |
| `A` | 70,959 | vowel | U+05B7 | patach | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `F` | 76,650 | vowel | U+05B8 | qamats | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `E` | 40,827 | vowel | U+05B6 | segol | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `"` | 29,570 | vowel | U+05B5 | tsere | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `I` | 53,174 | vowel | U+05B4 | hiriq | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `O` | 38,669 | vowel | U+05B9 | holam | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `U` | 2,166 | vowel | U+05BB | qubuts | strong | MC vowel; the gen 1:1 words render to WLC exactly (Task 5 tests); letter-aligned WLC marks agree |
| `:` | 88,895 | vowel | U+05B0 | shewa; ':A' ':F' ':E' are the chatef vowels U+05B2 U+05B3 U+05B1 (one mark) | strong | MC; gen 1:1 w3 `):E` = chatef segol in WLC |
| `.` | 84,168 | mark | U+05BC | dagesh / mapiq / shureq dot (on W) | strong | MC dagesh; gen 1:1 w2 `B.F` = WLC bet with dagesh |
| `,` | 6 | mark | U+05BF | rafe | strong | all 6 are in the Decalogue (deu 5:13 w5, deu 5:17 w2/w5/w8, exo 20:13 w2, …) exactly where WLC's alternative-accent reading (<rdg type="x-accent">) has U+05BF; MC ',' = rafe |
| `-` | 20,932 | separator | U+05BE | maqaf | strong | MC maqaf; matches OSHB <seg type="x-maqqef"> joins (gen 1:2 `(AL-P.:N"`). Starts a new sub-word: a digit run right after '-' is prepositive (see accents.notes) |
| `/` | 81,855 | invisible |  | morpheme separator | strong | MC morpheme separator; OSHB also uses '/' inside <w> and it is not displayed; gen 1:1 w1 `]5/R` |
| `?` | 21,512 | linebreak |  | display line break (Tikkun/printed-edition line layout) | strong | all 6 row breaks in genesis-trope-colors-bright.png fall at '?' (after gen 1:1 w7, 1:2 w8, 1:3 w3, 1:4 w4, 1:5 w1, 1:5 w8); Torah has 10,272 '?' in 245 '!' columns = 42 lines per column for 239 of 245 columns (the standard Torah-scroll layout). 1,577 occur mid-word right after maqaf (`-?`), so a break can fall inside a maqaf compound |
| `!` | 244 | invisible |  | Torah-scroll column break (always immediately after '?') | strong | Torah only (244 = 245 columns - 1); 239/244 following words begin with vav (the ווי העמודים rule) and the 5 exceptions are column-initial words known from scribal tradition: gen 49:8 w1, exo 14:28 w9, exo 34:11 w1, num 24:5 w1, and lev 16:8 w3 (break inside a maqaf compound, `-?!`); the line break itself is already carried by the preceding '?' |
| `*` | 1,200 | ketiv-qere |  | '*' starts a ketiv (sub-)word, '**' starts a qere (sub-)word; each is one token | strong (meaning) / unresolved (display) | MC convention; 335 '*' + 400 '**' words; aligned '*' words ↔ OSHB x-ketiv 292, '**' ↔ OSHB x-qere 358 (e.g. 1ki 1:37 w7-w8). '*' can follow a maqaf (1ki 1:27 w10 `T-*(`). What the original app displays for ketiv vs qere is NOT established: no screenshot shows one |
| `=` | 3,556 | separator |  | standalone word '=' = stichographic gap between hemistichs; inside a word = invisible delimiter | strong (standalone) / medium (in-word) | 3,376 of 3,556 are the standalone word '=' (3,374 in Psalms, e.g. psa 1:1 w3; also '=?' at deu 32:43 w15, exo 14:31 w16 before the Song layouts). In-word (180): `11=` (psa 8:7 w5) where WLC has geresh-muqdam+revia on one letter; `04=05`/`74=05`/`63=05` before paseq (1sa 12:3 w8, deu 5:12 w6); `63=70` (eze 20:31 w7); deu 32:6 w1 `H]5A=L` (Leningrad's separated large he). No WLC glyph corresponds; it keeps adjacent digit codes apart and does not end the prepositive context |
| `_` | 91 | invisible |  | marks a vowel with no consonant of its own (Jerusalem's qere-perpetuum hiriq): the following vowel stays on the preceding letter | strong | all 91 are `_IM` in Y:RW.$FLA/F…_IM (1ki 2:11 w12 etc.); the aligned WLC lamed carries qamats/patach AND hiriq (and the accent) 91/91 aligned |
| `@` | 44 | invisible |  | Tikkun layout: fixed segment start (line-initial words before the Song of the Sea, brick segments within it) | medium | exo 14:28–15:19 only; 40/44 directly follow a '?' line break; the line-initial words (exo 14:28 w9, 14:29 w4, 14:30 w2, 14:30 w11, 14:31 w8) are the traditional fixed starts of the lines before the Song (בי"ה שמ"ו). Not displayed in WLC |
| `]` | 4,153 | bracket-prefix |  | ']' plus exactly one following char is one token; see bracket | strong | every ']' (4,153) is followed by one of 17 codes, see bracket |

### Bracket codes (`]` + one char)

| code | count | ruling | role / target | strength | evidence |
|---|---|---|---|---|---|
| `]5` | 20 | enlarged-letter | nearest preceding consonant | strong | gen 1:1 w1 `B.:]5` = large bet in genesis-trope-highlighting.png; the 4 WLC large letters align with the preceding consonant (deu 6:4 w1 ayin, deu 6:4 w6 dalet, lev 11:42 w3 vav, num 27:5 w3 final nun); others are traditional large letters (exo 34:7 w1 nun, exo 34:14 w5 resh, deu 32:6 w1 he, est 9:9 w11 vav). Marks may follow it: est 1:6 w1 `X]574` (accent 74 still belongs to X) |
| `]6` | 14 | small-letter | nearest preceding consonant | strong | isa 44:14 w9 `N]6` = WLC note 6 small final nun; others are the traditional small letters: lev 1:1 w1 alef, gen 2:4 w5 he, gen 23:2 w13 kaf, gen 27:46 w4 qof, deu 32:18 w3 yod, est 9:7 w2 tav, est 9:9 w2 shin |
| `]7` | 1 | suspended-letter | NOT positional: psa 80:14 w3 has ']7' at word end, but WLC note 7 suspends the ayin (2nd-to-last consonant) | strong (meaning) / weak (target rule, n=1) | psa 80:14 w3 ↔ WLC <seg type="x-suspended"> + note 7 |
| `]8` | 9 | inverted-nun | the whole word `N]8` is the inverted-nun sign U+05C6 | strong | 9 standalone words `N]8` (num 10:35 w1 …) = 9 OSHB <seg type="x-reversednun">; WLC note 8 'Inverted nun' |
| `]4` | 14 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (note 4: puncta extraordinaria; the dots themselves are accents 52/53) | strong | 14/14 aligned words carry WLC note 4 (gen 16:5 w18, num 3:39 w6, psa 27:13 w1) |
| `]1` | 119 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (note 1: BHS faithful to L) | strong | aligned: WLC note 1 ×78, note U ×19 (newer WLC category), other notes ×9, none ×7 (1ki 1:13 w22, 1ki 19:15 w8) |
| `]2` | 11 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (older WLC numbering; meaning of '2' not established) | medium | 11/11 aligned words carry WLC note 1 or U (exo 2:5 w15, lev 19:1 w4); always after sof pasuq `00]2` |
| `]q` | 18 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (note q: ketiv/qere relative to BHS) | strong | aligned: WLC note q ×7, none ×1 (exo 32:17 w6, deu 27:10 w7) |
| `]a` | 6 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (note a: adaptation to a qere) | strong | 5/5 aligned carry WLC note a (1ki 7:45 w7, exo 4:2 w5) |
| `]y` | 3 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (note y: yatir qere) | strong | 3/3 aligned carry WLC note y (est 4:7 w16, lam 1:11 w7, qoh 10:3 w3) |
| `]m` | 3 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (meaning of 'm' not established) | medium | isa 9:6 w3 ↔ WLC note F (medial final mem), lam 4:16 w12 ↔ note a, isa 57:9 w7 ↔ no note; all on qere-related words except isa 57:9 |
| `]9` | 5 | invisible | WLC-style editorial note marker; OSHB renders notes as footnotes, never in the text (meaning of '9' not established) | medium | all on qere words; deu 32:13 w3 ↔ WLC note y; est 4:4, eze 43:15, eze 44:3 verses carry WLC notes q/n |
| `]3` | 250 | unknown-hidden |  | display: strong (no WLC glyph); meaning: unknown | 1ki 2:32 w11, 1sa 15:6 w5, deu 8:2 w3 — tried: aligned 236 words: WLC none ×189, accent notes c/C ×26, note 1/U ×12, k/v/P ×6. Weak co-occurrence with WLC notes; looks like an editorial marker (always word-final, after sof pasuq when present: deu 2:25 w16 `00]3`) but no meaning found |
| `]N` | 1,674 | unknown-hidden |  | display: strong (no WLC glyph); meaning: unknown | gen 1:7 w12 `80YIM]N`, 1ki 1:5 w8 `81W]N` — tried: no WLC note or mark on 1,654/1,657 aligned words; never verse-final; 96% follow zaqef 80 (1,178 = 9.6% of zaqef words) or revia 81 (427 = 6.5%), rest pazer/azla/tevir. Not a Leningrad feature; probably a Kinnor chant/phrasing hint |
| `]L` | 274 | unknown-hidden |  | display: strong (no WLC glyph); meaning: unknown | 1ki 1:34 w7, 1ki 2:3 w6 `03]L` — tried: no WLC note or mark on 265/265 aligned; mid-verse only; after pashta 03 ×70, tipcha ×52, tevir ×43, telisha 44 ×23, azla ×22 …; also deu 5:17 w2/w5/w8 (Decalogue). Not a Leningrad feature |
| `]+` | 636 | invisible | pronunciation hint for the syllabifier: after ':' (335) = vocal shewa; after 'F' (293) = qamats read as qatan/short (wayyiqtol retracted-stress forms) | display: strong; meaning: medium (inferred from examples) | WLC none 619/626 aligned (rest unrelated notes); 1ki 1:2 w1 `M:]+R` (vocal shewa), 1ki 3:19 w1 `MF]+T`, 1ki 19:3 w2 `QF]+M` |
| `]-` | 1,096 | invisible | pronunciation hint for the syllabifier: after ':' (892) = silent shewa; after 'F' (136) = qamats gadol | display: strong; meaning: medium (inferred; matches tropenames3.xml spellings `P.:]-X` TIPCHA, `R:]-K` MERCHA where the shewa is silent) | WLC none 944/958 aligned; 1ki 1:18 w9 `(:]-T`, 1ki 2:6 w2 `K:]-M` |

### Digit codes

| code | count | ruling | unicode | trope (dispatch) | WLC agreement | strength | note |
|---|---|---|---|---|---|---|---|
| `00` | 12,031 | accent | U+05C3 | SOF_PASUK | no mark on the letter 11,876/11,877; WLC has <seg x-sof-pasuq> after the word | strong |  |
| `01` | 524 | accent | U+0592 | SEGOL | U+0592 503/507 (4 = Decalogue alternative accents) | strong |  |
| `02` | 749 | accent | U+05AE | ZARKA (TZINNOR in Tehillim) | U+05AE 713/728; postpositive (word-final) | strong |  |
| `03` | 9,828 | accent | U+0599 | PASHTA | U+0599 9,677/9,687; postpositive | strong |  |
| `04` | 835 | accent | U+05A9 | TELISHA_KETANA | U+05A9 798/807; postpositive | strong |  |
| `05` | 1,269 | accent | U+05C0 | PESIK | word-level: Kinnor 05 ↔ OSHB <seg x-paseq> 1,236 both, 16 Kinnor-only, 5 WLC-only | strong |  |
| `10` | 591 | accent | U+059A | YETIV | U+059A 574/577; prepositive | strong |  |
| `11` | 1,661 | accent | U+059D | MUGRASH | U+059D on the next letter 1,451/1,454 once word-start AND after-maqaf runs attach forward; prepositive | strong |  |
| `13` | 1,407 | accent | U+05AD | DECHI | U+05AD 1,318/1,323; prepositive | strong |  |
| `14` | 482 | accent | U+05A0 | TELISHA_GEDOLA | U+05A0 465/467; prepositive | strong |  |
| `24` | 128 | invisible | — | TELISHA_KETANA | no WLC accent on the letter 123/128; every word with 24 also has 04 (128/128), whose U+05A9 is word-final | strong | CHANGE vs plan Task 5 (24→U+05A9 would draw a second telisha WLC does not have) |
| `25` | 1,297 | invisible | — | none (not in the dispatch) | no WLC accent 1,279/1,297 (the 18 others are a different accent on the same letter); Psalms only; every 25 word also has prepositive dechi 13 (1,248) or postpositive tsinnor 02 (49); Psalms dechi words WITHOUT 25 are monosyllables (99) or first-syllable-stressed (69, e.g. `13LAY:LFH`, `13MELEK:`), i.e. exactly the words where the stress already falls on the dechi's letter | strong | stress-position companion: marks the stressed syllable for an accent whose glyph sits elsewhere (pre/postpositive); WLC shows no glyph at this position (companion of 13 or 02 in Psalms) |
| `31` | 95 | invisible | — | SEGOL | no WLC accent 91/93; every word with 31 also has 01 (95/95) | strong | CHANGE vs plan Task 5 (31→U+0592) |
| `33` | 1,804 | accent | U+05A8 | DOUBLE_PASHTA (stress-position pashta; word also has 03) | U+05A8 1,783/1,787 (OSHB encodes the first of a doubled pashta as U+05A8, same glyph as pashta); 33 occurs only in words that also have 03 (1,804/1,804) | strong | CHANGE vs plan Task 5 (which maps 33→U+0599): U+05A8 matches WLC |
| `35` | 973 | accent | U+05BD | METEG | U+05BD only 49/942: Kinnor adds a pronunciation meteg Leningrad lacks (mostly qamats gadol before shewa: 1ki 1:2 w14 `$F35K:`) | medium | dispatch calls it METEG and MC 35 = meteg, so it renders as meteg; Task 6 strips U+05BD on both sides so the extra metegs do not cause diffs. Whether the original app draws it is not established |
| `44` | 345 | invisible | — | TELISHA_GEDOLA | no WLC accent 337/338; every word with 44 also has prepositive 14 (345/345) | strong | CHANGE vs plan Task 5 (44→U+05A0) |
| `52` | 46 | mark | U+05C4 | none (puncta extraordinaria, upper dot) | U+05C4 31/34 single; WLC note 4 on every such word | strong | not in the dispatch; can sit inside longer runs: `7052`, `3352`, `815253` |
| `53` | 4 | mark | U+05C5 | none (puncta extraordinaria, lower dot) | U+05C4+U+05C5 on the same letter (psa 27:13 w1 `5253`) | strong |  |
| `60` | 353 | accent | U+05AB | OLEH | U+05AB 330/337 | strong |  |
| `61` | 1,870 | accent | U+059C | AZLA / GERESH (context) | U+059C 1,815/1,827 | strong |  |
| `62` | 833 | accent | U+059E | GERSHAYIM | U+059E 819/821 | strong |  |
| `63` | 3,706 | accent | U+05A8 | KADMA | U+05A8 3,540/3,627; 74 none are edition differences (qadma before zaqef absent in L, e.g. 2ki 4:12 w7) | strong |  |
| `64` | 150 | accent | U+05AC | ILLUY | U+05AC 150/150 | strong |  |
| `65` | 35 | accent | U+0593 | SHALSHELET | U+0593 31/31 | strong |  |
| `70` | 6,293 | accent | U+05A4 | MAPACH | U+05A4 6,184/6,196 | strong |  |
| `71` | 17,536 | accent | U+05A5 | MERCHA | U+05A5 17,229/17,315 | strong |  |
| `72` | 9 | accent | U+05A6 | MERCHA_CHEFULAH | U+05A6 6/6 | strong |  |
| `73` | 18,928 | accent | U+0596 | TIPCHA | U+0596 18,649/18,686 | strong |  |
| `74` | 20,145 | accent | U+05A3 | MUNACH | U+05A3 19,815/19,859 | strong |  |
| `75` | 20,649 | accent | U+05BD | SILLUQ (and METEG) | U+05BD 19,675/20,239; 547 none are meteg placement/edition differences | strong |  |
| `80` | 12,294 | accent | U+0594 | ZAKEF_KATON | U+0594 12,091/12,105 | strong |  |
| `81` | 6,554 | accent | U+0597 | REVIA | U+0597 6,262/6,375 (+48 with mugrash on the same letter) | strong |  |
| `82` | 238 | accent | U+0598 (Psalms only; invisible elsewhere) | TZINNORIT in Tehillim; ZARKA stress companion elsewhere | Psalms (157, never with 02): U+0598 157/157. Outside Psalms (81, always with 02): no WLC accent 79/81; the word's U+05AE is word-final (1ki 1:24 w1 `82)MER02`) | strong | CHANGE vs plan Task 5 (82→U+0598 unconditionally). Equivalent rule: invisible when the same word has 02 |
| `83` | 374 | accent | U+05A1 | PAZER | U+05A1 358/363 | strong |  |
| `84` | 4 | accent | U+059F | KARNEI_FARAH | U+059F 2/2 | strong |  |
| `85` | 837 | accent | U+0595 | ZAKEF_GADOL | U+0595 825/826 | strong |  |
| `91` | 4,024 | accent | U+059B | TEVIR | U+059B 3,952/3,957 | strong |  |
| `92` | 11,208 | accent | U+0591 | ETNACHTA | U+0591 11,081/11,089 | strong |  |
| `93` | 208 | accent | U+05AA | YERACH_BEN-YOMO | U+05AA 206/206 | strong |  |
| `94` | 1,630 | accent | U+05A7 | DARGA | U+05A7 1,595/1,599 | strong |  |
| `95` | 603 | accent | U+05BD | METEG | U+05BD 581/584 | strong |  |

### Whole words

| word | count | ruling | strength | evidence |
|---|---|---|---|---|
| `P` | 590 | paragraph-marker | strong | aligned to OSHB <seg type="x-pe"> 432/435. gen 1:5 w12 `P?`: nothing is drawn after 'אחד׃' on that row in genesis-trope-colors-bright.png, so it is not displayed as a letter |
| `S` | 955 | paragraph-marker | strong | aligned to OSHB <seg type="x-samekh"> 787/797 |
| `=` | 3,376 | separator | strong | see chars '=' |
| `N]8` | 9 | inverted-nun | strong | see bracket '8' |
