# The continuous reading (milestone tt-8hr)

The original draws a reading as ONE document. Opening a tab shows that tab's start, and scrolling or stepping past
the tab's end runs on into the following tabs (reference msg 50887, `shots/b4/` 1a, 1b, 1c, 3, 4b; `shots/gv/` 1c, 2c, 2d).
Ours drew one tab, plus its folded repeat. This note is the design. Stage 1 (the text pane) follows it.

## What the shots show

- **Run-on.** Esther 1:22 is followed by "(2) 1:" on the same line (b4/1a). B'reisheet 2:19 (Sheini) is followed on
  the same line by a boxed maroon **שלישי** and then 2:20 (b4/1c).
- **Tab boundaries.**
  - A boundary that changes book gets the blue "[Book]" heading (gv/2c "[Numbers]").
  - A boundary inside one book that goes back gets "(Reading continues with an earlier verse:)" (gv/2d, b4/4b, b4/3).
    One that skips ahead gets "(... a later verse:)" (gv/1c).
  - A heading starts a new line. The first verse after it is labelled with its chapter ("(30)11", "(28)9").
  - An ordinary boundary runs on in the same line, labelled as usual ("20", or "(2)1" at a chapter start).
- **The aliyah box.** The tab's Hebrew aliyah name sits in a maroon box INLINE, just before the tab's first word. It
  takes room on the line: mid-line before 2:20 (b4/1c), and at a line start the first line is shorter (gv/1c, 2c). It
  is read as שלישי (b4/1c) and שביעי (gv/2c), and מפטיר is on every Maftir. Rishon (the document's start) has none
  (main-window shot). Esther chapters and haftarah sections have none (b4/1a, 4b).
- **The selected tab follows the SELECTION, not the scroll.**
  - b4/1c: the selection is on 2:19 (Sheini) and the view is mostly Shlishi: Sheini is selected.
  - b4/1a: the selection is on 1:22 and the view shows 2:1–2:3: Ch. 1 is selected.
  - b4/4b: Section 1 was stepped into Section 2's repeated 66:23, and the view is mostly Section 1: **Section 2** is
    selected (its tab is (180,180,180), the others (208,208,208)).
  - So stepping across a boundary moves the tab, and scrolling does not.
- **A clicked tab** scrolls its start (its heading, or its first line) to the top and selects its first word
  (gv/1c: וַיְדַבֵּר boxed, status "(EXO 30:11)").
- **Unticked sections** are "hidden": the Manage sections text says "Hide sections by unchecking the box …"
  (OBSERVED batch 4). So the document is made of the ticked tabs. UNVERIFIED: what an unticked tab shows when it is
  clicked. Ours adds that one tab to the document while it is the opened tab (as Play already plays a shown unticked
  tab).

## The document model (`src/ui/doc.ts`)

- **Tabs.** `docParts(option, ticked, opened)` gives `tabParts(option)` filtered to the ticked tabs, plus the opened
  tab if it is unticked.
- **Rows.** `readingDoc(parts, db)` concatenates each tab's `tabRows` (its own rows, then a folded repeat). One doc
  verse index `d` runs over the whole document. Each `DocTab` records `start`, `nMain` and `end` (the repeat is
  `[start+nMain, end)`), its book, its heading and its box.
- **Runs.** A run is a stretch of doc verses laid out as one flow of lines.
  - A run starts at the document start, at a tab with a heading (a note, earlier or later), at a book change, and at
    a folded repeat.
  - Lines run on across ordinary tab boundaries inside a run.
  - The first verse of a run gets its `ch:v` label.
- **Word keys.** The keys are `${d}.${w}`, the doc verse and the word index.
  - For the reading's first tab they are the same as the old tab-local keys. That covers B'reisheet Rishon in
    tikkun-view, the E2E scripts and every test that opens the first tab.
  - `toLocal(doc, key)` gives `{ tab, key }` with the tab-local key (`verse - start`, the repeat at `nMain + i` as
    before). `toDoc(doc, tab, localKey)` maps back.
  - The URL stays `#reading/option/partKey`. The selection was never in the URL. The hash tests are unaffected.
- **One-tab mode.** ReadingView without `parts` draws `[part]` exactly as before: the heading is taken against the
  option's tabs, and only the Maftir gets the box. Print uses this mode until Stage 3, and so do the existing view
  tests.

## The current tab and the scroll

- `sel.partKey` (the URL, the highlighted tab) is **the tab of the selected word**. Selecting a word in another tab,
  or stepping across a boundary, replaces the address (`replaceState`) without scrolling and without stopping Play.
- A tab click, a Manage sections jump, an open and a hash change ("choose") all bump a `jump` counter.
  - ReadingView scrolls that tab's start to the top (the doc's first tab: the very top).
  - App then selects the tab's first word.
- Scrolling never changes the tab.
- Play-follow already moves `sel.partKey` to the playing tab. The text no longer remounts there, it just scrolls the
  sung word into view.

## Each consumer

| Consumer | Stage | What it needs |
|---|---|---|
| Selection, arrows, Space, Shift ranges | 1 | The doc's word order (`docWords`: groups per tab block, order over the doc). The arrows cross tabs and are clamped at the doc's ends. A range may span tabs. |
| Play start and span | 1 | Doc span → `(tab, local)` refs. `readerChant` gets the start's tab as `partKey`. An end in another tab carries `tab` (`WordRef.tab`), which `inCall` resolves to that tab's part of the call. A span inside one tab gives exactly the old local span, so the byte gates are unchanged. |
| Play follow | 1 / 2 | The sung `${tab}#${local}` → doc key for the text (1). The staff runs on (2). |
| The staff | 2 | Stage 1: still the selected tab's staff, picks mapped local → doc. Stage 2: the staff of the whole doc with the "Shlishi" markers and the R2 system, and the index marks counted on per part. |
| Colours, End of Aliyah | 1 / 2 | Trope groups per tab block, as before. Each tab's closing (End of Aliyah or Book) is computed for that tab alone, as each tab showed it before (1). Stage 2 checks it against the call's flags (HS1: a haftarah section closes only at the last). |
| English pane | 1 | The rows follow the doc's lines. The English-only rows attach per tab (`englishOnly`). A label is "first" at a run start, and the English-only opener only at the doc's start (b4/4b "18: …"). |
| Fit to width, Tikkun pairing | 1 | Measured over the whole doc. The Tikkun flow wraps per run. |
| Print, Export | 3 | Print keeps the one-tab mode per ticked section. Stage 3 decides whether Print Hebrew runs on (the original prints the hidden-section-free document). Export is per verse already and does not change. |

## Risks

1. **Size.** Tehillim Book 5 is 704 verses in 44 tabs, and a parasha is about 150–180 verses (Gen 1:1–2:3 alone is
   400 words). The view, its colour layers and the fit's measurement copies grow about 5×, and 704 verses is about
   20×. Watch the first render and the fit. Windowing is out of scope.
2. **Stale keys.** Doc keys shift when the ticks change. Manage sections' OK resets the selection already. Clicking an
   unticked tab adds it to the doc (its keys shift). `choose` clears the selection first.
3. **Byte identity.** Play must stay byte-identical. The single-tab spans go through the same local span. Only a
   range crossing tabs uses the new `tab` end. No gate covers it (UNVERIFIED).
4. **Closing flags per tab.** The colours of a tab's last group are taken from that tab alone, as before. This is
   wrong for a haftarah's non-last sections (HS1) and is left for Stage 2.
5. **Stage 1 staff.** The staff still shows one tab. When stepping crosses into the next tab, the staff switches to
   it (it does not run on until Stage 2).
6. **UNVERIFIED.**
   - Sheini's box (שני) and R'vi'i, Chamishi and Shishi are read by analogy. Only שלישי, שביעי and מפטיר were seen.
   - The box on a doc whose first tab is not Rishon.
   - An unticked tab clicked.
   - The headings computed against the drawn neighbour when the tab between is unticked.

## Speed (Stage 1 review, 2026-12-04; scripts/continuous-e2e.ts, headless Chromium, nice 19)

| | first render (drawn) | tab click | arrow step | resize 1600→1300 |
|---|---|---|---|---|
| B'reisheet, dev, before | 10269 ms | 3867 ms | 1015–2032 ms | 2420 ms |
| Tehillim Book 5, dev, before | not drawn in 60 s | | | |
| B'reisheet, production build, after | 3270 ms | 96 ms | 22–57 ms | 260 ms |
| Tehillim Book 5 (5353 words), production, after | 3306 ms | 130 ms | 26–51 ms | 301 ms |
| one short tab (Ps 150), production, reference | 1339 ms | 20 ms | 18–44 ms | 208 ms |

What did it: plain-text segments (no Fragment per letter run: @prefresh's per-type vnode list made dev quadratic);
lines memoised by a signature of what in them can change (`LineUnit`); no second full fit on `fonts.ready` when the
fonts were loaded at the first; `content-visibility: auto` per line; the fit's second trial size measured only on the
lines within 85% of the widest when a column has over 150 lines (`BIG_COLUMN`; the same px as the full sampling on both
readings, checked by `__ttFitDebug.exact`). The resize figures include the debounce (150 ms until Stage 3, 60 ms since).
The aliyah box's name is drawn from `data-box` by CSS, so a copy of the text does not hold it.

## Stage 2 (2026-12-04): the staff, Play follow, End of Aliyah

- **The staff is the document's** (`ui/docStaff.ts`). Each played part (a tab, then its folded repeat) is melodised
  with the flags of one call over the document (`playParts` + `partFlagsFor`). Its items are in the document's keys,
  with each part's events counted on from the one before.
  - A later tab's marker ("Shlishi") rides on its first verse label on the same system: `StaffDecor.markers`.
  - A repeat (a folded one, or a repeat section such as the Rosh Chodesh haftarah's R2) starts a new system under its
    key: `breaks`.
  - A Torah book's end inside the document (Vaychi Sh'vi'i) is a double bar before what follows.
  - The double bar at the end appears only when the document's last tab is the reading's last tab.
  - Side-by-sides: `docs/evidence/cont2-1c-breisheet-staff.png` (b4/1c, "hu sh'-mo" then "Shlishi 2:20" on one system)
    and `cont2-3-eichah-staff.png` (b4/3, the R2 system).
- **The staff draws only the systems near its view** (`Staff.tsx`). The others are blank blocks of the same height. The
  highlighted system is always drawn. With no layout (happy-dom) or `window.__staffAll`, every system is drawn.
  Drawing all 156 systems of B'reisheet took first render from 3.3 s to 6.4 s and resize from 260 ms to 1.9 s.
- **Play follow.** The staff keeps its key across a tab change (it was keyed by the tab and remounted). The sung mark is
  `evStart[tab#offset] + local`. The text scrolls the sung word into view again one frame later, because the lines it
  skipped (content-visibility) had estimated heights.
- **End of Aliyah colours** come from the same call over the document (`docClosings`). A haftarah's non-last sections
  close plain (HS1), and a tab with a folded repeat takes the repeat's flags.
- Gates (each shown red once): `tests/unit/doc-staff.test.ts`; `scripts/continuous-e2e.ts --stage2` (markers, R2
  system, windowing, Play follow: tab, text in view, the same staff, the sung note on the sung word).

## Stage 3 (2026-12-04): Print, Export, the E2E scripts, speed

- **Print and Export** need no change. They still take the ticked sections, the page breaks, the blank-page count
  (`print.ts` paginate) and Export's track list; their unit tests and `print-e2e`/`export-e2e` pass.
- **The headings are drawn by CSS** (`data-text` and `::before`, like the aliyah box). A copy of the text (a STaM copy
  in m6-part2-e2e) no longer picks up "(Reading continues…)".
- **The reader's place after a resize** is restored on each of the next three frames as well as at once. The lines
  drawn near the view (content-visibility) moved it by 5 px (fit-width-e2e I).
- **The Tikkun draws every line** (content-visibility off in `.tikkun`). It pairs each line with its twin by the
  taller one's height, and a line not yet drawn has only the 1.6em estimate. With the fonts loaded early, nothing
  re-paired the lines after the first paint, so all 246 pairs were off (fit-width-e2e "each pair of lines level"). A
  late font load used to re-pair them, by accident.
- **E2E scripts brought to the continuous model:** gv-maftir, m6-colors, m6-part2, reader-chant, text-by-type,
  m7-picker and m5-panel. They now read the heading from `data-text`, look up the tab's own heading or box by
  `data-tab-start`, and take a chapter's tail rather than the page's.
  - style-change: Vayishlach Chamishi has been read as 34:1-35:11 since tt-0h6, so its staff is drawn; the old check
    looked for a range error.
  - m5-panel: B now always plays the additive timbres (the SoundFont fetch is aborted; soundfont-e2e gates the set).
- **Not ours:** play-halts-e2e's underrun checks fail the same way at d4a03e7 (before continuous). The 8x CPU throttle
  no longer starves the emulator on this box.
- **Speed** (production builds, headless Chromium, a box at load 7-8 on 4 cores; HEAD 135b0ee+Stage 2, then Stage 3):
  - **A first load measured the whole reading twice.** The Hebrew and music fonts started loading only when the text
    first used them, after the data had loaded. Their `loadingdone` then rebuilt the fit, which measures copies of
    every line (Tehillim Book 5: 1.3-2.5 s more). `index.html` now preloads the fonts, and `main.tsx` loads the faces
    at once.
  - **Resize:** the text's debounce went from 150 ms to 60 ms. The staff re-lays itself out 250 ms after the width
    settles, so its ~140 ms no longer runs ahead of the text's solve.
  - The staff is not the cost of a first load. docStaff is ~0.6 s for Tehillim Book 5, and it already lands after the
    text's first paint (it waits for the melody styles). Deferring it gained nothing, so it is not deferred.

  | | HEAD | Stage 3 |
  |---|---|---|
  | Tehillim Book 5: the last fit lands (fresh context, two runs) | 7.8, 8.0 s (2 fits) | 3.4, 4.0 s (1 fit) |
  | B'reisheet: the last fit lands | 3.5, 4.6 s | 1.7, 2.5 s |
  | Tehillim Book 5 resize 1600->1300 (solved + 2 frames) | 495-648 ms | 155-288 ms |
  | B'reisheet resize | 632-648 ms | 244-261 ms |
  | Resize without music | ~385 ms | ~200-220 ms |

- Gates: `scripts/continuous-e2e.ts --stage3`, also run by `--stage2`. It checks:
  - one fit per first load;
  - the median of three resizes under 350 ms;
  - the staff laid out to the new width afterwards.

  Each check was shown red: on the HEAD build (2 fits; 365 ms median), and with the staff's timer out of reach
  (1572 px in a 1300 px pane).
- **Eichah's text at 25 px** predates the continuous reading (d4a03e7 draws it the same way). The paragraph layout is
  not fitted, and the smaller size was chosen in tt-wi9. Bead tt-9rc: now 28 px, the original's fixed paragraph size
  (not fitted either: the original's is the same at every column width; docs/OBSERVED.md, cheap batch).
