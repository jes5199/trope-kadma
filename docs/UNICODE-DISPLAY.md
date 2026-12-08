# Hebrew display: Unicode text that matches the original's look

**Direction** (owner request, via maintainer msg 50491): the display stays real Unicode Hebrew (letters, niqqud and
te'amim), so it is selectable, searchable and screen-readable. We do not port the original's custom-encoded font.
Where the original's glyphs differ from standard Unicode plus a web font, match them with font choice and features,
mark positioning and CSS, and only after that with anything non-text.

## Where we stand
- `src/core/notation/render.ts` already turns the data (Michigan-Claremont-style transliteration with `]n` markers)
  into Unicode: U+05D0–05EA letters, U+05B0–05C7 points, and U+0591–05AF accents, with paseq U+05C0, sof pasuq U+05C3
  and inverted nun U+05C6.
- The text is set in **Ezra SIL** (`public/fonts/SILEOT.ttf`, SIL OFL with MIT/X11 layout code; licence in
  `public/fonts/LICENSES/EzraSIL-OFL.txt`), served locally (decision J1 below). Noto Serif Hebrew is no longer shipped.
- Special letters are already marked from the data and drawn with CSS on real characters:

  | Marker | Meaning | Count in the data | Examples |
  |---|---|---|---|
  | `]5` | enlarged letter | 20 | Gen 1:1 ב, Deut 6:4 ע/ד |
  | `]6` | small letter | 14 | Gen 2:4 ה |
  | `]7` | suspended letter | 1 | Ps 80:14 ע |
  | `]8` | inverted nun | 9 | Num 10:35–36, Ps 107 |

## Glyph behaviours seen in the reference's screenshots

Sources: `m3-click-hebrew-word-vayomer-1_3.png`, `m3b-telisha-gen1_12.png`, `m16-c-simchat-torah-open.png`,
`m5-6-eichah-end-text.png`.

| # | The original | Plain Unicode + Noto gives | Plan |
|---|---|---|---|
| G1 | **Letterforms:** a heavy, square "David/Times"-like face with large points. Accents are drawn small and placed clear of the vowels. | A lighter serif, with marks positioned by the font's GPOS. | Choose the face with a side-by-side pixel comparison. Candidates: **Taamey David CLM / Taamey Frank CLM** (Culmus, built for te'amim), **Ezra SIL** (OFL, biblical text), **SBL Hebrew**, and Noto as it is now. Tune size, weight and line-height to the original. Licence is decision J1. |
| G2 | **Doubled pashta:** the copy on the stressed letter is black, and the positional copy on the last letter is **grey** (e.g. תֹהוּ, Gen 1:2; also Deut 33:2). | Both copies the same colour. | **Done (M6), by ink layers.** A `<span>` around one mark does NOT work: Chromium draws the mark in its base letter's colour, WebKit also moves the mark (Firefox alone honours it). So colour goes per letter cluster (letter + its marks), never per mark. The top layer (`.tx`) is the **complete word, unchanged**, in flow, selectable and read by screen readers, drawn `color: transparent`; all ink is in `aria-hidden`, unselectable layers stacked in the same box, **each the complete word set in an ink font** (tt-1wg, "Ink fonts" below): `letters` (TT Ink Letters: no accents, no meteg) in black, `marks` (TT Ink Marks: accents and meteg only) coloured per cluster, and `meteg` where a meteg is coloured apart from its cluster's accent. Copy gives every accent once, with colours on or off. Same mechanism for the M6 pausal colours. Results below. |
| G3 | **Ketiv/qere:** the read form (qere) in **green**, the written form (ketiv) **smaller and red**, set beside it on the line (on its right, i.e. before it), not raised. | We showed both in green, the ketiv raised and at a quarter size (0.5em on the wrapper and again on each letter). | **Done (M6):** ketiv `.kt` red 238,11,22 at 0.6em (once), on the baseline, before the qere; qere green 0,118,0. |
| G4 | **Enlarged first letter** בְּ in Gen 1:1, with its points scaled with it. | Already done with `.big`. | Check the size against the shot. |
| G5 | **Paseq/legarmeh** as a tall bar with space either side; **maqaf** as a raised short bar. | U+05C0 and U+05BE in the font's design. | Compare against the shot; adjust with letter-spacing or margin only. |
| G6 | **Selected word:** a grey box over the whole word. **Phrase underline:** under the trope phrase during play (Gen 1:5 shot). | Not glyph work. | DOM boxes around whole words (done) and the phrase (M6). |
| G7 | Lines cut off at the bottom of the pane are drawn **without niqqud** (Gen 1:3 in the telisha shot, and the last line in the click shot). | Not applicable. | Looks like a redraw artefact of the original, so **we won't copy it**. I'll ask the reference to confirm. |

**STaM (M6 part 2):** seen in `shots/m6/m6-gen-d1/d2/d3` and the user's guide; done, see "STaM" below.

### G2/G3 results (scripts/m6-colors-e2e.ts, 2026-12-04, font Ezra SIL)
| Check | Chromium 153 (headless shell 1243) | Firefox 159 (1572) |
|---|---|---|
| Ink layers shaped from the full word registered with the top layer (per-cluster spans, x and width), 791 layer/word pairs in B'reisheet Rishon with pausal colours | worst 0px | worst 0px |
| The `letters` layer (word without its coloured marks), 392 words; replaced by the ink fonts (tt-1wg, below) | worst 3.0px, 10 words off | worst 2.93px, same 10 words |
| Copy of Gen 1:1–2:3 (select the pane): accents U+0591–05AF, colours off / pausal / both | 364 / 364 / 364 | 364 / 364 / 364 |
| Underline per cell and gap (Gen 1:5 w8–11, 2 gaps); Masei Sheini Num 33:11–49, Binder, Preserve off/on: no word outside the 1280px column | pass (widest 171 / 310px) | pass (widest 172 / 310px) |
| The mark colours are drawn (pixels of the colour inside the word; counts from the two-layer run, this run checks > 0 only) | red 41, orange 12, green 20, grey 40 | red 40, orange 9, green 24, grey 42 |
| Top layer is the complete word and transparent; every ink layer `aria-hidden` | pass | pass |
| Ketiv 0.6 of the text (wrapper and letters), red, baseline, right of the green qere (Deut 33:2) | pass | pass |

Three traps found on the way. (1) The absolutely positioned layer needs `line-height: normal`, else its first line
gets the text's half-leading and sits 11px low. (2) Per-code-unit Range rects can't be compared across layers in
Firefox, which gives a cluster's box to the cluster's last code unit, so the gate compares the layers' per-cluster spans.
(3) **Ezra SIL spaces a letter for some marks below it** (its `ccmp`; mostly merkha U+05A5 and tipcha U+0596, also
etnachta, darga, mahpach), so a string that leaves a coloured mark out can be up to 3px narrower (26 of 392 layered
words in Gen 1:1–2:3, 1 of 321 in Esther 1, none in Psalm 150; Chromium and Firefox, both HarfBuzz, agree). Turning
`ccmp` off is not an option: it changes the glyphs themselves (16 of 20 sampled clusters), not only the spacing, and
lets those marks collide with the vowels (וַיַּ֧רְא). **`ccmp` stays on everywhere.** In the ink-layer design every layer
except `letters` is the full word, so it shapes exactly as the top layer (gate: within 0.05px). Only the `letters`
layer is shaped without the coloured marks, and only its few drawn clusters can sit off: measured, 10 of 392 words in Gen 1:1–2:3 (7 by 1px, 3 by 3px), 1 of 321 in Esther 1 (3px), none in Psalm 150; worst 3.0px in Chromium, 2.93px in Firefox, the same 10 words. The gate allows 3px for that layer only (`M6_LETTERS_TOL`).
Each gate was seen red: `--break=register` (the plain layer shifted 1.5px by a transform), `--break=copy` (top layer
removed, accents missing from the copy), `--break=underline` (gap underline removed), and `--break=ketiv` (the old
compounded size).

### Ink fonts (tt-1wg, 2026-12-05): every layer is the whole word
The `letters` layer above was worse than its rects showed. Ezra SIL sets a vowel and an accent below **side by side**
(GPOS), so the word without its accent has its vowel elsewhere: Gen 1:1 בְּרֵאשִׁ֖ית's hiriq sits 250 units (3.7px at 30px)
off without the tipcha. The coloured layer then showed a coloured copy of the vowel beside the black one. Over the
Torah, Esther and Psalms with pausal colours (HarfBuzz on SILEOT.ttf, the shaper Chromium, Firefox and Linux WebKit
use): 43,788 of 92,337 coloured clusters had some glyph off, worst 0.24em. No positioning of the clusters fixes that.

So the layers no longer leave text out; they leave **ink** out. `scripts/build-ink-fonts.py` makes three copies of
Ezra SIL with glyph outlines removed and every table that shapes or measures text kept byte for byte (cmap, GDEF,
GSUB, GPOS, hmtx, hhea, OS/2, maxp, hdmx, LTSH, VDMX, the hinting programs; `tests/unit/ink-fonts.test.ts`):
`TTInkLetters.ttf` (all but the accents U+0591–05AF and meteg), `TTInkMarks.ttf` (only those), `TTInkMeteg.ttf`
(only meteg). Renamed as the OFL requires (no "SIL", "Ezra"); licence and copyright kept. Each layer (`ui/paint.ts`
`inkLayers`) is the complete word: `letters` in black, `marks` coloured per cluster, `meteg` (only where a meteg's
colour differs from its accent's: 131 clusters in the Torah, Esther and Psalms) on top. Every glyph is where the
selectable word has it, at any size. A hataf+meteg ligature is drawn with the letters (its meteg is never coloured
apart in the corpus). The fonts are preloaded (a face loaded after the first fit would refit the reading).

One engine trap: **Chromium on Linux rounds a glyph's advance through its TrueType hinting**, and an emptied glyph has
none, so `TT Ink Marks` set an alef 1px narrower at 57px (rects 1–2px off on 66 words). `.w.layered` is set
`text-rendering: geometricPrecision` (unhinted, Ezra's own linear advances in every layer): 0.00px.

| m6-colors-e2e C, Rishon, pausal colours, text 57px (1600px window) | Before (7117fc9) | After |
|---|---|---|
| Cluster rects of every layer vs the word (gate 0.05px), Chromium | worst 6px, 10 words | worst 0px (784 layers, 392 words) |
| Ink: layers forced black vs the word in black, px differing with no match within 1px, Chromium (gate ≤ 4 per word) | worst 55 px, 60+ words (the list is cut at 600 characters) | worst 0 (432 word views) |
| The same, WebKit 27.2 (Linux WPE, not Safari) | not run | rects worst 0.016px; ink worst 12 px on 4 darga words (gate ≤ 16) |

The rest of m6-colors-e2e passes in Chromium. In WebKit it all passes except Masei Sheini with Preserve off, where one
word (57.17) is past the column edge; the old code fails the same way in WebKit, so that is not from this change.
continuous-e2e --stage3 (Tehillim Book 5, Chromium), with the suite gate also running on the box (load average 11):
it fits once on first load, and the resize medians are 745 and 629 ms against 848 ms for the old code in the same
minutes. Under that load both miss the 350 ms bar, and the change does not slow it.

WebKit places an absolutely positioned layer on 1/64px layout units and the inline glyphs on floats, so a lone mark can
rasterise at another subpixel phase (an antialiased edge; 0 on a re-take at another scroll position). The new gates
were seen red on the old code (above) and `--break=ink` / `--break=register` shift a layer. Firefox was not re-run.
The tutor's own copy of the layering (`ui/tutor/sanitize.ts`, the tgbt boxes) still uses the old `letters` layer.

## STaM (M6 part 2, done)
- **Text:** `src/ui/stam.ts` strips the rendered Unicode to its letters (U+05D0–05EA); a maqaf becomes a space; sof
  pasuq, paseq, inverted nun and verse numbers are dropped, as the original's STaM column shows (m6-gen-d1). A scroll has
  the written form, so the ketiv's letters stand for a ketiv/qere (Deut 33:2 אשדת; UNVERIFIED). The enlarged, small and
  suspended letters keep their CSS. It is real text: a copy of the STaM column is exactly the STaM form of the pointed
  column's copy (E2E gate, Gen 1:1–2:3), letters and spaces only.
- **Face:** **Stam Ashkenaz CLM** 0.110 (Culmus 0.140; `public/fonts/StamAshkenazCLM.ttf`, unmodified, with tagin in
  the glyphs; covers U+05D0–05EA, U+0591–05C7 and digits). **GPL 2 + font exception** (Yoram Gnat), licence in
  `public/fonts/LICENSES/StamAshkenazCLM-LICENSE.txt`. It was not among the font-test candidates (no Stam face was in
  `public/fonts/candidates/`); the same licence notes as the Taamey faces apply: embedding in a page is covered by the
  exception, but serving the file distributes it under GPL 2, so a public build must ship the licence and offer the
  source (the Culmus source release). Content policy: private repo only for now; a public build needs jes's ruling, as J1 (bead tt-1dd).
  Stam Sefarad CLM (same package and licence) is the alternative.
- The face draws its letters about 0.65 of Ezra SIL's height at the same size, so the STaM words are set at 1.5em.
- In the pointed column of the Tikkun, the ink layers and copy are unchanged: its copy equals the default view's (E2E).

## Decisions (owner request, 2026-12-04, via maintainer msg 50548)
- **GPL fonts OK (owner request, maintainer msg 50608):** "I'm fine with including GPL compliant stuff in tt js". Stam Ashkenaz
  CLM (GPL 2 + font exception) ships, unmodified, with its licence and the GPL text in `public/fonts/LICENSES/`
  (README there lists every font). A modified copy would have to stay GPL.
- **J1, font: Ezra SIL** (SILEOT.ttf, OFL) is the app's Hebrew display font, replacing Noto Serif Hebrew. In place
  on m6-colors: `@font-face 'Ezra SIL'` in `src/ui/styles.css`, the font and its licence in `public/fonts/`.
  With Ezra the line-height is 1.7 (Ezra's content area is 1.53em), so the word box fills 0.90 of the line pitch as in
  the original (m523-gen-highlight-ten-palette-a: a 113px box in a 125px pitch). The ink-layer mark colouring keeps
  `ccmp` on everywhere (results above, re-run with Ezra).
- **J2, exactness:** "close, same character" is acceptable; pixel parity is not a goal.
- **J3, artefacts:** skip behaviours that look like the original's rendering artefacts (e.g. G7), and note each skip
  in docs/OBSERVED.md.

## Font test (M6 pre-work)

Jes: Unicode te'amim rendering "turns out to be a zone of some stress in other software". So before M6 picks a
face, here is evidence of which face × browser combinations place the marks correctly. **The app's own font is
unchanged by this work.**

**The page:** `fonts.html` (a private dev page, built as a rollup input like `dectalk.html`; source in
`src/fonttest/`). It has one row per hard case and one column per candidate face, with each case's label, its
expectation and its codepoint sequence. Kinnor cases and whole verses go through **our renderer**
(`renderVerse` + `layoutLines` + ReadingView's `Seg`, with the app's `.hebrew/.w/.ketiv/.qere/.big/.small/.susp`
CSS), so the page tests what the app shows. Crops of the original's screenshots sit above the corpus rows
(`public/fonttest/orig-*.png`). Every face is served locally from `public/fonts/` under a private alias
("FT …"), so a copy installed on the machine (this box has Noto Serif/Rashi Hebrew installed) can't stand in.
URL params: `?fonts=noto,ezra&cases=2b,3g&px=48&w=440`.

**Cases** (ids as on the page):
- **0, controls:** c-fallback (a Thai letter), c-plain / c-same / c-detached / c-grey (span probes).
- **1, stacked marks:** 1a vowel+meteg+accent below; 1b holam+accent above; 1c shin/sin dot+holam+accent;
  1d dagesh+vowel+two accents.
- **2, pre/postpositive:** 2a qadma vs pashta; 2b yetiv; 2c telisha gedolah/qetanah; 2d segolta; 2e zarqa.
- **3:** 3a the doubled pashta (Gen 1:2 תֹהוּ); 3b meteg; 3c maqaf runs; 3d/3e ketiv/qere (Deut 33:2,
  Lam 5:21); 3f/3g **the M6 colouring mechanism**, one mark in its own grey `<span>`.
- **4, corpus verses:** Gen 1:1–5, Deut 33:1, Lam 5:22, Ps 150:1–6, and Ps 1:1 (oleh veyored; Ps 150 has none).
- **5, rare marks:** iluy, qarney parah, pazer, geresh muqdam, puncta above and below, inverted nun, and the
  enlarged, small and suspended letters.

**How it was run.** `scripts/fonttest-shots.ts <engine>` (Playwright 1.65, one engine at a time, Hebrew at
**48px** for legible marks plus a `full-30px.png` at the app's size). Then `python3 -I scripts/fonttest-diff.py`.
- **Chromium** 153.0.8010.12 (headless shell).
- **Firefox** 159.0.
- **WebKit** 27.2. This is Playwright's WebKit build for **Linux (WPE)**: it shapes with **HarfBuzz** and
  rasterises with FreeType. **It is not Safari/iOS** (CoreText), and there is no Safari route on this box, so
  none is claimed. The box lacks WebKit's system libraries and has no sudo, so they were `apt-get download`ed and
  `dpkg -x`ed into a scratch root. A patched copy of the launcher wrapper appends them to `LD_LIBRARY_PATH`. See the
  comment in the script.

All three engines on Linux shape with HarfBuzz. So the *font* decides mark placement, and the engines differ
mainly in what they do with styled spans inside a word (see "The M6 colouring mechanism" below).

**Evidence:** `docs/evidence/fonttest/<engine>/` holds `full.png` (48px), `full-30px.png`, one `<case>.png` row
crop per case, and `checks.json` (the programmatic checks and cell rectangles). Across engines there is
`docs/evidence/fonttest/diff.json`.

### Programmatic checks (and their controls)
- **Fallback / tofu:** each glyph cluster is measured on a canvas twice: as `"face", Adobe NotDef`
  (every codepoint a .notdef box) and as `"face", <another Hebrew face>`. If the metrics differ, some character
  fell through the face. **Control c-fallback** (a Thai letter) is flagged in every face column in all three
  engines, and nothing else in that row is flagged. **Result:** no Hebrew cluster falls back in any face, case or
  engine. All nine faces also cover U+0591–05C7 in their cmaps (fc-query). The system column is n/a here,
  because canvas resolves generic `serif` without `lang="he"` (Firefox picked a non-Hebrew face).
- **Dotted circle / spacing mark:** a cluster wider than its base letter by more than 0.15em. **Result:** 0 flags.
  This check is weak by nature: HarfBuzz's Hebrew shaper did not draw a dotted circle even for c-detached's lone
  mark, so a broken cluster shows as a misplaced mark, not a circle. The span probes below are what catch that.
- **Span probes (pixel diff):** 3g (a mid-word munach in a grey span) is compared with c-plain (the same string,
  one text node), and 3f (G2's pashta copy in a grey span) with 3a. The diff is gated per face by **c-same**
  (c-plain again; MUST match, and did: 0px everywhere) and **c-detached** (the munach span made `inline-block`,
  forcing a separate shaping run; MUST differ, and did in every face but one). **Frank Ruehl CLM is "blind":** its
  munach lands in the same wrong place whether shaped or not, which is itself the finding below.
- **Was the span's colour applied?** The diff counts grey-ink pixels in 3g/3f. It is gated by c-detached (a lone
  grey mark, always coloured) and c-same (MUST be 0, and was). The first version of this count fired on c-same
  (antialiasing) and the gate caught it, so it was replaced.

### Matrix (human read of the screenshots: the primary evidence)
Placement was read case by case, in Chromium, at 48px, zooming where needed. Firefox and WebKit were compared
against Chromium with the pixel triage in `diff.json`. Outside the span probes and line-wrap differences, the
short cases agree across engines (at most ~17% of the ink moved by more than 1px, mostly antialiasing). I checked
the worst of these by eye: WebKit 3b Taamey David and Keter place marks the same as Chromium. Verse rows were read
in Chromium for 3d (Deut 33:2) and Gen 1:2, and the rest only at a glance. **Pass** = every case right. **Minor** =
touching or crowded marks that stay legible. **Fail** = a mark in the wrong place, overlapping, or a wrong glyph.

| Face | Chromium | Firefox | WebKit (Linux, not Safari) |
|---|---|---|---|
| Noto Serif Hebrew (app now) | **fail** 2b, 5e; minor 1a | same | same |
| Noto Rashi Hebrew | **fail** (Rashi semi-cursive letterforms, wrong genre for Bible text); 2b as Noto | same | same |
| Ezra SIL | **pass** | pass | pass |
| Ezra SIL SR | **pass** | pass | pass |
| Taamey Frank CLM | **minor** 2b | same | same |
| Taamey David CLM | **minor** 2b | same | same |
| Frank Ruehl CLM | **fail** accents not anchored: c-plain, 1a, 2b, 5e | same | same |
| Cardo | **fail** 1d, 5g, Gen 1:2 (etnahta); minor 1a, 2b | same | same |
| Keter YG | **minor** 2b | same | same |
| System fallback | **fail** 3b (FreeSerif) | a different face, 3b fine | not read in detail |

"Same" means the pixel triage found no placement change from Chromium in that face, and the spot checks agreed.
The span probes 3f/3g are engine behaviour, not a property of the face, so they are tabled separately below.

What the failures are:
- **2b yetiv (U+059A, prepositive):** **Noto** (and Noto Rashi) draws it to the **left** of the segol, under the
  gap to the next letter. It belongs at the right edge of the first letter. **Frank Ruehl** draws it between
  the letters. **Taamey Frank/David, Keter** and **Cardo** put it on the right but touching or overlapping the
  segol dots (minor). **Ezra** puts it clean, at the right.
- **5e (Deut 29:28 לָ֤ׄנׄוּׄ, Ps 27:13 with puncta below):** **Noto** merges qamats and mahpakh into one blob, and
  its punctum below collides with the tsere. Ezra and the Culmus Taamey faces set the lower puncta as a separate
  row.
- **Cardo's etnahta (U+0591)** is a large wedge that drops below the line into the next one, wherever etnahta
  occurs (1d, 5g, תְּהֹ֑ום in Gen 1:2, and so on).
- **Frank Ruehl CLM has no mark-to-base positioning for the accents.** The munach in אֲשֶׁ֣ר lands under the gap
  after ש whether shaped or not, which is why the span probe is blind there. Its vowels are positioned.
- **System (Chromium → FreeSerif on this box):** sof pasuq runs into the ר of אֽוֹר (3b), and the meteg and vowel
  pile up under יָֽלְדָה. The system column depends on the machine: Firefox resolved `serif` to a different face.
- **1a:** Noto's meteg touches the tipcha; Cardo's tipcha overlaps the meteg.
- **Passed in every face:** 2a qadma vs pashta (qadma mid-word, pashta at the top-left of the last letter); 2c
  telisha gedolah top-right and qetanah top-left; 2d segolta; 2e zarqa; 3a the doubled pashta (one copy on ת, one
  at the top-left of the last ו); 3c maqaf; 5a, 5c, 5d, 5f; 5g's enlarged ב with its points scaled (one cluster,
  unbroken); dotted circles (none anywhere).

### The M6 colouring mechanism (G2's grey pashta copy, trope colours on one mark)
A `<span style="color">` around **one combining mark** (cases 3f, 3g):

| | Position kept? | Colour applied to the mark? |
|---|---|---|
| Chromium 153 | yes, in every face (0px moved) | **no:** the mark is drawn in its base's colour (0 grey px) |
| Firefox 159 | yes, in every face | **yes:** grey, in the right place |
| WebKit 27.2 (Linux) | **no** with Noto (3g 8px, 3f 27px) and Ezra/Ezra SR (3f 8–9px); yes otherwise | **no** (0 grey px) |

So **colouring a single mark with a span is not a cross-engine mechanism** (recorded for G2 and for M6 trope
colours). The mitigation to build and gate in M6 is two layers with no span inside a word. The bottom layer is the
full text including the mark, all grey (or the trope colour). The top layer is the same text in black with that one
mark removed. Removing a postpositive mark from the last letter does not move the glyphs around it, so the black
letters cover the grey ones exactly and only the mark shows grey. Mark the duplicate layer `aria-hidden` and
`user-select: none`, so selection and copy see one text. This is untested: gate it on 3f/3g with this page's diff
before relying on it.

### Found along the way (our display, not the fonts)
- **The ketiv is drawn at a quarter size.** `<sup class="ketiv">` holds `Seg`s whose class also includes `ketiv`,
  so `font-size: 0.5em` applies twice (3d, 3e). This is a G3 fix for M6. The original draws it red and on the line.
- **Batch 11 (reference msg 50494)** confirms G2 (black copy on the stress, grey copy on the last letter). It also
  shows the original explaining a doubled telisha qetanah (positional mark + stress mark). That makes a second
  "colour one mark" case for the same mechanism.

### Licences

| Face | Licence | Source (downloaded from) | Web embedding |
|---|---|---|---|
| Noto Serif Hebrew, Noto Rashi Hebrew | SIL OFL 1.1 | github.com/notofonts/hebrew releases | yes |
| Ezra SIL, Ezra SIL SR 2.51 | SIL OFL 1.1 (RFN "SIL", "Ezra"); Hebrew layout logic MIT/X11 (Hancock & Hudson) | software.sil.org/ezra | yes (serve unmodified, or rename if subset/modified) |
| Taamey Frank CLM, Taamey David CLM, Keter YG | GPL 2 + font exception (Yoram Gnat); Keter's layout logic MIT (Hancock & Hudson) | culmus.sourceforge.io/taamim | yes. The exception covers documents that embed the font. Serving the font *file* distributes it under GPL 2: ship the licence, and the SFD sources from the same zip, alongside it |
| Frank Ruehl CLM | GPL 2 + font exception (Culmus 0.140) | sourceforge.net/projects/culmus 0.140 | as above |
| Cardo 1.04 | SIL OFL 1.1 | scholarsfonts.net | yes |
| SBL Hebrew | SBL/Tiro EULA (not OFL/GPL) | **not downloaded:** sbl-site.org returns 403 to automated clients | **left out.** The EULA as mirrored at bible-researcher.com/sbl-readme.html (NOT verified against sbl-site.org): free for non-commercial use; may be embedded in non-commercial electronic documents including web pages, but only within the font's "Editable Embedding" bit; no modification; commercial licences from SBL or Tiro. Serving the file by `@font-face` is not clearly covered, so it is out until someone reads the official EULA |
| Adobe NotDef (test probe only, `public/fonttest/`) | SIL OFL 1.1 | github.com/adobe-fonts/adobe-notdef | n/a (not a display face) |

The licence texts are in `public/fonts/candidates/licences/` and `public/fonttest/AND-LICENSE.md`. Keter YG
was easily available from the Culmus site, so it is included.

### Recommendation (shortlist)
1. **Ezra SIL**: the only face that **passed every case** in all three engines, including the prepositive yetiv
   that Noto misplaces, the puncta and the rare Psalms marks. **OFL**, so J1 is moot. It is heavy, with large
   points, like the original (G1). Its letterforms are BHS-style rather than the original's David style, and it
   sets larger than Noto at the same px (tune size and line-height).
2. **Taamey David CLM** (or **Taamey Frank CLM**, its Frank-Rühl sibling): the closest to the original's
   "David/Times" look, with small accents set clear of the vowels. The only issue found is a yetiv that touches
   the segol (minor). **GPL 2 + font exception**, so it needs J1 before any public build.

**Drop:** Noto Serif Hebrew (yetiv misplaced; puncta and mahpakh collisions), Cardo (broken etnahta), Frank Ruehl
CLM (no accent anchoring), Noto Rashi Hebrew (wrong script genre). Keter YG is sound but Aleppo-codex styled:
keep it only as a later style option.

**Known-bad combinations, and mitigations:**
- **Noto + yetiv/puncta (any engine):** no CSS fix moves a GPOS anchor, so the fix is the face. If Noto is kept
  anywhere, list it after the chosen face.
- **Single-mark colour spans:** Chromium (colour lost), WebKit (colour lost; position moves with Noto/Ezra).
  Use the two-layer method above.
- **Fallback order:** `--hebrew: 'Ezra SIL', 'Taamey David CLM', 'Noto Serif Hebrew', serif`, with
  `font-display: block` (as now). Every candidate covers U+0591–05C7, so per-character fallback (which would
  split a base from its marks across faces) does not happen once the first face loads. The risk is the face not
  loading at all, hence `block` and serving it locally.
- **Leave OpenType features alone:** `mark`/`mkmk` positioning is what places everything here, so never set
  `font-feature-settings` to turn features off on Hebrew text. This page used default features throughout, and
  no feature tweak was tested.
- **Cardo, Frank Ruehl:** not usable for cantillated text.

### Still unverified
- **Safari / iOS (CoreText shaping):** nothing here speaks for them. The span behaviour and the GPOS handling
  of these faces under CoreText are unknown. This needs a real Mac or iPhone.
- **Windows Chrome / Edge** (DirectWrite rasterising; Chrome shapes with HarfBuzz there too, so placement
  should match, but this is unchecked) and **Android**.
- Verse rows 4-* were read in full only for Gen 1:2 and Deut 33:2 (3d). The others were triaged by diff and a
  glance; the Ps 1:1 oleh veyored was read at zoom for Frank Ruehl only.
- The two-layer colouring method (above) is a design, not yet tested.
- Size: read at 48px. The app's 30px is in `full-30px.png`, but hinting effects at 30px were not read separately.

## 2026-12-05, tt-u0s: the tutor boxes use the ink fonts
`ui/tutor/sanitize.ts` builds the coloured TGBTfT words of 16 lesson pages (45 layered words) the way the reader does
(`ui/paint.ts` inkLayers). Every layer is the whole word: `tt-ink-letters` (TT Ink Letters: letters, vowels and dots,
each cluster in its letter's colour) and `tt-ink-marks` (TT Ink Marks: each cluster in its accent's colour), plus
`tt-ink-meteg` when a meteg's colour differs from its accent's (none in the 16 pages). These replace the old layers:
one per colour, a letters-minus-marks layer and a plain one. In the 16 pages a vowel or dagesh from another run always
has its letter's colour, and no cluster has two accent colours (checked when this was written). `.tt-layered` is set
`text-rendering: geometricPrecision`, as `.w.layered` is.

Unit gate (tests/unit/tgbt.test.ts): each ink layer is the word, cluster for cluster, in the two fonts; it fails on the
old code with 128 mismatches. Browser gate `scripts/tutor-ink-e2e.ts` (Chromium headless shell 1243, port 5186, the 45
words at 3x their page size):

| | Before (origin/main sanitize.ts + tutor.css) | After |
|---|---|---|
| R: layer cluster rects vs the word's (gate 0.05px) | worst 0px (146 layers) | worst 0px (90 layers) |
| I: ink, layers forced black, vs the word in black (gate ≤ 4 px per word) | 15 of 45 words off, worst 75 px (6B בְּכׇל־בָּשָׂ֑ר; also לְמִינָ֑הּ 67, וַאֲבָֽרְכֶ֑ךָּ 57, 0a מוֹרֶ֑ה 50) | 0 of 45, worst 0 |
| Layers in the ink fonts (first family of the 2nd and 3rd layer differs from the word's) | fail | pass |

The rect gate cannot see this drift: the old letters layer kept each cluster's box but moved its vowel inside it. Only
the ink gate catches it. Both gates go red when a layer is shifted: `--break=register` (letters layer +1.5px): R worst
1.5px on 45 words, I worst 827 px; `--break=ink` (marks layer +0.04em): R worst 2.88px, I worst 292 px on 40 words.
These runs were taken on the branch with tt-0id's centred fonts as the default face (the tutor then uses TT Hebrew
Centred and the centred ink fonts). Without tt-0id the tutor uses Ezra SIL and TT Ink Letters/Marks, which are built the
same way (tests/unit/ink-fonts.test.ts). That configuration was not re-run in the browser (UNVERIFIED there).

## 2026-12-05, tt-0id: Put vowels under stems of Dalet and Resh (centred variants)

**What the option should draw.** The user's guide (help/ViewOptions.html) shows וַאֲדַבְּרָה twice. Measured on the
JPEGs, letters about 21 px wide: image005 (ticked) has the qamats under ר at x 48–58 and ר at 36–58, and the patah under
ד at 102–113 with ד at 90–111, so the vowel's right edge sits at the stem. image006 (unticked, the default) has the qamats
at 41–51 under ר at 34–55 and the patah at 94–106 under ד at 87–109, so the vowel is centred, 1.5–2 px right of the
letter's middle (JPEG, ±1 px). The etnachta under ב and the hataf under א do not move.

**What Ezra SIL draws.** HarfBuzz (uharfbuzz 0.57 in a scratch directory) on SILEOT.ttf gives רָ with the qamats at
750–1199 units under a resh whose ink spans 106–1221. Its right edge is 22 units inside the stem, so Ezra's own anchor
is the ticked look. In רָ֣ the qamats stays at 750 and the munah goes beside it at 100–603. With a meteg the meteg also
goes beside the vowel, at 500.

**The original's own screen** does not match its guide. `shots/6nr/11-text-crop-off-baseline.png` and
`11-text-crop-on.png` (Gen 1:1–2, option off and on) differ only in the selection box: no glyph moves. In both, the
qamats under ר in בָּרָ֣א and the segol under ר in הָאָ֖רֶץ are right-aligned to the stem (11-zoom: the resh at 174–263
with its qamats at 213–263; the same offsets on the "on" side), and the munah sits left of the qamats. That is Ezra's
stock placement. So the ticked state matches the original's screen, and the unticked default follows the guide but
**not the original's screen** (the reference is asked).

**What was built.** `scripts/build-ink-fonts.py` also writes centred copies of the text face and of the three ink fonts:
`TTHebrewCentred.ttf` ("TT Hebrew Centred"), and `TTInkLettersCentred`, `TTInkMarksCentred` and `TTInkMetegCentred.ttf`.
They are renamed as the OFL requires, with Ezra's copyright and licence kept. The only change is in GPOS lookup 1, the
mark-to-base lookup for one vowel alone below its letter: the anchors of dalet, resh, daletdagesh, reshdagesh and
daletrafe move so that the vowel's ink is centred on the letter's ink. The vowel classes are measured by sheva, qamats,
hataf patah and hataf patah+meteg:

| glyph | sheva/hiriq | tsere…qamats | hataf | hataf+meteg |
|---|---|---|---|---|
| dalet, daletdagesh, daletrafe | 1000 → 600 | 750 → 468 | 400 → 322 | 350/400 → 229 |
| resh, reshdagesh | 1000 → 570 | 750 → 439 | 400/450 → 292 | 400 → 200 |

The build checks that its decompiled GPOS is Ezra's except for exactly these anchors. Shown red: with one change
declared, it fails with "20 GPOS lines differ". Each anchor is replaced, not mutated, in case another letter shares it.
`tests/unit/ink-fonts.test.ts` checks the rest. All other shaping tables are Ezra's byte for byte, and the four fonts
share one GPOS that differs from Ezra's (a plain copy of Ezra goes red). The text face keeps Ezra's outlines byte for
byte, and the ink fonts ink only their glyphs.

**Accents.** Lookup 1 holds only the vowels. An accent or meteg below the same letter sends the vowel through Ezra's
pair lookups (33/34; the meteg contexts), which are unchanged: the vowel stays at the stem with the accent beside it,
and the pair as a whole is about centred (רָ֣: 100–1199 under 106–1221). The only accents that move are yetiv and dehi,
which hang off the vowel (45 WLC words). Shaped with HarfBuzz over every WLC word that has ר/ד with points (26,692
words), 16,504 words change and none gets a new overlap between marks below. A positive control, the same scan
counting marks closer than 60 units, finds 23. UNVERIFIED: what the original draws, unticked, for a vowel together with
an accent below ר/ד. No shot of the centred state exists.

**Switch.** By default `:root` sets `--hebrew: 'TT Hebrew Centred', 'Ezra SIL', …` and `--ink-letters/marks/meteg` to the
centred ink fonts. With the option ticked, the reading's class `.dr-stems` (ReadingView `hebCls`, which the print view
also uses) sets 'Ezra SIL' and its own ink fonts. The reader's and the tutor's ink layers take `var(--ink-*)`. Only GPOS
anchors differ, so advances, the fit and the line breaks are identical in both states. The tutor, prayers and other
text outside the reading use the default, centred.

**Bytes.** The four new files add 412,368 bytes to the build (TTHebrewCentred 138,068, TTInkLettersCentred 134,788,
TTInkMarksCentred 71,472, TTInkMetegCentred 68,040; fontTools packs the rebuilt GPOS about 17 KB smaller than Ezra's).
At start the app now preloads the centred four plus SILEOT.ttf, which the staff's Hebrew lyrics use: 567,952 bytes
against 479,864 before, +88,088. Ezra's own ink fonts (324,280) load only when the option is ticked. Since they lay text
out exactly as the centred ones, a late load changes no width.

## 2026-12-05, tt-0id reworked after reference batch 15 (shots/b15)
The reference's answers supersede the guide-based design in the section above.
- **Default unticked.** The tooltip is "When checked, vowels under Dalet and Resh are moved to the right, under the
  stem." (b15/1b; `see.ts VOWELS_UNDER_STEMS_TIP`, the checkbox's title.)
- **The default font "Vowels and Tropes": nothing moves.** The original's screen is pixel-identical ticked and unticked
  (ImageMagick AE 0). The vowel under ר/ד is always under the stem, which is Ezra SIL's stock placement. So the reading
  keeps Ezra SIL and its ink fonts in every state (`:root --hebrew`, `--ink-*`), as before tt-0id.
- **Only the pointed column of "STaM:Left<|>Tropes:Right" changes.** Unticked, the vowel is centred; ticked, it moves
  3 px right, flush with the stem (בָּרָא qamats 1339–1347 → 1342–1350, ר 1335–1350; הָאָרֶץ segol 856–863 → 859–866).
  Vowels under other letters do not move, nor do the letters. Ours: that column (`trope-col`) gets the class
  `dr-centred` when the option is unticked, which sets the four centred faces. Ticked, it uses stock Ezra.
- **Accents stay put.** The original moves only the vowel in בָּרָ֣א, and the munach stays left of it. In Ezra SIL an
  accent below is attached to the vowel (mark-to-mark), so moving a vowel that has an accent would drag the accent with
  it. The centred build therefore changes only lookup 1, a vowel alone below. A vowel that shares ר/ד with an accent or
  meteg below keeps Ezra's pair placement in both states, with the vowel at the stem and the accent where it was. That
  is a known difference from the original, which centres that vowel too (בָּרָ֣א). With Ezra's wider marks the gap
  left of the vowel is only 74–147 units (munah 100–603 vs qamats 750–1199), and a centred qamats (439–888) would
  overlap the munah. The prepositive yetiv and dehi do follow a moved vowel (45 WLC words; UNVERIFIED in the original).
  Meteg is UNVERIFIED (the reference did not look).
- **Browser check** (Chromium headless shell 1243, port 5186, Gen 1:1–2):
  - Default font: off and on are pixel-identical, 0 px.
  - STaM:Left<|>Tropes:Right pointed column: 40 px differ in 4 spots, all vowels under ר: the segol of הָאָרֶץ (1:1),
    the tsere of בְּרֵאשִׁית and the segol of וְהָאָרֶץ (1:2). Each moves +4 px from unticked to ticked (the original:
    +3 px at its size). The qamats of בָּרָ֣א does not move (the pair case above).
  - Word widths are identical in both states; the column is set in TT Hebrew Centred / TT Ink Letters Centred unticked
    and Ezra SIL / TT Ink Letters ticked.
- **Fonts.** All four centred fonts are still needed, because the pointed column draws ink layers (colours). They add
  412,368 bytes to the build. The app no longer preloads them: they load when that column is first drawn unticked.
  Since the faces lay text out alike, a late load changes no width. Start-up loads exactly what it loaded before tt-0id
  (+0 bytes).

## 2026-12-05, tt-kkp: only the vowel moves (reference batch 16, shots/b16)

**What the original does** (STaM:Left<|>Tropes:Right, pointed column; OBSERVED.md, "reference batch 16"). Ticking moves only
the vowel under ר/ד, 3 px at size 30, flush with the stem. Every other mark below stays put: the meteg of Lev 10:6
רָֽאשֵׁיכֶ֥ם, the dehi of Ps 10:2 רָ֭שָׁע and the munach of Gen 1:1 בָּרָ֣א (b15). In Deut 1:19 דֶּ֚רֶךְ the segol under ר
moves, but the segol under the ד that carries the yetiv does not, and neither does the yetiv.

**What ours did.** The tt-0id build moved the anchors of lookup 1, Ezra's lookup for a vowel alone. HarfBuzz traces
(uharfbuzz 0.57 message callbacks) show what else happened. Lookup 1 places every vowel. When a meteg or a lower accent
follows, contextual lookup 4 calls lookup 33, which put the vowel back at Ezra's stem position. Lookup 19, a
mark-to-mark lookup, then hangs the meteg or accent on the vowel. So the vowel stayed at the stem whenever a meteg or
accent was present (Lev 10:6, Gen 1:1). Dehi and yetiv attach the same way, so they followed a vowel that moved (Ps 10:2
dehi −311 units, Deut 1:19 yetiv −282).

**What is built now.** `scripts/build-ink-fonts.py` leaves all 52 of Ezra's GPOS lookups unchanged. It appends
SinglePos lookups and one contextual lookup, 52–104 in all, and the contextual lookup is added last to the `mark`
feature. That lookup runs after Ezra's have placed and attached everything. With a backtrack of dalet, resh,
daletdagesh, reshdagesh and daletrafe, the first matching rule wins:
1. A vowel followed by a yetiv (directly, or after one hung mark) does not move. This is the b16 yetiv case. The reference
   has not seen a ד without a yetiv, so it is UNVERIFIED whether the yetiv or the ד keeps the vowel still. Ours keeps
   it still on ר too. (Superseded by reference batch 20, below: it is the dagesh, and this rule is gone.)
2. A vowel followed by a mark that lookup 19 hangs on it (meteg, the lower accents, dehi): the vowel gets an x placement
   of −s and the mark gets +s, so the mark ends where Ezra puts it. Here s is the full centring shift, clamped so the
   vowel's ink stays at least 60 units (`DR_GAP`) from that mark when the mark lies to its left. Ezra sets meteg and
   the lower accents beside the vowel, so a fully centred vowel would overlap them.
3. A vowel followed by any other mark below does not move. No WLC word has one.
4. A vowel alone moves by the full shift. These are the same per-class values as tt-0id (resh: sheva/hiriq −430, the
   qamats class −311, hataf −108/−158, hataf+meteg −200; dalet: −400, −282, −78, −121/−171), measured from lookup 1's
   anchors so that the class's reference vowel is centred on the letter's ink.

**Checks.** The build checks the decompiled GPOS: the script list and every Ezra lookup are the same XML as Ezra's, and
each feature keeps its own lookups in order, with the new one added only at the end of `mark`. I showed the check fail
twice: when one lookup-1 anchor was nudged by +1 it reported "GPOS lookup 1 differs from Ezra's", and when the new
lookup was left out of `mark` it reported "feature mark lookups … want …". It passes on the shipped font. The build
then shapes seven words with HarfBuzz in Ezra SIL and in TT Hebrew Centred and writes `tests/fixtures/dr-centred-shaping.json`
with the sha256 of SILEOT.ttf and the four centred files. `tests/unit/dalet-resh.test.ts` reads that fixture and checks
four things: the hashes match the shipped files, only the vowel under ר/ד moves, a lone vowel is centred to within
1 unit, and no pair of marks below comes closer than min(60, its gap in Ezra). The fixture made from the tt-0id fonts
failed 6 of those tests: Lev 10:6 and Gen 1:1 had no move, and in Ps 10:2 and Deut 1:19 the dehi or yetiv moved.

| word | ours, unticked vs ticked | the original |
|---|---|---|
| רָ / Gen 1:1 הָאָ֖רֶץ (ר segol) | −311 units (≈4.5 px at 30 px), centred | 3 px |
| Ps 10:2 רָ֭שָׁע | qamats −311, dehi 0 | qamats 3 px, dehi 0 |
| Deut 1:19 דֶּ֚רֶךְ | ר segol −311; ד segol 0, yetiv 0 | the same, 3 px |
| Lev 10:6 רָֽאשֵׁיכֶ֥ם | qamats −73 (≈1 px), meteg 0 | qamats 3 px, meteg 0 (drawn below the qamats) |
| Gen 1:1 בָּרָ֣א | qamats −87 (≈1.3 px), munah 0 | qamats 3 px, munach 0 |

**Accepted difference: the gap clamp.** The original's meteg sits below the qamats and can stay there when the qamats
centres. Ezra SIL's meteg and lower accents sit beside the vowel at the same depth (y −649…−154 for all of them), so a
vowel that shares ר/ד with one of them moves only 14–173 units, not 300. No marks overlap. The alternative would have
been to move the mark, which the original does not do.

**WLC scan** (every word with ר/ד plus a point, 26,692 words; stock Ezra vs TT Hebrew Centred):
- 22,269 words change. 23,511 vowels under ר/ד move: 17,279 by the full shift and 6,232 clamped (−14 to −173 units).
  No other glyph moves.
- 10 vowels stay: 9 with a yetiv, and 1 hiriq whose merkha kefula leaves no room.
- 24 words have a yetiv on ר/ד.
- No pair of marks below anywhere in a word comes closer than 60 units, or closer than it was in Ezra.
- Positive control: the same scan on a build with no clamp found 6,233 such pairs (meteg, etnahta, tipeha, munah and
  merkha against the vowel).
- The hataf+meteg ligatures (one glyph each) would move whole, meteg included. None sits under ר/ד in the WLC (reference
  question below).

**Bytes.** Each centred font grows by about 5.25 KB (TTHebrewCentred 143,320, TTInkLettersCentred 140,040,
TTInkMarksCentred 76,728, TTInkMetegCentred 73,296), +21,016 bytes in all. They still load only when that column is
drawn unticked. The fixture is 8,185 bytes.

**Session quirk, not copied.** On a fresh launch the original draws the unticked column like the ticked one, with the
vowel at the stem. It centres only after the box has been ticked and unticked in the session (b16 item 0). Ours follows
the tooltip ("When unchecked, the vowels are centered under the letter") from the start. This is a deliberate
difference (OBSERVED.md), confirmed by jes 2026-12-05 (owner request: "don't copy the dalet/resh bug").

## 2026-12-07, reference batch 20: the dagesh, not the yetiv, keeps a vowel still (shots/b20)

**What the original does** (STaM:Left<|>Tropes:Right, pointed column, size 30; OBSERVED.md, "reference batch 20"). Every move
is exactly 3 px left. Only vowels move and accents never do. Re-ticked is pixel-identical to ticked.
- A ד with a dagesh keeps its vowel when it has no yetiv: Deut 1:2 דֶּ֖רֶךְ (tipcha) and 2:1 דֶּ֣רֶךְ (munach) keep the ד
  segol, and Deut 1:36 דָּֽרַךְ keeps the ד qamats and its meteg. The ר segol or patah in each of these words moves. A ד
  without a dagesh moves its vowel: Deut 1:1 וְדִ֥י moves the hiriq, and the mercha stays. Deut 1:19 דֶּ֚רֶךְ, b16's yetiv
  case, also has a dagesh. So the dagesh is what keeps the vowel still.
- An accent before ר does not stop its vowel moving: Deut 3:19 רַ֠ק (telisha gedola) moves the patach.
- A hataf moves as one unit: Gen 16:13 רֳאִ֑י moves the hataf qamats 3 px. No ר/ד in the texts carries a hataf with a
  meteg.
- Gen 1:1 בָּרָ֣א moves the full 3 px.
- The original draws the meteg directly under the left end of its vowel. Tipcha sits under the ד and overlaps the
  segol's left dot. Mercha, munach, tevir and etnachta sit left of the vowel and lower. So the original has room to
  move a vowel the full shift next to any of them.

**Rule changes** (`scripts/build-ink-fonts.py`):
- `DR_BASES` is now dalet, resh and daletrafe. daletdagesh and reshdagesh (`DR_STILL`) get no rule, so their vowels
  keep Ezra's place. That covers the yetiv too: every yetiv on a ד in the WLC is on a ד with a dagesh. reshdagesh
  follows daletdagesh by analogy (7 WLC words; VERIFIED by reference batch 52, below: Ps 52:5 רָּ֣ע keeps its qamats). The build checks that the
  two lists are disjoint and are both bases of lookup 1.
- **The yetiv rule (tt-kkp rule 1) is removed.** Its only witness, Deut 1:19, has a dagesh. A yetiv is now an ordinary
  hung mark (rule 2). It lies to the right of the vowel, so nothing clamps: the vowel moves the full shift and the
  yetiv stays. This changes 4 WLC words with a yetiv on a ר (no ר has a dagesh): רֶ֚כֶב, רַ֚ק, רֵ֚יחַ and רָ֚ב. They
  used to stay and now move. VERIFIED by reference batch 52, below: Deut 15:5 w1 and 4:6 w15 רַ֚ק move the
  patah 3 px and the yetiv stays.
- The rules now read, first match wins, with a backtrack of dalet, resh or daletrafe: (1) a vowel followed by a mark
  that lookup 19 hangs on it (meteg, a lower accent, dehi, yetiv) moves by the shift, clamped by `DR_GAP`, and the
  mark moves back by the same amount; (2) a vowel followed by any other mark below does not move; (3) a lone vowel
  moves the full shift.
- **The gap clamp stays (accepted difference, re-evaluated against b20 item 4).** The original moves the vowel the full
  shift next to munach, tipcha, mercha and meteg because it draws those marks lower than the vowel or under it. In Ezra
  SIL they sit beside the vowel at the same depth: qamats ink runs y −649…−154, and munah −657…−154, tipeha −672…−154
  and meteg −649…−154. A build with no clamp (`DR_GAP` = −100000) makes 5,574 pairs of marks below overlap in the WLC
  (negative gaps, e.g. munah/qamats 147 → −164 units). Matching the original would mean moving the accents, which it
  never does in either state. So a vowel beside one of those marks still moves only 14–173 units (Deut 1:1 hiriq −14,
  Gen 1:1 qamats −87, Lev 10:6 qamats −73, Deut 2:10 patah −45, Deut 2:24 qamats −50) where the original moves 3 px.

| word (b20 shots) | the original | ours before (tt-kkp) | ours now |
|---|---|---|---|
| Deut 1:1 וְדִ֥י | ד hiriq 3 px; mercha, vav sheva 0 | hiriq −14, mercha 0 | the same (clamp) |
| Deut 1:2 דֶּ֖רֶךְ | ד segol 0, tipcha 0; ר segol 3 px | ד segol −20, ר segol −311 | ד segol 0, ר segol −311 |
| Deut 2:1 דֶּ֣רֶךְ | ד segol 0, munach 0; ר segol 3 px | ד segol −87, ר segol −311 | ד segol 0, ר segol −311 |
| Deut 1:36 דָּֽרַךְ־בָּ֖הּ | ד qamats 0, meteg 0; ר patah 3 px | ד qamats −73, ר patah −311 | ד qamats 0, ר patah −311 |
| Deut 1:19 דֶּ֚רֶךְ | ד segol 0, yetiv 0; ר segol 3 px | the same (the yetiv rule) | the same (the dagesh) |
| Deut 2:10 וְרַ֛ב | patah 3 px, tevir 0 | patah −45 | the same (clamp) |
| Deut 2:24 רָ֑שׁ | qamats 3 px, etnachta 0 | qamats −50 | the same (clamp) |
| Deut 3:19 רַ֠ק | patah 3 px, telisha 0 | patah −311 | the same |
| Gen 16:13 רֳאִ֑י | hataf qamats 3 px as a unit | −108 (one glyph) | the same |
| Gen 1:1 בָּרָ֣א | qamats 3 px, munach 0 | qamats −87 | the same (clamp) |

(Units of Ezra's 2048 em: −311 is about 4.5 px at 30 px.) `tests/unit/dalet-resh.test.ts` has the new words in the
fixture and asserts each row of the table. One test checks every fixture word: each vowel under a ד/ר without a dagesh
moves, and none under one with a dagesh does (17 vowels seen, positive control). On the tt-kkp fonts, with the new
words added to the fixture, 4 tests were red: Deut 1:2 (−20), 2:1 (−87), 1:36 (−73), and the all-words test. All 20
pass on the rebuilt fonts, as do the 23 tests of ink-fonts.test.ts.

**WLC scan.** `scripts/scan-dr-wlc.py` is now committed. It reads OSHB morphhb from `local/wlc` and exits 1 if it reads
no words. It counts 26,693 distinct words with ר/ד plus a point; the tt-kkp count of 26,692 was taken by a script that
was not kept.
- tt-kkp fonts, recounted: 22,270 words change. 23,512 vowels move (17,280 by the full shift, 6,232 clamped), and 10
  stay (the 9 with a yetiv, plus Hab רִ֦יב).
- Now: 20,571 words change. 21,302 vowels under ר/ד move, 15,729 by the full shift and 5,573 clamped (−14 to −173
  units). 2,220 stay: 2,212 under daletdagesh, 7 under reshdagesh, and 1 under resh, Hab רִ֦יב, whose merkha kefula
  leaves no room. No other glyph moves.
- 12 distinct words have a yetiv on ר/ד. The 5 on a ד all have a dagesh and stay. The 4 with a vowel under a ר now
  move. In the other 3 the ר has no vowel below.
- No separate dagesh glyph ever sits on a ר/ד, so the dagesh is always the daletdagesh/reshdagesh ligature that the
  rule keys on.
- No two marks below come closer than min(60, their gap in Ezra). The positive control is the no-clamp build above,
  which gives 5,574 such pairs.

**Bytes.** Removing the two yetiv sub-rules leaves each centred font 488 bytes smaller: TTHebrewCentred 142,832,
TTInkLettersCentred 139,552, TTInkMarksCentred 76,240 and TTInkMetegCentred 72,808, which is 431,432 in all (−1,952).
They still load only when the pointed column is drawn unticked, and start-up is unchanged. The fixture
(`tests/fixtures/dr-centred-shaping.json`) grows from 8,185 to 17,124 bytes with the 8 new words. GPOS lookups 52–102
are appended (was 52–104).

## 2026-12-08, reference batch 52: both b20 inferences verified (shots/b52)

**What the original does** (b20's method: STaM:Left<|>Tropes:Right, pointed column, ticked B, unticked E, re-ticked B2,
dark-blob measurements; OBSERVED.md, "reference batch 52"). B2 matched B for every measured word.
- **A yetiv on a ר without a dagesh does not keep the vowel still.** Deut 15:5 w1 רַ֚ק (status bar "Trope: YETIV"): the
  patach's blob is x 920–928 ticked and 917–925 unticked, 3 px left, and the yetiv (934–941) stays. Deut 4:6 w15 רַ֚ק, the
  same word: the patach moves 1079–1087 → 1076–1084, and the yetiv stays. This verifies b20's removal of the yetiv rule.
- **A ר with a dagesh keeps its vowel still.** Ps 52:5 w2 רָּ֣ע ("Trope: MUNACH"): the qamats (x 1349–1357) and the munach
  do not move. Positive control: in the same B/E pair, 15 other vowel blobs in the pointed column each move exactly 3 px
  left, so the toggle took effect. This verifies reshdagesh in `DR_STILL`.
- Hab 3:13 w7 רֹּ֨אשׁ (Shavuot, Haftarah Day 2): nothing moves, but its ר's only vowel is the holam above, so it does not
  test a vowel below. It is not in the fixture.

**Ours.** No rule changes and no font change: the four centred fonts and SILEOT.ttf are byte-identical after a rebuild
(sha256 of every file in public/fonts checked before and after). The three words are in `FIXTURE_WORDS`, written as the
app renders them from readings.jsonl (Deut 15:5 and 4:6 `10RAQ` → U+05E8 05B7 059A 05E7; Ps 52:5 `R.F74(` → U+05E8 05BC
05B8 05A3 05E2). The fixture (19,351 bytes) gains only those entries. In it both רַ֚ק move the patah −311 units (the full
shift: the yetiv lies to the right, so nothing clamps) and the yetiv 0; in רָּ֣ע (reshdagesh) nothing moves.
`tests/unit/dalet-resh.test.ts` asserts them, and its all-words control now counts at least 20 ד/ר vowels.

**Red, shown.** (1) A build with reshdagesh moved from `DR_STILL` to `DR_BASES`: 2 tests red (Ps 52:5 qamats −87, and
the all-words test). (2) The tt-kkp fonts (7fbf66c, with the b16 yetiv rule), the fixture rewritten from them: 7 red,
among them both רַ֚ק ("expected [] to deeply equal [['patah', true]]": the patah stayed) and Ps 52:5. On the shipped
fonts all 23 pass, as do the 23 tests of ink-fonts.test.ts.

