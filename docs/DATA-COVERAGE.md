# Data coverage: what in TT_DATA_DIR the app reads, and what it does not

Question (jes): "is there any data in there that we haven't found a use for". Audit of 2026-12-05 over
`$TT_DATA_DIR` (2,380 files, every one walked).

Rerun:

```bash
nice -n 19 npx tsx scripts/data-coverage.ts                       # the inventory (every element path, attribute, small-enum value)
nice -n 19 npx tsx scripts/data-coverage.ts --json local/x.json   # the same as JSON (quotes values: keep it under local/)
nice -n 19 npx tsx scripts/data-coverage.ts --check               # the UNUSED gate: exit 1 if any UNUSED claim below is wrong
nice -n 19 npx tsx scripts/data-coverage.ts --check-red           # the gate with one deliberately false row: must exit 1
```

**Method.** The script tokenises every XML file (regex scanner, so the two root-less tropedef fragments and the
`<COMMENT>`/`<Comment>` case variants are kept) and walks every JSON/JSONL key path; values are listed when an
attribute has 50 or fewer distinct values. Each item was then followed from the parser to a consumer that changes output.
Classes:

- **USED**: read, and it drives something; evidence is the reading line.
- **IGNORED-DELIBERATELY**: a cited decision not to use it.
- **UNUSED**: no code reads it. "Parsed, never read" means a parser copies it into a field that nothing reads.
- **NOTHING**: present but carries no information (constant, disabled `x…` spelling, a comment, an editor's note).
- **IN PROGRESS**: the MELODY-kind passages, being implemented on branch `melody-kind` (not by this audit).

**Proof of the zeros.** Every UNUSED row in the ranked list is a row of `--check` (32 rows). For each one the gate
checks three things: the corpus count is more than zero; no reader in `src/` or `tools/` matches, with comments
stripped, tests excluded, and the parser that merely copies the field excluded; and a **positive control** matches. The
control is a sibling field from the same parser that the app is known to read, so a zero is not a blind instrument. Run
on 2026-12-05 it gave 32 ok and exit 0. The first version of the gate also went red on a correct state: `.extra` matched
the spread `...extra` in sedrot.ts. The regex was tightened after that. `--check-red` adds a row claiming `%HEB_CHARS_X%`
is unused. The gate fails it, because the regex finds `src/core/tutor/page.ts`, and exits 1.

**Bundled copies / derivatives.** There are none. The app converts nothing at build time: it fetches the original files
at run time from `/content/…`. The dev server serves them from TT_DATA_DIR (`tools/content-plugin.ts`). The static build
copies these verbatim (`tools/static-assets-plugin.ts`, the only names changed are lower-cased): readings.jsonl,
encodings/*, tutorials/*, help/*, media/intro.mas, media/tutor-icons (without TutorialNote*), media/controls/*.bmp,
services.json and prayers/*. The build does not copy prayers-index.jsonl, custom/, or the READMEs, SHA256SUMS and
spectrogram. `public/` holds only our fonts and soundfont, and `data-rulings/*.json` are our own rulings. The 2009
Tefillah Trainer data (`TT_DATA_2009_DIR`, src/core/prayers/edition2009.ts) is outside TT_DATA_DIR and outside this
audit.

---

## Ranked UNUSED list (user-visible impact × reach)

The MELODY-kind passages are left out of the ranking because they are **IN PROGRESS** on branch melody-kind. That work
covers megillot `MELODY TYPE="MELODY"` (40 entries: EST 11:1/11:2 in the Binder style and 14 more passages in
Jacobson/Spiro), the numeric `CONTEXT ATTRIB="1"…"36"` that carry the per-word tune (706 contexts), and the 42 TROPEs
named by LOC (`EST11:1`, `EST8:16` …).

| # | Item | Count (files) | What it would change | Reach | Size |
|---|---|---|---|---|---|
| 1 | ~~**Tutorial `%NOTE_X%` placeholders ← tropedef `LESSON_NOTES/NOTE`**~~ **IGNORED-DELIBERATELY since 2026-12-05: the original shows nothing there (reference b25 5, b28 3; see the end)** | 20 placeholders in 18 pages; 514 notes in 75 styles | **What's shown.** The pages print the raw text `NOTE_SOF_PASUK_MELODY` (probe: 19 literals survive `fillPlaceholders`; control: `%SOF_PASUK%` → "SOF PASUK" 68×). The original presumably puts the chosen style's note prose there, which itself holds `%PASHTA%`-style names. 11 of the 20 names have a NOTE in the data (AZLA_AND_GERESH, SOF_PASUK_MELODY, SEGOL_PHRASES …). 9 have none in any style (TEVIR_PHRASES, END_OF_*_MELODY …) and probably render blank (UNVERIFIED). | 55 lessons in all 5 tutorial sets | S |
| 2 | **CONTEXT `SONG_OF_MOSES`** (context.ts matches it; nothing sets it) | 456 contexts, 10 values (`BinderSongOfMosesSofPasuk` …, `ChabadSongOfMoses*`, `TRUE`×28) | **Sound and staff.** The Song at the Sea (Exo 14:29–15:21) is sung with ordinary trope, yet the same words are already underlined "Chanted with 'Song of Moses' melody." (TIP). 23 Torah styles have these contexts (22 also have the EXO TIPs), **including the default Common Melody** (11 contexts). How a word gets its value (phrase kind within the TIP range?) is unknown: it needs a reference capture of Exo 15 under Common Melody. | 8 sedrot options (B'shalach, Pesach Day 7) × 23 styles | M (capture), then S |
| 3 | **CONTEXT `IN_JOURNEY="1"/"2"`** (same: no producer) | 202 contexts in 14 styles | **Sound.** The "Journeys" melody of Num 33 and the "Journeys"/"Festive" tips of Num 10. The ATTRIB=JOURNEYS1/2 path (2 styles: Jacobson, Schwartz) is wired but UNVERIFIED. | Mattot/Masei (8 options), B'ha'alotcha (2); non-default styles | M |

| 1 | ~~**Tutorial `%NOTE_X%` placeholders ← tropedef `LESSON_NOTES/NOTE`**~~ **USED since 2026-12-05 (see the end)** | 20 placeholders in 18 pages; 514 notes in 75 styles | **What's shown.** The pages print the raw text `NOTE_SOF_PASUK_MELODY` (probe: 19 literals survive `fillPlaceholders`; control: `%SOF_PASUK%` → "SOF PASUK" 68×). The original presumably puts the chosen style's note prose there, which itself holds `%PASHTA%`-style names. 11 of the 20 names have a NOTE in the data (AZLA_AND_GERESH, SOF_PASUK_MELODY, SEGOL_PHRASES …). 9 have none in any style (TEVIR_PHRASES, END_OF_*_MELODY …) and probably render blank (UNVERIFIED). | 55 lessons in all 5 tutorial sets | S |
| 2 | **CONTEXT `SONG_OF_MOSES`**: `TRUE` USED since 2026-12-05 (reference b25 1, see the end); the named Chabad and Binder values still UNSET | 456 contexts, 10 values (`BinderSongOfMosesSofPasuk` …, `ChabadSongOfMoses*`, `TRUE`×28) | **Sound.** Common Melody's Song (Chabad values) and the 14 Binder-valued styles still sing it plainly, because which word takes which value is in no data file. Golden b25-1 shows the Chabad assignment, but it is not fitted (R-SONG-VALUES). | 8 sedrot options (B'shalach, Pesach Day 7) × 16 styles | M (capture) |
| 3 | **CONTEXT `IN_JOURNEY="1"/"2"`** (same: no producer) | 202 contexts in 14 styles | **Sound**, maybe. The ATTRIB=JOURNEYS1/2 path (Jacobson, Schwartz) is VERIFIED for Jacobson in Num 33 since 2026-12-05 (reference b25 2, see the end), and the capture shows IN_JOURNEY is NOT sung in Num 33:1–10/47–49 under Jacobson. Where IN_JOURNEY is sung (Num 10's "Journeys" TIPs in Weisberg & al.?) is uncaptured. | B'ha'alotcha (2), Mattot/Masei in the IN_JOURNEY styles | M |
| 4 | **sedrot `TYPEAUX="Eichah"`** | 2 (OPTION 1, HAFTARAH 1) | **Sound.** "Haftarah - Eichah Melody" (Isa 1:1–27, Shabbat Chazon) and "Haftarat Tisha B'Av-Shacharit-Eichah Melody" (Jer 8:13–9:23) are named for the Eichah melody, and R1NOTE says "first & last verses using standard Haftarah melody, rest of verses using Eichah melody". We sing both with the haftarah style. | 2 options, every haftarah style | S–M (reference check) |

| 4 | ~~**sedrot `TYPEAUX="Eichah"`**~~ **USED since 2026-12-05 (see the end)** | 2 (OPTION 1, HAFTARAH 1) | **Sound.** "Haftarah - Eichah Melody" (Isa 1:1–27, Shabbat Chazon) and "Haftarat Tisha B'Av-Shacharit-Eichah Melody" (Jer 8:13–9:23) are named for the Eichah melody, and R1NOTE says "first & last verses using standard Haftarah melody, rest of verses using Eichah melody". We sing both with the haftarah style. | 2 options, every haftarah style | S–M (reference check) |
| 5 | **Prayer option strings: O1–O5/O7, and O6/NO6 digits other than 15** | 191 verses (135 files); 773 verses (120 files) | **Sound and what's shown.** Which verses are said for a season, special day, "praying with others" or "You are" (tefSpeak.ts:86: "not understood and not applied"). The red/green conditional colouring already uses them (PrayerView.tsx:94). | ~200 prayers | M–L (needs captures to decode the digits) |
| 6 | **prayers Verse `@Resp`** (parsed, never read) | 1,521 verses (370 files): TOGETHER 1,259, ChazThenCong 170, CongThenChaz 92 | **Sound.** Who sings a verse in Play svc (both voices together, or one after the other), maybe a label. PRAYERS.md lists it as unverified. | 370 prayers | M |
| 7 | **training `FORCEBOOK/FORCECHAPTER/FORCEVERSE`** (kept in Lesson.attrs, never read) | 3 lessons (EST 11:1 ×2, 11:2 ×1) | **Sound.** The Megillah blessing lessons (Esther and Eichah sets) presumably chant as Est 11:1/11:2, which makes the MELODY-kind tune apply. Pairs with melody-kind. | 3 lessons | S (after melody-kind) |
| 8 | **prayers Song `@ShowTropes` / absence of `@ShowScore`** (in Prayer.attrs, never read) | ShowTropes 66; ShowScore present on 1,455 (all TRUE); 443 sung prayers lack it | **What's shown, UNVERIFIED.** Whether those 66 prayers show te'amim, and whether a prayer without ShowScore hides its staff. Reference question. AllowMusicPrinting/AllowAudioRecording (1,454, all TRUE) presumably gate Print/Export. | up to 509 prayers | S |
| 9 | **prayers Verse `@NewPar`** (parsed, never read) | 3,970 verses (1,904 files) | **What's shown.** Paragraph breaks in the prayer text. Observed rows end at `?`, so whether NewPar is visible is UNVERIFIED. | most prayers | S |
| 10 | **tropedef `NOTE @CONTINUE`** (parsed, never read) | CONTINUE 19 (17 in megillot) | **Sound**, in a few contexts. Semantics unknown (a tie into the next note?). `@EXTRA` (4) is USED since 2026-12-07 (allocate.ts R-EXTRA, golden m519). | a few contexts of Esther and Torah styles | S–M |
| 11 | ~~**tropedef `TROPEDEF @PREFER_FLATS`**~~ **USED since 2026-12-05 (see the end)** | 5 styles (TRUE only in "N.Schwartz High Holy Days high key") | **What's shown.** Sharps versus flats on the staff for one style. | 1 HiHoliday style | S |
| 12 | **tropedef `TROPE @DISP`** (parsed, never read) | 158 tropes in 15 styles (mostly the Sephardic ones and Tehillim; a few Ashkenazic) | **What's shown**, possibly: per-style trope display names ("Ma'areech", "Tarcha"). Probably redundant with tropenames3's SEPHARDIC/TAAMEI_EMET traditions (docs/M5-GATES.md R-TARCHA used it as evidence). | Sephardic styles | S |
| 13 | **prayers Elem `@Upbeat` / `@Key_Sig`** (parsed, never read) | Upbeat TRUE 104; Key_Sig 55 (11 non-empty, 7 files) | **What's shown.** Prayer staff anacrusis placement and key signature. | a few prayers | S |
| 14 | **services.json `Service_Selection_Prayer_Description`** (parsed, never read) | 495 non-empty / 2,358 (139 distinct: "Harlow Mahzor", "Shabbat East European mode" …) | **What's shown**, possibly: a per-item note or tooltip in the Navigator. UNVERIFIED. | 41 services | S |
| 15 | **tropenames3 context-variant Hebrew spellings** (`*_HEB_VALUE` other than `HEB_VALUE`) | 7 (ON_ONE_WORD_BEFORE_PESIK_HEB_VALUE 6+1, plus single BEFORE_/AFTER_ variants) | **What's shown.** Hebrew names of legarmeh and other context variants in tutorial pages (`%HEB_CHARS_X%`). The English variants are used (names.ts:66). | few pages | S |

**Nothing visible (UNUSED but no plausible user effect):**

- sedrot `DAY`: 189, all on Tehillim readings. It duplicates the option NAME, which the calendar matches instead
  (schedule.ts:267).
- `ASSIMILATE_PITCH`: 65 + 9 + 1, every value False.
- tropenames3 `HEB_CHAR_VALUE`: 509, the legacy-font bytes of HEB_VALUE. Used offline as evidence for tgbt.ts.
- services.json fields:
  - Service_Siddur, Shul, Creator_ID, Nusach, Time and Svc_Date: 41 each, information that the description and
    Denomination already carry.
  - Default_Selection: "?" ×2,358.
- prayers Song `@Nusach`: "Ashkenaz" ×1,922.
- prayers Elem `@Pivot` and `@Carry`: FALSE ×485,317.
- prayers Elem `@Syl_Start` and `@Syl_End`: the shared Lyr_Idx carries the same information.
- prayers Verse `@VerseStarts` and `@VerseEnds`: 16,751 / 16,792, meaning unknown.
- prayers Verse `@NOpt`: 40 non-empty. It is the counterpart of Opt, which is deliberately not shown.
- `prayers-index.jsonl`: 1,940 rows, never loaded, an index derived from prayers/.
- readings.jsonl:
  - `length`: redundant.
  - `alt_idx` and `alt_tag`: −1, "" or null throughout.
  - **book `cls`**: 133 rows, unreachable because it has no BOOK_CODES entry. They are trope-name phrase drills
    (MERCHA TIPCHA SOF-PASUK …), apparently superseded by tutorials/*.txt (UNVERIFIED).
- training `CUSTOM="REFORM"`: 1 row. The Reform lesson is already a separate OPTION.
- 11 tutorial files that training.xml never names: 00Demo.txt, 13c.htm, 21.txt, 5B.txt, 6D.txt, E18B.txt, H15B.txt,
  H15C.txt, HH00.txt, T13C.txt and T4D.txt.

## USED, but only for some values (partially handled)

| Item | Handled | Not handled (count) | Effect |
|---|---|---|---|
| MELODY `@TYPE` (tropedef, megillot) | ATTRIB (232), TIP (799), via passages.ts:41, 69 | MELODY (40) | IN PROGRESS (melody-kind) |
| CONTEXT `@ATTRIB` values | THEME A/B/C 231 (verified, Eichah Ch. 3); EICHAH 59, INVITATIONAL 13, JOURNEYS1/2 38 (wired, UNVERIFIED) | numeric 1–36: 706 | IN PROGRESS (melody-kind) |
| CONTEXT `@TROPE_GROUP` | disjunctive names (context.ts:57) | END_OF_ALIYAH 3, END_OF_BOOK 3 (tropedef.xml), END_OF_CHAPTER 1 (megillot): a group head is never named that, so these 7 contexts never match; xSOF_PASUK 1 (disabled) | sound in those contexts |
| CONTEXT `@SONG_OF_MOSES`, `@IN_JOURNEY` | the attribute name is known (context.ts:25) | every value: 456 and 202 (no producer) | ranked #2 and #3 |
| CONTEXT `@AFTER` / `@BEFORE` | trope names, DISJUNCTIVE, MUGRASH, PESIK | AFTER "ORIGINAL", "DEFAULT" and "----KADMA" (1 each), BEFORE "TRUE" (1): data slips that never match. xxxDARGA, xZAKEF_KATON and xTIPCHA are disabled. | none expected |
| CONTEXT `@DISP="MUNACH"` (1) | | unknown to attrHolds, so the context never matches (with a diagnostic) | 1 context |
| nested `CONTEXT/CONTEXT` (2) | | not evaluated (IGNORED-DELIBERATELY, context.ts:96, "§11.2") | 2 contexts |
| TROPEDEF style flags | ASSIMILATE_RHYTHM, TRUNCATE_EXTRA_UPBEATS, ADJUST_HIGH_MILEIL_LAST_NOTE (events.ts:90–92) | ASSIMILATE_PITCH 75 (all False), xPITCHBEND 1 (disabled). PREFER_FLATS: USED since 2026-12-05 (staff/model.ts staffSpelling) | — |
| NOTE `@PITCH` / `@DURATION` | every value (pitch.ts pitchNumber; allocate.ts durationToken on the integer) | "" ×50 each (the same empty NOTEs): code 8 is substituted with a diagnostic (allocate.ts:60); the pitch has none | data quirk |
| prayers `O6`/`NO6` | digit 15, "Between Rosh Hashanah and Yom Kippur" (tefSpeak.ts:79) | every other digit: 773 verses (120 files) | ranked #5 |
| tutorial page placeholders | `%X%` and `%HEB_CHARS_X%` (page.ts:22); `%HEB_VALUE_X%` in the exercise lines (exercises.ts:53); `%NOTE_X%` becomes nothing in every style (page.ts; b25 5, b28 3) | LESSON_NOTES is not shown (IGNORED-DELIBERATELY) | see the end |
| tropenames3 CHR context variants | every `*_VALUE` (names.ts:24 CTX_ATTR) | their `*_HEB_VALUE` / `*_CHAR_VALUE` | ranked #15 |
| sedrot range attributes | every range-like value (sedrot.ts:71), RnNOTE in any case (R2Note too, sedrot.ts:81) | — | — |

---

## Per file

Counts are occurrences, and "files" is the number of files the item occurs in. Evidence is file:line.

### encodings/sedrot.xml (1 file; 95 READING, 1,295 OPTION, 107 HAFTARAH)

| Item | Count | Status | Evidence / what it drives |
|---|---|---|---|
| READING @NAME | 95 | USED | sedrot.ts:57: reading list, calendar matching (schedule.ts) |
| OPTION / HAFTARAH elements | 1,295 / 107 | USED | sedrot.ts:62 |
| @TYPE (8 values) | 1,295 + 107 | USED | sedrot.ts:84: category, melody TYPE, Maftir attach (sedrot.ts:117) |
| @NAME | 1,295 + 107 | USED | option labels; calendar option names (schedule.ts) |
| @CYCLE (0–5, 1STT … 3SSS: 18 values) | 880 | USED | picker.ts:281, 328–331 (triennial years and variants), sedrot.ts:116 |
| @WRAPPED (TRUE / False / FALSE) | 1,295 + 107 | USED | sedrot.ts:89 → layout.ts:228 paragraph layout |
| KOHEN … MAFTIR, R1 … R6, CHATANHATORAH, CHATANBEREISHEETBARA | 597 … 1 | USED | sedrot.ts:71–83: tabs (PART_ORDER, LABELS); CHATANBEREISHEETBARA also passages.ts:16 |
| @STDMAFTIR | 125 | USED | sedrot.ts:138 "Use annual maftir" (selection.ts) |
| @SPECIAL (OPTION and HAFTARAH tags) | 230 + 22 | USED | schedule.ts:333 and picker.ts:282, matched against shabbatSpecials tags (schedule.ts:71) |
| @R1NOTE, R2NOTE, R2Note, R3NOTE, R5NOTE | 1 + 29 + 1 + 8 + 1 | USED | sedrot.ts:81 → layout.ts:272 heading |
| @TYPEAUX | 2 | USED since 2026-12-05 | auxMelody.ts auxType → events.ts auxRuns, HearPanel second row |
| @DAY | 189 | **UNUSED** | nothing visible |
| @xSPECIAL | 3 | NOTHING | disabled spelling |

### encodings/custom sedrot.xml, custom/*.xml

`custom sedrot.xml` is an empty `<READINGS/>` and is not loaded: custom readings live in the browser
(src/ui/custom/customStore.ts). custom/*.xml (2 files and SHA256SUMS) are reference captures of the original's save format,
used as test fixtures (tests/unit/m11-custom.test.ts). The same schema (READING @NAME, TYPE, WRAPPED, KOHEN … R2) is
USED by import (custom.ts:172–178). WRAPPED is rewritten from the type rather than read.

### encodings/training.xml (6 TRAINING, 197 OPTION)

| Item | Count | Status | Evidence |
|---|---|---|---|
| TRAINING @NAME | 6 | USED | training.ts:73: set names |
| OPTION @TYPE (9 values) | 197 | USED | training.ts:62: the melody TYPE that chants the exercises |
| @TUTORIAL (LESSON / FLASHCARD) | 197 | USED | training.ts:55 |
| @TWOLINE | 161 | USED | training.ts:64 → TutorView.tsx:137 |
| @LESSONWINDOW | 197 | USED | training.ts:59 |
| @WRAPPED (TRUE / FALSE / MULTI) | 197 | USED | training.ts:107 → TutorView.tsx:137 |
| @DISPLAY (FALSE / TRUE / True) | 110 | USED | training.ts:65: listed lessons |
| @NAME | 197 | USED | dialog and heading. 1 hidden lesson's NAME holds `%TIPCHA% %MUNACH%`, unfilled but never shown (hidden) |
| @L1 / @R1 | 197 / 159 | USED | training.ts:57, 69 → page and exercise URLs |
| @FORCEBOOK / FORCECHAPTER / FORCEVERSE | 3 each | **UNUSED** | ranked #7 |
| @CUSTOM | 1 | **UNUSED** | nothing visible |

### encodings/tropedef.xml (67 styles), tropedef megillot.xml (11, root-less), tropedef Tehillim.xml (1, root-less)

| Item | Count (tropedef / megillot / Tehillim) | Status | Evidence |
|---|---|---|---|
| TROPEDEF @NAME, @TYPE | 67 / 11 / 1 | USED | styles.ts:39 (styles per TYPE), the melody picker |
| @ENCODING | 67 / 11 / 1 | USED | App.tsx:566, TutorView.tsx:107: the trope-name tradition |
| @PITCHBEND | 67 / 11 / 1 | USED | pitch.ts:57 transposition; staff bend App.tsx:506 |
| @AUDIOPITCHBEND | 55 / 0 / 0 | USED | pitch.ts:57 |
| @KEY | 67 / 9 / 1 | IGNORED-DELIBERATELY | pitch.ts:55 ("KEY does not enter (spelling only)"); model.ts:53 ("No key signature on any staff seen") |
| @DESCRIPTION | 66 / 11 / 1 | USED | melodyHelp.ts:15: Melody descriptions window |
| @ASSIMILATE_RHYTHM | 67 / 9 / 1 | USED | events.ts:90 |
| @TRUNCATE_EXTRA_UPBEATS | 7 / 0 / 1 | USED | events.ts:91 |
| @ADJUST_HIGH_MILEIL_LAST_NOTE | 8 / 0 / 0 | USED | events.ts:92 |
| @ASSIMILATE_PITCH | 65 / 9 / 1 | **UNUSED** | all False |
| @PREFER_FLATS | 4 / 1 / 0 | USED (2026-12-05) | staff/model.ts staffSpelling → staffPitch |
| @xPITCHBEND | 1 / 0 / 0 | NOTHING | disabled |
| LESSON_NOTES/NOTE (@NAME, text) | 440 / 66 / 8 | IGNORED-DELIBERATELY (2026-12-05) | the original never shows a note (reference b25 5: 3B blank in Common Melody and J.Jacobson; b28 3: 4B's two notes blank). Parsed into Style.lessonNotes, never read: `--check` row |
| MELODIES/MELODY @LOC, @STARTWORD, @ENDWORD | 861 / 210 / 0 | USED | passages.ts:45, 49, 79 |
| MELODY @TYPE="TIP", @TIP | 797 / 2 | USED | passages.ts:74 → underline and status tip (App.tsx:567) |
| MELODY @TYPE="ATTRIB", @VALUE | 64 / 168 | USED (partially) | passages.ts:41 → events.ts:76 |
| MELODY @TYPE="MELODY" | 0 / 40 | IN PROGRESS | branch melody-kind |
| TROPE @NAME | 2,301 / 346 / 33 | USED | context.ts:132. Includes 476 blessing codes V01 … Vl185 (units.ts:135, tropeNames.ts) and 42 megillot LOC names (IN PROGRESS) |
| TROPE @DISP | 143 / 0 / 15 | **UNUSED** (parsed, never read) | ranked #12 |
| TROPE @IS ("GALGAL") | 0 / 0 / 1 | **UNUSED** (parsed, never read) | nothing visible |
| TROPE text "foo" | 1 / 0 / 0 | NOTHING | editor's note |
| CONTEXT @DEFAULT | 2,302 / 306 / 33 | USED | context.ts:94 |
| CONTEXT @BEFORE, @AFTER, @BEFORE_BEFORE, @AFTER_AFTER | 1,368 / 200 / 11; 246 / 134 / 9; 115 / 4 / 0; 4 / 21 / 1 | USED (partially) | context.ts:44–56 |
| CONTEXT @TROPE_GROUP / @TROPEGROUP | 244 + 14 / 44 + 2 / 5 | USED (partially) | context.ts:57 |
| CONTEXT @ON_ONE_WORD, @MONOSYLLABIC, @MONOSYLLABLE, @MILEIL | 11, 8, 1, 2 / 3 / 0 | USED | context.ts:63–68 |
| CONTEXT @END_OF_ALIYAH, @END_OF_BOOK, @END_OF_CHAPTER | 225, 100, 0 / 3, 0, 25 / 0 | USED | context.ts:69–71 ← units.ts flags |
| CONTEXT @IN_CREATION_DAY | 64 / 0 / 0 | USED | playFrom.ts:54 (Simchat Torah, passages.ts:19) |
| CONTEXT @ATTRIB | 38 / 1,009 / 0 | USED (partially) | context.ts:78, 112 |
| CONTEXT @SONG_OF_MOSES | 456 / 0 / 0 | **UNUSED** (no producer) | ranked #2 |
| CONTEXT @IN_JOURNEY | 202 / 0 / 0 | **UNUSED** (no producer) | ranked #3 |
| CONTEXT @IS / @is | 0 / 0 / 3 + 2 | USED (as a label that always holds) | context.ts:76 |
| CONTEXT @DISP | 1 / 0 / 0 | partially: the context never matches | see the partial table |
| CONTEXT/CONTEXT (nested) | 2 / 0 / 0 | IGNORED-DELIBERATELY | context.ts:96 |
| NOTE @PITCH, @DURATION, @UPBEAT | 16,598 / 4,952 / 207 | USED | allocate.ts:106–112, events.ts:170 |
| NOTE @CONTINUE, @EXTRA | CONTINUE 2, EXTRA 4 / CONTINUE 17 / 0 | CONTINUE **UNUSED** (parsed, never read), ranked #10; EXTRA USED since 2026-12-07 | allocate.ts R-EXTRA |
| COMMENT / Comment, TROPE/COMMENT | 63 + 16 + 108 + 39 / 14 + 11 + 3 / 1 + 2 | NOTHING (editor's notes) | TROPE/COMMENT "Should be Before MUNACH_LEGARMEH" ×39 is cited as evidence for rule L1 (context.ts:39–43) |

### encodings/tropenames3.xml (16 TRADITION, 509 CHR)

| Item | Count | Status | Evidence |
|---|---|---|---|
| root TROPENAMES @NAME/@VALUE/@HEB_VALUE/@ON_ONE_WORD_BEFORE_PESIK_VALUE | 1 each | USED | names.ts:48–50, hebNames.ts:21–22 |
| root @HEB_CHAR_VALUE, @ON_ONE_WORD_BEFORE_PESIK_HEB_VALUE | 1 each | UNUSED | nothing visible / ranked #15 |
| TRADITION @NAME | 16 | USED | names.ts:59 (tradition = style ENCODING) |
| CHR @NAME, @VALUE | 509 | USED | names.ts:66, 76: trope names in the status bar, tutorials, colours |
| CHR @HEB_VALUE | 509 | USED | hebNames.ts:33 → tutorials `%HEB_CHARS_X%`, `%HEB_VALUE_X%` |
| CHR @HEB_CHAR_VALUE | 509 | **UNUSED** (evidence for tgbt.ts only) | nothing visible |
| CHR context variants `ON_ONE_WORD_BEFORE_X_VALUE`, `BEFORE_X_VALUE`, `AFTER_X_VALUE` … (every BEFORE_, AFTER_ and ON_ONE_WORD_ kind) | 1–6 each | USED | names.ts:24 CTX_ATTR → StatusBar.tsx:35 |
| CHR `ON_ONE_WORD_BEFORE_PESIK_VALUE` | 6 | USED | names.ts:79 |
| their `…_HEB_VALUE` / `…_CHAR_VALUE` twins | 1–6 each | **UNUSED** | ranked #15 |
| TRADITION @COMMENT, CHR @DONE | 1, 4 | NOTHING | editor's notes |

### tutorials/** (117 .htm, 115 .txt)

| Item | Count | Status | Evidence |
|---|---|---|---|
| pages named by training L1 (116) | 116 | USED | TutorView.tsx:114, sanitize.ts |
| exercise files named by R1 (104) | 104 | USED | TutorView.tsx:137, exercises.ts |
| `.htm` `%X%` / `%HEB_CHARS_X%` | 821 of 841 tokens | USED | page.ts:22 |
| `.htm` `%NOTE_X%` | 19 (18 pages, 17 names) | USED (2026-12-05: blanked) | tutor/page.ts fillPlaceholders → nothing, in every style (b25 5, b28 3) |
| `.txt` `%HEB_VALUE_X%` | 2,264 | USED | exercises.ts:53 |
| files training.xml never names | 11 | UNUSED | nothing visible (listed above) |

### help/** (19 .html, 148 images, uhtoc.xml, uhindex.xml, README, SHA256SUMS)

Everything is USED. uhtoc chapter/page @name, @source, @key and @desc are read at guide.ts:80–87, and uhindex topic @name
and @source at guide.ts:97. Every image is referenced by a page, which HelpViewer renders. Activating-TT6.html is not in
the TOC but is linked from Installing-TT6.html. helpbook @name="Default" is NOTHING. The README and SHA256SUMS are docs.

### media/** (24 files)

| Item | Status | Evidence |
|---|---|---|
| Intro.mas | USED | media.ts:20 (export intro track, exportAudio.ts:101) |
| tutor-icons/Tutorial*.bmp (mask too) | USED | media.ts:12 |
| tutor-icons/TutorialNote*.bmp | IGNORED-DELIBERATELY | static-assets-plugin.ts: "never opened by the original (reference msg 50739)" |
| controls/*-Blue-Arrow*.bmp, HebStop.bmp | USED | controls.ts:23–36 |
| controls/HebPlay.bmp, HebRec.bmp | IGNORED-DELIBERATELY | controls.ts:15–16 (not the shots' Play; no Rec control) |
| README.txt, WavReadMe.txt, SHA256SUMS, spectrogram png | NOTHING | docs |

### readings.jsonl (12,175 rows)

| Key | Status | Evidence |
|---|---|---|
| idx, book, chapter, verse, text, xlat | USED | readings.ts (ReadingsDb), the text and English panes, the melody |
| text `~yN` repeat rows | USED | readings.ts:23 (tt-b16) |
| book `cls` (133 rows) | **UNUSED** (unreachable) | nothing visible |
| length, alt_idx, alt_tag | UNUSED / NOTHING | redundant; −1 or "" throughout (null on 31 rows) |

### prayers/** (1,940 files), services.json (41 services, 2,358 selections), prayers-index.jsonl

| Item | Count (files) | Status | Evidence |
|---|---|---|---|
| Song @Name, @DName, @HName | 1,922 | USED | PrayerView.tsx:384 (title) |
| Song @Desc | 1,922 | USED | PrayerView.tsx:374 "About this prayer" |
| Song @JustMelody, @Description (motif files) | 18 | USED | play.ts:55, PrayerView.tsx:362 |
| Song @Nusach | 1,922 | **UNUSED** | constant |
| Song @ShowScore, @AllowMusicPrinting, @AllowAudioRecording, @ShowTropes | 1,455, 1,454, 1,454, 66 | **UNUSED** | ranked #8 |
| Song @O1 … @NO7 | 1,393 (only O4 non-zero, 19 files) | UNUSED | as for the verse strings |
| Song @V, @Eng, @Heb; Music @Name="Foo" | 1; 16 | NOTHING | stray |
| Verse @V, @Heb, @Eng | 17,985 | USED | text.ts, chant.ts |
| Verse @Desc | 17,577 | USED | text.ts:130: the rubric above the row |
| Verse @Src | 17,892 | USED | PrayerView.tsx:226: Source |
| Verse @Chaz, @Cong | 9,698, 5,552 | USED | tefSpeak.ts:89–90, 183; text.ts:137 "-Cong" |
| Verse @O6 / @NO6 | 17,605 / 16,950 | USED (digit 15 only) | tefSpeak.ts:92–94; PrayerView.tsx:94 colour |
| Verse @O1–O5, @O7 | 191 non-zero verses | **UNUSED** | ranked #5 |
| Verse @Opt | 15,245 (888 non-empty) | IGNORED-DELIBERATELY | text.ts:14; PRAYERS.md §6: "Opt (Congregation responds:) is not shown" (observed) |
| Verse @NOpt | 15,178 (40 non-empty) | **UNUSED** | nothing visible |
| Verse @Resp | 1,521 (370) | **UNUSED** | ranked #6 |
| Verse @NewPar | 3,970 (1,904) | **UNUSED** | ranked #9 |
| Verse @VerseStarts / @VerseEnds | 16,751 / 16,792 | **UNUSED** | nothing visible |
| Elem @Idx, @Dur, @Pitch, @Lyr_Idx | 485,317 | USED | chant.ts:73–92 (dur2ms, normalizePitch) |
| Elem @Motif_Tag | 20,352 non-empty | USED | text.ts:116, staff.ts:131: nusach symbols |
| Elem @EOP="MINOR" | 15,904 | USED | text.ts:110, 117: phrase bars |
| Elem @Time_Sig_Num / @Time_Sig_Den | 1,868 (518) | USED | prayers/staff.ts:63 |
| Elem @BPM | 15 (12) | IGNORED-DELIBERATELY | PRAYERS.md §2: "the 15 BPM attributes are ignored for now" |
| Elem @Upbeat, @Key_Sig | 104 TRUE; 55 | **UNUSED** | ranked #13 |
| Elem @Syl_Start / @Syl_End, @Pivot / @Carry | 485,317 | **UNUSED** / NOTHING | redundant with Lyr_Idx; constant FALSE |
| services Service_Idx, Order, Name, Description | 41 | USED | picker.ts:8–19, persistence |
| services Service_Denomination, Service_Day | 41 | USED | options.ts:83–84 (the prayer-book filter) |
| services Service_Nusach, Siddur, Shul, Time, Creator_ID, Svc_Date | 41 | **UNUSED** | nothing visible |
| selections Is_Header, Display_Name, Prayer_Name, Motif_Name, Selection_Idx | 2,358 | USED | catalog.ts sections; PrayerView.tsx:126, 336, 345 |
| selections Service_Selection_Prayer_Description | 495 non-empty | **UNUSED** | ranked #14 |
| selections Default_Selection | "?" ×2,358 | **UNUSED** | constant |
| prayers-index.jsonl (name, file, nusach…description all null, def_length) | 1,940 rows | **UNUSED** (never loaded) | derived index |

---

## 2026-12-05: #1 `%NOTE_X%` and #11 PREFER_FLATS made USED (branch lesson-notes)

`--check` now has **29 rows** (was 32), all ok, exit 0; `--check-red` still exits 1. Each removed row went red on the
gate first (the reader regex found the new consumer), then left the list.

**#1 `%NOTE_X%` ← LESSON_NOTES/NOTE.** Recount: **19** placeholders (not 20) in 18 pages, **17** distinct names (not 20),
reached by 55 lessons in all 5 tutorial sets. Of the 17, **9** have a NOTE in some style and **8** in none
(END_OF_ALIYAH_MELODY, END_OF_BOOK_MELODY, END_OF_CHAPTER_MELODY, END_OF_READING_MELODY, GERESH_PHRASES,
PAZER_AND_TELISHA_GEDOLA_MELODIES, RARE_TROPES_MELODY, TEVIR_PHRASES), not 11 and 9.

- **The fill.** The tutor fills `%NOTE_X%` with the lesson style's NOTE: the user's style for the lesson's TYPE, else
  the TYPE's default (App.tsx tutorStyle). The note is escaped, and its own `%X%` names are then filled in the style's
  tradition (src/core/tutor/page.ts lessonPageNames, used by TutorView).
- **Markup.** The notes are plain ASCII prose with no markup: none of the 514 holds `<`, `>` or `&`, which the test
  checks. The filled page still goes through sanitizeTutorialHtml.
- **No note.** Where the style has no NOTE of that name, the placeholder becomes **nothing**, UNVERIFIED (reference batch 25
  item 5). Before, the raw `NOTE_SOF_PASUK_MELODY` was printed. No text is invented.
- **The gaps depend on the style**, not only on the 8 names. They are pinned in tests/corpus/lesson-notes.test.ts:
  - The Torah default (Common Melody) and Chabad have ADVANCED_ZAKEF_KATON_MELODY but no SOF_PASUK_MELODY, so 3B is
    blank for them.
  - Most Haftarah styles have SEGOL_MELODY where 10B asks for SEGOL_PHRASES (17 of 25 Haftarah styles, the default
    included).
  - TELISHA_GEDOLA is in 4 Sephardic styles only.
- **Naming.** Under ASHKENAZ-COMMON NAMES `%ZAKEF%` is "MUNACH", so 4B's note reads "the MUNACH trope looks just like
  the MUNACH". That is the data's naming.

**#11 PREFER_FLATS.** At PITCHBEND 0 the staff spelled each token as written, and after a bend it spelled with flats, so
the flag could only matter for sharp tokens at bend 0. The one TRUE style (N.Schwartz High Holy Days high key,
PITCHBEND 0) has `D#` ×6, which were drawn D♯5. Now staffSpelling(style) carries the flag, and with it a sharp token is
drawn as the flat of its pitch (E♭5). FALSE (4 styles) and absent keep the token's spelling. UNVERIFIED (R-STAFF-ACC):
we have no shot of that style's staff. The tutor's exercise staff (ui/tutor/exerciseChant.ts exerciseStaff) passes
neither the bend nor the spelling. That was already so, and this change leaves it.

Reference questions:

- (a) Batch 25 item 5: what a `%NOTE_X%` with no note shows (e.g. 8B "Tevir phrases", or 3B under Torah Common Melody).
- (b) Whether 10B under Haftarah Common Melody shows the SEGOL_MELODY note. That would need a name mapping we do not
  have.
- (c) A staff shot of N.Schwartz High Holy Days high key with a `D#` note (E♭ or D♯?), and one of Torah Common Melody's
  `g#` (G♯ or A♭?, R-STAFF-ACC).

---

## 2026-12-05: `%NOTE_X%` is blank in every style; LESSON_NOTES/NOTE is IGNORED-DELIBERATELY (branch notes-empty)

The reference answered question (a) above, and the answer reverses the fill. **The original never shows a LESSON_NOTES
note**, even where the style's data has one:

- **b25 item 5** (shots/b25/5-sofpasuk-lesson-*-text.png): Torah "Sof-Pasuk Phrases", page 3B. The
  `%NOTE_SOF_PASUK_MELODY%` paragraph is a blank line in Common Melody (no such note) **and** in J.Jacobson (which has
  one). The style still changes the page (SOF PASUK vs SILLUQ).
- **b28 item 3** (shots/b28/3-4B-text-full.png): "Basic Zakef-Katon Phrases", page 4B, Common Melody, which has both
  notes. `%NOTE_BASIC_ZAKEF_KATON_MELODY%` is a blank line. `%NOTE_DOUBLE_PASHTA%` draws nothing. The sentence "Note
  that the … trope looks just like the …" is nowhere on the page.

So every `%NOTE_X%` becomes the empty string, whatever the style, and its paragraph stays, empty
(src/core/tutor/page.ts fillPlaceholders). The fill path (PageNames.note and the lessonNotes lookup) is gone.
LESSON_NOTES/NOTE is still parsed into Style.lessonNotes, and nothing in the app reads it. The test uses it to check
that no note's text reaches a page. Its `--check` row is back, now as IGNORED-DELIBERATELY: **30 rows**, all ok, exit 0.
With the old page.ts in place the row goes red (`readers 1 (src/core/tutor/page.ts)`, GATE FAILED).

tests/corpus/lesson-notes.test.ts now checks every lesson page with a `%NOTE_` (55 lessons, 18 pages, 17 names) under
every style of its TYPE. No `NOTE_` survives, and no run of 12 or more characters from any of that style's notes is on
the page. A run that the raw page already holds is skipped (7A's "is followed by"). The test also checks the b28 4B
and b25 3B cases by name and counts their blank paragraphs. It went red against the fill (3 of 5 tests). The per-style
gap table and the "MUNACH trope looks just like the MUNACH" naming note above no longer apply. Reference questions (a) and
(b) are answered: nothing is shown. PREFER_FLATS (#11) is unchanged.


## 2026-12-05 #2 SONG_OF_MOSES used, #3 IN_JOURNEY checked (reference b25 1–2)

- **#2 SONG_OF_MOSES: USED for `TRUE` only** (core/melody/passages.ts songOfMosesAttribs; the --check row is gone, since
  the reader is real). Where the Song is in the data: the style's MELODY `TYPE="TIP"` entries "Chanted with 'Song of Moses'
  melody." (Exo 14:29, 14:31, 15:1–21). They are the same entries that already gave the underline and the status note.
  Their STARTWORD/ENDWORD count lettered words (R-MELODY-WORDS, which also fixes the underline: Exo 15:1 now runs to
  בַּיָּם).
  - `TRUE` (7 styles): every TIP word. UNVERIFIED.
  - The named values are still UNSET: Chabad (Common Melody, Chabad) and the 6 Binder values (14 styles). Which word takes
    which is in no data file. Golden b25-1 shows the Chabad assignment (docs/OBSERVED.md), but it is not fitted
    (R-SONG-VALUES), so Common Melody's Song is ratcheted, not equal.
- **#3 IN_JOURNEY: still UNUSED** (gate row kept, `--check` passes). The JOURNEYS path through MELODY ATTRIB is VERIFIED
  for Jacobson in Num 33 (golden b25-2, byte for byte, with R-ATTRIB-FIRST). Its spans are the data's: JOURNEYS1/2
  alternate by verse over NUM33:11–46 (32 entries; 33:14 only w1–4; 33:21–44 written STARTWORD="0"). They do not cover
  33:1–10 or 47–49, and the capture sings those verses plainly. IN_JOURNEY sung there instead is red, and so is IN_JOURNEY
  in place of JOURNEYS. So in Num 33 under Jacobson, nothing the capture shows switches IN_JOURNEY on.
- Reference questions:
  - (d) A capture of the Song under a Binder-valued style (Avery/Binder, Exo 14:30–15:21), which would decide the 6 Binder
    values.
  - (e) A runtime trace of b25 1 (which SONG_OF_MOSES context or value the original applies per word), or the data it
    reads that value from (R-SONG-VALUES).
  - (f) A capture of Num 10:15–27 (Weisberg's "Journeys" TIPs) to find what sets IN_JOURNEY.

## 2026-12-05: #4 sedrot `TYPEAUX` made USED (branch eichah-haft, reference batch 25 item 3)

- **The data.** Each of the two haftarot is TWO options of its reading: one with `TYPEAUX="Eichah"`, one without (D'varim
  `<HAFTARAH>` "Haftarah - Eichah Melody" / "Haftarah - Standard melody", ISA1:1-1:27; Tisha B'Av `<OPTION>`
  "Haftarat Tisha B'Av-Shacharit-Standard Melody" / "…-Eichah Melody", JER8:13-9:23). The picker already listed both
  lines (b25 3a/3c-picker). TYPEAUX names the tropedef TYPE of the second melody.
- **What you hear.** With a TYPEAUX option open, a second row "Eichah / Melody:" lists the Eichah styles, the TYPE's
  choice (prefs.styles.Eichah, shared with Megillat Eichah; default "Ashkenazic - Spiro"). Standard options: no row.
- **The banner** is D'varim's R1NOTE, already shown as a section note (layout.ts heading). Tisha B'Av has no R1NOTE.
- **Which verses.** No attribute says it. The original's tutorial page H19 (tutorials/H19.htm) says: D'varim "all but
  the first and last verses", Tisha B'Av "all but the last two verses". auxMelody.ts STANDARD_ENDS holds these two
  counts, keyed by the R1 range. All four captures match it byte for byte (tests/corpus/speak-b25-eichah.test.ts).
- **How the Eichah verses sound** (events.ts auxRuns): Spiro's TROPEs and contexts, the Haftarah style's flags
  (ASSIMILATE_RHYTHM True), and from the first Eichah verse to the end every note at T = the Haftarah style's
  AUDIOPITCHBEND (+2). The pitch formula is one observation (R-EICHAH-T): reference question.
- `scripts/data-coverage.ts --check`: the TYPEAUX row went red once the reader existed ("FAIL corpus 2 readers 1
  (src/core/melody/auxMelody.ts)"), then the row left the list.


## 2026-12-05: #2 SONG_OF_MOSES fully USED: the named values (reference batch 31, runtime probe)

- **#2 SONG_OF_MOSES: USED for every value.** The named Chabad values (Common Melody, Chabad) and the 6 Binder values
  (14 styles) come from no data file. The original applies a fixed per-word table, measured by the reference's runtime probe
  (b31 1a/1b) and transcribed as `src/data/song-of-moses.json` (core/melody/passages.ts songOfMosesAttribs). Gated byte
  for byte in Common Melody and Avery/Binder (b31 2a/2b, and b25-1). The other 13 Binder-tag styles and Chabad use the
  measured tables UNVERIFIED (R-SONG-VALUES-OTHER-STYLES). `TRUE` is unchanged (UNVERIFIED, R-SONG-TRUE). Reference questions
  (d) and (e) above are answered. Still open: the same probe under a second Binder style and under Chabad.
- `scripts/data-coverage.ts --check`: still passes ("all 28 UNUSED items proven"). SONG_OF_MOSES has had no row since b25.

## 2026-12-05: #3 IN_JOURNEY still UNUSED, now with a capture (reference batch 31 item 3a)

- Golden b31-3a (Weisberg, Num 10:15–34) shows IN_JOURNEY sung, but no data field produces it. Weisberg's Journeys
  entries are value-less TIPs, and 5 Binder-family styles have IN_JOURNEY contexts and no entries. The flip evidence and
  the pin are in docs/M2-RESEARCH.md R-JOURNEY-VALUES. The `--check` row stays (no reader); the gate is a ratchet.
- MELODY ATTRIB JOURNEYS1/2 now also gives its status note (b31 3b), as EICHAH and INVITATIONAL do.

## 2026-12-05: #3 IN_JOURNEY USED (reference batch 35, runtime probe)

- **#3 IN_JOURNEY: USED.** The values ("1"/"2") come from no data file. The original applies a fixed per-word table
  over Num 10:15–27 and 33:11–47, measured by the reference's b35 runtime probe in Weisberg and Binder (identical). It is
  transcribed as `src/data/journeys.json` (core/melody/passages.ts journeysAttribs) and applied in all 14 styles that
  have IN_JOURNEY contexts. Gated byte for byte in Weisberg and Binder (b35, b31-3a). The other 12 are UNVERIFIED
  (R-JOURNEY-VALUES-OTHER-STYLES). The "5 Binder-family styles with no entries" above was wrong: they have the same
  TIPs, labelled 'Festive'.
- `scripts/data-coverage.ts --check`: the IN_JOURNEY row went red once the reader existed, then left the list. The
  remaining FAIL (prayers @VerseStarts/@VerseEnds, read by src/ui/prayers/staff.ts since b33 4) was already on main.

## 2026-12-05: Verse @VerseStarts is USED; the audit joins the merge gate

- prayers Verse `@VerseStarts` is read by `src/ui/prayers/staff.ts` since b33 4 (a verse starts with a capital only when
  VerseStarts="TRUE"). Its UNUSED row is gone from `scripts/data-coverage.ts`. `@VerseEnds` is still not read (it was in the
  same row; nothing visible depends on it yet).
- `data-coverage --check` went red on main with b33 and nobody saw it, because no gate ran it. `scripts/full-suite.sh` now
  runs it and goes RED when it fails.

## 2026-12-07: reference b28 answers questions (b) and (c) of #1/#11

- (b) 10B under Haftarah Common Melody shows nothing in the `%NOTE_SEGOL_PHRASES%` slot. It does not show the
  SEGOL_MELODY note (shots/b28/1-segol-p2-text.png).
- (c) N.Schwartz draws its `D#` as E♭5 (TRUE, as ours already did). Torah Common Melody, which has no PREFER_FLATS, draws
  `g#` as A♭4. So `staffSpelling` now treats an absent flag as TRUE, and only FALSE draws sharps. R-STAFF-ACC is verified
  for these two styles. See OBSERVED.md 2026-12-07 b28.
