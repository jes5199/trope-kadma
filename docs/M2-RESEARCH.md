# M2 research notes

Open questions and derived rules for M2 (plan `docs/superpowers/plans/2026-11-23-m2-instrument-playback.md`).
Each row gives the hypothesis or rule, its evidence, what would settle it, and its bead.

## R-SYL: syllabifier (vowel sound, boundaries, stress)

**Status (Task 6):** `src/core/syllables/{vowelSound,syllabify,stress}.ts` match the golden DECtalk
string on **all 4,513 syllables of Gen 1:1–6:8** (146 verses). That covers count, vowel and stress, verse by verse. The 118 syllables
of 1:1–1:5 are the blocking gate (`tests/unit/syllabify.test.ts` against the hand-labelled fixture, and
`tests/corpus/syllables-golden.test.ts`). The 1,120 syllables of 1:1–2:3 and the 3,393 of 2:4–6:8 are ratchets
against `tests/fixtures/golden/m2-known-diffs.json#syllables`. **Both ratchets start at 0 entries.**

The rules were derived from the golden string. Every word of 1:1–6:8 was aligned to its golden syllables,
each shewa / qamats was tabulated by context, and the simplest rule that explained the whole table was kept. There
is no word-level exception table. The only special-cased words are the divine name (N1), a documented
phenomenon: IsNameOfHashem (`01e56a17`, sibling TROPE-TO-VOICE §10) and the qere perpetuum.

Evidence counts: `npx tsx scripts/syllables-evidence.ts` prints, for every rule id (the `trace` ids in the
code), how often it decides something in the golden range and in the whole corpus. The counts below were
produced by that script. A rule with 0 golden uses is **UNVERIFIED**; bead `tt-z46` tracks them.

### Model

- **One unit per word, prefixes included.** The HebChar capture (sibling
  `feasibility:docs/evidence/hebchar-syllabicate-capture.txt`) is Deut 33:1–2, word by word. Its arrays are 0-based,
  and index 0 is never dumped: `):A$ER`, which has no prefix, is `len=2`, with `$` at i=1. On that reading the prefixed words
  count their prefix. `W:/ZO)T` has len 3 (4 letters), `HA/B.:RFKFH` len 4 (5 letters), `LI/P:N"Y` len 3 (4 letters).
  So the prefix is index 0 of the same array, and the prefix decides the shewa after it: `LI/P:N"Y` has a
  *silent* P:. This **corrects** NOTATION-GRAMMAR's "Syllabicate runs once per morpheme". In this model `/` matters
  only for W7's conjunction shureq (`W./`).
- A letter is a nucleus iff its resolved VowelSound is non-empty. A syllable opens at its nucleus letter. A
  shureq takes a preceding vowelless letter as its onset (`TOHW.` → TO | HW.). A furtive patach is its own syllable.
  The capture's StartOfSyllable flags for chars 1..N are reproduced exactly (15 words, unit test).
- The syllabifier hints `]+` / `]-` are honoured first (NOTATION-RULINGS: 335 + 892 after `:`, 293 + 136 after `F`).

### Vowel rules

| Id | Rule | Golden uses (1:1–6:8) | Corpus uses | Status |
|---|---|---:|---:|---|
| V1 | Vowel → sound: A F → AH, E → EH, `"` → EY, I → IY, O → O, U and shureq W. → U, :A → A1, :E → E1, :F → O, vocal `:` → AX | all | all | ✔ (except :F: 0 golden; UNVERIFIED) |
| V2 | Matres and quiescents carry no nucleus (bare Y after I/"/E, W after O, final H, quiescent `)`): a letter with no vowel mark is never a nucleus, except a shureq | all | all | ✔ |
| V3 | A chatef under a non-guttural reads AX (`W.75/Z:AHA91B` → U AX AH', 2:12) | 2 | 197 | ✔ (2 cases) |
| V4 | Furtive patach: a final X ( H. with patach after another vowel is its own syllable (`W:/R74W.XA` → AX 'U AH) | 23 | 1,365 | ✔ |
| H1 | `]+` / `]-` after `:` force vocal / silent | 11 | 1,294 | ✔ |
| H2 | `]+` / `]-` after `F` force qatan / gadol | 4 (`]+`) | 433 | ✔ `]+`; `]-` UNVERIFIED (0 golden) |
| W1 | A shewa that starts its maqaf sub-word, or has no vowel before it, is vocal | 280 | 30,225 | ✔ |
| W2 | A shewa with no vowel after it in its sub-word is silent (final K:, `WA/Y.A94R:)`, double final shewa) | 53 | 3,398 | ✔ |
| W3/W4 | Two shewas in a row: the first is silent, the second vocal (`YI$:R:C74W.`, `MAX:$:BO74T`) | 5 | 1,414 | ✔ |
| W5 | A shewa under a dagesh right after a vowel (dagesh forte, also after the article or `MI/`) is vocal (`HA/M.:)OROT`, `MI/P.:RIY`) | 27 | 3,076 | ✔ |
| W6 | A shewa right after the stressed vowel is silent (`LF92Y:LFH` → 'AH AH) | 11 | 1,921 | ✔ |
| W7 | Otherwise the vowel before (quiescent letters skipped) decides. **Long → vocal:** qamats with meteg, tsere, holam, stem shureq, qibbuts with meteg, hiriq-yod. **Short → silent:** patach and hiriq even with meteg (`WA75/Y:HIY` ×38, `YI75H:YEH` ×14), segol, qamats without meteg (= qatan), and the conjunction `W./` (×47: `W./L:/MIQ:W"H` → U L \| M IY K \| V EY) | 280 | 27,277 | ✔ for A, A+meteg, I, I+meteg, E, F+meteg (11), "+meteg (4), O (1), O+meteg (8), W. (2), W./ (47). **UNVERIFIED** (0 golden): " without meteg, hiriq-yod, qibbuts with or without meteg, E+meteg |
| Q1 | Qamats in an unstressed closed syllable without meteg is qatan (`K.FL-` → K O L) | 51 | 3,380 | ✔ |
| Q2 | …but not before a quiescent `)`, a bare Y, a final mater H, or a shureq's onset (`QF74RF)`, `)FR70W.R`) | 39 | 3,697 | ✔ |
| N1 | Divine name: Y:HWFH and its variants read **Adonai** (A1 O 'AH). With a vowelled prefix and an unpointed yod, the prefix vowel reads A1 and the yod is silent (Gen 4:3 `LA75/YHWF75H00` → L A1 \| D O \| N 'AH Y). Y:HWIH reads Elohim (E1 O IY). The 17 corpus spellings are listed in `NAME_SPELLINGS`, with counts from a grep of readings.jsonl | 36 | 3,806 | ✔ Adonai, LA/ prefix, Y:HOWFH. **UNVERIFIED:** Elohim and the other prefixes (B.A/ WA/ K.A/ M"/ …) |
| K1 | A ketiv word (`*…`) is not read, and the qere (`**…`) is | 0 | 799 | UNVERIFIED |
| C1 | The carried vowel after `_` (Yerushala_im) is its own syllable after the letter's | 0 | 91 | UNVERIFIED |

### Stress rules

| Id | Rule | Golden uses | Corpus uses | Status |
|---|---|---:|---:|---|
| S1 | The stressed syllable holds the accent's letter. An accent on a coda letter stresses that syllable (`)O92WR`) | 1,325 + 146 silluq | 120,030 | ✔ |
| S2 | Postpositive (01 02 03 04) and prepositive (10 13 14) accents use their companion (24 25 31 33 44 82) when there is one. Otherwise a postpositive stresses the **last** vowel (`HA/&.FDEH03`, `L/FHEM03`: mileil words always carry a companion), and a prepositive stresses **its own first letter** (`14D.E$E)`, `10("&EB`, `10LF/M.FH`) | 185 | 14,415 | ✔. This replaces the plan's "penultimate for segolates", which the golden contradicts (`HA/&.FDEH03` is milra). |
| S2b | **82 is a companion** of 02 (`K.I75Y-$FMA82(:T.F02` → stress on M). Without 02 (Psalms, 157 words) it is an accent | 3 | 238 | ✔ as companion; as accent UNVERIFIED |
| S3 | 35, 95 and every 75 except the verse's silluq set no stress. The silluq is the last 75 of the word that carries 00 (detected from 00 itself, so a trailing `P?`/`S` word does not hide it) | 187 | 8,656 | ✔. A 00 word with no 75 takes its last 95/35 as silluq: UNVERIFIED (gen 41:9 `HA/Y.O95WM00`, Psalms) |
| S4 | A munach (74) before a zakef katon (80) in the same word is a **secondary** stress: it sets no stress, and counts as a meteg for W7 (`WA/Y."74D:(80W.` → AH EY AX 'U) | 14 | 659 | ✔ |
| S5 | An accent on the vowelless onset of a shureq stresses the shureq (`TO75)K:L80W.`, `W:/HFY70W.`) | 56 | 6,033 | ✔ |

### Corpus smoke check

Every read word of all 12,144 verses (132k words) gets at least one syllable, and every word outside a maqaf gets a
stressed syllable. The exceptions are pinned in the test: `isa 66:25 PPP` (no vowels), and two words whose only accent is a meteg,
`2ki 5:27 W.75/B:/ZAR:(/:AKF` and `hab 2:8 K.I75Y`.

### What would settle the UNVERIFIED rows

A second golden capture outside Genesis, or a HebChar capture of chosen words. It should include a ketiv/qere, Yerushalayim, Y:HWIH,
B.A/YHWFH, a tsere or hiriq-yod before a non-final shewa, and a Psalms 82 word. Bead `tt-z46`.

## R-MEL: melody engine (trope units, context selection, allocation, rests)

**Status (Tasks 7–10):** `src/core/melody/{tropeNames,units,context,allocate,rests,events}.ts` reproduce the golden DECtalk
string at **every mark of Gen 1:1–6:8** (7,644 marks: 6,566 notes, 1,078 rests), in both captured configs (207 Hz voiceAdj 0,
147 Hz voiceAdj −6). The hard gate is 1:1–2:3 (1,832 marks, `tests/corpus/melody-golden.test.ts`); the 2:4–6:8 ratchet
(`m2-known-diffs.json#melody`) **starts empty**. Every table behind the rules below is regenerated by
`npx tsx scripts/align-golden.ts` into `docs/M2-MELODY.md` (counts per range, first example of each case). Bead `tt-9i4`
tracks the UNVERIFIED rows.

### Rules found

| Id | Rule | Golden uses (1:1–6:8) | Status |
|---|---|---:|---|
| N1 | Melody look-up uses tropedef names via `tropeNames.ts`, not M1's display names (status bar unchanged) | all | ✔ |
| N2 | **61 on the word's last syllable is AZLA, otherwise GERESH** (the style's lesson note AZLA_AND_GERESH). Mileil after a kadma → GERESH AFTER=KADMA (a↑ a D C, then 163 ms); mileil after anything else → GERESH DEFAULT (4:14); milra → AZLA (a↑ D C) | 23 (12 AZLA, 10 GERESH AFTER=KADMA, 1 GERESH DEFAULT) | ✔. Corrects Revision 1, which held only for the mileil words |
| N3 | A paseq word is `<NAME>_LEGARMEH` only if the style defines it **and** the unit is in a REVIA group; otherwise the base trope plays (MAPACH, DARGA, MERCHA + 05; MUNACH + 05 in a PAZER group, 1:21) | 6 MUNACH_LEGARMEH, 1 MUNACH, 9 others | ✔ / **UNVERIFIED** which condition: "fall back when only the legarmeh DEFAULT matches" gives the same golden |
| U1 | One unit per trope accent. Not units: meteg 35/95, 75 off the silluq, companions 24 25 31 44 (and 82 before 02), puncta, 00, 05 | all | ✔ |
| U2 | A pre/postpositive accent sits on the syllable the syllabifier stressed for it; `03` after `33` sits on its own (last) syllable (DOUBLE_PASHTA then PASHTA AFTER=DOUBLE_PASHTA) | 26 double pashta | ✔ |
| U3 | A unit owns the syllables after the previous unit's stressed syllable up to its own; the word's last unit also owns the post-tonic ones (munach + zakef on one word: 14) | all | ✔ |
| U4 | Two units on one syllable: the prepositive one is sung second (5:29 `14ZE62H`: GERSHAYIM, then TELISHA_GEDOLA) | 1 | **UNVERIFIED** (1 case) |
| G1 | Group = the next disjunctive at or after the unit, in the verse. TELISHA_KETANA, DOUBLE_PASHTA and paseq words are not heads | TROPE_GROUP contexts: 12 | ✔ for ZAKEF_KATON, PAZER, REVIA |
| C1 | Context precedence: the **first matching non-DEFAULT context in document order**; with none, the last DEFAULT (sibling static trace of 022218fb) | all | **UNVERIFIED R-CTX** (L4). Only 3 units match two non-DEFAULT contexts (3:3, 3:17, 6:4: MUNACH BEFORE=SEGOL · AFTER=ZARKA), and there "most attributes" picks the same one, so the golden cannot tell the rules apart |
| C2 | END_OF_ALIYAH covers the part's last verse after its last disjunctive that is neither TIPCHA nor SILLUQ (the closing tipcha + silluq clauses) | 7 part ends, 23 units | ✔ that it covers the tipcha clause (silluq group only → 52 marks wrong); **UNVERIFIED** further back: "after the last ETNACHTA" gives the same golden, since the extra words carry tropes with no END_OF_ALIYAH context |
| A1 | Upbeats go on every pre-tonic syllable of the unit; none without one | 2,441 notes | ✔ (u = 1). **UNVERIFIED R-UPB:** u > 1 (SILLUQ END_OF_BOOK has 4) |
| A4/A5 | **Upbeat length = Round(d · (shewa ? 3 : 1) · (1 + (k−1)/5))** through the 02268066 converter, k = pre-tonic syllables of the unit. Shewa: k ≤ 2 → 24/29 → t. (122 ms, 256 notes), **k ≥ 3 → 34–48 → t (82 ms, 83 notes)**; full or chatef: k ≤ 3 → e (326), k ≥ 4 → 13–14 → s. (245 ms, 96 notes); code 6: e. full, s on a shewa (3) | 2,441 | ✔. Replaces A4 ("shewa = t.") and the k ≥ 4 threshold of A5. The "≥ 3 pre-tonic syllables" hypothesis was right; this formula is the sibling's `Round(d·(1+(k−1)/5))` and ×3 arithmetic after 0223289e |
| A2 | Main notes on the stressed syllable. With a post-tonic syllable, a melody ending **falling** moves its last note there | 259 | ✔ |
| A3 | …a melody ending **rising**, or with a single main note, keeps it and sounds a copy on the post-tonic syllable (TEVIR, TELISHA_KETANA, MAPACH, MUNACH before ZAKEF, MUNACH_LEGARMEH; KADMA, ETNACHTA, MUNACH, YETIV, MERCHA) | 60 rising + 58 single | ✔. **UNVERIFIED:** a repeated last pitch (no case) is treated as falling |
| A6 | A furtive patach is an ordinary post-tonic syllable for A2/A3 (W:/R74W.XA rising → copy at s.; ZOR"74(A before REVIA falling → moved) | 23 | ✔ (no separate rule) |
| PT | **Post-tonic length = Round(d · 5/4)**: 4→5 q, 5→6 e., 6→7.5→8 e, 8→10 e, 10→12 s., 12→15 s., 16→20 s. The golden bounds the factor to [1.25, 1.29) | 377 | ✔. Replaces H-D2. **UNVERIFIED:** code 6 lands on a tie (7.5); half-to-even and half-up agree |
| R1 | A rest follows a word whose last unit is disjunctive or carries a paseq: SILLUQ q. 978 · ETNACHTA, SEGOL q 652 · ZAKEF_KATON, ZAKEF_GADOL e. 489 · TIPCHA, REVIA, paseq e 326 · PASHTA, TEVIR, ZARKA, YETIV s. 245 · **GERESH, AZLA, GERSHAYIM, TELISHA_GEDOLA, PAZER s 163** (14 in 1:1–2:3, 35 in all) | 1,078 rests | ✔. No rest after MUNACH, MERCHA, MAPACH, KADMA, DARGA, TELISHA_KETANA (577 words). **UNVERIFIED R-REST:** SHALSHELET, KARNEI_FARAH, YERACH_BEN-YOMO, MERCHA_CHEFULAH (default e + diagnostic) |

| FILL | A syllable that no unit gives a note repeats the previous syllable's last note (diagnostic) | 0 (1 in the whole Torah: gen 24:67 `HF/)O33H:EL/FH03`, a syllable between DOUBLE_PASHTA and its upbeat-less PASHTA) | **UNVERIFIED** |

Corpus smoke (`tests/corpus/melody-smoke.test.ts`): all 5,846 Torah verses play with Common Melody; the only diagnostics are
that FILL and one KARNEI_FARAH rest (R-REST default).

### Red checks (the gate seen red)

`tests/corpus/melody-golden.test.ts` keeps three permanent red checks: TIPCHA DEFAULT notes swapped → first divergence at
mark 2; bpm 47 → mark 0; the 147 string with voiceAdj 0 → mark 0 (hz). Disabling A2 by hand (the last note never moves)
fails at **mark 15**, not 16 as the plan predicted: the gate also compares syllable membership, and mark 15 (`M 'AH`, a)
gains a `-` continuation when g stays on the same syllable; mark 16 is the g itself.

## R-SPEAK: speak-string generator (Task 10b)

The rules, evidence and red checks are in `docs/M2-SPEAK.md`. Gen 1:1–2:3 is byte-identical, and so is the whole
7,832-mark call, in both captures. The `m2-known-diffs.json#speak` ratchet is empty. Open items:
- **R-SPEAK G2 (UNVERIFIED):** which UI setting picks the glottal similarity rule. In the 147 capture it compares
  VowelSounds; in the 207 capture it compares written vowels, with qamats grouped with holam. 30 marks differ.
- **R-SPEAK N1 (UNVERIFIED):** the Elohim reading of the divine name (YHWIH). No case occurs in Gen 1–6.
- **R-SPEAK samekh with dagesh, gimel/dalet/tav spirants:** only the strings in the table were seen. Unseen letter
  and dagesh pairs follow the table by analogy.

## 2026-12-05 R-MEL verification against the later captures (bead tt-9i4)

**Method.** Each UNVERIFIED R-MEL branch got its alternative behind a temporary flip (not committed). The golden-gated
corpus tests (melody-golden, speak-golden, speak-*, prayers-speak, special-maftir-chant, staff-*; 23 files, 472 tests,
green before the flip) were run once per flip. The two self-consistency suites (speak-range-flags, melody-types) were
left out because they are not oracles. A rule counts as **separated** only when its flip turns a byte-exact capture
red. A trace of where each branch is reached was taken alongside, so that a green flip means "reached, but not
separated" and not "never reached". `tests/corpus/rmel-verified.test.ts` holds one verse per verified rule. It chants
the verse alone, finds its marks byte for byte at their place in the capture, and checks from the engine trace that
the alternative would sing something else. Each case was seen red under its flip and green without it.

| Id | Alternative flipped | Result | Evidence (fixture, verse, mark) |
|---|---|---|---|
| C1 | "most attributes" (ties: document order) | **VERIFIED**: first match in document order | m5-1 Noach haftarah Isa 55:5 YI&:RF)"73L, TIPCHA END_OF_ALIYAH, not END_OF_ALIYAH+AFTER=MERCHA (first diff mark 1100); m5-5 RH Day 1 Gen 21:4 )OT/O73W, HiHoliday (198); jd2-1 Isa 66:23 L:/PFNA73Y (1603); m663-2 1Sa 20:42 ZAR:(/:AKF73 (1535) |
| C1 | "last match" | **VERIFIED** (60 gated tests red) | e.g. KADMA ON_ONE_WORD+BEFORE=ZAKEF_KATON vs BEFORE=ZAKEF_KATON (b2-1 Gen 41:12 WA63/N.:SAP.ER-L/O80W); Esther MUNACH BEFORE=REVIA vs TROPE_GROUP=ZAKEF_KATON (m524 Esther 1:1 H74W.); Psalms, Eichah, b2/b3, special maftir, m663 |
| N3 | "the legarmeh plays unless only its DEFAULT matches, then the base trope" (both directions) | **VERIFIED**: `<NAME>_LEGARMEH` when the style has it and the group is REVIA | REVIA group, DEFAULT-only legarmeh: m5-1 Isa 54:2 HAR:XI74YBIY05 sings MUNACH_LEGARMEH DEFAULT (base MUNACH: first diff mark 61); also jd2 / b12-2a Eichah (Lam 1:1, 1:16, 2:19, Spiro), m5-2 Esther. Outside REVIA with a matching legarmeh context: Gen 1:21 HA/XAY.F74H05 (PAZER group, whose outer head REVIA would match TROPE_GROUP=REVIA) sings MUNACH (speak-golden mark 970) |
| A1 | u > 1 upbeats on k > u syllables aligned LEFT (the last repeated) | **VERIFIED**: aligned right, the first repeated | m5-1 Isa 54:16 L:/MA(:A&/"92HW. ETNACHTA u=2 k=3 (first diff mark 737); m408 Shavuot Hab 3:13 )ET-M:$IYX/E92KF, 3:14; m5-4 Yerushalmi Gen 1:10 LA/Y.AB.F$FH03, u=3 k=4 Gen 2:3 MI/K.FL-M:LA)K:T./O80W; Eichah Spiro SILLUQ (Lam 3:8 …); Esther; Psalms (44 gated tests red) |
| R1 | a rest after YERACH_BEN-YOMO / MERCHA_CHEFULAH, a longer one after SHALSHELET / KARNEI_FARAH | **VERIFIED for YERACH_BEN-YOMO**: no rest | m5-2 Esther 7:9 ):A$ER-(F&F93H (mark 8360, then the note 8361); Psalms (galgal): m506-ps72 72:15, ps-book1/3, m506-book4, b9/b11 Ps 22:26, 31:19. KARNEI_FARAH s was already settled (E6, Esther 7:9 mark 8375) |
| R1 | SHALSHELET, MERCHA_CHEFULAH | **still UNVERIFIED** (no capture has one) | Outside Psalms every SHALSHELET has a paseq (Gen 19:16, 24:12, 39:8, Lev 8:23): it rests e as a paseq word (REST_PESIK), so the table's default for a bare shalshelet is unreachable there. In Psalms the shalshelet is a conjunctive (R-SHALSHELET-PSALM, m506-ps72 72:3, red under this flip too) |
| C2 | END_OF_ALIYAH from after the last ETNACHTA | **UNSEPARABLE** (no capture can settle it) | The flip leaves every gate green. The only tropes that have an END_OF_* context, in any style, are MERCHA (BEFORE=TIPCHA/SILLUQ), TIPCHA and SILLUQ. Every verse of readings.jsonl (9,617, Psalms aside) was taken as a part's last verse, and none of these tropes ever falls between the last ETNACHTA and the last other non-TIPCHA/SILLUQ disjunctive. The exception is the composite row eze 47:1 (idx 3735), which is not one verse. Psalms' style has no END_OF_* context. The two extents always sing the same |
| C2 | the same widening for END_OF_CHAPTER / END_OF_BOOK | separated only through R-THEME-EOC (circular) | b11-lam-ch3-only-play and b12-1 Lam 3:66 (mark 1433): the widened extent puts 3:66's MAPACH/PASHTA/ZAKEF_KATON under R-THEME-EOC. That rule was fitted to the same verse with the current extent, so this is consistency, not independent proof |
| A3 | a repeated last pitch counts as rising (copied) | **still UNVERIFIED** | Reached only in Yerushalmi (m5-4: SILLUQ e4 f#4 g6 g6), where ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE" moves the note either way (A9), so it is not separated |
| U4 | the prepositive unit sung first | separated, still one word | Gen 5:29 14ZE62H, now gated in three styles (Common Melody 147/207 and every m428/m4 variant, m5-4 Binder/Mod 1, m5-4 Yerushalmi) |

**Captures that would settle the rest** (default style for the reading type unless named):
- **A3 (repeated-pitch ending):** Yom Kippur morning Torah, Play on Rishon. Its first verse, Lev 16:1, ends in
  WA/Y.FMU75TW.00, a mileil silluq; "Ashkenazic - Binder Hi Holiday (Mod)" SILLUQ DEFAULT ends `… d10 c8 c4`.
  Under A2 the c4 moves to TU; under the alternative it stays on MU and is copied to TU. Alternatives: Rosh Hashanah
  Day 1, the tab with Gen 21:24 )I$.FB"75(A00 or 21:25 ):ABIYME75LEK:00 (same style); or B'reisheet Rishon in
  "Sephardic - Moses Gaster", Gen 1:1 HF/)F75REC00 (SILLUQ `a8 a4`).
- **R1 SHALSHELET:** Vayeshev Shishi, Gen 39:8 WA/Y:MF)"65N05 (shalshelet + paseq: rest e expected), or Vayera Gen 19:16,
  Chayei Sarah Gen 24:12, Tzav Lev 8:23. This also checks the shalshelet's melody.
- **R1 MERCHA_CHEFULAH:** the B'ha'alotcha haftarah, Zech 3:2 ZE72H (Haftarah style), or Torah Matot Num 32:42 L/F72H
  (Shvi'i end), Gen 27:25 L/O72W, Lev 10:1 LO72), Num 14:3 +O72WB. No rest is expected (a conjunctive).
- **FILL** (not in tt-9i4, same method): Chayei Sarah, the tab with Gen 24:67 HF/)O33H:EL/FH03; "Sephardic - Syrian -
  Halab (Aleppo)" Gen 1:3; "Sephardic - Moses Gaster" Gen 6:5, 6:7.
- **C2 (END_OF_ALIYAH extent):** none possible with the shipped styles (above).

## R-MELODY-KIND: MELODY-kind passages (2026-12-05, reference b13-5 and b19)

The tune of the Esther Tutorial's two blessings is in our data. In `tropedef megillot.xml` every Esther style except
"Esther Binder - JTS with Jacobson extras" has `MELODY TYPE="MELODY" LOC="EST11:1" STARTWORD="1" ENDWORD="36"` and
`LOC="EST11:2" … ENDWORD="33"`, and a `TROPE NAME="EST11:1"` / `"EST11:2"` with one CONTEXT per word, `ATTRIB="1"` ….
The JTS style has the two TROPEs but no MELODY entries. training.xml gives the lessons a verse: FORCEBOOK="EST"
FORCECHAPTER="11", FORCEVERSE="1" (Es18A, and the Eichah Tutorial's E18A) or "2" (Es18B). The installed file is ours
byte for byte (b19 1a, sha256 a40a0550…). Implemented in src/core/melody/passages.ts `melodyPassages`, events.ts
(`passageVerse`, `passageWordsBefore`), generate.ts `speakReading`, training.ts `lessonVerse`, ui/tutor/exerciseChant.ts.

| Choice | Rule | Evidence |
| --- | --- | --- |
| Which word sings what | Word n of the passage's verse sings TROPE `LOC`, the context with `ATTRIB="n"` (selected as an ATTRIB passage context), instead of its own accent's melody. A word whose TROPE has no context n keeps its own melody (diagnostic). | b13-5 Es18B: 103 marks byte for byte. b19-1b Es18A: 169 of 171 marks. |
| What n counts | The word's number in the VERSE, not in the passage: Jacobson's EST1:22 entry (words 11–17) has contexts ATTRIB="11" … "17". Counted over space-separated words that have letters: a maqaf group is one word ((AL-MIQ:RF) in Es18A), a prefix part of its word, the tutor's `P?` no word. | Es18A: 12 + 13 + 11 = 36 = ENDWORD; Es18B: 33 = ENDWORD. |
| Across the exercise's phrases | n runs on across the phrases. The tutor's phrases are the parts of one call; speakReading passes on the count. | b19-1b: phrase 2 numbered afresh sings the wrong contexts (its HAZ.EH's melisma on B.AZ.:MAN). |
| Where it applies | Only in the tutor, at the lesson's verse (FORCE*), all of the exercise's words. NOT in a reading: a reading verse's own entry is not sung. | b19-1c, Jacobson Est 1:22 Play to end of Verse: words 11–17 sing their own accents, byte for byte (with the passage, 23 of the 64 marks differ). |
| Pitch | The context's notes are pitched like any trope context's: the style's PITCHBEND and AUDIOPITCHBEND (Binder: No detours +4 and 0, so T = −8 in the 207 configuration), the voice and Pitch options. On the staff, written at PITCHBEND with flats, as the reader's staff: `d` is G♭4. | b13-5 (F#3 185 Hz for `d`); shots/b13/5 staff G♭4 D5 … A4. |
| Allocation | As any context (upbeats on the syllables before the unit's stress, A7, A3/A2, A11) with two differences: no A6 (ASSIMILATE_RHYTHM is not applied, even after a conjunctive), and B-S3 (the upbeats are compressed by the syllables before the word's true stress). | A6: b13-5 G.:MW.L t. 122, )AT.FH e 326, CFR"YHEM e 326 (A6 would give t, s., s.). B-S3: b19-1b ):ELOH"33YNW.03 HEI C6 e. 489, $EHEX:EYF33NW.03's upbeats s. 245. |
| A word with two accents | Sung once, by its last unit, over all the syllables its units own. | b19-1b, three such words; see R-MELODY-KIND-DP. |

**R-MELODY-KIND-DP (settled by reference b65 3: Est 10:2 (AL-S"33PER03 in Spiro and Jacobson; allocate.ts dpMain):** when the
upbeats reach the 33's syllable (u = k), the main note is sung there too. As first seen: in Es18A the golden also sings the main note
on the stressed syllable of QID.:$F33NW.03 (`'AH<245,247>`, g10 compressed, k 2) and $EHEX:EYF33NW.03 (`'AH<489,185>`,
d4, k 3), after that syllable's last upbeat. ):ELOH"33YNW.03, with the same accents, does not have it. What decides it is
unknown: in the two that have it the upbeats fill every syllable up to the 03's (u = k); in ):ELOH"YNW. they don't (u < k,
the first upbeat repeated). One more capture with a two-accent word in a passage would test that.

**Open, R-JACOBSON-EST1-OFFSET (ratcheted in tests/corpus/speak-b19.test.ts):** under Jacobson, our Est 1:22 starts at
mark 1401 and the golden at 1405, so Est 1:1–1:21 has 4 more marks in the original. This is not caused by a MELODY-kind
passage (with every MELODY and ATTRIB entry removed ours is 1399). There is no Jacobson capture of those verses.

**Not modelled, the status bar (b19):** with Est 1:22 w1 selected under Jacobson the original reads "(EST 11:1)  Trope:
MAPACH" (1c-status-bar.png), not "(EST 1:22)". With Est 1:1 w1 selected under Binder: No detours it reads "[A special
melody is used for this verse.]". That text is in none of the data files (it is the app's own). Binder: No detours has no
TIP and no ATTRIB entries, only the MELODY-kind EST11:1 and EST11:2, so the note can only come from those. But neither
word is in a passage when the LOC is matched to its verse: Est 1:1 is not EST 11:x, and 1:22's w1 is outside w11–17.
Both observations fit a look-up that matches the MELODY-kind entries loosely and shows the LOC it found. No rule fits
both from these two points, so ours is unchanged ("(EST 1:22)  Trope: MAPACH"; no note on Est 1:1). Reference questions:
the full status text at Est 1:1 w1 (Binder); the status at Est 1:22 w11 (Jacobson, inside its own passage), at Est 2:1
w1 and at 10:2 w1 (Binder, Jacobson).

**Which outputs change:** only the tutor exercises whose lesson has a verse: Es18B and Es18A (Esther Tutorial), byte for
byte or ratcheted as above, in every Esther style that has the entries; and E18A (Eichah Tutorial, "Blessing before
Megillah reading", EST 11:1) in an Esther style only (the Eichah styles have no EST11 entries, so the Eichah
Tutorial's default, Spiro Eichah, is unchanged). No reading changes. UNVERIFIED: the EST11 tunes in Jacobson, Chabad,
Spiro and Spiro: No Detours (only Binder: No detours is captured); the tutor staff's PITCHBEND for styles other than
Binder: No detours (Torah tutor styles have PITCHBEND 0: unchanged; the Haftarah Common Melody tutor staff now draws
at −7).

## 2026-12-05 R-MEL verification, reference batch 24 (bead tt-9i4)

The captures proposed above (reference batch 24, gated in `tests/corpus/speak-b24.test.ts`, all four byte-identical after
the FILL fix; docs/M5-GATES.md 2026-12-05 b24) were checked with the same flip method: each alternative behind a
temporary flip (not committed), run against speak-b24 and `tests/corpus/rmel-verified.test.ts`, red seen once per flip.
rmel-verified gained one verse per rule (it compares a verse that ends a partial play without its closing rest: `cut`).

| Id | Alternative flipped | Result | Evidence (fixture, verse, mark) |
|---|---|---|---|
| A3 | a repeated last pitch counts as rising (copied) | **VERIFIED**: a repeated pitch moves (A2) | b24-1 Lev 16:1 WA/Y.FMU75TW.00, Binder Hi Holiday (Mod) SILLUQ DEFAULT `… c8 c4`: `'U <326,207>` then `T U <652,207>` (marks 51–52); the flip copies (first diff mark 51, 438 / 436 marks) |
| R1 | a longer (q) rest after SHALSHELET | **VERIFIED for SHALSHELET + paseq**: the paseq's e | b24-2 Gen 39:8 WA/Y:MF)"65N05 (mark 4183 `[JH<326,>-]`; the flip gives 652); the shalshelet's melody is equal too. A bare shalshelet's own rest stays unreachable outside Psalms (every Torah shalshelet has a paseq): UNSEPARABLE |
| R1 | an e rest after MERCHA_CHEFULAH | **VERIFIED**: no rest | b24-3 Zech 3:2 ZE72H (mark 307, the next word at 308; the flip inserts a rest there) |
| FILL | the previous note whole (the old rule); the next note whole | **VERIFIED in part (fixed)**: the next syllable's pitch, the previous syllable's length | b24-4 Gen 24:67 HF/)O33H:EL/FH03 HE `<489,233>` (mark 4853): previous whole gave 277, next whole 326. Still UNSEPARATED from "the next note as an upbeat with k = 0" (Round(8 × 4/5) = 6 = e.); Hungarian or Propis would separate it (reference question in M5-GATES) |

## 2026-12-05 R-SYL verification against the later captures (bead tt-z46)

**Method** (as the R-MEL audit above). Each UNVERIFIED R-SYL branch got its alternative behind a temporary flip (an env
switch in `src/core/syllables/`, not committed). The golden-gated files (melody-golden, prayers-speak, speak-b2/b3/b9/b11/
b12, speak-esther, speak-golden, speak-haftarah, speak-hear, speak-jd2, speak-m11-custom, speak-m5-gates, speak-m663,
speak-play-from, speak-range-play, speak-special-maftir, speak-speed, speak-tutor, special-maftir-chant, staff-*,
syllables-golden, tutor-lyric-punct: 28 files, 504 tests, green with the switch off) were run once per flip, and every
word whose syllables the flip changes was listed over the whole corpus (readings.jsonl, 137,359 words). A rule counts as
**separated** only when its flip turns a byte-exact capture red. `tests/corpus/rsyl-verified.test.ts` holds one verse
per verified rule (21 cases, two tests each): it chants the verse alone, finds its marks byte for byte at their place in the capture, and
pins the word the rule decides (its syllables and the rule's trace id). Each case was seen red under its flip and green
without it.

| Id | Alternative flipped | Corpus words changed | Gated tests red | Result | Evidence (fixture, verse, word, mark) |
|---|---|---:|---:|---|---|
| W7 " | tsere without meteg → short | 197 | 31 | **VERIFIED** (long) | b3-vayishlach-chamishi Gen 34:21 W:/Y"$:B70W. (verse at mark 994; flipped, diverges 28 marks in); also b2-1/1b/3, b3 ×4, m663-1/2/4, m671-1, gv1/gv2, jd2-2/3, b12-2a |
| W7 O | holam without meteg → short | 776 | 137 | **VERIFIED** (long) | m461 Deut 33:16 $OK:N/I73Y (696); m5-2 Est 1:13 YOD:("74Y (797); also the Gen 2:4–6:8 ratchet's one case, tef21 Ashrei, b2, b3, b9, b11, b12, Esther, Psalms |
| W7 I+Y | hiriq-yod → short | 142 | 27 | **VERIFIED** (long; a plain hiriq with meteg stays short) | m461 Deut 33:9 W./B:RI75YT/:KF73 (375); also m5-1 Noach haftarah (hard gate), jd2-1, b2-1/1b, b3, m663-4, gv2 |
| W7 U | qibbuts without meteg → long | 102 | 46 | **VERIFIED** (short) | m663-2 1Sa 20:34 HA/$.UL:XF73N (961); ps-book1 6:3 )UM:LA60L (1601); also tef21 Kaddish Yatom (all 24 variants), b2-1b, b9, b11, m663-1, gv3 |
| W7 U+meteg | qibbuts with meteg → short | 1 | 1 | **CONTRADICTED → fixed**: short | ps-book3 78:19 11$UL:XF81N (3080), golden `SH U L`: the flip FIXES that ratchet entry. See below |
| W7 E+meteg | segol with meteg → long | 50 | 19 | **VERIFIED** (short) | m663-1 Gen 31:3 W:/)E75H:YE73H (5089, a 75); ps-book1 1:2 XE60P:C/O71W (57, the oleh as meteg); also m524c Gen 12:2 WE75/H:Y"73H, tef21 Ashrei |
| H2 `]-` (W7) | a qamats `]-` before a shewa → short | 38 | 6 | **VERIFIED** (gadol, long) | ps-book1 17:10 S.F]-G:R92W. (5567); 18:18, 20:5, 24:7 |
| H2 `]-` (Q1) | hint ignored, Q1 decides (qatan) | 5 | 3 | **VERIFIED** (gadol) | m506-book4 104:3 HA/&.F]-M-(FBI71YM (5522); tutor m591-torah-2B-idelsohn |
| N1 Elohim | Y:HWIH read Adonai | 133 | 8 | **VERIFIED** (E1 O IY) | m408 Shavuot Day 2 Hab 3:19 Y:HWI70H (774, end of aliyah; hard gate); m524c Gen 15:2 Y:EHWIH; m524d, jd2-4, m671-2 (Eze 37), ps-book3 73:28 |
| N1 prefixes | a prefix other than LA/ keeps its vowel (AH) | 98 | 16 | **VERIFIED** (A1, yod silent) | m5-5 RH Day 1 Gen 21:1 WA95/YHWF91H (0; hard gate); m461 Deut 33:29 B.A75/YHWF80H (1285); m408 Shavuot, m524c/d, jd2-4 |
| C1 | the carried hiriq dropped | 91 | 12 | **VERIFIED** (own syllable, IY) | m408 Shabbat HaGadol Mal 3:4 WI/YR75W.$FLF92_IM (0; hard gate); m5-6 Lam 1:7 Y:RW.$FLA81_IM]N (415); jd2-1 (Isa 66:20), b12 Lam 2, 3:66, 4 |
| V1 `:F` | chatef qamats reads O (not O1) | 326 | 33 | **VERIFIED** (O1; already settled by H4, m5-1) | m5-2 Est 2:5 MFR:D.:FKA81Y (1817); m5-1, m408, m524c/d, b2, b3, b11, b12, m663 |
| S3 95/35 silluq | no silluq from 95/35 | 46 | 8 | **VERIFIED** | b2-1 Mikeitz Gen 41:9 HA/Y.O95WM00 (474); ps-book1 6:3 (:ACFM/F95Y00 (1601), 7:10, 10:1; b2-1b |
| S2b 82 alone | a lone 82 sets no stress | 11 | 4 | **VERIFIED** (an accent) | ps-book1 22:9 K.I82Y (8599), 18:20; m506-book4 95:7 |
| K1 ketiv | the ketiv read | 396 | 3 | **VERIFIED** (not read) | m663-2 1Sa 20:24 *(AL-HA/L.E73XEM (307), a ketiv with its own accent; m671-2 Eze 37:22. An unaccented ketiv read changes nothing sung (no unit): m461 Deut 33:2, 33:9, Est 1:16 stay equal |
| K1 qere | the qere not read | – | (probe) | **VERIFIED** (read) | m663-2 1Sa 20:24 **)EL-HA/L.E73XEM (307); m461 Deut 33:2, 33:9; Est 1:16 (not run through the whole gated set) |

"Gated tests red" counts the 504 gated tests; a few are load timeouts on the shared box (syllables-golden's positive
control under H2 `]-`, two speak-speed volume positions), not differences. **No R-SYL branch is inseparable:** every
flip changes words of the corpus and turns at least one byte-exact capture red, so nothing here is left UNVERIFIED and
no capture needs to be proposed for these rows.

**Fixed (W7 qibbuts):** a qibbuts is short before a shewa with or without a meteg. ps-book3 Ps 78:19 11$UL:XF81N is
golden `SH U L` (marks 3080–3114, silent shewa); the old rule (the mugrash 11 counts as a meteg, so the qibbuts was long)
sang `SH U | L AX`. It was the corpus's only qibbuts with a meteg (or a secondary accent) before a shewa, and its
ratchet entry (m5-gates-known-diffs.json, R-MUGRASH-METEG) goes. **UNVERIFIED alternative:** R-MUGRASH-METEG (the mugrash
is no meteg for W7) explains the same verse. It is inseparable from "qibbuts always short" in the corpus: a mugrash changes W7 or Q1 only on
a qamats (patach, hiriq and segol are short and tsere and holam long either way), and every qamats under 11 that closes
a syllable before a shewa carries a `]+` hint (Ps 22:5, 39:11, 40:6, 64:6, 73:7, 78:9, 78:22, 89:14), which decides
first. A qibbuts with a written meteg (35/75/95) before a shewa does not occur in the corpus, so that case cannot be
captured.

**Still open around these rows** (from the ratchets, not this audit's flips): W./BA/YHWFH (Ps 26:1, R-DIVINE-PREFIX-BET):
the golden reads the conjunction and the bet as one mark `U B A1`; N1's A1 on the prefix holds, the split does not.
(Closed 2026-12-09: R-NAME-SHUREQ-PREFIX, docs/OBSERVED.md "Divine name double prefixes".)
Ps 40:13 YFKO74L:T.IY (R-SHEWA-PSALM-74-HOLAM) is W6c's counter-case, not W7's.

## 2026-12-05 R-MELODY-KIND in readings, reference batches 26 and 29

**b19 1c is TAINTED.** Reference b26 3 found that the odd b19 texts ("(EST 11:1)  Trope: MAPACH" at Jacobson Est 1:22 w1;
the special-melody note at Binder Est 1:1 w1) come from running the Es18A tutorial earlier in the same session. The b19
1c speak capture was taken in that after-tutorial state: it sang Est 1:22 with no passage and numbered its marks from
1405. We do not copy that state. The b19 1c file stays in tests/fixtures/golden, but it is no longer gated
(tests/corpus/speak-b19.test.ts keeps only its identity and that ours differs). R-JACOBSON-EST1-OFFSET is closed: the
fresh-launch capture starts at 1401, which is our number.

**Readings sing their own MELODY-kind entries (R-MELODY-KIND-READING).** The reference's fresh-launch b29 captures under
"Ashkenazic - Jacobson" (Play to end of Verse from w1) are both byte for byte (tests/corpus/speak-b29.test.ts). Est 1:22
has 3,012 B and marks 1401–1470. Est 2:4 has 2,171 B and marks 1679–1728. In a reading, each verse is its own passage
verse: word n of the verse (counted as in the tutor, over the space-separated words with letters, from 1 in each verse)
sings the TROPE named by the LOC, context ATTRIB="n" (events.ts). Red: with the style's MELODY-kind entries removed,
neither file matches.

**R-MELODY-KIND A9 (new, b29-2):** a passage word's RISING last note moves to the post-tonic syllable. The A3 copy does
not apply, as if ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE". Est 2:4 w7 T.A74XAT, EST2:4 ATTRIB="7" `g6 a6`, sings
`T'AH<489,233>` then `CH AH T<326,261>` (marks 1705–1706). Ours, before this rule, copied a6 onto TA as a melisma and the
file was red. The tutor goldens (b13-5, b19-1b) are unchanged under the rule.

**Notes and underlines (b18 3, b26 2):** a MELODY-kind entry's words read "[A special melody is used for this verse.]"
alone, with no reference and no trope, and are underlined. That note wins over an ATTRIB on the same word (Est 2:4
w11–14 is also INVITATIONAL). An EICHAH ATTRIB reads "[Use EICHAH melody for this word.]" (passages.ts melodyTips,
StatusBar statusText). Esther's default (Binder: No detours) has only the EST11 entries, so it shows no note in a reading
(b26 1).

**Which outputs change:** Jacobson and Spiro readings at their MELODY-kind verses, both the sound and the status/underline.
UNVERIFIED except Jacobson Est 1:22 and 2:4: Jacobson EST2:15, 2:17, 2:23, 5:7, 6:1, 6:10, 7:3, 7:10, 8:15, 8:16, 10:2,
10:3, and all 14 of Spiro's (the same LOCs, EST1:22 … 10:3). Chabad, Spiro: No Detours, Binder: No detours and the JTS
style have only EST11:1/11:2 entries, so their readings do not change. Also UNVERIFIED: the status text during
playback for a passage word (ours: "♪ Chanting (REF)  Trope: [A special melody …]  X").

## 2026-12-05 R-SONG, R-MELODY-WORDS, R-ATTRIB-FIRST, R-UPB-K-HINT (reference b25 1–2)

**R-MELODY-WORDS (VERIFIED, b25 1: the reference's underline of Exo 15:1, and the capture sings 15:1's last two words, tokens
18–19, differently).** A MELODY entry's STARTWORD/ENDWORD (TIP, ATTRIB, the creation days) count the verse's lettered
words. A paragraph-marker token (`S`, `P?`, …) is not a word. The engine passes passage functions the word's lettered
number (events.ts, passages.ts letteredOrdinals). The UI asks by token index through byToken (App.tsx tips). Across all
styles this changes only Exodus 15 entries, and in every one the range then ends on the verse's last word or on a
hemistich: Rosowsky 15:2 9–99 starts after the `S`, Rosenbaum/Lipton 15:6 5–8 ends on the silluq word. No gated golden
moves. melodyPassages (the MELODY kind) already counted this way.

**R-SONG.** How a SONG_OF_MOSES context's value reaches a word:
- `TRUE` (7 styles): the style's Song TIP words. UNVERIFIED (R-SONG-TRUE): this is from the data alone; those styles'
  TIPs are the closing phrases, which are exactly what their MERCHA/TIPCHA/SILLUQ contexts can sing.
- **R-SONG-VALUES (open):** the named values. These are "Chabad…" (Common Melody, Chabad) and "Binder…" (EarlyZakefKaton,
  LateZakefKaton, LateZakefKaton2, Etnachta, ShortSofPasuk, SofPasuk; 14 styles). They are NOT set: no data file says
  which word takes which. Golden b25-1 shows which words the original sings with which Chabad context (docs/OBSERVED.md
  2026-12-05 b25). Nothing in the data separates the zakef phrases that sing ZakefKaton (15:2, 15:16) from those that do
  not (14:31, 15:1, 15:11, 15:21). A per-word table fitted to the capture would be reconstruction (owner request). It was
  committed once and removed, so Common Melody's Song is ratcheted (speak-b25). Wanted: a runtime trace from the reference (the
  context the original applies per word, or the value it reads) or the data source.

**R-ATTRIB-FIRST (VERIFIED, b25 2).** In selectIn, a matching context that names the unit's MELODY ATTRIB value wins over
every other match, earlier ones included. Five words of Num 33 tell it apart from document order (Jacobson MERCHA #20
ATTRIB=JOURNEYS1 BEFORE=SILLUQ after #11 BEFORE=SILLUQ; MUNACH #27 ATTRIB=JOURNEYS2 BEFORE=ETNACHTA after #19). Spiro's
Eichah themes (b11, b12, m5-6) and Esther's EICHAH/INVITATIONAL (b18, b26, b29) stay green under it. R-CTX for the
other context kinds is unchanged: first match in document order.

**IN_JOURNEY (b25 2 flips).** In Num 33 under Jacobson the capture rules IN_JOURNEY out in place of JOURNEYS1/2 and on
33:1–10/47–49. Besides JOURNEYS on 33:11–46 it is inconclusive: no word there would change. IN_JOURNEY still has no
producer.

**R-UPB-K-HINT (open, one word).** Exo 15:22 W:/LO)-MF71C:]+)W.: MERCHA DEFAULT's upbeat c8 on the vocal shewa W: is t 82
in the original (adjusted n ≥ 32, i.e. k = 3), ours t. 122 (k = 2 pre-tonic syllables, v' and lo). Hypothesis: k =
(syllables of the word as sung) − 1 − (post-tonic syllables of the word WITHOUT the hint). Ma-tz'u is vocal by the hint
`]+`; unhinted it is silent (matz-u), one post-tonic syllable fewer, so k = 5 − 1 − 1 = 3. Not tried: one word is no evidence. Ratcheted in speak-b25.

## 2026-12-05 Reference batch 30 item 6: Jacobson Est 6:1 and Spiro Est 8:15 (fresh launch)

Gate: tests/corpus/speak-b30.test.ts (goldens tests/fixtures/golden/b30-6a-*, b30-6b-*, SHA256SUMS verified). Both are
Play to end of Verse from w1 after a fresh launch. Every body (pitch, duration, rest) is the golden's. Two new rules:

- **R-MELODY-KIND-DISPLACES (passages.ts melodyPassageVerses, melodyAttribs).** A verse that has a MELODY-kind entry
  has no ATTRIB passage, even on words the MELODY entry does not cover. Spiro's (and Jacobson's) EST8:15 is MELODY
  w1–16 plus ATTRIB INVITATIONAL w17–18. The golden sings w17 TIPCHA and w18 SILLUQ with Spiro's DEFAULT contexts
  (`^g g c`: TS AH<247> H A1<247> L 'AH<247>-'AH<165>; `^a- g f`: V AX<261> S AH<261> M 'EY<247> CH AH<220>), not
  INVITATIONAL `^C C a` / `^C F C`. The data has four such verses in each of the two styles: EST2:4, 7:3, 8:15 and
  10:2. UNVERIFIED which mechanism: "one entry per LOC, the later MELODY line wins" gives the same result.
- **R-MELODY-KIND A10 (events.ts).** A passage word keeps its own accent's rest but takes no paseq rest. Est 8:15 w2
  YFCF74)05 (munach + paseq, ATTRIB="2") goes straight on to w3 (mark 9728); ours used to add `[JH<326,>-]`.

**Open, R-ESTHER-MARK-OFFSET (ratcheted).** Our mark numbers start 1 lower than the golden's (Jacobson 6:1: 6361 vs
6362) and 4 lower (Spiro 8:15: 9709 vs 9713). Binder's whole-book gate (m5-2) agrees through 9:26, so the missing marks
come from the style's own entries before the verse. Those are unverified MELODY passages (Jacobson 2:15, 2:17, 2:23, 5:7;
Spiro the same plus its own 1:22, 2:4, 6:1, 6:10, 7:3, 7:10) and EICHAH ATTRIB verses (2:6, 3:15, 4:1, 4:3, 4:16; Spiro
also 7:4, 8:6). Removing Spiro's 8:14 INVITATIONAL does not change the count. Spiro's two-accent passage word 7:3 w13
(R-MELODY-KIND-DP) explains at most 1 of the 4, and Jacobson has none before 6:1. Neither case is enough to localize the
missing marks, so the offsets are pinned exactly and a reference capture is needed to bisect them (first mark of Play to end
of Verse at chapter starts).

## 2026-12-05 R-SONG-VALUES resolved (reference batch 31 item 1, runtime probe)

**R-SONG-VALUES (RESOLVED).** Source: the original's own fixed per-word table, measured by the reference's runtime probe. No data
file holds it. The reference searched every installed file: the tag names appear only in tropedef.xml, and the verse records
have no Song marking. The accents do not predict it either (15:1 has 15:2's munach–zakef clause, but no ZakefKaton). The
probe used a copy of tropedef.xml in which every NOTE of a `CONTEXT SONG_OF_MOSES=X` had a pitch unique to X. Play to end
of Aliyah (B'shalach R'vi'i, Exo 14:26–15:26) then showed each word's tag (b31 1a Common Melody, 1b Avery/Binder). This is
runtime output, so it may cross the wall. Its transcription is `src/data/song-of-moses.json` (tables "Chabad" and
"Binder"), and passages.ts songOfMosesAttribs applies a table to any style that uses one of its tags (context.ts matches
the named value as is). tests/corpus/speak-b31.test.ts derives the table again from the probe bytes, mark by mark:
differing pitch → tag, and our mark → lettered word. It must equal the JSON exactly, which it does with no gap, for both
tables. The b25-1 Chabad assignment that we declined to fit (owner request) is this same table.
- **R-SONG-VALUES-OTHER-STYLES (UNVERIFIED).** The Chabad table is measured in Common Melody and applied to Chabad as well.
  The Binder table is measured in Avery/Binder and applied to all 14 Binder-tag styles. The probe sees a word only where
  the measured style's trope has a context for the tag (README caveat: 15:2 w6 זֶה reads "none"; the gate's inconclusive
  test shows Common Melody sings the same whether or not w6 carries ZakefKaton). So a style whose tropes cover more
  accents than the measured one may need words the table does not list. Reference question: the probe under one more Binder
  style (Weisberg or J.Jacobson) and under Chabad.
- `TRUE` styles (R-SONG-TRUE) are unchanged: TIP words, UNVERIFIED. No style mixes TRUE with named values (gate).

## 2026-12-05 R-JOURNEY-VALUES (open), Q2h and the spoken inner H (reference batch 31 item 3)

- **R-JOURNEY-VALUES (open).** Golden b31-3a (Weisberg, Num 10:15–34) sings IN_JOURNEY="1"/"2" contexts, and the data
  has no producer for them. Weisberg's Journeys entries are value-less TIPs. Five Binder-family styles (Binder, Binder/Mod
  1, Binder Mod 2, Landau, Schubert) have the 16 IN_JOURNEY contexts with no Journeys entry at all. That is the Song's
  situation before b31 1, where the original turned out to apply a fixed per-word table. The capture fits "1 then 2 per
  run of TIP verses, plus 10:17 w1 = 2". That last word lies outside every TIP, so a fitted rule would already need one
  ad-hoc word. Per jes (owner request) the values are not fitted. The gate is a ratchet, and the flips record the evidence.
  Wanted: the b31 1 runtime probe for IN_JOURNEY (one pitch per value) under Weisberg and a TIP-less Binder style, over
  Num 10:11–36 and Num 33:1–49.
- **Q2h (VERIFIED by b31-3a mark 3796).** A qamats before a vowelless, unmappiqed H inside a word is gadol
  (syllabify.ts). The H is spoken as a coda (generate.ts letter: `D AH H`). In the readings this applies only to
  פְּדָהצוּר (Num 1:10, 2:20, 7:54, 7:59, 10:23); Y:EHWIH also has such an H but is read through the divine-name table.
- **B4-TIP for JOURNEYS1/2 (VERIFIED, b31 3b).** melodyTips gives the ATTRIB note "Use JOURNEYS1 melody for this word."
  (tests/unit/status-b31.test.ts).

## 2026-12-05 R-SYL W6g (R-SHEWA-PSALM-DAGESH) and W6d with the mercha (bead tt-6at)

| Id | Rule | Evidence | Status |
|---|---|---|---|
| W6g | Psalms: after a vowel stressed by 64/74/71/70/93, a shewa before a dagesh letter is silent | ps-book1 40:13 W:/LO)-YFKO74L:T.IY (fixed), 28:7, ps-book3 77:3 (kept silent) | VERIFIED: off → 28:7, 77:3 red |
| W6d + 71 | Psalms: a qamats stressed by a mercha is gadol, the shewa after it vocal | m506-ps72 72:17 W:/YIT:B.F71R:KW., ps-book1 36:13 W:/LO)-YF71K:LW. (both fixed) | VERIFIED: off → both red |

Flip method as above (each branch off, the Psalm gates run; every word the branches change over Psalms listed: 7, 3
captured). Details and the remaining Psalm entries: docs/M5-GATES.md, 2026-12-05 tt-6at.

## 2026-12-05 R-ESTHER-MARK-OFFSET resolved: R-ATTRIB-ONLY (reference batch 33 items 1–2)

Gate: tests/corpus/speak-b33.test.ts (goldens tests/fixtures/golden/b33-*, SHA256SUMS verified). Each is a fresh
launch, w1, Play to end of Verse. All eight strings (Jacobson 3:1, 4:1, 5:1, 8:14; Spiro 2:5, 6:1, 7:1, 8:1) are byte
for byte, and so is b30-6b (Spiro 8:15, whose -4 ratchet is gone; speak-b30 is now a plain byte gate).

**The bisection.** Before the fix, every Jacobson start was exact. Spiro's first marks were short by 1 at 2:5, 2 at 6:1,
2 at 7:1, 3 at 8:1 and 4 at 8:15. One mark is lost in each of Est 1:1–2:4, 2:5–5:14, 7:1–7:10 and 8:1–8:14, and none in
6:1–6:14. Both styles have the same MELODY and ATTRIB entries (Spiro's description: its invitational and special
melodies are Jacobson's), so the passages themselves are not the cause. What differs is Spiro's own EICHAH melody.
Counting each (trope, context) of Spiro's book-long event dump per interval gives the pattern 1,1,0,1,1 for exactly one
construct: a MUNACH before ETNACHTA inside an EICHAH ATTRIB passage (1:7 w5, 2:6 w8, 7:4 w6, 8:6 w6). Spiro's MUNACH
has one EICHAH context (BEFORE=ZAKEF_KATON) and none before ETNACHTA, so we sang the plain BEFORE=ETNACHTA `^c f4`, one
note after the upbeat. Its DEFAULT `^f a-8 g8` has one note more. Jacobson's MUNACH has ATTRIB=EICHAH BEFORE=ETNACHTA,
which R-ATTRIB-FIRST already picks, so Jacobson never lost the mark. None of the four words is in a capture: the
evidence is the mark count. The pitches of the DEFAULT on them are UNVERIFIED.

**R-ATTRIB-ONLY (context.ts selectIn).** Take a unit in an ATTRIB passage whose trope has at least one context for
that ATTRIB value. If one of those contexts matches, it wins (R-ATTRIB-FIRST). If none matches, the unit takes the
DEFAULT, never a plain non-ATTRIB context. A trope with no context for the passage's value is unaffected and keeps
document order. This rule was chosen over the wider one, "in any ATTRIB passage, no plain context": that one turned 17
tests red in the targeted speak suite (the Song of Moses b31, the Journeys flips, the Simchat Torah m5 gates). Under
the narrow rule that suite stays green. In Esther it changes those four Spiro words and nothing else, in either style.
It fits R-THEME-EOC's MERCHA at Lam 3:66 (DEFAULT, not the plain BEFORE=SILLUQ) but does not replace that rule: its
TIPCHA is a theme context. UNVERIFIED in the other ATTRIB families (Theme X, JOURNEYS1/2) beyond the gates that stay
green. Red: Spiro with its MUNACH EICHAH context renamed starts 2:5 at 1804 and 8:1 at 8447 again (speak-b33).

Reference question (to confirm the sound, not the count): Spiro Est 2:6 or 8:6, Play to end of Verse. Is the munach before
the etnachta (2:6 w8, 8:6 w6) the DEFAULT `f a- g`?

## 2026-12-05 R-JOURNEY-VALUES resolved: the original's fixed table (reference batch 35, runtime probe)

- **R-JOURNEY-VALUES (resolved).** The reference ran the b31 1 runtime probe for IN_JOURNEY: a copy of tropedef.xml where
  every NOTE of an IN_JOURNEY="1" context has pitch A and of "2" pitch E (output 466 / 349 Hz). It played B'ha'alotcha
  Chamishi (Num 10:11–34) and Shishi (10:35–11:29) and Mattot+Masei R'vi'i (32:20–33:49) to the end of the aliyah, in
  Weisberg and in Binder. The two styles gave identical tags. Value 1 is on Num 10:15, 19, 23, 26 and 33:11, 17, 19,
  21–35 odd, 41, 43, 45. Value 2 is on 10:16, 20, 24, 27 and 33:12, 18, 20–36 even, 42, 44, 46. Value 2 is also on w1
  ONLY of 10:17, 33:13, 33:37 and 33:47 (each a tipcha before etnachta). Nothing else is tagged. It is the original's
  fixed table, measured, as the Song's was (jes accepted the method for b31). We do not derive it. It is transcribed as
  `src/data/journeys.json` (core/melody/passages.ts journeysAttribs, merged with the style's own passages in
  events.ts).
- **Applied in every style with IN_JOURNEY contexts (14).** Captured: Weisberg and Binder. Uncaptured (reference question
  below): J.Jacobson, N.Schwartz, Wolff/Portnoy, Binder/Mod 1, Binder Mod 2, Avery/Binder, Avery/Binder High Sof Pasuk,
  Avery/Binder - Mod 2, Goldenberg, Landau, Zemel, Schubert. J.Jacobson keeps its ATTRIB JOURNEYS1/2 path
  (R-ATTRIB-FIRST). Golden b25-2 (Num 33:1–49) stays byte for byte with the table on, and also with it off. Its
  IN_JOURNEY tropes (MUNACH, KADMA, ZAKEF_KATON) are covered by its JOURNEYS contexts, and the table's extra words (the
  w1 tipchas) have no IN_JOURNEY context in Jacobson.
- **Correction to the b31 3 entry above.** "Five Binder-family styles have IN_JOURNEY contexts and no Journeys entry"
  was wrong. Binder, Binder/Mod 1, Binder Mod 2, Landau and Schubert have the same NUM10/NUM33 TIP entries as Weisberg,
  but with the tip "Chanted with 'Festive' melody." instead of 'Journeys'. The b35 probe in Binder (a 'Festive' style)
  tags exactly what it tags in Weisberg.
- The value is the verse's: every word of a tagged verse carries it. The probe sees only words whose trope has an
  IN_JOURNEY context (here tipcha before silluq/etnachta/munach, silluq, etnachta, munach, kadma, zakef katon). So
  "whole verse" is the README's reading, and the w1-only verses are pinned by an untagged w2 etnachta.
- Reference question (R-JOURNEY-VALUES-OTHER-STYLES): does the same table hold in the 12 uncaptured styles? The most useful
  checks: (a) N.Schwartz, Mattot+Masei R'vi'i. Its JOURNEYS1/2 ATTRIB entries run 33:10–46 with the opposite parity to
  Jacobson's (33:10 J1, 33:11 J2 …), and its KADMA/ZAKEF_KATON have IN_JOURNEY contexts. (b) J.Jacobson, B'ha'alotcha
  Chamishi (Num 10:15–27). It has no NUM10 entries, but its MUNACH/KADMA/ZAKEF_KATON IN_JOURNEY contexts would sing the
  table there. (c) One Avery/Binder family style, Num 10:11–34.

## 2026-12-06: R-SONG-VALUES-OTHER-STYLES, R-JOURNEY-VALUES-OTHER-STYLES (reference b34, b39) and R-SONG-TRUE-CLOSING

- **R-SONG-VALUES-OTHER-STYLES: confirmed in Weisberg and Chabad.** The b31 probe repeated in Weisberg (Binder tags) and
  Chabad (Chabad tags), B'shalach R'vi'i: the table rebuilt from each probe is word for word the b31 Binder table
  (measured in Avery/Binder) and the b31 Chabad table (measured in Common Melody). Base and probe byte for byte. The
  README's differences from Avery/Binder (e.g. 14:31: 42 untagged syllables vs 44) are melisma counts before the tags,
  which our engine already gives. The other 12 Binder-tag styles remain UNVERIFIED but now have three agreeing styles.
- **R-JOURNEY-VALUES-OTHER-STYLES: consistent in J.Jacobson and Avery/Binder; N.Schwartz blind.** J.Jacobson and
  Avery/Binder, Num 10:11–34, base and probe byte for byte with journeys.json. N.Schwartz (Num 32:20–33:49) cannot show
  the table: its IN_JOURNEY contexts are on KADMA/ZAKEF_KATON only, and no tagged word has either; its probe equals base.
  So the b35 reference question (a), whether N.Schwartz's opposite-parity JOURNEYS ATTRIB entries change anything, stays open:
  no context of N.Schwartz reads IN_JOURNEY on those words, and the capture is byte for byte either way.
- **R-SONG-TRUE-CLOSING (new; reference b34 2, Spiro).** In a SONG_OF_MOSES="TRUE" style the original also sings the Song melody
  on the Common table's verse-closing words (tags SofPasuk/EndOfBook: 14:29 w10–11, 14:31 w14–15, 15:21 w8–11 in this span)
  where the style has no "Song of Moses" TIP. Evidence from the data, not the capture: inside the Song, Spiro's TIPs start
  exactly where that table's SofPasuk run starts, in all 9 verses both list (15:1 w14, 15:2 w9, 15:6 w5, 15:11 w8, 15:13 w5,
  15:16 w12, 15:17 w10, 15:18 w1, 15:19 w15), so the TIPs display the same word set; Spiro simply has no TIP outside
  15:1–15:19. The rule: a TRUE style's Song words are its TIPs plus the Common table's SofPasuk/EndOfBook words. The
  table's ZakefKaton words (15:2 w7–8, 15:16 w10–11) lie before Spiro's TIPs and are not closing words: excluded (the
  capture cannot tell: adding them changes nothing in Spiro). The Binder table is not the source: its words
  are not all sung as Song in Spiro (adding them as TRUE words moves the bytes, first at mark 2331). Gated byte for byte in
  Spiro (speak-b34); Rosowsky ×2, Rosenbaum/Lipton, Propis, King and Kreinces are UNVERIFIED.

## 2026-12-06: reference b40 (Shir haShirim, Kohelet, Rosowsky/JTS, tutorials): S4n, R-A6-MAHPAKH, R-DOUBLE-PASHTA-THIRD, R-EOC-CARRY, R-A6-YORED, R-A6-PART

Details and evidence in docs/M5-GATES.md "b40". Status:
- **S4n** (70 before 03 is secondary): captured twice (Song 1:7, Qoh 1:7). Confirmed for the shape.
- **R-A6-MAHPAKH** (RETIRED by reference b50: R-MAHPAKH-SHEWA-STRESS, "a rule on the following pashta", docs/OBSERVED.md "b50"): one word (Qoh 1:7). UNVERIFIED in its mechanism: a style-specific rule (Spiro RKS) or a rule on the
  following pashta would fit as well. Ps 106:29 and kin show a same-word mercha DOES assimilate.
- **R-DOUBLE-PASHTA-THIRD**: one word in the whole data (Song 1:12). UNVERIFIED in its mechanism (e.g. a word carries at
  most two units would fit Song 1:12, but Psalms 5:11 M.O(:ACO93WT"60Y/HE71M is captured with three).
- **R-EOC-CARRY**: one visible case (Qoh 3:1, a fresh Play from the Ch. 3 tab); Ruth 3:1 bounds the extent to the first
  unit. Open: whether it is the previous chapter's flag leaking onto the next unit (it would then hold for END_OF_BOOK
  too, B2, which is consistent).
- **R-A6-YORED / R-A6-PART**: two marks groups in one capture (4c). Open: whether A6 across tutor phrases needs the
  yored at all (the other phrase starts in 4c cannot tell k from k + 1).
- **R-ROS-MARK-OFFSET**: settled (b50). **R-NAME-MAQAF-H**: settled by reference b65 5 (docs/M5-GATES.md).

## 2026-12-06: R-FILL-UPBEAT, a fill is timed as an upbeat (bead tt-d7y, reference b40 3a staff)

Rosowsky/JTS (no ASSIMILATE_RHYTHM) has MUNACH BEFORE=ZAKEF_KATON `f#8 a16 a-16 a8` **with no upbeat**, so the pre-tonic
syllables of a munach before a zakef katon get no unit's note and fall to FILL. The old FILL sang the next note whole
(f# e) on every one of them. The original (3a-sos-1_1-rosowsky-staff.png, read at 4x) draws Song 1:2 MI/N.:$IYQO74WT
`mi e · n' t · shi e` and 1:3 $:MFNE74Y/KF `sh' t. · ma e`: exactly A4/A5 upbeat timing of the next note's code 8,
k = the unit's pre-tonic syllables, × 3 on the vocal shewa (k = 3: 11 e, shewa 34 t; k = 2: 10 e, shewa 29 t.). Spiro
gives the same two shevas t / t. only because its MUNACH BEFORE=ZAKEF_KATON has a real upbeat.

Rule (`allocate.ts` + `events.ts`): a pre-tonic syllable of a unit whose context has no upbeat sings the next pitch with
a DURATION taken from the word's previous note if there is one, else from the next note, and that code is timed as an
upbeat (× 3 on a vocal shewa, compressed by the unit's count kc, A6/A11b included). It keeps b24-4 Gen 24:67 (Common
Melody, C6 before, k = 1: e. 489) and makes both Song shevas the original's; every speak-, melody-, syllable- and staff-
corpus file stays green. Ruled out: the previous word's last note (PASHTA code 6: n' 25 t., sh' 22 s); the next note as a
k = 0 upbeat (n' 19 s).

UNVERIFIED: the previous-note branch with k > 1, a vocal shewa, or A6 (only Gen 24:67, k = 1, a chataf, no A6, is
captured), and every fill at a word start other than the Song's (k ≤ 3, code 8). A corpus sweep (every chapter of every
style's books) moves 2,012 fill notes, none in a capture: Schubert (Torah) 1,011 (mostly a q next note: q → e./s./s), Moses Gaster
843 (e → s./t/t.), Rosowsky/JTS 133, Eliot Vogel 7, Binder/Avery Mod 3 7, and Gen 24:67 in ten ASSIMILATE_RHYTHM Torah
styles (C e → C s., the A6 count). Reference questions in docs/M5-GATES.md.

## 2026-12-06: reference b44 judges R-FILL-UPBEAT (kept, its previous-note branch dropped); four rules more

Details, the before/after table and the reds in docs/M5-GATES.md "reference batch 44". Status:
- **R-FILL-UPBEAT** (allocate.ts): VERIFIED for the pre-tonic fill of an upbeat-less context: the next note timed as an
  upbeat with the unit's count, × 3 on a vocal shewa, A6 included. Eight captured words in three styles (Rosowsky/JTS Song
  1:2, 1:3, 1:5, 1:7, 1:9; Moses Gaster Gen 6:5 W:, 6:7 A1 SHER BA). The branch "the previous in-word note's duration" is
  REFUTED (b44-4 Binder Gen 24:67 sings 652; the branch gave 245) and removed.
- **R-FILL-PAST-STRESS** (allocate.ts): the fill between a 33 and its 03 is the next note at k = 0, Round(d × 4/5), no A6
  (Binder C6 → q, Common Melody a8 → e.). Two captures of the Torah's only such word. UNVERIFIED: why A6 does not add.
- **R-PASHTA-PAST-STRESS** (allocate.ts, events.ts): the PASHTA after its word's 33 drops a falling last note (A2 with no
  post-tonic syllable). Gaster 6:5, 6:7, plus every Gaster 33 … 03 word in Gen 1:1–6:4 and every Schubert one in Gen
  1:1–2:6 through the mark numbers. UNVERIFIED: a rising last note there.
- **R-GROUP-GERESH** (context.ts): a 61 heads its group as GERESH; TROPE_GROUP="AZLA" (Schubert's KADMA, the data's only
  one) never matches. One word captured (Schubert Gen 2:7) plus the mark count of Gen 1:1–2:6.
- **R-GROUP-PASSAGE** (context.ts): TROPE_GROUP="END_OF_CHAPTER"/"END_OF_ALIYAH"/"END_OF_BOOK" holds with the flag, but
  not where END_OF_CHAPTER is only carried (R-EOC-CARRY). Song 1:17 (b44-3) and Qoh 3:1 (b40 extra). The ALIYAH/BOOK
  forms (Moroccan Idelsohn) are UNVERIFIED.
- **R-ROS-MARK-OFFSET**: now ours 1 mark late at Kohelet 3:1 (was 9 early); open, pinned.

## 2026-12-06: reference b41 part A (Rishon, six Torah styles, Gen / Deut / Tisha B'Av): R-GROUP-RANK4

Details in docs/M5-GATES.md "reference batch 41 part A". 17 of 18 captures byte for byte on arrival; the 18th (Halab Gen) after
one rule:
- **R-GROUP-RANK4** (units.ts): a rank-4 head (GERESH, AZLA, GERSHAYIM, PAZER, KARNEI_FARAH, TELISHA_GEDOLA) has no outer
  head, so TROPE_GROUP of the next higher-rank head (REVIA here) does not hold in its clause. VERIFIED for PAZER, GERESH and
  TELISHA_GEDOLA under REVIA (Halab Gen 1:21, 1:25, 1:30). UNVERIFIED for the other heads and outer heads (exposure across
  Torah styles in Gen 1–6: Halab and Moroccan Casablanca MUNACH under REVIA, J.Jacobson KADMA in a GERESH/AZLA clause under
  TEVIR, Gen 3:21 and 4:3; none captured outside b41).

## 2026-12-07: b41 Sh'mot Rishon

Four more b41 captures (Exo 1:1–1:17 in J.Jacobson, Spiro, Avery/Binder, Weisberg) byte for byte on arrival; no new
rule needed (docs/M5-GATES.md, same date). The matrix's one new EX cell is the Exo row's J.Jacobson speech cell
(Spiro, Avery/Binder and Weisberg Exo were already exact through the b31/b34 Song of Moses captures).

## 2026-12-07: R-MONOSYLLABLE and R-EXTRA (golden m519, Casablanca)

| id | rule | evidence | status |
|---|---|---|---|
| R-MONOSYLLABLE | a CONTEXT attribute MONOSYLLABLE (not MONOSYLLABIC) is no condition: the context matches every unit of its trope | m519 Casablanca SILLUQ: all 150 silluqs of B'reisheet sing the MONOSYLLABLE context's `d8 g8 e-3` (Gen 1:1 marks 19–22, 1:3 97–100); read as MONOSYLLABIC: 112 verses red | ✔ (one style; whether ANY unknown attribute is no condition is open: we still drop a context with an unknown attribute, and DISP on Zemel's MERCHA is the only other one) |
| R-EXTRA | a NOTE EXTRA="TRUE" is not a main note for A2/A3; it is sung after them on the word's last syllable (post-tonic: posttonicDur; stressed: as written) | m519 Casablanca ETNACHTA `^d ^c e-4 7-20 EXTRA`: Gen 1:5 laylah marks 166–168, 1:1 elohim 8–9; 34 verses | ✔ for one trope of one style. UNVERIFIED: Idelsohn's 3 EXTRA notes (MUNACH_LEGARMEH, ETNACHTA, YETIV); an EXTRA in a unit that is not the word's last |

## 2026-12-07: R-SONG-TRUE-CLOSING verified, R-GROUP-REVIA (reference b42)

| id | rule | evidence | status |
|---|---|---|---|
| R-SONG-TRUE-CLOSING | a SONG_OF_MOSES="TRUE" style's Song words are its "Song of Moses" TIPs plus the Common table's SofPasuk/EndOfBook words | b42 runtime probe (TRUE contexts at 466) in Spiro and Rosowsky, Exo 14:26–15:26: base and probe byte for byte; the probe's changed words are exactly the rule's words that a TRUE context reaches (all of them in Rosowsky); without the closing words red at 14:29, with only the Common-verse TIPs red at 15:3 (speak-b42) | ✔ Spiro, Rosowsky. UNVERIFIED: Rosowsky (High Silluq); Rosenbaum/Lipton, Propis, King (other TIPs: 14:31 w12–15, 15:16 w2–14); Kreinces (no TIP: sings no Song here) |
| R-GROUP-REVIA | a REVIA head has no outer head (TROPE_GROUP matches only its own group head) | b42 Rosowsky 14:28 w1 WA/Y.F$U74BW. (MUNACH before REVIA in a ZAKEF_KATON clause) sings BEFORE="REVIA" `^g C10 a6` (marks 2044–2047), not the earlier TROPE_GROUP="ZAKEF_KATON" `^C C10 a10 C10`; Rosowsky 9 + 6 marks and Hungarian b27 1a's 3 marks (R-HUNG-MARK-OFFSET) come right with it | ✔ Rosowsky, Hungarian. Other rank-3 heads: PASHTA keeps its outer head (E1, Esther); ZARKA, TEVIR, YETIV, DECHI, ILLUY unknown |
