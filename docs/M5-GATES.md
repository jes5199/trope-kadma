# M5 gates: other Torah styles, Rosh Hashanah, book ends, Psalms, repeated final verses

Goldens (reference msgs 50427, 50431, 50436, 50483; docs/OBSERVED.md batches 6–8 and 10), all raw speak() strings of the original app in
the 207 config at the default speed. Gate: `tests/corpus/speak-m5-gates.test.ts` (hard gates and a ratchet,
`tests/fixtures/golden/m5-gates-known-diffs.json`, every entry with a reason and an `R-*` hypothesis).

| # | Golden | Call | Before | After |
|---|---|---|---|---|
| 1 | `m5-4-breisheet-binder-mod1.txt` | B'reisheet Shabbat, all ticked, from 1:1, "Ashkenazic - Binder/Mod 1" | 7,624 / 7,624 by index (already byte-identical) | **byte-identical** (hard gate) |
| 2 | `m5-4-breisheet-sephardic-yerushalmi.txt` | the same, "Sephardic - Yerushalmi" | 106 / 9,256 by index (3,144 by verse; we had 9,653 marks) | **byte-identical** (hard gate) |
| 3 | `m5-5-rh-day1-shabbat-holidaymelody-rishon.txt` | Shabbat Rosh Hashanah Day 1 Holiday Melody, Rishon only (GEN21:1-4), HiHoliday default "Ashkenazic - Binder Hi Holiday (Mod)" | 214 / 214 (already byte-identical) | **byte-identical** (hard gate) |
| 4 | `m16-b-vaychi-shvii-from-50_21.txt` | Vaychi, Play from Sh'vi'i 50:21, Common Melody | 581 / 617 by verse; first mark 4350 vs 4351 | **byte-identical** (617 / 617, first mark 4351 equal, after P1 W8) |
| 5 | `m16-c-simchat-torah-from-chatan-hatorah-33_27.txt` | Simchat Torah "Ashkenazim and some Sephardim", Play from Chatan HaTorah 33:27 | 2,872 / 3,012 by verse; first mark 1181 vs 1186 | **byte-identical** with batch 10 (first mark 1186 equal after K1; 33:28 fixed by A11); was 3,011 / 3,012 and +2 |
| 6 | `m5-3-psalm150-default.txt` | Psalm 150, "Sephardic - Syrian" | 13 / 148 by index (19 / 148 by verse) | **byte-identical** with batch 10 (P8 coda, A11); was 141 / 148 |
| 7 | `m5-6-eichah-from-ch5.txt` | Eichah, Play from Ch. 5 5:1, "Ashkenazic - Spiro" (marks 5786–6427: 5:1–22 and the R2 repeat of 5:21) | 614 / 645 by verse, 0 by index; first mark 5981 vs 5786; 643 marks for 642 | **642 / 642** by verse and by index; first mark ratcheted (5784 vs 5786, R-PREFIX-LAM) |
| 8 | `m408-shabbat-hagadol-haftarah.txt` | Shabbat HaGadol haftarah R1 MAL3:4-3:24 + R2 MAL3:23, Common Melody | 1,276 / 1,290 by verse (1,290 marks for 1,288) | **byte-identical** (hard gate) |
| 9 | `m408-shavuot-haftarah-day2.txt` | Shavuot Day 2 haftarah R1 HAB2:20 + R2 HAB3:1-19 | 814 / 829 by verse, 11 / 826 by index | **byte-identical** (hard gate) |
| 10 | `m461-simchat-torah-from-33_1-full.txt` | Simchat Torah from 33:1, all ticked (the whole call of 5) | 4,162 / 4,198 by verse, 426 by index (4,196 marks) | **4,197 / 4,198**; 1 verse ratcheted (deu 33:14, R-G2-SHUREQ). R-PREFIX-DEU33 closed (K1) |
| 11 | `m461-psalm146-default.txt` | Psalm 146, "Sephardic - Syrian" | 271 / 319 by verse, 243 / 318 by index | the same: no coda (P8 holds); 9 verses ratcheted (Tehillim accents, below) |
| 12–16 | `m506-ps41`, `-ps72`, `-ps106`, `-ps148`, `-book4` | Psalms 41, 72, 106, 148 and "Tehillim Book 4" (PSA90:1-106:48, 17 chapter tabs), "Sephardic - Syrian", all ticked, Play from the first verse (the app path) | no coda in ours (P8 held); Ps 95:9 and 148:12 dropped their last word (fixed: S3 silluq written 95) | **no coda, gated** (NO CODA: verse segments = verses read, golden and ours; the closing equal). Verses ratcheted: 9, 12, 23, 8, 175 (Tehillim accents unanalysed, R-PSALM-*) |

Every existing gate stayed green after each rule: speak-golden (both configs), melody-golden, syllables-golden,
speak-haftarah, speak-esther (its ratchet unchanged: 3 verses), speak-play-from, speak-speed, staff-lyrics, and the
melody-types diagnostics ratchet (unchanged). With batch 10: the same, except that speak-esther's 6:13 is FIXED by A11
(ratchet 3 → 2 verses), and maftir-staff needed the staff's lyric line to join the ketiv prefix as the engine does (K1).

## Batch 10: repeated final verses, haftarah sections, the Psalms coda (reference msg 50483)

All five goldens are compared mark by mark with the same machinery (7 and 10 by verse in the ratchet, 8 and 9 byte for
byte). The calls are built through the app path: `tabParts` (Eichah's R2 rides on the Ch. 5 tab as `Part.again`,
sedrot.ts foldRepeats) → `playParts` (src/core/speak/sections.ts: a tab carrying `again` is followed by the repeat as
a part of its own, `shownAs` the tab) → `partFlagsFor` (src/ui/chant.ts, now `readingFlags` in sections.ts). App.tsx
onPlay calls `playParts`; a word of the folded 5:21 (word key nMain + i) starts the call in that part
(`playChant` start `part: 1`), and its sung marks highlight the Ch. 5 tab's word nMain + i. Gated: the call from the
repeat's first word equals the golden from mark 6394 (with the R-PREFIX-LAM offset); red when the start part is dropped.

### RP1: a repeat section closes the reading (`sections.ts readingFlags`, `isRepeatAt`)

A section R<n> (n ≥ 2) whose range lies inside the part played just before it is a repeat. The engine knows the
repeated final verse by exactly that: it is the R2 section, and its range is inside R1 (Eichah R2 LAM5:21 in Ch. 5's
LAM5:1-22; HaGadol R2 MAL3:23 in MAL3:4-3:24). The reading's closing cadence moves to the repeat: the part before it
gets no closing flag, and the repeat takes the flags that part would have closed with. It is the flag the reading type
already closes with, not END_OF_BOOK: END_OF_CHAPTER for Eichah (as Esther), END_OF_ALIYAH for a Haftarah. The first
time the verse is sung (inside R1) it is plain.
- Eichah (golden 7): 5:22 (marks 6367–6393) is plain: TIPCHA DEFAULT `L 'EY 326/261`, SILLUQ DEFAULT. The repeated 5:21
  (6394–6427) sings END_OF_CHAPTER: MERCHA BEFORE=TIPCHA `f q` (DD 'EY 652/220, mark 6414), TIPCHA `f C3 b-12 a-12 g12`
  (M 'EY 978/329 245/293 245/261 245/247, 6416–6419), SILLUQ AFTER=TIPCHA `f f4 e-3 d8 c2` (6422–6426). Before RP1 we
  had the END_OF_CHAPTER cadence on 5:22 and a plain 5:21.
- HaGadol (golden 8): 3:24 (1186–1231) is plain (MERCHA and TIPCHA without END_OF_ALIYAH, first difference mark 1219
  when the flag is left on: red (k)); the repeated 3:23 (1232–1287) ends with END_OF_ALIYAH. Byte-identical.
- A Torah Maftir that repeats the end of Sh'vi'i is not a section (key MAFTIR) and keeps END_OF_ALIYAH on both (golden 4).
- Red (i): without RP1, new diffs at lam 5:22 and the repeated 5:21. Red (j): played from the folded tabs without
  `playParts`, the call ends at 5:22.

### HS1: a haftarah's sections are one reading (`sections.ts readingFlags`)

END_OF_ALIYAH only on the call's last part. Shavuot Day 2 (golden 9): Section 1 HAB2:20 (marks 0–21) is plain: MERCHA
`H 'AH 326/196 -, 'AH 489/165` and TIPCHA DEFAULT on MI-PA-NAV, then the `JH<326,>` rest; 3:19 closes with END_OF_ALIYAH.
Red (l): END_OF_ALIYAH on Section 1 fails at mark 11. UNVERIFIED (R-HS-ALONE): Section 1 played alone is the last part
and closes with END_OF_ALIYAH.

### A10: a post-tonic note's Round(d × 5/4) takes a half UP (`allocate.ts posttonicDur`)

The repeated 5:21 K:/QE75DEM (golden 7, mark 6426): SILLUQ END_OF_CHAPTER's last note c2 moves to DEM and sings 978 ms
(q., 3), not 1304 (h, 2) as half-to-even gives (2.5 → 2). No other gated note sits on a tie that changes its letter
(10 → 12.5 is s. either way). UNVERIFIED (R-DUR PT): a factor a little above 1.25 fits as well.

### A11: only the LAST post-tonic syllable sings the note in full (`allocate.ts`)

With two or more post-tonic syllables, the ones before the last pass the note on short: d × 3, × 3 again on a vocal
shewa; the last takes the moved (A2) or copied (A3) note as before. Evidence, four shapes:
- Psalm 150:1 HA71L:LW. (MERCHA e8 copied; golden 6 mark 1): L: `AX<61>` (8 × 9 = 72 → f.), LU 326.
- Lam 5:8 MF71$:LW. (golden 7 mark 5986, and Lam 1:2, 1:16 in the Ch. 1 capture): the same, 61 ms.
- Esther 6:13 WA/Y.O24)M:RW. (b- 4 moved; golden m5-2 mark 7576): M: `AX<82>` (4 × 9 = 36 → t), RU q 652.
- Deut 33:28 YA71(AR:PW. (e8 copied; golden 5 mark 1280): (AR `AH<122>` (8 × 3 = 24 → t.), PU 326.
This closes R-PT-SHEWA-PSALM, R-ALLOC-PT-SHORT and R-ALLOC-PT-SHEWA. UNVERIFIED (R-PT-SHORT): Round(d × 5/4) × 3 (× 3)
fits all four as well.

### B4: a style's MELODY ATTRIB passages (`passages.ts melodyAttribs`, `events.ts`)

`MELODY TYPE="ATTRIB" VALUE="X" LOC="LAM3:1" STARTWORD–ENDWORD` sets the attribute X (upper-cased: the contexts write
ATTRIB="THEME A" for VALUE="Theme A") on those words, and the CONTEXTs with ATTRIB="X" match there. Spiro's Eichah
sings chapter 3 in three rotating themes. Evidence: golden 7's first mark is 5786; without the themes our call put 5:1
at 5981 (Lam 1–4 195 marks too long), with them at 5784. UNVERIFIED (R-ATTRIB): chapter 3 itself is not captured;
Esther's EICHAH / INVITATIONAL entries (Spiro's Esther, not the default style) and Numbers' JOURNEYS go the same path.

### K1: a ketiv after a maqaf gives its read prefix to the qere (`units.ts joinKetivPrefixes`, `translit.ts`)

Deut 33:9 W:/)ET-*B.:N/OW **B.FNF73Y/W (golden 10, marks 414–418): `V AX<82> | AL EH T | B AH | N 'AH … V`: the prefix
W:/)ET- is sung as pre-tonic syllables of the qere's TIPCHA (k = 3, shewa 82; the intervocalic AL across the maqaf).
We dropped it (the ketiv word had no trope unit), so Deut 33:1–26 was two marks short: this is the whole of
R-PREFIX-DEU33, and the 33:27 capture's first mark is now equal (1186).

### W9, N2, C2b: three letter rules (`vowelSound.ts`, `generate.ts`)

- W9: `#` (the dotless shin of YI&.F#KFR) is not read and does not close the syllable: Deut 33:18 W:/YI&.F#KF73R `SS
  AH` (golden 10 mark 856), not `SS O SH`.
- N2: YHWH read as Elohim has a silent yod and no glottal: Hab 3:19 Y:EHWIH `E1<326,220>` (golden 9 mark 774).
- C2b: the carried vowel of Jerusalem (`LA_IM`, `LF_IM`) has no onset; the lamed is the onset of the syllable before:
  Mal 3:4 WI/YR75W.$FLF92_IM `L 'AH` then `IY M` (golden 8 marks 21–22); Lam 1:7, 1:8, 1:17 the same.

### P8: the coda of the book of Psalms (`units.ts codaVerse`, `sections.ts endsPsalms`; UNVERIFIED R-PSALM-CODA)

After Psalm 150:6 the original chants the closing HA75L:LW.-YF75H. again as a verse of its own (golden 6 marks
143–147: H AH 326/165, L AX 82/165, L U 326/174, Y 'AH 652/147 `.`, rest 1304). Sung alone its SILLUQ takes the DEFAULT
context (e8 e8 f8 | d4); inside 150:6 it was AFTER=DISJUNCTIVE (147 147 147 165). It is on the staff but not in the text.
Psalm 146 also ends in HA75L:LW.-YF75H. and has no coda (golden 11, red (n)).

The data: readings.jsonl has one empty row in Psalms, psa 150:7. It is not a Psalms marker: every book has such an
end-of-book row (gen 51:1, deu 34:13, lam 5:23, 27 rows in all), and Deut 34:12 (Simchat Torah) and Lam 5:22 have no
coda. So the minimal rule the data supports is: **the last verse of the book of Psalms is followed by its last word
as a verse of its own** (Tehillim only; the gate checks that 150:7 is the only empty psa row). The coda's events carry
150:6's ref with `coda: true` and the last word's index, so the word is highlighted again.

Hypotheses the captures cannot tell apart, and the capture that would:
- (a) the end of the BOOK of Psalms only (implemented); (b) the end of each of the five books of Psalms (41, 72, 89,
  106, 150); (c) every psalm that ends a Tehillim DAY reading (150 ends Day 29/30). **Psalm 106** (ends Book 4, also ends
  in HA75L:LW.-YF75H., no empty row after it) separates (a) from (b): capture "Tehillim Chapter 106" (sedrot has one
  option per chapter) and "Tehillim Book 4" (PSA90:1-106:48) in the default style; a coda after 106:48 in either means
  (b) (or a "section end" rule: then Chapter 106 and Book 4 would differ from a Day 22 call, PSA106:1-107:43, where 106
  is mid-call). **"Tehillim Chapter 148"** (mid-book, ends in hallelujah) is the control: no coda expected under all of
  them. Last word vs last stich (the words after the last `=`): the same in 150:6; Psalm 41:14, 72:19, 89:53
  (`)FM"N W:/)FM"N`) would separate them under (b).

**Settled by batch m506 (bead tt-cy7, reference captures `m506-*`): (a).** Psalm 41 (end of Book 1), 72 (end of Book 2),
106 (end of Book 4, ends in halleluyah), 148 (ends in halleluyah) and the whole of Book 4 from 90:1 with all 17 chapter
tabs ticked: **none has a coda**. Each ends on its last verse's last word and the closing rest (`[JH<1304,>-]  [JH]`),
golden verse segments = verses read (14, 20, 48, 14, 323), against Psalm 150's 7 for 6. The coda is Psalm 150 only.
Gate: speak-m5-gates.test.ts "NO CODA" (positive control: Psalm 150's coda is seen), and the ratchet; red (p) a coda
injected on 148 and Book 4, red (q) Psalm 148 with the Torah melody options. Injecting the coda on every Tehillim
call's last part (sections.ts) turned the ratchet and NO CODA red for all five and for Psalm 146.
**Confirmed again by batch 5 (bead tt-ra6, reference msg 50921):** `speak/b5/b5-psalm106.txt`, `b5-book4.txt`,
`b5-psalm148.txt`, `b5-psalm41.txt`, captured in a later session, are the m506 strings byte for byte (same SHA256), so
the gates above cover them and the original's strings repeat across sessions (pinned: "batch 5 re-captures" in the
NO CODA block, shown red by one appended byte). Psalm 41 ends "amen ve-amen" with no repeat.

**S3, the silluq written 95 (units.ts wordUnits).** A verse-final word with no 75 takes its last 95/35 as the SILLUQ
unit, as the syllabifier already stressed it (stress.ts silluqIndex). Before, the word had no unit and was dropped:
Ps 95:9 PF(:FL/I95Y00 and Ps 148:12 (IM-N:(FRI95YM00 sang the verse's '.' on the word before, with no closing rest.
Now 148:12 is byte-identical and 95:9 differs by one pitch only (golden m506-book4, m506-ps148). Also 21 more Psalms
verses, gen 41:9, exo 7:23, lev 21:18, 1sa 15:22, qoh 2:26 (not captured).

**The m506 ratchet** (m5-gates-known-diffs.json): the Syrian Tehillim melody differs inside verses that do not touch
the ending. They are classed by the first differing mark only (R-PSALM-COUNT, -PHONEME, -STRESS, -DURATION, -PITCH),
not analysed verse by verse; Psalm 146's R-TARCHA, R-PSALM-EMPTY-SYL and R-REST-PAZER-PSALM are the analysed members
of the same family.


## How 4 and 5 are compared

They are Play-from-selection strings: the header, then the call from the selected word's first mark, marks NOT
renumbered. The selected words are the first words of their tabs: W:/(AT.FH03 (50:21 w0, Sh'vi'i) and M:(ON/FH03?
(33:27 w0, Chatan HaTorah). The gate takes the mark numbers out and compares mark by mark, verse by verse, and checks the
first mark's number on its own. Both captures number their marks from the reading's first tab (Rishon 47:28; Kohen
33:1): the calls are the whole reading, as with B'reisheet (src/core/speak/playFrom.ts).

The marks before the selected word are NOT in the capture. Our call puts 50:21 at mark 4350 (golden 4351) and 33:27 at
mark 1181 (golden 1186). So Gen 47:28–50:20 is one mark longer in the original, and Deut 33:1–26 five marks longer. The
captures cannot say where. These are the two `offset` entries of the ratchet (R-PREFIX-VAYCHI, R-PREFIX-DEU33). Full-call
captures with no selection would locate them.

The sedrot keys of the Simchat Torah sections are `CHATANHATORAH` (DEU33:27-34:12) and `CHATANBEREISHEETBARA`
(GEN1:1-2:3), after KOHEN … CHAMISHI (DEU33:1-33:26). The Maftir (NUM29:35-30:1) is the reading's `TYPE="Maftir"
CYCLE="0"` option. `attachMaftirs` does not attach it, because the Torah option is CYCLE 5. The gate adds it explicitly,
because the capture plays it after Gen 2:3.

## B1: END_OF_BOOK replaces END_OF_ALIYAH at a book's last verse (`units.ts`, `playFrom.ts TORAH_FLAGS`, `chapters.ts BOOK_END`)

A part whose last verse is the last verse of its book gets END_OF_BOOK on the END_OF_ALIYAH extent (the units after the
last disjunctive that is neither TIPCHA nor SILLUQ), and it does NOT get END_OF_ALIYAH there.

Evidence:
- **Gen 50:26, both times** (end of Sh'vi'i, golden marks 4654–4705, and end of the Maftir, marks 4916–4967; the verse is
  52 marks; the diff starts at the 31st, after ZAKEF_KATON w6 )OT/O80W). MERCHA w7 (marks 4684 and 4946) WA/Y.I71Y&EM sings `^e g` (`V AH<326,174>`), which is MERCHA's
  `END_OF_BOOK BEFORE=TIPCHA` context. It is not `END_OF_ALIYAH BEFORE=TIPCHA` (`^g g`), although that context comes
  FIRST in document order. So END_OF_ALIYAH is off there, and precedence does not decide it. TIPCHA w8 B.F/)FRO73WN sings
  END_OF_BOOK `^g g a12 g12 e10 f12 e10 c4` (R'O 207 233 207 174 185 174 138). SILLUQ w9 B.:/MIC:RF75YIM sings END_OF_BOOK
  `^c8 ^C6 ^C8 ^C8 C8 D12 C12 g8`.
- **Deut 34:12** (end of Chatan HaTorah, golden marks 2016–2071): TIPCHA L:/("YN"73Y END_OF_BOOK, SILLUQ
  K.FL-YI&:RF)"75L END_OF_BOOK.
- No "chazak" is sung (docs/OBSERVED.md batch 7). Red check (e) in the gate: without END_OF_BOOK, both 50:26 differ.
- `BOOK_END` holds the last real verse of each Torah book (gen 50:26, exo 40:38, lev 27:34, num 36:13, deu 34:12). The
  gate checks it against readings.jsonl. Only Torah parts are flagged (`TORAH_FLAGS`; the UI's `partFlagsFor`). The
  Haftarah and megillah styles are unaffected: the Haftarah capture has no book end, and Esther's 10:3 is gated with
  no closing flag.

## B2: END_OF_BOOK carries into the next part (`units.ts carryEndOfBook`, `generate.ts speakReading`)

When the previous part of the call ended its book, the next part's first verse keeps END_OF_BOOK up to (not including)
its first disjunctive other than TIPCHA/SILLUQ.

Evidence: Gen 1:1 B.:]5/R")$I73YT right after Deut 34:12 (golden marks 2072–2101). The TIPCHA sings the END_OF_BOOK
melody: B' g t., REY g e, SH'IY g a12 g12 e10 f12 e10 c4 (207 233 207 174 185 174 138; 6 marks more than the plain
TIPCHA). The MUNACH and ETNACHTA after it are plain. On Shabbat B'reisheet, Gen 1:1 opens the call and is plain (the
speak-golden gate). Red check (f): without END_OF_BOOK, Deut 34:12 and Gen 1:1 differ.

The END_OF_ALIYAH flag does NOT carry like this: the Maftir Num 29:35 BA/Y.O74WM HA/$.:MIYNI73Y (MUNACH, TIPCHA) follows
Gen 2:3's END_OF_ALIYAH and is plain. UNVERIFIED (R-EOB-CARRY): there is one case. A rule that only Simchat Torah opens
Genesis festively would fit it as well.

R-EOB-CARRY-FIRST (reference b135-4, `units.ts EOB_CARRY_FIRST`): the carry reaches the part's FIRST unit only. P'kudei "Shabbat
Triennial year 2" (Common Melody, 10-Mar-2046) ends Sh'vi'i at Exo 40:38 and opens the Maftir at 40:34 WA/Y:KA71S
HE/(FNF73N: the MERCHA sings END_OF_BOOK (golden marks 2898-2899, `V AH 174 | CZ 'AH 207`, where Sh'vi'i's plain 40:34 sings
138 | 207 174) and the TIPCHA after it is plain (2902-2903), not the END_OF_BOOK TIPCHA that the extent above gave it (5
marks and 170 bytes more). Gen 1:1's TIPCHA is a first unit, so m16-c is unchanged. A verse that ends its book itself keeps
its whole extent (the tutor's ]B phrases, m591-torah-16B-endofbook). UNVERIFIED: a part opening with two conjunctives.

## B3: IN_CREATION_DAY in the Chatan Bereishit section (`melody/passages.ts`, `playFrom.ts torahFlags`)

In the `CHATANBEREISHEETBARA` section, the closing phrase of each creation day ("va-yehi erev va-yehi voker yom …") takes
the style's `IN_CREATION_DAY="TRUE"` contexts. The words are the style's own `MELODY` entries for GEN1 (TYPE TIP, "On
Simchat Torah: Chanted with 'Festive' melody.", 1-based STARTWORD–ENDWORD): 1:5 w8–11, 1:8 w5–8, 1:13 w1–4, 1:19 w1–4,
1:23 w1–4, 1:31 w7–10.

Evidence: Gen 1:5 (golden 2218–2259): MERCHA WA75/Y:HIY-(E71REB `^g b- g` (VAY 207, HI 207, 'EH 247, REV 207), TIPCHA
WA75/Y:HIY-BO73QER `^b- C a` (247 247 277 233), MERCHA YO71WM `^a a` (one note, 233), SILLUQ )EXF75D00 `^g g a10 g10 f8`
(one more mark than plain). The same holds at 1:8, 1:13, 1:19, 1:23 and 1:31. On Shabbat B'reisheet these verses are plain
(gated), so the section decides. Red check (g): without the attributes, exactly these six verses differ.
UNVERIFIED (R-PASSAGE): that the app takes the range from these tooltip entries; other styles' IN_CREATION_DAY.

## A7b: extra upbeats go to the LAST pre-tonic syllable (`allocate.ts`)

H3 (docs/M5-HAFTARAH.md) said that when u upbeats meet k < u pre-tonic syllables, the first pre-tonic syllable sings the
first u − k + 1 as a melisma. It only had k = 1. With k ≥ 2, the **last** pre-tonic syllable sings the last u − k + 1
upbeats, and the ones before it get one each:
- Gen 50:26 B.:/MIC:RF75YIM, SILLUQ END_OF_BOOK `^c8 ^C6 ^C8 ^C8` on B' | MITS: `B AX<122,138>`, then MITS
  `C6 C8 C8` (489 326 326). The first-syllable reading would give B' c C.
- Deut 34:12 K.FL-YI&:RF)"75L (k = 3): KOL c, YIS C, RA C C.
For k = 1 both readings agree, so the haftarah and Esther gates are unchanged. The compression count stays k.

## A8: TRUNCATE_EXTRA_UPBEATS (`allocate.ts`, style flag)

A style with `TRUNCATE_EXTRA_UPBEATS="TRUE"` drops the first u − k upbeats when u > k, and the last k go one per
syllable. Evidence: Yerushalmi Gen 1:2 W:/BO80HW. (ZAKEF_KATON `^g ^a ^b b a10 g10 f#10 g8`, k = 1): golden
`V AH<326,261>` (b only, mark 46). With the melisma we sang g a b. This rule alone took Yerushalmi from 3,144 to 6,267 marks equal by verse (A9 then 9,018, C5 9,256). Red check (b): fails
at mark 46.

## A9: ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE" moves a rising last note (`allocate.ts`, style flag)

A2/A3 copy a RISING last note to the post-tonic syllable and keep it on the accented one. The "What you hear" panel calls
this "Put rising last note on next-to-last (accented) AND last (unaccented) syllable … [This is the default.]"
(docs/OBSERVED.md batch 6). A style with `ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE"` does not do that: the last note moves,
as a falling one does. Evidence: Yerushalmi Gen 1:2 W:/BO80HW. ZAKEF_KATON ends `f#10 g8`. Golden 'O … 196 (mark 50),
then `H U<326,207>` (g moved, mark 51). Red check (c): fails at mark 50. A single main note is still copied (A3).

## C5: MONOSYLLABIC means "the stress is on the first syllable" (`context.ts`)

`MONOSYLLABIC="TRUE"` holds when the unit's stressed syllable is the word's first (no pre-tonic syllable). So it also
holds for two-syllable mileil words. Evidence: Yerushalmi Gen 1:6 MA73YIM (after MERCHA) sings TIPCHA `AFTER=MERCHA
MONOSYLLABIC` `^g g e` (M'AH 207, Y IY M 174, mark 251). Gen 1:20 $E73REC sings TIPCHA `MONOSYLLABIC` `^a a e`, and
the same holds at 1:30, 2:18 and 2:20. Only Yerushalmi, Rosowsky, Casablanca and Eliot Vogel use the attribute, so no
other gated style can see it.

## The ratchet (`m5-gates-known-diffs.json`)

After batch 10 (current): Vaychi, Simchat Torah from 33:27 and Psalm 150 have no entries (byte-identical; the 33:27 offset
is gone). Eichah from Ch. 5: the offset 5784 vs 5786 (R-PREFIX-LAM). Simchat Torah full: deu 33:14 (R-G2-SHUREQ).
Psalm 146: one verse, 146:1 R-PSALM-EMPTY-SYL (a note with no phonemes, `[<0,147>'<326,147><0,147> ]`, golden mark 6,
after the PAZER YF83H.? and its e. rest; parse.ts reads an empty phoneme name). The other eight (R-TARCHA,
R-STRESS-PSALM-70/-82, R-MUNACH-DECHI, R-REST-PAZER-PSALM) are fixed: see "Psalm 146 and the m506 psalms" below. The
same rules took the m506 entries from 228 to 93 verses (41: 9 → 3, 72: 12 → 9, 106: 23 → 9, 148: 8 → 5, Book 4: 176 →
67); an entry whose first difference moved was re-classed by its new first differing mark. The m506 rules below (bead
tt-exc, second pass) took them from 93 to 17 (41: 3 → 1, 72: 9 → 3, 106: 9 → 3, 148: 5 → 1, Book 4: 67 → 9), each
remaining entry with its own reason and R-* hypothesis.

Before batch 10:

- Vaychi: nothing. The offset (ours 4350, golden 4351, was R-PREFIX-VAYCHI) is gone: P1 W8 adds the one mark, Gen 49:23
  WA75/Y:MF35R:RU73/HW. (`R AX` before the second resh).
- Simchat Torah: offset (ours 1184, golden 1186; was 1181 before W8, which adds 33:2 M"/RIB:BO74T, 33:15 HAR:R"Y,
  33:17 RIB:BO74WT), R-PREFIX-DEU33 (two marks left; candidates the ketiv/qere of 33:2 and 33:9). One verse, deu 33:28, mark 1280: YA71(AR:PW.]3 golden
  `AL AH<122>` and ours `AL AH<326>` (R-ALLOC-PT-SHORT: the post-tonic patach under the ayin, from a chataf, is sung as
  short as a vocal shewa; compare Esther 6:13, R-ALLOC-PT-SHEWA).

## Psalm 150 ("Sephardic - Syrian", TAAMEI_EMET; `m5-3-psalm150-default.txt`, 148 marks, 7 verse segments)

Gated as a full call (PSA150:1-150:6, the Tehillim option, `melodyOptsFor(…, 'Tehillim')`) in the same by-verse
ratchet. 13 / 148 by index before, 141 / 148 after. Rules (each kept only with every other gate green):

- **P1 W8 (`syllabify.ts`)**: the shewa under the first of two identical letters is vocal, even right after the
  stressed vowel. HA71L:LW. golden `H 'AH | L AX | L U` (marks 0–2), HA75L:LW.-)"71L `L AX<82>` (mark 7). Cross-check
  in the Torah: it explains the whole Vaychi prefix offset (+1: 49:23 WA75/Y:MF35R:RU73/HW.) and three of the five
  Simchat Torah prefix marks (33:2, 33:15, 33:17); Gen 5:29 )"95R:RF73H. (in speak-golden) was already vocal by W7.
- **P2 IS (`context.ts`)**: `IS` / `is` on a Tehillim CONTEXT is a label ("REVIA MUGRASH", "Yored"), not a condition.
  150:1 11HA95L:L81W./HW. sings REVIA AFTER=MUGRASH IS="REVIA MUGRASH" `^f e4 d8` (marks 16–19). UNVERIFIED for the
  lowercase prose labels.
- **P3 MUGRASH (`units.ts`, `events.ts`, `stress.ts S4c`)**: mugrash (11) owns no syllable; the revia after it on the
  word owns from where the mugrash would have started, A6 assimilation looks past it, and it sets no stress (the
  `'` is on LU only): `H AH<326> | L AX<122> | L 'U<652> | H U<326>`.
- **P4 BEFORE=PESIK (`context.ts`, Tehillim only)**: holds for the unit a paseq follows. 150:1 YF63H.05 KADMA
  BEFORE=PESIK `^d d3 e4` (marks 3–4). Not in Torah: Yerushalmi Gen 1:21 HA95/XAY.F74H05 (PAZER group) sings MUNACH
  DEFAULT though the style has MUNACH BEFORE=PESIK (mark 1141 goes red when P4 is applied there).
- **P5 Tehillim rests (`rests.ts REST_AFTER_TEHILLIM`)**: verse end h (1304, every verse), DECHI s (163: 150:3, 4, 6),
  REVIA after a MUGRASH s (163: 150:1–5), plain REVIA e. (489: 150:6 YF81H.); ETNACHTA 652 and paseq 326 as in Torah.
  Red check (h): with the Torah rests every verse goes red.
- **P6 AFTER=DISJUNCTIVE (`context.ts`)**: holds after any disjunctive in the same verse. 150:6 HA75L:LW.-YF75H.00
  after the REVIA YF81H. sings SILLUQ AFTER=DISJUNCTIVE (marks 138–141).

## Psalm 146 and the m506 psalms: the Tehillim accents (bead tt-exc)

Rules from `m461-psalm146-default.txt`, each cross-checked on the m506 captures (Psalms 41, 72, 106, 148, Book 4).
Verses exact (verse-aligned): Psalm 146 1/10 → 9/10, Psalm 41 5 → 11 of 14, 72 8 → 11 of 20, 106 25 → 39 of 48,
148 6 → 9 of 14, Book 4 147 → 256 of 323. No verse that was exact before went wrong. Every rule is Tehillim-only or
cannot fire outside Psalms (the other byte gates are unchanged).

- **R-STRESS-PSALM-70/-82 (`stress.ts` S4d)**: a mehuppakh (70) or tzinnorit (82) before a later accent on the same
  word that is neither pre- nor postpositive (nor a companion, a meteg or 75) is secondary: no `'`, and a meteg for the
  qamats. 146:3 $E70/)"73YN and 146:5 $E70/)"74L `SH EH` (golden marks 62, 104); 146:6 $F82MA70YIM `SH AH | M 'AH`;
  146:8 P.O82Q"70XA `P O | K 'EY`; 146:9 $O82M"70R `SH O | M 'EY R`. In the data, 70 before another accent outside
  Psalms is only before a pashta (Jud 11:35, Song 1:12), and 82 outside Psalms only before 02: both excluded.
- **R-TARCHA (`units.ts`)**: in Tehillim 73 is tarcha (the style's DISP), a conjunctive: no rest, and it heads no
  group. Before MERCHA + SILLUQ (146:3 $E70/)"73YN L/O71W) it is then in SILLUQ's group and sings TROPE_GROUP=SOF_PASUK
  `^d4 d4` (`JH 'EY N<652>`), no rest. Before MUNACH + SILLUQ (146:2 ):AZAM.:RF73H L"75/)LOHA74Y, 146:6, 146:9; and
  m506 41:7, 91:4; 517 such tarchas in Psalms) the MUNACH closes the tarcha's group with an s rest (163) after it:
  golden 146:2 marks 32–39 `A1 AH AX<82> 'AH` all 326 (DEFAULT `^d8 d8`), no rest, `L EY | L O | H 'AH Y`, `[JH<163,>-]`.
  The MUNACH stays a conjunctive for the SILLUQ after it (AFTER=MUNACH AFTER_AFTER=TIPCHA `^g f4 e12 d4`, not
  AFTER=DISJUNCTIVE) and keeps its own context (AFTER=TIPCHA BEFORE=SILLUQ).
- **R-MUNACH-DECHI (`units.ts` outer heads)**: in Tehillim a DECHI clause is not inside ETNACHTA's group, so a MUNACH
  before DECHI sings BEFORE=DECHI `^d ^e f` and not TROPE_GROUP=ETNACHTA. 146:4 T."C"74) 13RW.X/O25W `T EY<326,165>`
  (the last upbeat e on the one pre-tonic syllable), 146:7 NOT"74N 13LEXEM `N O<326,165>`. The largest single gain in
  the m506 captures (66 distinct verses).
- **R-REST-PAZER-PSALM (`rests.ts`, `events.ts`)**: a PAZER that is its verse's first unit rests e. (489): 146:1
  HA75L:LW.-YF83H., 98:1 MIZ:MO83WR, 99:5 and 99:9 RO75WM:M83W. (golden mark 5 of 146:1; m506-book4). A PAZER later in
  the verse keeps s (163): 90:4 $FNI83YM, 104:35 MIN-HF/)F83REC, 148:14 L:/(AM./O83W (each went red with e.).
- **R-PSALM-EMPTY-SYL** (settled by reference b65 7, docs/OBSERVED.md "reference batch 65"): the note with no phonemes after the
  first word of 146:1 (golden mark 6) and of 72:1 (m506-ps72 mark 5), and of 98:1, 103:1, 144:1, 28:1, 34:1 when each is
  its call's first verse (b65 7); none in 150:1 (a two-word first stich) nor mid-call (98:1 / 103:1 in m506-book4, 146:1
  in ps-book5). Ours: units.ts joinEmptyStich, in the call's first verse a bare `=` after a one-word first stich joins the
  next word as its stressed empty first syllable. Open: its length before a TZINNORIT (144:1, 28:1, tt-wseg).

Ratchet (`m5-gates-known-diffs.json`, Psalm entry):

- 150:1 mark 1, HA71L:LW. post-tonic vocal shewa: golden `L AX<61>`, ours `<326>` (R-PT-SHEWA-PSALM: a post-tonic
  vocal shewa is sung short; 61 ms is no letter of the D table at 46 bpm).
- 150:6 mark 142: only the `  [JH]` trailer, because of the coda (R-PSALM-CODA).
- The coda, golden marks 143–147: the closing HA-L'-LU-YAH is chanted again as a 7th verse (pitches 165 165 174 147
  Hz against 147 147 147 165 in 150:6). readings.jsonl has an empty psa 150:7 row; we emit nothing rather than
  hard-code text (R-PSALM-CODA: needs a second Tehillim capture, e.g. the end of Psalm 146 or 148, to tell "every
  psalm" from "the book's end" and "last clause" from "last word").

## The m506 psalms, second pass (bead tt-exc, tt-0gw)

Grouped by the first differing construct, biggest first; each rule kept only with every other byte gate unchanged
(speak-*, melody-*, syllables-golden, no-notes, staff) and no verse that was exact going wrong. Verses exact
(verse-aligned): Psalm 41 11 → 13 of 14, 72 11 → 17 of 20, 106 39 → 45 of 48, 148 9 → 13 of 14, Book 4 256 → 314 of
323; Psalm 146 stays 9/10, Psalm 150 6/6 (plus the coda). Tehillim diagnostics (`m5-type-diagnostics.json`) 1,778 → 2.

- **R-REVIA-KATON (`rests.ts`, `events.ts`)**: a REVIA before an OLEH (the style's REVIA BEFORE=OLEH IS="REVIA KATON")
  rests s (163), not e. (golden m506-book4 90:17 ):ELOH"81Y/NW. (F60L"71Y/NW. `[JH<163,>-]`; 92:12, 97:10, 101:1,
  103:20, 104:1, 106:23, 106:43; ps72 72:19). 14 first differences.
- **R-ILLUY, R-SHALSHELET-PSALM (`units.ts` TEHILLIM_CONJUNCTIVE)**: 64 and 65 without a paseq are conjunctives: no
  rest, no group (93:5 NE)EM:N64W., 94:22, 96:13, 97:8, 101:2, 101:5, 102:3, 102:20, 104:8, 104:15, 104:24, 105:3,
  106:7, 148:4, 148:13; 72:3 HFRI65YM). 17.
- **R-ZARKA-PSALM (`rests.ts` ZARKA '')**: 02 (tsinnor) takes no rest but stays a disjunctive for A6 (90:1
  T.:PIL.FH02 `L AX<122>` on the next word, uncompressed; 72:15, 72:16, 72:17, 93:1, 98:9, 99:4, 99:8, 100:3, 101:6,
  101:7, 102:27, 104:25, 104:29). 14.
- **R-OLEH-YORED (`units.ts`, `stress.ts` S4f)**: OLEH is a conjunctive; the MERCHA after it (the yored, MERCHA
  AFTER=OLEH is="Yored"), on the same word or the next, heads the group and rests q (652). On one word the oleh is
  secondary: 90:1 )I75Y$-HF/):ELO60HI71YM `L O<326,174> | H 'IY<652,147> M`, `[JH<652,>-]`; on two, 97:10 &IN:)60W.
  RF71( (no rest after the oleh, `R 'AH<652>`, q) and 102:3 CA60R L/I71Y.
- **R-DECHI-75 (`stress.ts` S2c, `allocate.ts` A4s)**: a dechi (13) with no companion after a maqaf'd word with a 75
  has its stress on the 75's syllable (92:7 )I75Y$-13B.A(AR `JH 'IY<652,174> SH | B AH<163> | AL AH<489> R`, 94:15,
  104:2, 104:5, 104:20, 104:25, 105:2, 105:27; 23 such words, all in Psalms); a stressed vocal shewa there (104:9
  G.:75BW.L-13&AM:T.F) takes the shewa factor × 3: `GG 'AX<245>`. Q4: the qamats under the dechi stays gadol (105:27
  13B/FM `V AH M`).
- **R-STRESS-PSALM-71/73 (`stress.ts` S4g)**: a mercha (71) before any later accent of its word, the silluq included, is
  secondary (92:3 WE/):EM71W.NF]-T/:KF81 `M U`, 98:3, 104:3, 106:29, 106:38, 106:39); so is a tarcha (73) before a
  munach (74) (72:4 WI73/YDAK."74), 93:2, 94:6, 104:23, 105:9). Not scoped: outside Psalms these occur only in Neh
  7:1, 8:7 and Song 8:6, none captured. S4e's old note ("Psalms' 71 keeps its stress") was wrong.
- **R-TARCHA on one word (`units.ts`)**: a tarcha and munach on ONE word before the SILLUQ: the munach still closes
  the tarcha's group (DEFAULT `^d8 d8`, 93:2 M"73/(OWLF74M `M EY<326>`) but takes no rest.
- **R-GROUP-PSALM (`units.ts` outer heads)**: in Tehillim no head has an outer head; TROPE_GROUP is the unit's own
  group head only. 92:12 B.A/Q.FMI73YM (tarcha in a REVIA clause) `B AH<326>` DEFAULT, not SOF_PASUK; 102:24;
  90:10 B/FHE71M MERCHA DEFAULT `H 'EH<326,165>`, not TROPE_GROUP=REVIA; 106:38; 93:1 and 99:8.
- **R-SHEWA-PSALM-CONJ (`syllabify.ts` W6c, SylCtx.psalm)**: in Psalms W6 (silent after the stressed vowel) does not
  apply when a conjunctive 64, 74 or 71 put the stress there; W7 decides: 97:7 K.FL-(O64B:D"Y `'O | V AX<61>`, 98:7
  W:/YO74$:B"Y, 148:3 K.O71WK:B"Y. Psalms only: unscoped it moves the jd2 gate (Lam 5:22). Without 64/74/71, W6 holds
  (disabling it entirely broke 10 exact verses).
- **R-QAMATS-DAGESH (`syllabify.ts` Q3, Psalms)**: an unstressed qamats (no meteg) before a doubled (dagesh) letter
  of its sub-word is qatan: 41:5 and 41:11 XFN./"92NIY `CH O`, 72:20 K.FL.71W. `K O`.
- **R-MUNACH-DECHI-WORD (`units.ts`, `stress.ts` S4h)**: a munach before the dechi of its own word (13 … 74 … 25) is
  secondary and in the group of the head after the dechi: TROPE_GROUP=ETNACHTA `^d8 f8`, not BEFORE=DECHI; the DECHI
  still sings AFTER=MUNACH. 94:7 13WA/Y.O74)M:R25W. `V AH<147> | YY O<174> | M AX<122,174> | R 'U<652,174>`, 98:6,
  106:28.
- **R-MERCHA-MUGRASH (`context.ts`, `events.ts`)**: a mercha before the revia of its own word is the revia's mugrash:
  REVIA AFTER=MUGRASH and rest s. 92:3 WE/):EM71W.NF]-T/:KF81 `CZ 'AH<652,165> | 'AH<326,147>`, `[JH<163,>-]`.
- **R-KETIV-GAP (`events.ts`, Tehillim)**: an unread ketiv between a unit and the one before it hides that one's
  disjunctive: the qere's SILLUQ after a REVIA sings DEFAULT. 148:2 K.FL-*C:BF)/OW **C:BF)F75Y/W `K O<165> | TS
  AX<165> | V AH<174> | AL 'AH<147>`, 105:28.
- **tt-0gw diagnostics**: the MUGRASH marker (P3, owns no syllable) no longer reports "no TROPE MUGRASH" (1,661); the
  ILLUY/OLEH/SHALSHELET rest-length diagnostics (116) are gone with the rules above. Left: psa 129:2 w4 (a mugrash with
  no revia after it on its word: no TROPE, and syllable 0 with no note).
- Tried and dropped: an article HA75/ + shewa vocal (W7b: fixes 94:10, 104:10, breaks 103:4, 94:20); no A6 after a
  mercha on the same word (fixes 106:39, breaks 92:3, 98:3, 104:3, 106:29).

Red check: with R-REVIA-KATON taken out (REST_AFTER_TEHILLIM without REVIA_KATON) the m506 ratchet goes red on the
fresh verses (90:17, 92:12, 97:10 …): the ps72, ps106 and book4 "known list" tests fail (4 of 76); restored, 76/76
pass. With the MUGRASH-marker diagnostic switched back on, melody-types fails with 1,660 NEW Tehillim diagnostics;
restored, it passes.

Left in the ratchet (17 m506 entries, each with its R-* hypothesis): R-AMEN-PASEQ (41:14, 72:19: )F82M"71N05
W:/)FM"75N00, no paseq rest, MERCHA and SILLUQ DEFAULT; elsewhere MERCHA + paseq rests e), R-PSALM-EMPTY-SYL (72:1,
146:1; requested), R-REST-REVIA-ZARKA (106:47, one case), R-REST-PESIK-PSALM (106:48, KADMA + paseq s once against 39
e), R-A6-WORD (106:39), R-A6-MUGRASH (148:11), R-SHEWA-ARTICLE (94:10, 104:10), R-SHEWA-SUFFIX (91:12),
R-SHEWA-PSALM-71 (72:17), R-MUNACH-MUNACH (104:7), R-KETIV-STRESS (92:16), R-ALEPH-AL (104:19). Each is one or two
cases that no capture decides; capture requests for R-AMEN-PASEQ, R-SHEWA-ARTICLE and R-REST-REVIA-ZARKA (Psalms 5, 144, 1) are in
tt-handoff/requests/js-verification-batch-2.md.

## Batch psalms: Books 1 and 3, Psalm 119 (reference, `tt-handoff/speak/psalms/`, owner request)

Three whole-call captures, "Sephardic - Syrian" (the only Tehillim style), baseline prefs, toolbar Play, the app path
(Readings > Tehillim; `ps-book1.txt` "Tehillim by Book > Tehillim Book 1" PSA1:1-40:18, 18,681 marks; `ps-book3.txt`
Book 3 PSA73:1-89:53, 10,010; `ps-psalm119.txt` "Tehillim by Chapter > Chapter 119", 3,976). Gated like m506-book4
(cases `book1`, `book3`, `ps119`; ratcheted by verse; SHA256 pinned). Verses exact as first wired: Book 1 584/623,
Book 3 357/368, 119 174/176. Rules from them, each kept only with every other gate unchanged and no exact verse going
wrong (Tehillim only):

- **R-PESIK-WORD (`units.ts`, `context.ts`)**: a paseq word with two accents. An azla legarmeh after a conjunctive on its
  word (70/71 + 63 + 05) rests s (163), not e: golden ps-book1 2:2 YI71T:]+YAC.:B63W.05 mark 265 `[JH<163,>-]`, 5:11
  HA71):A$IYM/"63M05, 9:17 NO70WDA63(05, 18:16 WA/Y."70RF)63W.05, 31:12 W:/LI71/$:AK"NA63Y05; ps-book3 87:5
  W.71/L:A/CIY.O63WN05; m506 106:48 MIN-HF70/(OWLF63M05 (was R-REST-PESIK-PSALM). Every captured 70/71 + 63 + 05 word
  (7) rests s; every single-accent 63 + 05 rests e. The word heads its own group, so the MERCHA before the KADMA sings
  DEFAULT `^d8 e8` and not TROPE_GROUP=REVIA (2:2 `Y IY<326,165>`, 5:11, 87:5). A tzinnorit + mercha with a paseq (82 +
  71 + 05) is a conjunctive: no rest, the MERCHA sings DEFAULT (`M 'EY<326,165>`: the paseq, not the SILLUQ, is next),
  and the SILLUQ after it DEFAULT `^e8 ^f8 d4` with A6 (`V AX<82,165>`): golden 41:14, 72:19, 89:53 )F82M"71N05
  W:/)FM"75N00 (was R-AMEN-PASEQ), 5:7 Y:TF82("71B05 Y:HWF75H00, 10:3 NI82)"71C05, 40:16 HE82)F71X05 HE)F75X00: all
  six captured. 64 + 63 + 05 (4 words in Psalms) is not captured: UNVERIFIED. Book 1 584 → 590, Book 3 357 → 359,
  Psalm 41 13 → 14/14 (byte-identical), 72 17 → 18, 106 45 → 46, Book 4 314 → 315.
- **R-GALGAL-OLEH (`stress.ts` S4i)**: after a galgal (93) on its sub-word the oleh (60) is secondary, and the galgal
  keeps the stress: golden ps-book1 4:7 MI75Y-YAR:)/"93NW.60 `R 'EY<326,147> … | N U<326,174>` (the oleh's note with no
  `'`), 8:3 YIS.A93D:T.F60, 14:4 K.FL-P.O93(:AL"60Y, 18:44 M"/RI93YB"60Y, 28:3, 37:7 W:/HIT:XO93WL"6075L: every captured
  93 + 60 word. A galgal before any later accent of its sub-word other than the oleh is secondary: 32:5
  )OWDI93Y(/:AKF83 `D IY` (the pazer's syllable stressed), 5:11 MI75/M.O(:ACO93WT"60Y/HE71M `T S O` (the yored's). 93
  before a later accent occurs in Psalms only. Book 1 590 → 596.
- **R-REVIA-KATON widened (`events.ts oleHNext`)**: a REVIA rests s (163) also when the words between it and the next
  word with an OLEH each carry only a MERCHA or a ZARKA: golden ps-book1 15:5 (AL-NFQI81Y LO71) LF60QF71X, 35:10
  Y:HWF81H MI71Y KF60MO71W/KF, ps-book3 74:9 )O75WTOT"81Y/NW. LO71) RF60)I71YNW. (MERCHA between); 5:11 ):E35LOHI81YM
  YIP.:LW.02 MI75/M.O(:ACO93WT"60Y/HE71M, m506 106:47 (ZARKA between; was R-REST-REVIA-ZARKA). Tried first with any
  conjunctive between: 14 verses went red, each with a galgal (93) word between (1:3 K.:/("C02 $FT93W.L
  (A75L-P.AL:G"60Y, 14:2, 28:1, 30:8, 96:13, 98:9, 100:3 …), which keep e. (489). Book 1 596 → 599, Book 3 359 → 360,
  Book 4 315 → 316, Psalm 106 46 → 47.
- **R-SHEWA-PSALM-QAMATS (`syllabify.ts` W6d) and W6c widened**: in Psalms a qamats stressed by a munach (74) or galgal
  (93) is gadol, so the shewa after it is vocal (sung short: `AX<61>` on an e note, `<82>` on a q): golden ps-book1 18:45
  YI$.F74M:(W. `SH 'AH | M AX<61,174> | U`, 14:4 )F74K:LW., 26:10 MF74L:)FH `L AX<82,165>`, 31:5 +F74M:NW.; ps-book3
  83:3 NF74&:)W., 84:4 MF93C:)FH. W6c (W6 off, W7 decides) now also after 70 and 93: 77:18 ZO70R:MW. `R AX<61>`. Not
  for the yored (71 after an oleh): 28:7 W:75/NE60(:EZF71R:T.IY and 77:3 D.F60RF71$:T.IY stay silent (they went red
  with 71 in). Counter-case left: 40:13 YFKO74L:T.IY, silent in the golden though W7 says vocal after the holam
  (R-SHEWA-PSALM-74-HOLAM; 98:7 W:/YO74$:B"Y, the same shape, is vocal). Book 1 599 → 603, Book 3 360 → 363.
- **R-MUNACH-MUNACH, R-TARCHA-SILLUQ (`stress.ts` S4j, S4k)**: a munach (74) before a later munach or etnachta (92) of
  its word is secondary (golden ps-book1 18:16 MI/G.A(:ARF74T/:KF74 and m506-book4 104:7 `R AH | T AX<122>`, the tav's
  shewa then vocal; ps-book1 22:27 D.O74R:$F92Y/W `DD O<326>`), and in Psalms a tarcha (73) before its word's silluq
  (38:19 M"73/XA+.F)T/I75Y00 `M EY<652>`, ps-book3 81:13 B.:75/MOW(:ACO73WT"Y/HE75M00). Each is every captured case;
  74 before 74/92 occurs in Psalms only, 73 before a silluq also in Lev 21:4, Num 15:21, Hos 11:6 (then not captured;
  the rule was scoped to Psalms until reference b74 captured Lev 21:4: R-TIPCHA-SILLUQ, every book). Book 1 603 → 606, Book 3 363 → 364, Book 4 316 → 317.
- **R-PESIK-NEXT (`events.ts`)**: in Tehillim a paseq word's next unit is the paseq (BEFORE=X looks at PESIK, and
  BEFORE=PESIK holds as before): a MUNACH + paseq before an ETNACHTA sings TROPE_GROUP=ETNACHTA `^d8 f8`, not
  BEFORE=ETNACHTA `^f8 f8` (golden ps-book1 35:21 HE)F74X05 HE)F92X `H EH<326,147>`, ps-book3 74:18 X"R"74P05
  Y:HWF92H `CH EY<326,147>`). The same reading as R-PESIK-WORD's 82 + 71 + 05. No exact verse moved. Book 1 606 →
  607, Book 3 364 → 365.

After these rules (verses exact, intake → now): Book 1 584 → 607 / 623, Book 3 357 → 365 / 368, Psalm 119 174 / 176
(unchanged), Book 4 314 → 317 / 323, Psalm 41 13 → 14 / 14, 72 17 → 18 / 20, 106 45 → 47 / 48; 146 9 / 10, 148 13 /
14, 150 6 / 6 (plus the coda). All captured Psalm verses (distinct, 1,554): 1,487 → 1,523. The ratchet: 71 → 33
entries (31 distinct Psalm verses, plus deu 33:14 and 106:39 counted in both ps106 and Book 4), each with a reason and
an R-* hypothesis. Every family left has one or two cases: R-A6-LO-MAQAF (18:39, 36:13), R-BRACKET3-REVIA (22:26,
31:19: 71 + 81 with `]3`, sung on the galgal's notes), R-DIVINE-PREFIX-BET (26:1, 32:11), R-KADMA-PESIK-LETTER (32:8,
36:7: `6305` on one letter, no rest), R-KETIV-STRESS (77:1, 92:16), R-KETIV-GAP (30:4, against 148:2 and 105:28),
R-KETIV-UPBEAT (21:2), R-G2-SHUREQ (73:18 and Torah deu 33:14), R-G2-MAQAF (119:125), R-ALEPH-AL (104:19),
R-SHEWA-ARTICLE (94:10, 104:10), R-SHEWA-PSALM-74-HOLAM (40:13), R-SHEWA-HINT (39:5), R-SHEWA-SUFFIX (91:12),
R-SHEWA-PSALM-71 (72:17), R-MUGRASH-METEG (78:19), R-MUGRASH-MAQAF (35:14), R-MERCHA-MUGRASH-11 (119:61),
R-GROUP-PSALM (31:22), R-QAMATS-MAQAF (16:5), R-DATA-YIRU (34:10), R-A6-WORD (106:39), R-A6-MUGRASH (148:11),
R-PSALM-EMPTY-SYL (72:1, 146:1).

## 2026-12-05 — Eichah Ch. 1 gated; W6e, R-K1-NEXT; R-PREFIX-LAM down to one mark (bead tt-pi3)

Gate 20: `m5-6-eichah-ch1-default.txt` (batch 9, reference msg 50451: Megillat Eichah, only the Ch. 1 tab ticked, toolbar
Play, "Ashkenazic - Spiro", marks 0–1598; sha256 pinned) is a ratcheted case in `speak-m5-gates.test.ts`
(`eichahCh1`, the app path: `eichahFolded.slice(0, 1)` → playParts, no repeat). Intake: 1,598 marks for 1,599, two
verses differ (red: the gate failed with `lam 1:12`, `lam 1:18` as NEW until listed). Now **byte-identical** (1,599 / 1,599,
ratchet entry empty).

- **W6e (R-SHEWA-EICHAH-MUNACH, `syllabify.ts`)**: in Eichah W6 does not apply after a vowel stressed by a munach (74);
  W7 decides. Golden Lam 1:12 K.FL-(O74B:R"Y `K O L | 'O | V AX<61> | R EY` (marks 811–813; ours was `'O V | R EY`,
  one mark short). The data writes the same word with a vocal hint at 2:15 (K.FL-(O74B:]+R"Y). The other munach-stressed
  vowels before a shewa in Eichah (2:20 (OWLA74L:T.F, 4:3 XF74L:CW.) are short, so W7 keeps them silent: only 1:12
  changes. The rest of W6c's set (64 71 70 93) changes nothing captured in Eichah and is left out (UNVERIFIED). The
  Psalm rule's note "the same in Eichah moves the jd2 gate" does not hold for this narrow form: jd2 and Ch. 5 stay equal.
- **R-K1-NEXT (`events.ts`)**: a unit whose next unit is on a qere word that took its ketiv's read prefix (K1) has no
  next: BEFORE=X matches nothing. Golden Lam 1:18 $IM:(W.-NF74) KFL-*(AM.IYM **HF75/(AM.I81YM: the MUNACH sings DEFAULT
  `^f8 a-8 g8` (`SH IY<220> | U<220> | N 'AH<261>-'AH<247>`, marks 1287–1290), not BEFORE=REVIA (`^g8 C8 b-4`, ours
  247/329/293). Widened to every unread-ketiv gap it is wrong: Esther 1:16 WA/Y.O74)MER *MW.M:KFN **M:MW.KF81N (no read
  prefix) sings BEFORE=REVIA in m5-2, and Shavuot Day 2, Lech L'cha and Psalm verses went red. With the K1 scope
  only the Eichah gates move (every speak gate, prayers-speak and the melody/syllable tests rerun). The corpus has 61
  K1 pairs; the captured ones (e.g. gen 33:4, deu 33:9, psa 77:1, 105:28, 148:2) are unchanged by it. One changing case.

R-PREFIX-LAM: Play from Ch. 5 now starts at our mark 5785 (golden 5786; was 5784): Lam 1:12 was one of the two marks.
The other is in Lam 2–4 (Ch. 1 is byte-identical), unlocated. The jd2 Eichah cases shift by 1 (`PI3 = 1`), the folded
repeat test by 5786 − 5785. Reference question: Eichah Ch. 2, 3 or 4 alone (or a full call from 1:1, all ticked).

## 2026-12-05 — b9: two Psalm partial plays gated; R-KADMA-PESIK-LETTER settled, R-BRACKET3-REVIA observed

Reference batch 9 (`tt-handoff/shots/b9/README.txt`, SHA256SUMS checked and pinned): Tehillim by Chapter, the first word of
the verse clicked, Play (with options) > Play to end of Verse, baseline prefs ("Sephardic - Syrian"). Copied to
`tests/fixtures/golden/b9-*.txt`, gated by `tests/corpus/speak-b9.test.ts` through the app path (playSpan mode 'verse'
→ readerChant), ratcheted by mark (KNOWN, with reason and R-* hypothesis; red: each string against a play from the
verse before).

- **R-KADMA-PESIK-LETTER, settled (`units.ts wordUnits`)**: `6305` with no separator (63 and 05 on one letter) is a
  MUNACH and no paseq. The data has exactly two such words, Ps 32:8 )A&:K.I75YL/:KF6305 and 36:7 CID:QF75T/:KF6305]3,
  and both goldens (ps-book1) sing `AH S | K IY | L AX | CZ 'AH<652,165>`, the Syrian MUNACH DEFAULT `^d8 e4`, with no
  rest; the b9 capture of 32:8 alone (marks 284–316) is the same, so it is the word's own reading, not context, and
  the original's status bar names the word "MUNACH". `63=05` and `63W05` stay KADMA + paseq (BEFORE=PESIK, rest e).
  b9 32:8 byte-identical; ps-book1 32:8 and 36:7 left the ratchet (Book 1 607 → 609 / 623 verses exact; ratchet
  33 → 31 entries). No other gate moved.
- **R-BRACKET3-REVIA, observed, not settled** (WRONG PREMISE, corrected by b11 below: the click had selected the second
  word; the original does not skip the clicked word): b9 22:26 (status "Trope: OLEH-VEYORED" on M"71/)IT./:KF81]3) starts
  at the **second** word, T:HIL.FTIY, mark 680: the clicked word is not sung at all. The 25 marks are ps-book1's
  9082–9106 byte for byte. So the original reads 71 + 81]3 as an oleh ve-yored (in the full call it sings the word on
  d d d e f g f with a rest s, ps-book1 9073–9081), and Play from that word starts after it. Ours starts at the word
  (mark 671): ratcheted (`mark 0`, ours 31 marks, golden 25). Neither the melody (no style context gives d d d e f g f
  with s from a 71 + oleh) nor the Play-from start is derivable from this; 22:26 and 31:19 stay in the ps-book1 ratchet.
  Not checked or changed: our reader's status line for either word (the original's: MUNACH, OLEH-VEYORED).

## 2026-12-05 — b11: Eichah Ch. 3 alone, three Psalm partial plays, Lam 3:39; R-BRACKET3-REVIA settled, b9 corrected

Reference batch 11 (`tt-handoff/shots/b11/README.txt`, SHA256SUMS checked and pinned). Copied to
`tests/fixtures/golden/b11-*.txt`, gated by `tests/corpus/speak-b11.test.ts` through the app path (playSpan →
readerChant with the ticked tabs, DEFAULT_PREFS), ratcheted by mark (KNOWN with reason and R-* hypothesis). Reds: Lam
with every tab ticked (numbering from Ch. 1), the Psalm plays from the second word, 22:25 from the first word; the gate
was run red before the fixes (22:26, 31:19 and the status bar failed).

| capture | marks | before | after |
|---|---|---|---|
| b11-lam-ch3-only-play (Ch. 3 only ticked, Play) | 0–1458 | 1,459 / 1,459 marks, first diff 1444 (3:66) | same: 65 / 66 verses equal, ratcheted (R-THEME-EOC) |
| b11-lam3-39-…-ch3-only-ticked (verse) | 820–841 | byte-identical | byte-identical |
| b11-psa22-26-…-from-first-word (verse) | 671–704 | first diff 672 (31 vs 34 marks) | byte-identical |
| b11-psa31-19-…-from-first-word (verse) | 595–627 | first diff 596 (30 vs 33 marks) | byte-identical |
| b11-psa22-25-…-from-last-word (verse) | 666–669 | byte-identical | byte-identical |

- **b9 corrected**: b9's 22:26 file is a Play from the SECOND word T.:75HIL.F60T/I71Y (the reference's status bar read
  OLEH-VEYORED, the second word's trope); its marks 680–704 are b11's. The original does NOT skip the clicked word.
  `speak-b9.test.ts` now plays 22:26 from word 1: byte-identical, KNOWN empty (red: from the first word, mark 671).
- **R-BRACKET3-REVIA, settled (`context.ts`, AFTER=MUGRASH)**: a 71 before the revia on the same word is NOT its mugrash
  when the revia's next unit is an OLEH: the 71 is a MERCHA and the revia a revia katan (status bar: "MERCHA with REVIA
  KATAN"), REVIA BEFORE=OLEH `^d d9 e9 f9 g4 f8`, rest s. Golden b11-psa22-26 M"71/)IT./:KF81]3 `M EY<147> | IY<147> |
  T AX<147> | CZ 'AH<147>-<165>-<174>-<196,652>-<174>`, rest JH<163> (marks 671–679); b11-psa31-19 T."71)FLA81M:NFH]3
  the same (595–602). `]3` plays no part. ps-book1 22:26 and 31:19 left the ratchet (31 → 29 entries; Book 1 609 →
  611 / 623). No other gate moved. **All captured Psalm verses: 1,525 → 1,527 / 1,554** (27 distinct verses left).
- **Eichah Ch. 3 alone (B4 verified)**: with only Ch. 3 ticked the call starts at Ch. 3 with mark 0 (ours already:
  customPlayParts). Spiro's Theme A/B/C passages: 3:1–3:65 byte-identical (1,431 marks), so B4 holds for Ch. 3.
  Mark count equal (1,459): **R-PREFIX-LAM's last mark is in Ch. 2 or Ch. 4, not Ch. 3** (reference question: Ch. 2 or Ch. 4 alone).
- **R-THEME-EOC, observed, not settled (ratcheted)**: Lam 3:66 (Theme C, the chapter's and the call's last verse)
  T.IR:D.O70P B.:/)AP03 W:/TA$:MIYD/"80M MI/T.A73XAT $:M"71Y Y:HWF75H00: the original sings the TIPCHA on its DEFAULT
  `^a- a- g f6` (261 261 247 220) and the MERCHA on its DEFAULT `^c a-4` (`SH AX<122,165> | M 'EY<652,261>`), the
  SILLUQ on Theme C (equal). Ours: TIPCHA THEME C SOF_PASUK AFTER=ZAKEF_KATON `^a a g# f`, MERCHA THEME C SOF_PASUK
  BEFORE=SILLUQ AFTER=TIPCHA `^g# g#`. 3:36 (same accents 70 03 80 73 71 75, Theme C, mid-chapter) is equal, and Lam 1:22
  (END_OF_CHAPTER contexts, no theme) is equal in m5-6-eichah-ch1. So neither the theme, nor END_OF_CHAPTER, nor even
  MERCHA BEFORE=SILLUQ (`^c f`) held for those two units. One case; no rule derived.
- **R-K1-NEXT**: Lam 3:39 (a K1 pair, (AL-*XE+:)OW **X:A+F)F75/YW, Theme C) is byte-identical (820–841). Neutral for the
  rule: the TIPCHA before the qere has no Theme C context with BEFORE (it sings THEME C SOF_PASUK AFTER=ZAKEF_KATON).
- **B4-TIP (`passages.ts melodyTips`, `StatusBar.tsx`)**: a word in a theme passage reads "(LAM 3:39)  Trope: [Use Theme C
  melody for this word.]  PASHTA" (shot lam3-39-status.png): the note is made from the ATTRIB value; the read prefix
  (AL- (no trope) reads "Trope: [Use Theme C melody for this word.]" with no name (README 3). Ours showed "Trope: PASHTA"
  and "Trope: " (red in speak-b11). Scoped to `Theme X` values; UNVERIFIED for EICHAH / INVITATIONAL / JOURNEYS1/2. The
  tip also turns on "Underline words with special melodies" for Ch. 3 (the shot lam3-39-selected.png appears to show the verses
  underlined; UNVERIFIED, reference question).

## 2026-12-05, R-SHEWA-ARTICLE settled as W9 (tt-hy8 leftover)

The b5 H18P blessing capture adds a third vocal case, HAM:DAB."R, to 94:10 HA75/M:LAM."73D and 104:10 HA75/M:$AL."74XA.
W9 (syllabify.ts shewa): the mem's shewa after the article's patach is vocal before a syllable closed by a doubled
letter with tsere. Both Psalm verses leave the m506-book4 ratchet (now byte-equal); the silent cases (103:4, 94:20,
18:33, 88:12, Est 1:10, Gen 35:17 HA/M:YAL.E33DET) stay silent. UNVERIFIED: tsere as the condition. Details and the
other two rules of that commit (B-S2, B-S3) in docs/OBSERVED.md "tt-hy8 leftover".

## 2026-12-05 — b12: Eichah Ch. 2 and Ch. 4 alone, Lam 3:66 with Ch. 4 ticked; R-PREFIX-LAM and R-THEME-EOC settled

Reference batch 12 (`tt-handoff/shots/b12/README.txt`, SHA256SUMS checked and pinned). Copied to `tests/fixtures/golden/b12-*.txt`,
gated by `tests/corpus/speak-b12.test.ts` through the app path (playSpan → readerChant with the ticked tabs,
DEFAULT_PREFS, "Ashkenazic - Spiro"), ratcheted by mark (KNOWN, now empty). Reds: 3:66 with only Ch. 3 ticked (Ch. 4 not
sung), Ch. 2 with every tab ticked (numbered from Ch. 1), Ch. 4 from its second word. Run red before the fixes (all three
captures failed: 3:66 at 1444, Ch. 2 at 847, Ch. 4 at 106 one mark short).

| capture | marks | before | after |
|---|---|---|---|
| b12-1-lam3-66-…-ch3+4-ticked (Ch. 3+4, Play from 3:66 w1) | 1433–2573 | first diff 1444 (3:66), 1,140 / 1,141 marks | byte-identical |
| b12-2a-lam-ch2-only-play (Ch. 2 only, Play) | 0–1612 | first diff 847 (2:13), 1,613 / 1,613 | byte-identical |
| b12-2b-lam-ch4-only-play (Ch. 4 only, Play) | 0–1114 | first diff 106 (4:3), 1,114 / 1,115 | byte-identical |
| b11-lam-ch3-only-play (ratchet R-THEME-EOC) | 0–1458 | first diff 1444 | byte-identical (KNOWN emptied) |
| m5-6-eichah-from-ch5 (offset) | 5786– | ours 5785 | 5786: offset entry gone; jd2 `PI3` 1 → 0 |

- **R-PREFIX-LAM settled, W6f (`syllabify.ts`)**: the last missing mark was Lam 4:3 XF74L:CW.: golden `CH 'AH | L AX<61> | T S U`
  (marks 104–108): in Eichah a QAMATS stressed by a munach is gadol and the shewa after it vocal (Psalms' W6d for the munach).
  2:20 (OWLA74L:T.F (patach) stays silent (Ch. 2 equal). Play from Ch. 5 now starts at 5786 like the original.
- **S4l (R-MUNACH-MAPACH, `stress.ts`)**: Lam 4:9 $E74/H"70M `SH EH | EH` with no `'` (marks 422–423, and 1881 in capture 1): a
  munach before a mehuppakh of its word is secondary. The data's only 74 + 70 word.
- **S3k (R-KETIV-STRESS, `stress.ts`, `vowelSound.ts` HebChar.lent)**: a 75 on a read prefix lent to the qere (K1) is a stress:
  Lam 2:13 MF75H-*):A(IWD/"K: **):A(IYD/"62K: `M 'AH` (mark 847). Third case: ps-book4 92:16 W:75/LO)- `V 'AX` left the
  ratchet; ps-book3 77:1 (A75L- is now stressed but still 245 ms (golden 326): kept, re-reasoned R-KETIV-STRESS-LENGTH.
  (2026-12-10, tt-wm2x: the 245 was A6, not the stress: R-KETIV-GAP-A6 below; R-KETIV-STRESS-LENGTH is refuted by 92:16.)
- **R-THEME-EOC settled (`context.ts selectIn`)**: 3:66 sings the same with Ch. 4 ticked (not the call's end), so the chapter end
  decides. Rule: a unit in a MELODY ATTRIB passage that is in its chapter's closing phrase (END_OF_CHAPTER) matches only a
  context naming its ATTRIB and nothing else, else DEFAULT: TIPCHA and MERCHA DEFAULT (their theme contexts carry
  TROPE_GROUP/BEFORE/AFTER; their END_OF_CHAPTER and plain BEFORE=SILLUQ contexts do not apply), SILLUQ the bare THEME C.
  Gen 1:31's IN_CREATION_DAY passage (a B3 key, golden m16-c at a chapter end) is not affected. 3:66 is the data's only
  ATTRIB verse at a chapter end, so the rule is the simplest fit to one verse; its mechanism is UNVERIFIED.
- All speak-*, prayers-speak, melody-*, syllables-golden and the syllable/stress/context units pass.

## 2026-12-05 — b12: status-bar notes (the chosen style's entries) and "X with Y" names

- **Notes / underlines (`passages.ts` comment, no code change needed)**: the bracketed note and the underline come from the
  READING'S CHOSEN STYLE's MELODY entries only. Under the defaults the reference saw no note on Est 1:7 w4–6, 2:4 w11–14, 8:11
  w11–12 or Num 10:15–16, but Gen 1:5's and all of Eichah Ch. 3's: Esther's default "Binder: No detours " has no
  EICHAH/INVITATIONAL/TIP entry (8:11's TIP is Chabad's), Common Melody has no NUM10 entry (11 other Torah styles have).
  Ours already did this; `tests/unit/status-b12.test.ts` pins every word the reference read (TIPCHA/MUNACH/ETNACHTA,
  MERCHA/TIPCHA/MERCHA/SOF PASUK, KADMA/AZLA, Num 10:15 all six, LAM 2:1 KETANA, 4:1 PASHTA, 3:66 the Theme C note +
  MAPACH, every word of Ch. 3 noted); red: the TYPE's styles pooled puts notes on Est 8:11 and Num 10:15.
- **"X with Y" (`layout.ts verseTropes`/`accentNames`, `names.ts contextName`, `StatusBar.tsx statusTrope`)**: a word (one
  word or a maqaf group) with two accents names each, joined by " with ", each by the tradition with its context variant
  (tropenames3.xml CHR attributes ON_ONE_WORD_BEFORE_X / ON_ONE_WORD_AFTER_X / ON_ONE_WORD_AFTER_AFTER_X / BEFORE_X /
  BEFORE_BEFORE_X / AFTER_X, first that holds in document order; an empty value drops the accent). One accent written
  with two signs counts once (75+00, 14+62, 33+03, 82+02). Evidence: Num 10:15/10:16 w1 "KADMA with ZAKEF KATON";
  Ps 22:26, 31:19 w1 "MERCHA with REVIA KATAN" (REVIA BEFORE_OLEH); Ps 40:9 w4, 36:6 w4 "MERCHA with REVIA MUGRASH" (the 11
  unnamed: GERESH ON_ONE_WORD_BEFORE_REVIA=""; REVIA ON_ONE_WORD_AFTER_AFTER_MUGRASH, before BEFORE_SILLUQ in document
  order: 36:6's revia is before the silluq); b9's Ps 22:26 w2 "OLEH-VEYORED" (OLEH ON_ONE_WORD_BEFORE_MERCHA=" ", MERCHA
  ON_ONE_WORD_AFTER_OLEH) now matches too; all 22 words with 71 + 81 read "MERCHA with REVIA KATAN|MUGRASH". Ps 32:8
  )A&:K.I75YL/:KF6305 now reads "MUNACH" (b9) by R-KADMA-PESIK-LETTER in verseTropes (was AZLA LEGARMEH).
  Red: the old single name (ZAKEF KATON, REVIA GADOL). UNVERIFIED: every other pair (74 + 80 on one word, 659 in the
  data, "MUNACH with ZAKEF KATON"; 63 + 80 on one word, not a maqaf group; 63 + 61; 73 + 92; Psalms 82 + 70, 13 + 74,
  93 + 60), every context variant not named above (Emet REVIA "REVIA" before a silluq, "REVIA MUGRASH" on the 1,640
  11 + 81 words, MERCHA after an oleh on the word before; Jacobson METIGA/MAYELA; Kreinces MUNACH BEFORE_ZAKEF "ZAKEF";
  Spiro-Haftarah PASHTA/KADMA BEFORE_AZLA "KADMA").

Reference questions (b12 follow-ups):
1. Under Common Melody, the status bar of one-word (no maqaf) two-accent words: 74 + 80 (Gen 1:14's munach-zakef word, also
   2:7, 2:9): "MUNACH with ZAKEF KATON"? 63 + 80 (Gen 7:8, 12:7): "KADMA with ZAKEF KATON"? 63 + 61 (Gen 43:23, 48:4): "KADMA
   with AZLA"? And a double pashta 33 + 03 (Gen 1:2 w3, 1:7): just "PASHTA"?
2. Psalms: a plain 11 + 81 word (Ps 1:1 last-but-one לֵ֝צִ֗ים): "REVIA MUGRASH"? A lone 81 right before the silluq word: "REVIA"?
   Ps 31:19 w3 (the MERCHA after the OLEH word &IP:T"60Y): "OLEH-VEYORED"?
3. Esther under "Ashkenazic - Jacobson" (or Spiro): Est 1:7 w4 and 2:4 w11: a bracketed note? What text? Underlined?
4. Torah under "Ashkenazic - Weisberg": Num 10:15 w1 note "[Chanted with 'Journeys' melody.]"?
5. Ps 77:1 (A75L-*Y:DIYTW.N Play to end of Verse: the prefix's length (golden 326 ms in ps-book3) — anything else in a K1 pair
   with a meteg (Lev 21:5 LO75)-, Isa 28:15 K.I75Y-) to compare?

## 2026-12-05, W9 after the conjunction (reference batch 13 item 5)

The Es18B blessing capture (b13-5) sings W:HAM:$AL."M `V AX | H AH | M AX | SH AH | L EY M`: W9 holds when the article
follows the conjunction W: with no `/` between them, as the tutor files write it. The readings write W:/HA/M: (the H
already starts a sub-word), so no reading gate moves. The Es18B gate is on rests, line ends and syllables only: its
melody is not in our tropedef files (docs/OBSERVED.md, reference batch 13 item 5).

## 2026-12-05 — b24: four Play-to-end-of-Aliyah captures (A3, R1 SHALSHELET / MERCHA_CHEFULAH, FILL); FILL fixed

Reference batch 24 (`tt-handoff/shots/b24/README.txt`, SHA256SUMS checked and pinned). TT6 6.0.422, Diaspora, Annual, baseline
prefs; each Play (with options) > "Play to end of Aliyah" with the section's first word selected. Copied to
`tests/fixtures/golden/b24-*.txt`, gated by `tests/corpus/speak-b24.test.ts` through the app path (playSpan mode
'aliyah' → readerChant, every tab ticked, the reading type's default style), ratcheted by mark (KNOWN empty). Reds: Yom
Kippur Rishon in Common Melody, Vayeishev Shishi from its second word, Chayei Sarah Chamishi with Play (runs on).

| capture | marks | before | after |
|---|---|---|---|
| b24-1 Yom Kippur "Shacharit-Holiday Melody" Rishon LEV16:1-6, Binder Hi Holiday (Mod) | 0–435 | byte-identical | byte-identical |
| b24-2 Vayeishev Shabbat Shishi GEN39:7-23, Common Melody | 4105–5079 | byte-identical | byte-identical |
| b24-3 B'ha'alotcha haftarah ZEC2:14-4:7, Common Melody | 0–1234 | byte-identical | byte-identical |
| b24-4 Chayei Sarah Shabbat Chamishi GEN24:53-67, Common Melody | 4177–4911 | first diff 4853 (24:67 FILL), 735 / 735 | byte-identical |

- **R-ALLOC FILL settled for one case (`events.ts`)**: Gen 24:67 HF/)O33H:EL/FH03, the syllable HE between DOUBLE_PASHTA
  (^g8 C6 on HA 'O) and PASHTA AFTER=DOUBLE_PASHTA (a8 on LAH): golden `H <0,233>E1<489,233>` (mark 4853), i.e. the
  NEXT syllable's pitch (a) for the PREVIOUS syllable's length (C6, e. 489). Ours copied the previous note whole (C 277).
  Red under both whole copies (previous: pitch 277; next: 326 ms). Not separated from "the next note compressed as an
  upbeat with k = 0" (Round(8 × 4/5) = 6, also e.): Common Melody's codes (6 before, 8 after) give the same. Styles
  whose codes around the fill differ would separate them (the reference question below).
- A3, R1 SHALSHELET (+ paseq) and R1 MERCHA_CHEFULAH: equal at once; see docs/M2-RESEARCH.md (2026-12-05 b24) for the
  flips and verdicts.
- Re-run green: speak-b24, rmel-verified, melody-golden, speak-golden, speak-haftarah, speak-b2, speak-b3.

Reference questions (b24 follow-ups):
- FILL (separates "previous length" from "next note as a k = 0 upbeat"): Chayei Sarah Shabbat, Chamishi, Play to end of
  Aliyah from 24:53's first word, in "Ashkenazic - Hungarian" (DOUBLE_PASHTA ^f8 C8, PASHTA AFTER=DOUBLE_PASHTA a8: ours
  sings HE a 326, the alternative a 489) or "Ashkenazic - Propis" (^f8 C6, then C4: ours C 489, the alternative C 978).
  ("Ashkenazic - British", C10 then a10, does not separate them.)
- FILL at a word's start (no previous note: ours sings the next note whole): "Sephardic - Moses Gaster (Spanish-Portuguese)",
  B'reisheet, the tab with Gen 6:5 (and 6:7, three filled syllables).

## 2026-12-05 — R-MUGRASH-METEG closed by W7 (bead tt-z46)

ps-book3 Ps 78:19 11$UL:XF81N is byte-identical now: a qibbuts is short before a shewa with or without a meteg (R-SYL W7,
`syllabify.ts isLong`), so the shewa is silent (`SH U L`, golden marks 3080–3114). Its ratchet entry goes (Book 3: 2 entries
left). The R-SYL audit that found it, and why R-MUGRASH-METEG itself cannot be told apart: docs/M2-RESEARCH.md
"2026-12-05 R-SYL verification".

## 2026-12-05 b18, b29 (speak gates); b19 1c retired

- **b18 5** (tests/corpus/speak-b18.test.ts, fixture b18-5-lev21_5-play-to-end-of-verse.txt, sha256 8ed911e0…): Emor,
  Common Melody, Lev 21:5 Play to end of Verse from the read prefix לֹא־. Byte for byte after the K2 fix: a prefix that
  is its verse's first word starts at its own lent syllable, not in the previous verse. The first run was red (ours from
  mark 152, the golden from 159).
- **b29 1, 2** (tests/corpus/speak-b29.test.ts, fixtures b29-*, sha256 9a2de81f… and fd48c3fe…): fresh launch, Jacobson, Est
  1:22 (marks 1401–1470) and Est 2:4 (1679–1728), Play to end of Verse from w1. Byte for byte with R-MELODY-KIND-READING
  (a reading verse sings its own MELODY-kind entry) and R-MELODY-KIND A9 (a passage word's rising last note moves).
  Before the A9 rule Est 2:4 was red at mark 1705. Each file has a red test: without the MELODY-kind entries it is not
  the golden.
- **b19 1c retired:** it was captured after the Es18A tutorial (reference b26 3), which is TAINTED state. The file is kept,
  and speak-b19.test.ts only checks its identity and that ours now differs. The 1c gate's capture was taken in the
  after-tutorial state. R-JACOBSON-EST1-OFFSET is closed (fresh launch: 1401, ours).
- Re-run green: speak-esther, speak-tutor, rmel-verified, repeat, speak-range-words, staff-pitch, melody-types,
  speak-hear, speak-b2, speak-b19, speak-b29, speak-b18.

## 2026-12-05 b25 1–2 (speak gate): the Song of Moses and the Journeys

tests/corpus/speak-b25.test.ts, fixtures b25-1-bshalach-rvii-from-exo14_30-common.txt (sha256 84877899…, 54,495 B) and
b25-2-mattot-masei-rvii-from-num33_1-jjacobson.txt (df0ce03f…, 60,839 B). Play (with options) > Play to end of Aliyah
from the selected word; each capture runs to the end of its aliyah, and the gate is on the whole capture.

- **b25 1, B'shalach R'vi'i from Exo 14:30, Common Melody, marks 2237–3625.** RATCHETED, not equal: first difference
  at mark 0 (ours numbers 14:30 w1 as 2230, the original as 2237; 1,396 marks against 1,389). The differing verses are
  pinned by verse segment: 14:31, 15:1, 15:2, 15:6, 15:11, 15:13, 15:16–19, 15:21 (the Song), and 15:22 (R-UPB-K-HINT, one
  word: `V AX<122>` against `<82>`). Every other verse is equal. The Song differs because Common Melody's
  SONG_OF_MOSES contexts carry named values (ChabadSongOfMoses…) and no data file says which word takes which (R-SONG-VALUES,
  open: docs/OBSERVED.md and docs/M2-RESEARCH.md 2026-12-05 b25; bead). The capture shows which words take which context,
  but that is evidence, not a source, and we do not fit a table to it (owner request). An observed per-word table was tried
  in a first commit and taken out: it made the Song byte for byte. The gate was shown red with 15:22 dropped from the
  pinned verses.
- **b25 2, Mattot+Masei R'vi'i from Num 33:1, "Ashkenazic - J.Jacobson", marks 5798–7337.** Byte for byte. Before: five
  words differed (33:15, 16, 17, 19, 20; first mark 619), each a MERCHA or MUNACH whose plain context comes before its
  ATTRIB=JOURNEYS context in the document. Fixed by R-ATTRIB-FIRST (context.ts selectIn). Shown red live: with the rule
  off, mark 619. Red tests: without the JOURNEYS entries (33:11 on differs); IN_JOURNEY in place of JOURNEYS; IN_JOURNEY on
  33:1–10 and 47–49. One test is inconclusive: IN_JOURNEY besides JOURNEYS on 33:11–46 changes nothing.
- Also: tests/unit/status-tip.test.ts gates R-MELODY-WORDS: Exo 15:1's notes on the lettered words 10–17 (the reference's
  underline), with a red test by token index, and the 15:2 w2 status bar the reference saw. In sound, R-MELODY-WORDS has no
  capture now (Common Melody sets no Song value); shown red live earlier with the table in (mark 205 with token indices).
- Re-run green (38 files, 1,523 tests): speak-*, melody-*, rmel/rsyl-verified, special-maftir-chant, context, status-*,
  speak-generate, prayers-speak. `scripts/data-coverage.ts --check`: 28 UNUSED proven (SONG_OF_MOSES row gone; shown red first).

## 2026-12-05: reference batch 25 item 3, the Eichah-melody haftarot (branch eichah-haft)

- **b25 3a–3d** (tests/corpus/speak-b25-eichah.test.ts, fixtures b25-3*, sha256 b0a137bb…, 7b101982…, 0e4c833e…,
  17ed3061…): D'varim and Tisha B'Av Shacharit haftarot, each option, Play to end of Aliyah from w1, default styles.
  All four byte for byte. KNOWN is empty.
- **3b, the D'varim standard option**, was byte for byte on the base already. **3d** was red at mark 1211 (Jer 9:12
  W:/LO)-HF71L:]+KW., shewa `t.` 122 where the golden has `t` 82).
- **A11b (R-A6-POSTSHEWA, allocate.ts):** a post-tonic vocal shewa that is not before a dagesh letter adds 1 to the upbeat
  compression count. It fixes 3d mark 1211 and the same word in 3c (mark 1396). It also clears two known Tehillim diffs
  of the same shape, removed from m5-gates-known-diffs.json (the ratchet shrinks): ps-book1 18:39 (was R-A6-LO-MAQAF)
  and m506 148:11 (was R-A6-MUGRASH). The first try had no dagesh clause, and it broke ps-book1 40:13
  W:/LO)-YFKO74L:T.IY (NEW mismatch). The clause keeps 40:13 green. 36:13 W:/LO)-YF71K:LW. stays known.
  Red shown: with A11b off, the b25 ratchet fails at 3c 1396 and 3d 1211.
- **AUX (events.ts auxRuns, auxMelody.ts):** the TYPEAUX verses are sung in runs. Each run is melodised on its own, the
  closing flags go on the last run, and there are no END_OF_CHAPTER inside a run (3c Jer 8:23 is plain; with chapter
  ends our 3c was red at mark 616).
  - AUX-RHYTHM: the Eichah runs keep the Haftarah style's flags (3c mark 35, A6 on T.:)"NI74YM).
  - AUX-PITCH: from the first Eichah verse on, T = the Haftarah style's AUDIOPITCHBEND (+2), PITCHBEND 0. That holds for
    the closing standard verses too (3a Isa 1:27, 3c 9:22–23: the standard contour 7 semitones above 3b/3d).
  - Red tests: no second melody (fails at 3a mark 64); Spiro's own T +4 (fails at 3c mark 0); Spiro's own
    ASSIMILATE_RHYTHM (fails at 3c mark 35); D'varim's ends on Tisha B'Av (fails at mark 0).
- Re-run green: allocate, events, speak-generate, speak, melody-golden, melody-smoke, melody-types, prayers-speak,
  rmel-verified, rsyl-verified, every speak-* corpus gate, special-maftir-chant (alone: it timed out at 5 s under load
  in the batch), staff-pitch, toolbar-*, export-tracks, export-dialog-b8.


## 2026-12-05 b31 2a/2b (speak gate) and b25 1 made a byte gate: the Song of Moses values (R-SONG-VALUES)

tests/corpus/speak-b31.test.ts uses the fixtures b31-2a-common-… (sha256 419c17f1…, 65,141 B), b31-2b-avery-binder-…
(c2cea938…, 63,350 B) and the probe outputs b31-1a/1b (ad8ae7d9…, 2d74ef4f…; only their pitches differ from 2a/2b, a
positive control). Each runs B'shalach R'vi'i from 14:26 w1, Play to end of Aliyah.
- **2a Common Melody, marks 1966–3625: BYTE FOR BYTE. 2b Avery/Binder, marks 1915–3521: BYTE FOR BYTE.** It took the
  table from src/data/song-of-moses.json (reference b31 runtime probe), and the first run was equal, with no residual.
- **Cross-check (per style):** the table derived from the probe bytes equals the JSON exactly. The derivation takes each
  mark whose probe pitch differs, maps its pitch to the tag, and maps the mark to its lettered word through our mark map,
  which is valid because ours is the golden byte for byte.
- **Red, seen:** with the table off (songTableFor returning null), both byte gates and both cross-checks failed, and so
  did b25-1. Also red: each style with its SONG_OF_MOSES contexts removed, Common Melody without 15:2's ZakefKaton entry,
  and Common Melody with SofPasuk moved to start at 15:2 w8. Inconclusive by design: ZakefKaton on 15:2 w6 changes nothing
  (the probe's blind spot).
- **b25 1** (Common Melody from 14:30) is byte for byte. Its first mark is 2237 now, since 14:29 w10–11 EndOfBook comes
  before it. The ratchet is EMPTY, so speak-b25 is a plain byte gate for both captures. Its b25-1 check went red as the
  ratchet's "fixed" failure and then, as a byte gate, with the table off.

## 2026-12-05 b31 3a (speak gate, RATCHET) and 3b (status)

- **b31 3a, Weisberg Num 10:15–34, marks 3505–4326 (fixture b31-3a-…, sha256 e453fa3a…, 32,354 B): RATCHETED.** The
  first difference is at mark 1 (ours 859 marks against 822). The differing verses are 10:15, 16, 17, 19, 20, 23, 24, 26
  and 27, every one IN_JOURNEY (R-JOURNEY-VALUES, open, not fitted). Flips: IN_JOURNEY 1 or 2 on every TIP verse is red.
  1-then-2 per TIP run leaves only 10:17, and adding 10:17 w1 = 2 is byte for byte. That makes 10:23's
  pronunciation the only non-Journeys residual, and it is fixed at the root (Q2h plus the spoken inner H). Without that
  fix the flips went red, and so did the new syllabify Q2h test. The ratchet went red on a planted IN_JOURNEY="1"-always
  matcher (761 marks).
- **b31 3b:** Jacobson Num 33:15 w1 "[Use JOURNEYS1 melody for this word.]  TIPCHA". It was red first ("Trope: TIPCHA"),
  then green once JOURNEYS1/2 joined melodyTips' ATTRIB notes (tests/unit/status-b31.test.ts; 33:16 reads JOURNEYS2).
- Green, targeted: speak-b31, speak-b25, speak-golden, prayers-speak, rsyl-verified, speak-generate, syllabify, status-b30,
  status-b31, status-tip, status-esther-b18, tab-row-plain, tropedef; tsc clean; data-coverage --check passes.

## 2026-12-05 — tt-6at: the Psalms ratchet, cause by cause (22 → 15 entries)

Every Psalm entry of `m5-gates-known-diffs.json` was taken to its first differing mark and classed; a rule was kept
only when it is general (read from the text, not a word list), checked against all 10 Psalm captures (1,603 verses)
and justified by more than one verse or by the data. Each was seen red both ways: before the ratchet update the gate
failed `FIXED or CHANGED`; with the rule taken out again (after the update) it failed `NEW` on the verses named.

**Fixed (7 Psalm verses and Torah deu 33:14; ratchet 22 + deu 33:14 = 23 entries → 15):**
- **R-SHEWA-PSALM-DAGESH (`syllabify.ts` W6g) and W6d widened to 71** (stress / syllabification). After a vowel
  stressed by a Psalm conjunctive (64 74 71 70 93) a shewa before a dagesh letter is silent: 40:13 W:/LO)-YFKO74L:T.IY
  `K 'O L | T IY` (was R-SHEWA-PSALM-74-HOLAM), and it keeps 28:7 W:75/NE60(:EZF71R:T.IY and 77:3 D.F60RF71$:T.IY silent.
  A qamats under the mercha is gadol and its shewa vocal, as under 74/93: 72:17 W:/YIT:B.F71R:KW. and 36:13
  W:/LO)-YF71K:LW. (`R AX<61>`, `CZ AX<61>`; A11b then adds the compression step the golden shows: `Y IY<245>`,
  `V AX<82>`; were R-SHEWA-PSALM-71, R-A6-LO-MAQAF). Red: W6g off → 28:7, 77:3 NEW; 71 out of W6d → 72:17, 36:13 NEW.
  Over all of Psalms the two change 7 words (4 in Books 2/5, uncaptured). The dagesh lene after the shewa is the text's
  own sign of a closed syllable. Inseparable alternative for the 71 half: "a yored (71 after an oleh) keeps W7" fits
  28:7/77:3 too, but not 40:13; a capture of Ps 44:4, 69:36, 129:2 or 140:6 cannot split them either (no oleh, no dagesh).
- **R-G2-VAV (`generate.ts` intervocalic)** (glottal). An alef between two vav-written vowels (shureq, or holam male
  O+W, before; holam or shureq after) is `AL`: 73:18 MA$.W.)O75WT, 104:19 M:BOW)/O75W, Torah deu 33:14 BW.)O74T (were
  R-G2-SHUREQ, R-ALEPH-AL; m461 Simchat Torah full is now byte for byte). Controls that stay `JH`: 99:6 MW.)"25L
  (tsere), 35:8 $OW)FH02, 83:7 MOW)F71B (qamats); 37:17 Z:ROW(O74WT (ayin) has nothing. Three captured of the corpus's
  11 such words (the others: Exo 28:20, Gen 47:24, Lev 25:15–16, Mal 1:11, 3:2, Num 32:7 ketiv, Ps 113:3).
  Red: the rule off → 73:18, 104:19, deu 33:14 NEW.
- **R-KETIV-GAP narrowed (`events.ts`)** (melody context). An unread ketiv hides the previous unit's disjunctive only
  when the qere took the ketiv's read prefix (K1, `lent`): 30:4 **MI/Y.F75R:D/IY-BO75WR00 (no read prefix) sings SILLUQ
  AFTER=DISJUNCTIVE after the REVIA; 148:2 (K.FL-) and 105:28 ()ET-) keep DEFAULT. The same reading as R-K1-NEXT (Lam
  1:18 against Est 1:16): the lent prefix, not the ketiv, stands between. Red: the narrowing off → 30:4 NEW (old entry).
- **R-DIVINE-PREFIX-BET (`generate.ts` divineName, N3)** (consonant). The prefix bet right before the divine name is
  `B` though written without dagesh: 32:11 BA75/YHWF74H `B A1` (fixed), 26:1 W./BA/YHWF71H (now `B A1` too; its entry
  stays for the merge below). Both captured cases of the corpus's 8 (also 1Ki 2:8, 2:42, Num 21:7, 36:2, Ps 115:10–11). Red: off → 32:11 NEW.

**Pinned (15 entries, 14 verses; 106:39 is in two captures).** Each is one case in the captures, most one in the corpus:

| Verse | First difference | Cause | Settle |
|---|---|---|---|
| 146:1, 72:1 | mark 6 / 5: an empty note `[<0,hz>'<326,hz><0,hz> ]` | rest / melody (R-PSALM-EMPTY-SYL) | already requested: tt-handoff/requests/js-verification-batch-2.md (Ch. 98, 103, Day 30) |
| 106:39 (×2) | SILLUQ upbeats 245 for 326 | timing: A6 inside a word after a MERCHA (R-A6-WORD) | B.:/MA71(AL:L"Y/HE75M00 is the only 71 + silluq word in Psalms; 4 MERCHA + REVIA words want A6. A runtime probe of the k count, or a non-Psalm style with ASSIMILATE_RHYTHM on such a word |
| 91:12 | N: after the 92-stressed shureq vocal | syllabification (R-SHEWA-SUFFIX) | Ps 63:4 Y:$AB.:X75W.N/:KF00 (Book 2) is Psalms' only other stressed shureq + shewa: capture Chapter 63 |
| 16:5 | M:NFT- qamats gadol | syllabification (R-QAMATS-MAQAF) | RFB- (33:16, qatan in the golden) rules out grammar; `FT-` occurs in 4 words (1Sa 11:1, Isa 44:14, 57:8). A haftarah capture with one of them |
| 21:2 (RETIRED, reference b65b: R-LENT-UNIT, K2 only on a unit that is not its word's last) | lent MAH- upbeat 326 for 489 | timing: K2 k = 0 (R-KETIV-UPBEAT) | against 1Sa 20:38 (Common Melody MUNACH, k = 0). no other qere in Psalms has a one-syllable lent prefix and no pre-tonic of its own (66:7, 126:4 have one): a probe, or a Torah/haftarah capture of that shape in the Syrian-like styles |
| 26:1 | `U B A1` sung as one mark | syllabification of a double prefix on the divine name | W./BA/YHWF and Ps 68:21 W:/L"/YHWI (Book 2) are the corpus's only two: capture Chapter 68 |
| 31:22 | MERCHA TROPE_GROUP=REVIA → DEFAULT | melody context: a tzinnorit between (R-GROUP-PSALM) | Ps 49:15 (Book 2) is the only other conjunctive + lone 82 before a REVIA |
| 34:10 | Y:R74)W.: `R` in the next onset | data (no hiriq; R vowelless) | 1Sa 12:24 (same spelling), Gen 45:14, Jud 5:30 are the corpus's other vowelless letters after a vocal shewa |
| 35:14 | the REVIA sung `^d e4`, no rest | melody (R-MUGRASH-MAQAF) | the 144 other captured 11 + 81 maqaf-word cases are exact; only the reference can say how K.A/):ABEL-11)"81M is read (status-bar trope) |
| 39:5 | D: silent before (]+F | syllabification (R-SHEWA-HINT) | the corpus's only `X:Y]+F`; 119:125 W:/)"D:(F81H (no hint) is vocal. A probe only |
| 77:1 (FIXED 2026-12-10, R-KETIV-GAP-A6, tt-wm2x) | REVIA upbeats 245 for 326 | timing: A6 with a lent prefix | the only captured lent qere after a conjunctive; 92:16, 105:28, 148:2 follow a disjunctive |
| 119:61 | MERCHA `T O<652,165>`, REVIA plain | melody (R-MERCHA-MUGRASH-11) | 40:9, 119:77, 119:153 (same shape) are exact; a probe |
| 119:125 | `AL` across a maqaf | glottal (R-G2-MAQAF) | the corpus's 3 others are Isa 41:10, 43:2, 43:5 (`/:KF-)F`): the Lech L'cha haftarah (Isa 40:27–41:16) |

Verses exact (distinct Psalm verses, 1,554): 1,530 → 1,537 (deu 33:14 too). Ratchet total 23 → 15 entries.

## 2026-12-05 b33 1–2 (speak gate) and 3–4 (status, prayer staff)

- **b33 1–2, eight Esther strings (fixtures b33-*, sha256 in speak-b33's CASES): BYTE FOR BYTE.** Jacobson 3:1, 4:1,
  5:1, 8:14; Spiro 2:5, 6:1, 7:1, 8:1. Before R-ATTRIB-ONLY (context.ts) the four Spiro strings were red. Their bodies
  were right but the marks were short by 1, 2, 2 and 3. The gate's own red (Spiro's MUNACH EICHAH context renamed)
  brings back 1804 and 8447. **b30-6b (Spiro 8:15): the -4 ratchet is gone**, so speak-b30 is two plain byte gates.
- **b33 3:** tests/unit/status-b33.test.ts (green as found; red with INVITATIONAL out of melodyTips).
- **b33 4:** tests/unit/prayer-staff-b33.test.ts and prayers-view "b33 4" (red on the old staff, then green).
- Green, targeted: the speak-*/melody-golden/rmel/prayers-speak/special-maftir suite (32 files, 1,437 tests, with
  the rule), speak-b33, speak-b30, context, selection, and every staff/prayer unit test; tsc clean; data-coverage
  --check passes. Not run: the e2e sweep (no browser in this batch). It is needed before merge, because src/ui changed
  (Staff.tsx, staffGeometry.ts, prayers/).

## 2026-12-05 b35 (the Journeys values) and b31 3a

- **tests/corpus/speak-b35.test.ts.** It covers six base captures (Weisberg and Binder × Num 10:11–34, 10:35–11:29,
  32:20–33:49), each BYTE FOR BYTE. Each probe capture is reproduced byte for byte by our engine on the probe tropedef.
  A cross-check derives the table again from the probe-vs-base pitch diffs, verse by verse and word by word, and it
  must agree with src/data/journeys.json. Reds:
  - the Journeys sung plainly;
  - 10:17 as a whole verse, or without its w1;
  - 33:20 with value 1;
  - the probe reproduction with 10:17 made whole.
  Shown red once: with journeysAttribs off, all 6 byte gates, the 6 probe reproductions, the 6 cross-checks and
  b31 3a fail. With 33:21 → 2 and 10:17 → w1–2 in the JSON, the bha5 and mm4 byte gates, the probe reproductions and
  the cross-checks fail.
- **speak-b31 3a: RATCHET → plain BYTE GATE** (the ratchet is empty). The guessing flips (IN_JOURNEY 1/2 on the TIP
  verses, 1-then-2 pairs, 10:17 w1) were removed. A red with no IN_JOURNEY contexts is kept.
- speak-b25 (J.Jacobson Num 33) stays byte for byte with the table applied.
- Green, targeted: speak-b25/b31/b33/b35, melody-golden, speak-m5-gates, speak-esther, and the 20 files that name these
  styles or spans. tsc is clean.
- Data-coverage `--check`: the IN_JOURNEY row went red ("FAIL corpus 202 readers 1 (src/core/melody/passages.ts)"),
  then left the list. One FAIL is still there and was already on main: the "prayers Verse @VerseStarts/@VerseEnds" row,
  which src/ui/prayers/staff.ts now reads (b33 4 eyeball). It is not this change's.
## 2026-12-05 — Ruth gated (hard); S4m tipcha before a later accent of its word

Gate 21: `m5-6-ruth-default.txt` (batch 9, reference msg 50451: Megillat Ruth RUT1:1-4:22, one section shown as four chapter
tabs, toolbar Play, "Ashkenazic - Spiro", marks 0–5572, no repeat after 4:22; sha256 pinned) was in the repo but unread.
It is now a HARD gate in `speak-m5-gates.test.ts` (`ruth`, the app path). Intake: 5,573 / 5,573 marks, 2 differing, both
in Ruth 1:10 (marks 578–579), stress only (pitches and durations equal). Red: the gate failed at mark 578 before S4m, and
red (r) fails it with the type's other style (Rosowsky/JTS).

- **S4m (R-TIPCHA-ETNACHTA, `stress.ts isSecondary`)**: a tipcha (73) before any later stress-bearing accent of its
  word is secondary, an etnachta across a maqaf too. Golden Ruth 1:10 WA/T.O)MA73R:NFH-L./F92H. sings `M AH | AH R` with
  no `'` (ours had `M 'AH | 'AH R`); the 92's L'AH keeps the stress. In readings.jsonl the later accent after a 73 is
  only ever a 74 (21 words, Psalms, already S4k) or a 92 (4 words: Gen 8:18, Ruth 1:10, Num 28:26, Jer 2:31), so the
  general form adds exactly those 4; Ruth is the only captured one (the other three UNVERIFIED). Every speak-*,
  melody-*, syllables-golden, prayers-speak, staff and stress/syllabify file stayed green, one file at a time.

## Test matrix (scripts/test-matrix.ts): what is confirmed exact, what is assumed, what is not covered

One self-contained page, `local/out/test-matrix.html`, made from the repo's evidence every time it is generated. Its tables
are content (Torah books, Haftarot, each Megillah, Psalms Books 1–5, prayers, tutor sets, blessings) × melody-style
family, one table per output channel (speech and marks, staff, text display, instrument), plus a calendar and picker table
by edition (Diaspora, Israel). A cell is EX (every cited capture exact), PA (some captures or verses exact, the rest
pinned), KD (all pinned), IN (only rule-checked tests or sweeps, no capture) or TD (nothing). Two whole instrument
columns have a status of their own (owner request), and neither counts as TD:
- **NC, not capturable:** "SoundFont sound", every row. The original's sound cannot be observed: the reference runs TT6 under
  Wine with no audio device (docs/OBSERVED.md, reference batch 47). The headline counts EX out of the cells less the NC ones.
- **IG, inherits Genesis:** "Levels and options", every row but Genesis. The settings do not depend on the reading, so
  the Genesis cell's evidence covers them: IG when that cell is EX, otherwise that cell's status. The cell's detail names
  the Genesis cell and lists its evidence.

Select a cell to see its evidence: the test file, line and title, the captures, and the pins.

```bash
nice -n 19 npx tsx scripts/test-matrix.ts               # self-check, then write local/out/test-matrix.html
nice -n 19 npx tsx scripts/test-matrix.ts --check       # the self-check alone; exit 1 on a dangling citation
nice -n 19 npx tsx scripts/test-matrix.ts --check-red   # one deliberately bad citation planted: must exit 1
nice -n 19 npx tsx scripts/test-matrix.ts --check-red-mark  # a non-instrument column (speech × Common Melody) declared NC: must exit 1
```

- **Derived from the data:** the 79 styles and their families (the three tropedef files), the tutorial sets
  (training.xml; a set's style types come only from its pages that have an exercise, an `R1` file, since a lesson page
  with no exercise plays nothing: the Haftarah set's one Torah-typed page is such a lesson, so Tutor Haftarah ×
  Jacobson, speech and staff, is no cell), the books with High Holiday readings (sedrot.xml), the ratchets (m5-gates-known-diffs.json,
  m5-2-esther-known-diffs.json, m2-known-diffs.json, staff-lyrics-known-diffs.json; a PA count is the capture's verse
  segments less its differing verses), and the captures that no test reads.
- **Hand-mapped:** which test covers which (row, style, column), in `scripts/lib/test-matrix-manifest.ts`. The test case
  tables cannot be parsed into a reading and a style. Each entry is checked on every run. The test file must exist and
  hold each cited title and needle. Each capture must exist and be named by its test. Each style must be in the data.
  A style must belong to its row's reading type. An `exact` capture must have no ratchet entry and no `it.fails`. A
  `known-diff` entry must have a pin. A capture listed as ungated must be named by no test.
- **NC and IG are declared by column** (`COL_MARKS` in scripts/test-matrix.ts) and checked: a declared column must be an
  instrument column; every NC or IG cell must lie in a column declared with that code; every cell of a declared column
  must carry its mark (Genesis itself and a non-EX inheritance excepted); an IG source row must exist.
- **Seen red** (2026-12-05): with a planted citation (a missing title and a missing capture) the check gave 3 FAILs and
  exit 1, and wrote no page. With `ps-book3.txt` declared exact it failed on the ratchet entry psa 77:1. Both plants
  were then removed. `--check-red` keeps the first as a standing demonstration. (2026-12-08) `--check-red-mark` declares
  speech × Common Melody NC: 10 FAILs (the declaration twice, then each of its 8 cells as NC outside an instrument
  column), exit 1, no page.
- The status is what the tests declare at the commit. Whether they pass is the merge gate's job (scripts/full-suite.sh).
  For channels other than speech, EX means the test asserts values read off the cited screenshot or trace.
- When you add a capture gate, add its manifest entry. A capture that is read by tests but not placed on a row is listed
  on the page, and so is a capture that no test reads.

## 2026-12-06: b39 and b34 gates (the Journeys and the Song in other styles)

- `tests/corpus/speak-b39.test.ts`: byte gates for N.Schwartz Num 32:20–33:49, J.Jacobson and Avery/Binder Num 10:11–34;
  each probe reproduced (our engine on the reference's probe tropedef gives the reference's probe bytes; N.Schwartz's equals base);
  a cross-check that the probe-vs-base table agrees with src/data/journeys.json (verses, values, words), with the verses
  a style cannot show listed with their reason (N.Schwartz: no kadma/zakef in the tagged words; J.Jacobson 10:17: w1 is a
  tipcha). Data checks: each style's IN_JOURNEY tropes are the README's; 10:17 w1 is a tipcha (73), with a positive
  control (10:15 has 63 and 80).
- `tests/corpus/speak-b34.test.ts`: byte gates for Weisberg, Chabad and Spiro, Exo 14:26–15:26; Weisberg and Chabad probes
  reproduced; the table rebuilt from each probe equals the Binder / Chabad table of song-of-moses.json exactly.
- **Seen red** (2026-12-06): with journeys.json values all set to "2" and song-of-moses.json's Chabad and Binder 15:2
  entries removed, 13 tests failed: the J.Jacobson, Avery/Binder, Weisberg and Chabad byte gates, their probe
  reproductions and cross-checks, and the Spiro TIP/table agreement. N.Schwartz cannot go red this way (nothing fires);
  its red is that the Journeys sung plainly still equal its golden, asserted as such. The Spiro byte gate was red at mark
  240 (2163, 14:29 w10) before R-SONG-TRUE-CLOSING, shown with passages.ts at origin/main. In-file reds: each style with
  the passage sung plainly; table entries changed (10:16 to value 1, 10:17 whole-verse; 15:2 entries dropped from the
  probe); Spiro without the table's closing words (first diff at the same mark).
- Test matrix: 6 manifest entries (b39 ×3 on Numbers, b34 ×3 on Exodus) and the run-time capture names in
  scripts/test-matrix.ts DYNAMIC. Headline: EX 73, PA 7, IN 74, KD 0, TD 246 of 400 (was EX 69, IN 78); speech EX 27.

## 2026-12-06: b40 gates (Shir haShirim, Kohelet, Rosowsky/JTS, the non-Torah tutorials)

`tests/corpus/speak-b40.test.ts`. Reader captures through readerChant (Play to end of Aliyah / Verse from the tab's 1:1
w1); tutor captures through the tutor's chant path (speak-tutor's). Positive controls: sha256, bytes, first/last mark,
style; the README's melody list and tab count.

| capture | first diff before | class | now |
|---|---|---|---|
| 1 Song ch. 1 Spiro | 289 (1:7 `$E70/)FH:ABFH03` `SH 'EH`) | stress (`'`) | byte for byte (S4n); then 509 (1:12, R-DOUBLE-PASHTA-THIRD) |
| 2 Qoh ch. 1 Spiro | 255 (1:7 `$E70/HA/N.:XFLIYM03`) | stress, then upbeat durations 258/260 | byte for byte (S4n, R-A6-MAHPAKH) |
| extra Qoh ch. 3 Spiro | 2480 (3:1 w1, TIPCHA) | context (END_OF_CHAPTER) | byte for byte (R-EOC-CARRY) |
| 3a Song 1:1, 3b Qoh 1:1 Rosowsky/JTS | none | | byte for byte |
| extra Qoh 3:1 Rosowsky/JTS | mark numbers only (−9) | mark offset | RATCHET R-ROS-MARK-OFFSET |
| 4a Haftarah, 4b Esther tutorials | none | | byte for byte |
| 4c Tehillim tutorial | 7, 12, 45, 50–52, 80 | phoneme (H); upbeat durations | 12, 50–52 fixed (R-A6-YORED, R-A6-PART); 7/45/80 R-NAME-MAQAF-H (b65) |

Rules (each checked over every speak-/melody-/syllable corpus file, one at a time: all green):
- **S4n** (`stress.ts`): a mehuppakh (70) before its word's pashta (03) is secondary (no `'`). The data's 70-before-a-
  later-accent words outside Psalms are all 70 + 03 (Jud 11:35, Qoh 1:7, 7:10, Song 1:7, 1:12, 3:4).
- **R-A6-MAHPAKH** (RETIRED 2026-12-07 by reference b50: R-MAHPAKH-SHEWA-STRESS, a rule on the following pashta, reads the same word as k = 2 + A6; docs/OBSERVED.md "b50"). Was (`events.ts`): such a mahpakh does not assimilate (A6) the unit after it on its word. Qoh 1:7's pashta
  upbeats HA N: XF sing k = 3 (e 326), not k + 1. Tried first and red: no A6 from any unit of the same sub-word (red on
  m506 Ps 106:29 B.:/MA71(AL:L"Y/HE92M and 92:3/98:3/104:3, where a same-word mercha does assimilate); A6 from the last
  unit before the sub-word (same reds). One word decides it; UNVERIFIED in its mechanism.
- **R-DOUBLE-PASHTA-THIRD** (`units.ts`): the 03 of a double pashta on a word with a unit before the 33 is no unit; the
  DOUBLE_PASHTA owns the post-tonic syllable and takes no rest. Song 1:12 (AD-$E70/HA/M.E33LEK:03 is the data's only such
  word. A plain 33 … 03 (Qoh 1:8, 1:14, 1:16 in capture 2) still sings PASHTA AFTER=DOUBLE_PASHTA and its rest.
- **R-EOC-CARRY** (`units.ts`, `events.ts`): END_OF_CHAPTER carries onto the first unit of a chapter's first verse (not
  the book's first). Qoh 3:1 LA/K.O73L sings Spiro's TIPCHA END_OF_CHAPTER melisma. The clause-wide extent (as B2's) was
  red twice: Ruth 3:1 (m5-6-ruth, its second unit, a TIPCHA, is plain: 5 marks) and Lam 3 alone (b11, the themes).
  B2's own evidence (Gen 1:1's TIPCHA) is a first unit too. Rosowsky/JTS's TIPCHA END_OF_CHAPTER context carries
  TROPE_GROUP="END_OF_CHAPTER", which ours never matches: Qoh 3:1 in Rosowsky/JTS is plain in the capture too.
- **R-A6-YORED** (`events.ts`) and **R-A6-PART** (`generate.ts speakReading`): a yored assimilates the unit after it
  (as the MERCHA it is), and A6 runs on across the parts of one call. A reading's part ends on a SILLUQ, so the second
  shows only in the tutor, whose phrases are parts: 4c mark 12 Y:$W.(O93WT `Y AX<82>`, 50–52 WA75/Y.IG.FLW.02 s. 245, each
  after a names line ending OLEH-YORED. No captured reading word after a yored tells k from k + 1 (ps-book1/3 and m506
  unchanged either way).

Pinned:
- **R-ROS-MARK-OFFSET**: Kohelet 3:1 in Rosowsky/JTS starts at 2453 in the original, 2444 in ours: chs. 1–2 sing 9 more
  marks there. Not located (no capture of chs. 1–2 beyond 1:1). Tried: Rosowsky/JTS's TIPCHA END_OF_CHAPTER with
  TROPE_GROUP="END_OF_CHAPTER" taken to hold in a chapter's closing SOF_PASUK clause gives +10 (1:18 D.A73(AT and 2:26
  HE73BEL, +5 each), not +9: reverted.
- **R-NAME-MAQAF-H** (settled by reference b65 5, generate.ts): the Tehillim names line's OLEH, `(OWLEH-W:YO60WR"71D`, sounds
  the H before the maqaf (`L EH<…>H <0,165>`, marks 7, 45, 80), as every reading word with H before a maqaf does not (Song
  1:11 NA(:A&EH-L./F80K: `S EH`, Gen 1:12 (O75&EH-P.:RI91Y `S EH`). The reference's two tropenames3 probes took away each half
  (W: → Y:, EH → AH) and the H went both times: a he after a segol, closing a sub-word whose maqaf joins a W:, is spoken.
  The name is the data's only H-maqaf-W: sequence.

Seen red: the b40 reader gates were red at the marks in the table before the rules; in-file reds: each Spiro capture in
Rosowsky/JTS and the other way round; Qoh ch. 3 with Spiro's TIPCHA END_OF_CHAPTER context renamed (red at 2480); 4a in
the Esther style and 4b in the Haftarah style; 4c with each phrase chanted on its own (A6 not carried: 12, 50–52 red).

Test matrix: 8 manifest entries (Shir ×2, Kohelet ×3 of which one known-diff, tutor-haftarah, tutor-esther, tutor-tehillim
known-diff). Self-check OK; headline: EX 78, PA 8, IN 72, KD 1, TD 241 of 400 (was EX 73, PA 7, IN 74, KD 0, TD 246);
speech EX 32, PA 8, KD 1.

## 2026-12-06 — tt-d7y: R-FILL-UPBEAT; the Rosowsky/JTS Shir 1:2/1:3 staff pin is gone

- **staff-b40 3a** (Rosowsky/JTS Shir 1:1–1:3): exact, note for note. The two vocal shevas pinned as eighths (1:2 n', 1:3
  sh') are the original's 32nd and dotted 32nd: a fill note (MUNACH BEFORE=ZAKEF_KATON has no upbeat in this style) is
  timed as an upbeat (docs/M2-RESEARCH.md "R-FILL-UPBEAT"). Seen red: the unpinned gate against the old FILL fails on
  exactly those two tokens; green with the rule. Unit checks in tests/unit/allocate.test.ts.
- No speech capture covers these words: b40 3a stops at 1:1, 3b's Qoh 1:1/1:2 fills are k = 1 non-shewa (unchanged), and
  extra Qoh 3:1 has no fill. Re-run green, one file at a time: every tests/corpus speak-*, melody-*, syllables-golden,
  staff-*, rmel/rsyl-verified, maftir/special-maftir and no-notes file (speak-b39 timed out once under a parallel sweep,
  green alone).
- Test matrix: the Shir Rosowsky entry known-diff → exact.

Reference questions (would settle the UNVERIFIED parts of R-FILL-UPBEAT):
- Fill after an earlier note of the word with A6: "Ashkenazic - Binder" (Torah, ASSIMILATE_RHYTHM), Chayei Sarah Shabbat,
  Chamishi, Play to end of Aliyah from 24:53's first word: Gen 24:67 HF/)O33H:EL/FH03's HE sings C 245 (s.) in ours;
  326 (e) would mean A6 does not reach a fill.
- Fill at a word start with k ≥ 4 or a q next note: "Ashkenazic - Rosowsky/JTS", Shir haShirim ch. 1, Play to end of
  Chapter (fills with a shewa at 1:5 w5 t, 1:7 w11 t., 1:9 w1 t.), or "Ashkenazic - Schubert" B'reisheet, Play to end of
  Verse at Gen 2:7 (word 2, the Name, a q next note: ours c e. e. under A6, the old FILL c q q). Moses Gaster B'reisheet
  Gen 6:5 / 6:7 (the earlier question) also fits.

Test matrix after: self-check OK; headline EX 88, PA 8, IN 72, KD 1, TD 231 of 400 (staff EX 18, KD 0).

## 2026-12-06 — reference batch 44: the R-FILL-UPBEAT captures (Schubert, Moses Gaster, Rosowsky/JTS Shir ch. 1, Binder)

`tt-handoff/shots/b44` (README.txt, SHA256SUMS verified; copies `tests/fixtures/golden/b44-*`), TT6 6.0.422, fresh launch
each. Gate: `tests/corpus/speak-b44.test.ts` (reader play path). Asked to judge the HELD rule R-FILL-UPBEAT (origin/shewa-dur
8d94de5). Step 1 is main e3bd47e without the rule; step 2 is with `git merge origin/shewa-dur`. "first diff" is the first
differing mark after renumbering ours to the golden's first mark (the raw strings differ at the first mark in 1, 2a and 2b,
whose mark numbers count every note sung from Gen 1:1).

| capture | mark offset (ours − reference) | main: first differing mark | fill? | + R-FILL-UPBEAT: first differing mark | fill? | now |
|---|---|---|---|---|---|---|
| 1 Schubert Gen 2:7 | +10 | 2009 (2:7 w1 Y:HWF63H `AL` q 138 vs e 207) | ours a fill (KADMA BEFORE=AZLA TROPE_GROUP=AZLA `c4 f4`, no upbeat); the reference's is KADMA DEFAULT, no fill | 2009 (ours e. 489 now) | the same | byte for byte |
| 2a Gaster Gen 6:5 | +26 | 7436 (6:5 w7 W: `AX` 326 vs 82) | yes (DOUBLE_PASHTA `a9 g9`, no upbeat) | 7442 (w7 CER: PASHTA's last g6 sung) | no | byte for byte |
| 2b Gaster Gen 6:7 | +27 | 7515 (6:7 w4 A1 SHER BA 326 vs 245) | yes (the same) | 7522 (w4 TIY: PASHTA's last g6) | no | byte for byte |
| 3 Rosowsky/JTS Shir ch. 1 | 0 | 21 (1:2 n' 326 vs 82; then 1:3 47, 1:5 176, 1:7 332, 1:9 425) | yes, all five | 638 (1:17 w4 TIPCHA) | no (context) | byte for byte |
| 4 Binder Gen 24:53–67 | 0 | 4686 (24:67 HE 326 vs 652) | yes (between DOUBLE_PASHTA and PASHTA) | 4686 (HE 245 vs 652) | yes: contradicted | byte for byte |

**Verdict on R-FILL-UPBEAT: kept, adjusted.** Its main branch (a pre-tonic syllable of an upbeat-less context sings the next
pitch, timed as an upbeat with the unit's count, × 3 on a vocal shewa, A6 included) makes every pre-tonic fill in 2a, 2b and 3
the original's (eight words, t / t. / s.). Its other branch (the previous in-word note's duration, built on Gen 24:67 alone) is
contradicted by capture 4 (Binder sings 652, the branch 245) and is dropped. Replaced by R-FILL-PAST-STRESS, which fits both
Gen 24:67 captures.

Rules (allocate.ts, context.ts, events.ts):
- **R-FILL-UPBEAT** (kept): as above; unit checks in tests/unit/allocate.test.ts.
- **R-FILL-PAST-STRESS**: the fill syllable of a PASHTA after its word's DOUBLE_PASHTA (HF/)O33H:EL/FH03's HE, after the
  stress the 33 marks) is compressed as k = 0, Round(d × 4/5), with no A6: Binder C6 → 5 (q, 652), Common Melody a8 → 6
  (e., 489, b24-4 mark 4853). The previous note's duration (Binder C10 → 245 under A6) and the next note whole (326) are red.
- **R-PASHTA-PAST-STRESS**: that PASHTA's falling last note is not sung: A2 moves it to the post-tonic syllable and there is
  none. Gaster PASHTA AFTER=DOUBLE_PASHTA `^a9 D9 C9 a9 g6` sings D C a on CER (6:5) and TIY (6:7). It also accounts for the
  +26 mark offset at Gen 6:5 (every Gaster 33 … 03 word in Gen 1:1–6:4) and, with R-GROUP-GERESH, the Schubert +10. Every
  earlier 33 … 03 capture has a one-note PASHTA there (Common Melody a8, Binder C6, Spiro), which A2 never moves. Tried first
  and red: "the unit sits after the syllabifier's stressed syllable" also fired on meteg-stressed words (b18-5 and b2-1b
  Emor, Lev 21:3 HF35Y:TF73H, one mark short); the condition is now "the previous unit is its word's 33".
- **R-GROUP-GERESH**: a 61 heads its group as GERESH, whether its own melody is AZLA (milra) or GERESH; TROPE_GROUP never
  names AZLA. Schubert KADMA before the milra ):ELOHI61YM (Gen 2:7) sings DEFAULT `^g C6` (`AL e · DO e · NAY e.`, marks
  2009–2011), not KADMA BEFORE="AZLA" TROPE_GROUP="AZLA" `c4 f4` (the data's only TROPE_GROUP="AZLA"). The c4 f4 context had
  no upbeat, so ours filled `AL DO`: the capture shows no fill at all there.
- **R-GROUP-PASSAGE**: TROPE_GROUP="END_OF_CHAPTER" (END_OF_ALIYAH, END_OF_BOOK) holds where that flag holds. Rosowsky/JTS
  Song 1:17 **RAHIY+/"73NW. sings TIPCHA END_OF_CHAPTER TROPE_GROUP="END_OF_CHAPTER" `^D D C#12 b12 a12 b12 C#8 b4` (marks
  638–646), which ours never matched (noted as unmatched at b40). Also in the data: Moroccan (Idelsohn) Torah's three
  TROPE_GROUP="END_OF_ALIYAH"/"END_OF_BOOK" contexts.

R-ROS-MARK-OFFSET (b40, Kohelet 3:1 Rosowsky/JTS 9 marks early): changed from 9 early to 1 late. R-GROUP-PASSAGE adds the
  TIPCHA END_OF_CHAPTER melisma at Qoh 1:18 D.A73(AT and 2:26 HE73BEL (+5 each, the +10 tried and reverted at b40); the
  one extra mark is not located. The ratchet is re-pinned at −1 (speak-b40). R-GROUP-PASSAGE does not hold where
  END_OF_CHAPTER is only carried (R-EOC-CARRY, a chapter's first unit): Qoh 3:1 LA/K.O73L stays the plain TIPCHA, as
  captured. Without that exception 3:1 sang the melisma (ours 29 marks, the reference's 24: red).

Seen red (speak-b44 run with each rule taken out, one at a time): each rule's gate fails, and only it: R-FILL-UPBEAT out (the
whole next note) fails 2a, 2b, 3 and 4 byte for byte; R-FILL-PAST-STRESS out fails 4 (HE 245); R-PASHTA-PAST-STRESS out
fails 1, 2a and 2b (the mark numbers); R-GROUP-GERESH out fails 1; R-GROUP-PASSAGE out fails 3; the carry exception out
fails the b40 R-ROS-MARK-OFFSET ratchet. Restored and green.

Re-run green, one file at a time: every tests/corpus speak-*, melody-*, staff-*, syllables-golden, rmel/rsyl-verified,
special-maftir-chant, maftir-staff, no-notes, prayers-speak, tutor-lyric-punct file and every tests/unit file importing
core/melody (melody-golden timed out once under load; it is green when run alone).

Test matrix: 5 new speech entries (speak-b44: Gen ×3 files in 3 styles, Shir); the b40 Kohelet 3:1 entry reworded (1 late).
Self-check OK; headline EX 89, PA 8, IN 71, KD 1, TD 231 of 400 (with the shewa-dur merge it was EX 88, IN 72); speech EX 33,
PA 8, IN 35, KD 1, TD 24.

Reference questions:
- The +1 of R-ROS-MARK-OFFSET: Rosowsky/JTS Kohelet ch. 1 and ch. 2, Play to end of Aliyah (fresh launch), would locate
  the one mark.
- A 33 … 03 word whose PASHTA AFTER=DOUBLE_PASHTA has a RISING last note (A3 would copy it, but there is no syllable to copy
  to): is it sung? None captured.
- R-FILL-PAST-STRESS's "no A6": Binder (ASSIMILATE_RHYTHM) is the only case; is A6 off because the 33 is on the same word, or
  because a k = 0 count is never extended? Another ASSIMILATE_RHYTHM style's Gen 24:67 (e.g. Avery/Binder or
  Schubert, Chamishi, Play to end of Aliyah) would show whether the k = 0 holds there too.
- R-GROUP-PASSAGE in the Moroccan (Idelsohn) Torah style: the end of any aliyah in that style (Play to end of Aliyah) would
  confirm TROPE_GROUP="END_OF_ALIYAH".

## 2026-12-06 — reference batch 41 part A: Rishon in J.Jacobson, Spiro, Avery/Binder, Weisberg, Syrian Halab, Chabad

Captures `tt-handoff/shots/b41/A-*.txt` (README.txt; SHA256SUMS verified), copied to `tests/fixtures/golden/b41-*.txt`. TT6
6.0.422, a fresh launch each, the Rishon (KOHEN) tab's first word, Play to end of Aliyah. Gate: `tests/corpus/speak-b41.test.ts`
(per capture: sha256, bytes, first/last mark and count, style, tab span; then byte for byte through playSpan → readerChant
with DEFAULT_PREFS; a red: each capture played in the next style is not the golden).

| style | Gen 1:1–2:3 | Deut 1:1–11 | Tisha B'Av Deut 4:25–29 |
|---|---|---|---|
| Ashkenazic - J.Jacobson | exact (0–1761) | exact (0–680) | exact (0–359) |
| Ashkenazic - Spiro | exact (0–1793) | exact (0–684) | exact (0–366) |
| Ashkenazic - Avery/Binder | exact (0–1801) | exact (0–685) | exact (0–369) |
| Ashkenazic - Weisberg | exact (0–1794) | exact (0–682) | exact (0–365) |
| Sephardic - Syrian - Halab (Aleppo) | exact after R-GROUP-RANK4 (was: first diff mark 814, 15 marks, melody context) | exact (0–587) | exact (0–322) |
| Ashkenazic - Chabad | exact (0–1809) | exact (0–702) | exact (0–376) |

17 of 18 were byte for byte on arrival. The one difference, Halab Gen, is a melody-context cause in three verses:
- **R-GROUP-RANK4** (units.ts): a rank-4 head (GERESH, AZLA, GERSHAYIM, PAZER, KARNEI_FARAH, TELISHA_GEDOLA) has no
  outer head, as the kings other than TIPCHA and the emperors already had none. Halab's conjunctives in such a clause
  inside a REVIA clause sing MUNACH DEFAULT `^c8 c4` (165 Hz), not MUNACH TROPE_GROUP="REVIA" `^e/8 e/6` (201 Hz, the
  stressed note 489): Gen 1:21 W:/)"74T K.FL-NE74PE$ HA95/XAY.F74H05 before the PAZER (marks 814–821), 1:25 WA/Y.A74(A& in
  the GERESH clause of HF/)F61REC (992–994), 1:30 W.95/L:/KFL-XAY.A74T before the TELISHA_GEDOLA (1345–1348). Ours had all
  15 marks at e/ (201). Three different rank-4 heads, so the rule is by rank, not by PAZER.

Seen red: speak-b41 with R-GROUP-RANK4 taken out fails the Halab Gen byte gate and the mark-by-mark rule test (the other 17
gates stay green); restored and green.

No pins: m5-gates-known-diffs.json is unchanged.

Re-run green, one file at a time: every tests/corpus speak-*, melody-*, staff-*, syllables-golden, rmel/rsyl-verified,
special-maftir-chant and maftir-staff file, and the tests/unit files importing core/melody.

Test matrix: 12 new speech entries (speak-b41: six styles x Gen and Deut rows; the Tisha B'Av captures on the Deut row).
Self-check OK; headline EX 99, PA 8, IN 61, KD 1, TD 231 of 400 (was EX 89, IN 71); speech EX 43, PA 8, IN 25, KD 1, TD 24.

Reference questions:
- R-GROUP-RANK4 beyond MUNACH under REVIA: J.Jacobson's KADMA in a GERESH/AZLA clause inside a TEVIR clause (Gen 3:21 and
  4:3; J.Jacobson's KADMA has a TROPE_GROUP="TEVIR" context). Gen 3:21 and 4:3 in J.Jacobson, Play to end of Verse, would
  show whether the rank-4 rule holds for other names and heads.
- Moroccan Casablanca has the same MUNACH TROPE_GROUP="REVIA" exposure as Halab (Gen 1:21, 1:25, 1:30): B'reisheet
  Rishon in Casablanca would confirm it for a second Sephardic style.

## 2026-12-06 — reference batch 41 part B: the instrument (MIDI) beyond Genesis

`tests/corpus/instr-b41b.test.ts` (27 tests). Captures `tt-handoff/shots/b41/B-*` (SHA256SUMS verified, 64 OK); copies
`tests/fixtures/golden/b41B-*` (speak strings) and `tests/fixtures/midi/b41B-*` (ALSA logs and markers).

| trace | speak string | note-ons | pitches / order | channel, velocity, program | timing (on-to-on) |
| --- | --- | --- | --- | --- | --- |
| Est 1:1 Jacobson | 2115 B, 0–52: byte for byte | 32 of our 46 | = ours from note 14 (R-INSTR-HEAD) | 0, 72/64, 0 at startup | k 0.309, median 18 ms, p95 50 ms |
| Isa 1:1 Haftarah (Common) | 2487 B, 0–62: byte for byte | 41 of our 56 | = ours from note 14, mark 51 not struck | 0, 72/64, 0 at startup | k 0.297, median 28 ms, p95 84 ms |
| Ps 1:1 Syrian | 2243 B, 0–55: byte for byte | 35 of our 50 | = ours from note 15 | 0, 72/64, 0 at startup | k 0.302, median 19 ms, p95 73 ms |
| Tef Ashrei, toolbar Play | 21,551 B (+2 B run-on), 4096–4629: = our whole-prayer string | 270 (log stopped at 25 s) | = our first 270, 2.1 order | 0, 72/64, 0 at startup | k 0.255, median 10 ms, p95 23 ms |
| Tef Ashrei, Play svc | (same string) | Ashrei's 486 | = ours, all 486; last note never off | 0, 72/64, 0 at startup | k 0.256, median 11 ms, p95 22 ms |

Fix: `noteEvents(…, flavour)` in `src/ui/midi.ts`: `'tef'` is Tefillah Trainer 2.1's order (off previous, on new; no
final offs). TT6's order (`'tt6'`, the default) is unchanged and matches all three new logs. No pitch fix was needed: +12
holds in Jacobson, Common Melody and Syrian.

Pins (RATCHET tests):
- R-INSTR-HEAD: the TT6 logs lack the Play's first 14/14/15 notes (first logged note-on 8.24–8.32 s after the Play
  marker); Isa 1:1 lacks one of the repeated 67s at marks 51–53. The gate compares the log with our stream from that note
  on, the dropped note merged into the one before.
- R-INSTR-END: the last note's off comes 0.87 s (1304 ms note) / 0.72 and 0.76 s (652 ms) after its on; our model holds it
  its ms (from s1.log: 489 ms → 0.48 s). No rule found.
- R-TEF-PLAY-WORD: our prayer toolbar Play speaks the selected word only (tef21 play-selected-word-vhu.txt, unchanged);
  b41B's toolbar Play from Ashrei w1 played the whole prayer with the highlight following. Our Play svc does play the
  whole prayer and lights each sung syllable (prayers-view.test.ts), so the toolbar Play differs only in where it stops.

Timing tolerances: Tefillah median 15 ms / p95 30 ms; TT6 median 30 ms / p95 90 ms, plus "the rests' time improves the
fit" (sum of squares at least 1.2× worse with the rests untimed). TT6 is looser for a systematic reason: short vowels
after consonants run long and bare melisma vowels short, as if the original's instrument followed the voice's phoneme
timing (UNVERIFIED). Intervals, not onsets: 2.1's Play log has one 208 ms stall that the next notes catch up.

Seen red: VELOCITY_ON 71 and the 'tef' order given TT6's double off fail 8 tests (every MIDI line and velocity gate);
the final off restored in 'tef' fails the Play svc gate; another style per reader trace (Binder, Syrian (Iraqi), Psalm 2,
Vayigash's Haftarah) fails all three byte gates and the stream/timing/end gates; the toolbar-Play word string in place of
the whole prayer fails the Ashrei byte, MIDI and timing gates. In-test reds: a semitone up, the other flavour's order, an
evenly timed stream (TT6) and untimed rests (Tefillah) are each not the log.

Test matrix: 5 instrument entries (Esther, Haftarot, Psalms Book 1: EX + KD → PA; Prayers: EX) and 1 speech entry
(Prayers: R-TEF-PLAY-WORD, KD). Self-check OK; headline EX 99, PA 12, IN 61, KD 1, TD 227 of 400 (was EX 99, PA 8, TD 231);
instrument EX 3, PA 3, IN 1, TD 71; speech EX 42, PA 9 (the prayers speech cell is now PA through R-TEF-PLAY-WORD).

Reference questions:
- R-INSTR-HEAD: was the instrument heard from the first word in these Plays? If yes, the logger missed ~8 s (and the
  head is not the app's); if no, does the instrument always start late on the first Play after ticking it? A second Play
  of the same verse in the same session would tell.
- R-INSTR-END: the last note's hold. Two Plays ending in notes of different lengths (e.g. Gen 1:1 vs Gen 1:2 to end of
  Verse) in one session would show whether it is a fixed time, the voice's end, or the ms.
- R-TEF-PLAY-WORD: in 2.1, does toolbar Play stop after the selected word or play on? Please try V'hu Rachum w1 and Ashrei
  w1 in the same session (Demo), with Instr. off and on, to find which condition decides.

## 2026-12-07: reference b41 part A continued, Sh'mot Rishon (Exo 1:1–1:17), four styles

Source: tt-handoff/shots/b41/README.txt "PART A continued" (SHA256SUMS verified, all 9 exo files OK). TT6 6.0.422, fresh
launch per capture, Sh'mot / Shabbat, Rishon tab (A-exo-tabs.png: Exo. 1:1-1:17), first word, Play to end of Aliyah.
Gated in tests/corpus/speak-b41.test.ts as the 18 earlier b41 captures (copies tests/fixtures/golden/b41-exo-rishon-*.txt;
each with a positive control: sha256, bytes, first mark 0, last mark, mark count, style name, tab span).

| capture | style | bytes | marks | result |
|---|---|---|---|---|
| b41-exo-rishon-jac.txt | Ashkenazic - J.Jacobson | 27330 | 0..705 | byte for byte on arrival |
| b41-exo-rishon-spiro.txt | Ashkenazic - Spiro | 27720 | 0..718 | byte for byte on arrival |
| b41-exo-rishon-avery.txt | Ashkenazic - Avery/Binder | 27718 | 0..718 | byte for byte on arrival |
| b41-exo-rishon-wei.txt | Ashkenazic - Weisberg | 27720 | 0..718 | byte for byte on arrival |

No src change, no new rule, no pin. Red shown once: with the reading pointed at Sh'mot "Shabbat Triennial year 1" (Rishon
Exo 1:1–1:7) all 8 new tests failed (4 controls on the span, 4 byte gates); the existing style-swap red test covers the
4 new captures too. Halab and Chabad Exo, Leviticus, Numbers and the High Holiday style were not captured (reference paused).
Test matrix: 4 speech entries on the Exo row; self-check OK; headline EX 100, PA 12, IN 60, KD 1, TD 227 of 400 (was EX 99).

## 2026-12-07: ungated reference captures on disk, gated (m519 Casablanca, the MIDI batch's Pitch +12, the probe listings)

An inventory of every non-image file under tt-handoff/shots/*/, tt-handoff/speak/ and tt-handoff/midi/ against tests/
(sha256 or file name; a fixture copy counts when the test names the copy) found these never read by a test:

| capture | what | now |
|---|---|---|
| speak/m519-casablanca-rising-on.txt, -off.txt (one sha) | B'reisheet, every tab, Play from 1:1, Sephardic - Moroccan - Casablanca; taken for tt-cqx (the Rising box) only | GATE tests/corpus/speak-m519.test.ts, byte for byte after R-MONOSYLLABLE and R-EXTRA |
| midi/speak-F4-pitch12.txt | F4 on Gen 1:1 b'reishit at Pitch +12 tones (the MIDI batch, s1.markers F) | GATE speak-range-play.test.ts, byte for byte on arrival |
| shots/b35/per-verse-syllables.txt | the reference's listing of the Journeys probe, Weisberg bha5 + mm4 | rebuilt line for line from the gated base/probe pairs (speak-b35) |
| shots/b34/{wei,chabad}-bsh4-verse-runs.txt | the reference's per-verse runs of the Song probe | rebuilt from the pairs (speak-b34) |
| shots/b39/jac-bha5-verse-runs.txt, b35-weisberg-bha5-verse-runs-for-comparison.txt | the same for the Journeys probe | rebuilt from the pairs (speak-b39) |
| shots/b41/B-*.markers, midi/s1.markers | step time stamps of the MIDI runs | not speak strings; the logs they label are gated |
| midi/t1-first-test.log | the first ALSA trial (s1.log superseded it) | not gated (no README says what it played) |
| audio/m499-*.wav | rendered audio | not gated (no audio channel test) |
| audio/m499-audio-default.wav (first 139,444 samples) | the original's audio for m428 instr-on, up to mark 24 | GATE tests/dectalk/audio-m499-prefix.test.ts: m428-instr-on cut at mark 25 + `[_<300>]`, PCM sha256 of the prefix pinned from the WAV. An emulator-regression guard only (owner request: speak strings stay the parity technique) |

**m519, the first Casablanca string.** Before: first difference mark 19 (Gen 1:1 ha'arets), ours 7,782 marks against
8,078; 4 of 150 verses equal. Two causes, both a rule the data names, neither per word:
- **R-MONOSYLLABLE** (context.ts). Casablanca's SILLUQ has a DEFAULT `^d8 ^g8 e-3` and, after it, a context
  `MONOSYLLABLE="TRUE"` with `d8 g8 e-3` all main notes. We read MONOSYLLABLE as MONOSYLLABIC (C5: the stress on the
  first syllable), so the DEFAULT sang and A8 truncated its upbeats to `g` on the one pre-tonic syllable. The golden sings
  every silluq from the second context: ha'arets `HA d` (the R-ALLOC FILL), `'A d g`, `RETS e-` 652 (A2 moves the falling
  last note), marks 19–22; the milra y'hi-or `HI d`, `'OR d g e-` 978 (marks 97–100). So MONOSYLLABLE is no condition
  (it is the data's only use of that spelling; MONOSYLLABIC's 8 uses keep C5). 112 verses (73 + 39) cleared.
- **R-EXTRA** (allocate.ts). Casablanca's ETNACHTA is `^d8 ^c8 e-4 7-20 EXTRA="TRUE"`. We sang the 7- as a main note,
  so A2 moved it (falling) and nothing was copied. The golden: an EXTRA note is left out of A2/A3 and follows them on the
  word's last syllable: laylah `'LAY e-` 652, `LAH e-` 652 (the single main note copied, A3) then `7-` 122 (20 → 25 as a
  post-tonic note, t.), marks 166–168; on a milra word it follows on the stressed syllable as written: elohim
  `'HIM e-` 652, `7-` 163 (marks 8–9). 34 verses cleared. EXTRA is in 4 notes (Casablanca 1, Moroccan Idelsohn 3);
  docs/DATA-COVERAGE.md item 10 now lists CONTINUE only.

After both: byte for byte, 314,295 B, marks 0–8077. Neither rule can reach a gated style (no other style has MONOSYLLABLE
or EXTRA). Reds: the gate on the old code fails at mark 19; in the file, MONOSYLLABLE renamed MONOSYLLABIC fails at
mark 19 and EXTRA dropped fails at mark 167 (elohim sings alike either way).

**Pitch +12.** Same shape as m553-f4-rishon (its Pitch 0 twin, sha c017ee5b…), every Hz doubled: byte for byte with no
change. Red: "+11 tones" and no pitch fail.

**The probe listings** are the reference's own summaries of base/probe pairs already gated byte for byte; the checks rebuild
them (tests/helpers/probeListing.ts) and tie their vN to verses: b35's listing is exactly journeys.json's verses in each
span (v0 = the tab's first verse) and is the same, line for line, for Binder; b34's listed verses are all in the style's
Song table; b39's J.Jacobson runs are b35 Weisberg's verses without 10:17 (v6) with fewer syllables changed in each.
Reds: counted from 1, another style's pair.

## 2026-12-09: reference b63 gate (instrument note stream, 21 rows; Th04 speech)

`tests/corpus/instr-b63.test.ts` (88 tests), `tests/unit/text-b63.test.ts` (6). Details in docs/OBSERVED.md "reference batch
63". Two rules, each seen red: **R-DECHI-METEG-OWN** (stress.ts; without it the Th04 byte gate fails at mark 39) and
**R-INSTR-END-REST** (midi.ts; without it all nine tutor COMPLETE gates and the LEAD model check fail, and the new
midi.test.ts case). In-test reds: a semitone up, the Tefillah order, another Play's notes never match a log; the old
closing (off the note before) matches no tutor log. Pinned: the offs before a tutor Play's first note-on (tt-muha).

## 2026-12-10: R-KETIV-GAP-A6 (tt-wm2x, Ps 77:1; no reference batch)

**R-KETIV-GAP-A6 (`events.ts`, Tehillim)**: the unread ketiv that R-KETIV-GAP puts between a unit and the one before it
(only when the qere took the ketiv's read prefix, K1) also hides that unit from A6: the qere is not assimilated, and its
upbeats are compressed for its own pre-tonic syllables, the lent prefix's included (k), not k + 1. Ps 77:1
LA/M:]-NAC."71XA (A75L-*Y:DIYTW.N **Y:DW.T81W.N, REVIA GADOL `^f8 …` over (AL, Y:, DU: golden b69-6 and ps-book3 marks
4-6 `'AH<326>`, `Y AX<82>`, `D U<326>`. The arithmetic pins k = 3 exactly: f8 sings e (326) only at k <= 3 (k 3: 11.2 -> 11),
the shewa t (82) only at k >= 3 (k 2: 29, t. 122); with A6 (k 4) both full syllables were 13, s. 245. Ps 77:1 is the data's
only Psalm qere with a lent prefix after a conjunctive (21:2, 66:7, 92:16, 105:28, 126:4, 148:2 follow a disjunctive, so A6
is off for them either way), so no other capture moves. Rejected: R-KETIV-STRESS-LENGTH (a stressed lent prefix is not
counted in k): it also fits 77:1 (k 2 + A6 = 3) but turns 92:16 red (W:75 `V 'AX<82>` -> 122: the stressed lent shewa IS
counted). Scope: Tehillim, as R-KETIV-GAP's; no capture has a K1 qere after a conjunctive in another A6 style.
Ratchet: ps-book3 emptied (byte for byte), b69-6 a byte gate. Red: the rule off -> the b69-6 byte gate, the rule test and
the m5 book3 ratchet; the same words with no ketiv between (one maqaf word) sing 245 (in-test red).
