# M5 — Haftarah and Esther: rules learned from the reference captures

Golden: `tests/fixtures/golden/m5-1-haftarah-noach-ashk-default.txt` (43,086 B, 1,114 marks). It is the original app's
raw speak() string for Play on Noach / "Most Ashkenazim" haftarah (sedrot.xml `R1="ISA54:1-55:5"`, one part, 22
verses) in the default Haftarah style "Ashkenazic - Common Melody" (tropedef.xml TYPE="Haftarah": PITCHBEND -7,
AUDIOPITCHBEND 2, KEY A MINOR, ASSIMILATE_RHYTHM True). Voice config 207 (header `[:volume att 70] [:rate 97]`, no
voice block).

Gate: `tests/corpus/speak-haftarah.test.ts`. It builds the string as Play does (default style for the TYPE,
`generatorChant`: one part, END_OF_ALIYAH at its end, CAPTURE_207) and compares byte for byte. Status: **byte-identical**
(1,114 / 1,114 marks, header and trailer). There is no ratchet because nothing is left to list. Red checks: PITCHBEND
dropped fails at mark 0. ASSIMILATE_RHYTHM off fails at mark 19. No END_OF_ALIYAH fails at mark 1097.

Progress: before these rules, 17 / 1,114 marks were equal at the same index (we had 1,111 marks). After H1 alone,
126 were equal by index (970 by verse alignment). After H1–H5, all 1,114 are equal. The Torah gates (speak-golden in
both configs, 7,832 marks; melody-golden; syllables-golden) stayed green after every change.

## H1 — PITCHBEND enters the transposition (`melody/pitch.ts transposition`)

T = voiceAdj + pitch control + **PITCHBEND** + AUDIOPITCHBEND. Without PITCHBEND every pitch came out exactly
7 semitones high: mark 0 was ours `R <0,247>` against golden `R <0,165>`, and 247/165 = 2^(7/12). With T = −7 + 2 = −5,
all 1,114 pitches match. The Torah Common Melody has PITCHBEND 0, so the Torah string does not change. KEY still does
not enter (it only sets spelling).

## H2 — A6 ASSIMILATE_RHYTHM: upbeats after a conjunctive compress as k + 1 (`melody/allocate.ts`, `events.ts`)

When the style has `ASSIMILATE_RHYTHM="True"` (case ignored) and the **previous unit is not a disjunctive** (a
conjunctive runs on into this word, on the previous word or earlier on the same word), the upbeat compression
`Round(d·(1+(k−1)/5))` (×3 on a shewa) uses k + 1 instead of k (k = pre-tonic syllables). Rule id `A6`.

Evidence: every upbeat unit in the capture was tested against every compression count from 1 to 9.
- 17 units admit **only k + 1**, and every one follows a conjunctive. Examples: marks 19–20 (54:1 W:/CAH:ALIY,
  PASHTA after MAPACH: `t s. s.`, where k gives `t e e`), mark 49 (54:1 B:(W.LF73H, TIPCHA after MERCHA: shewa `t`,
  where k gives `t.`), mark 86/88 (54:2 MI$:K.:NOWTA91Y/IK:, TEVIR after DARGA), 54:4 w12/w14, 54:6 w7, 54:7 w4,
  54:10 w9/w13, 54:14 w6 (KADMA earlier on the same word), 55:1 w16, 55:2 w1/w5, 55:3 w1/w6, 55:4 w2, 55:5 w5.
- 30 units admit **only k**, and every one follows a disjunctive or the start of a verse after SILLUQ.
- The other 147 units fit both counts.

The same word shows both behaviours: NAP:$/:KE92M (55:3, ETNACHTA after MUNACH) is k + 1, while NAP:$/:KE75M (55:2,
SILLUQ after TIPCHA) is k. So this is a rule about the phrase, not about the word. The first unit of a part (no
previous unit) is left at k. That case is UNVERIFIED: the capture has one such unit, and it fits both counts.

## H3 — A7: more upbeats than pre-tonic syllables form a melisma on the first (`melody/allocate.ts`)

When u upbeats meet k < u pre-tonic syllables, the first pre-tonic syllable sings the first u − k + 1 upbeats as a
melisma, and the rest get one each. Evidence: marks 130–131 (54:3 T.IP:RO92CIY, ETNACHTA `^a8 ^C8 E6 D8`, one
pre-tonic syllable TIF): golden `T IY<326,165>-` `IY<326,196>F`. Before this rule we dropped the `a` upbeat. The same
shape fixed 54:5 and 54:17, which were 1 mark short. Only k = 1 is observed. The split for k ≥ 2 with u > k is
UNVERIFIED.

## H4 — chatef qamats is `O1` (`syllables/vowelSound.ts`, also `staff/translit.ts`, `speak/generate.ts` SOUND_CLASS)

`:F` reads DECtalk `O1`, matching `:A` → A1 and `:E` → E1. Evidence: mark 70 (54:2 )FH:FL/"81K: → golden `H O1`;
ours was `H O`). Gen 1–6 has no `:F`, so the Torah gates are unaffected. Lyrics spell O1 as `o`. In the 147 glottal
mode, O1 is classed with O (UNVERIFIED: by analogy with A1/E1).

## H5 — S4b: a qadma before another accent on the same word is a secondary stress (`syllables/stress.ts`)

S4 already covered munach (74) before zakef katon (80) on one word: such an accent sets no stress and counts as a
meteg. Qadma (63) behaves the same before any later stress-bearing accent on the word. Evidence: haftarah marks
656–657 (54:14 W./MI63/M.:XIT.F80H]N). The qadma's notes on MI are golden `M IY<489,247>-` and `IY<326,220>`, with no
`'`. Esther widens the rule across a maqaf and to other following accents: 1:4 W:/)E63T-Y:QF80R (mark 205),
3:3 WA/Y.O63)M:R61W. (mark 3433), 6:5 (mark 6973). Gen 1–6 has no qadma before another accent on one word.

## M4 — a bare vav after O with a quiescent alef between is silent (`speak/generate.ts`)

M2 already silenced a bare vav right after O or IY (holam male). It is also silent when a vowelless alef stands
between it and the O. Evidence: mark 128 (54:3 W./&:MO73)WL): golden `M 'O <489,220>JH<10,>L`, ours was `…JH<10,>V L`.
The alef keeps its glottal `JH<10,>`.

## END_OF_ALIYAH, END_OF_CHAPTER (bead tt-b28)

END_OF_ALIYAH applies to a haftarah part. Red check (c): without it, the closing phrase of 55:5 differs from mark 1097
on (pitches, and 3 marks fewer). The part crosses the chapter end at Isa 54:17 → 55:1, but the Haftarah Common Melody
style has **no** END_OF_CHAPTER or END_OF_BOOK context at all. So the capture says nothing either way about tt-b28. It
is byte-identical with `endOfChapter: false`, which is consistent with both readings.

# Esther (m5-2)

Golden: `tests/fixtures/golden/m5-2-esther-default.txt` (12,520 marks, 167 verse segments). It is Play on Megillat
Esther with all ten chapter tabs ticked, so one call crosses every chapter end. Style: "Ashkenazic - Binder: No
detours " (tropedef megillot.xml: PITCHBEND +4, no AUDIOPITCHBEND, KEY C Minor, ASSIMILATE_RHYTHM True). 207 header.

Gate: `tests/corpus/speak-esther.test.ts`. The call is the option's chapter tabs (`tabParts`) in order, one speak()
call, END_OF_CHAPTER at each tab's end, and no END_OF_ALIYAH. It is a by-verse ratchet against
`tests/fixtures/golden/m5-2-esther-known-diffs.json`. Status: **164 of 167 verses byte-identical**; 12,438 of
12,520 golden marks match by verse. The 3 remaining verses are 6:13 (1 mark), 7:9 (1 mark, E6), and 9:27 (one
mark too many, so 80 positions differ). Red checks: no END_OF_CHAPTER gives a new diff at 1:22. END_OF_ALIYAH on the last tab gives one
at 10:3. ASSIMILATE_RHYTHM off gives one at 1:1.

Progress: after the haftarah rules, 11,658 marks matched by verse and all 167 verses differed. H1 (PITCHBEND) and H2
(A6) already held for Esther. The rules below fixed the rest.

## E1 — TROPE_GROUP: SOF_PASUK, and the enclosing clause (`melody/context.ts`, `units.ts outerHead`)

- `TROPE_GROUP="SOF_PASUK"` names the SILLUQ group. Before this rule our group head was "SILLUQ" and nothing matched
  that value.
- A unit belongs to its group head's clause (`groupHead`) **and** to the clause that encloses it (`outerHead`):
  the next head after it of a higher rank (rank 1 SILLUQ/ETNACHTA, 2 the kings, 3 REVIA/PASHTA/TEVIR/ZARKA/YETIV,
  4 the rest). Kings other than TIPCHA, and the emperors, have no enclosing clause.
- Evidence:
  - TIPCHA before SILLUQ takes the SOF_PASUK context (`g g c`) in every verse. Example: 1:1 marks 50–51, golden
    `'AH<326,247>-` `'AH<326,165>`; the DEFAULT context gave 329/247.
  - A MUNACH in a PASHTA clause inside a ZAKEF_KATON clause takes the ZAKEF_KATON-group melody `2- f d f`: 6:10
    mark 7352, 7:2 mark 7759, 7:5 mark 7997, 9:15 mark 10861, 9:19 mark 11215, 9:21 mark 11369.
- Why the limits:
  - A plain "next head" outer head sent a MUNACH before ETNACHTA into the ZAKEF_KATON group (wrong: 2:6, 3:2, 4:13,
    6:10 mark 7395, 8:4, 9:25, 9:26).
  - Letting SEGOL reach ETNACHTA sent a SEGOL-clause MUNACH into the ETNACHTA group (wrong: 2:9 mark 2139, 5:14
    mark 6577).
- The ranks beyond these cases are UNVERIFIED. The Torah Common Melody has no SOF_PASUK group context, and its
  other group contexts are unchanged (Torah gates green).

## E2 — END_OF_CHAPTER applies (bead tt-b28) (`units.ts`, `events.ts`, `SpeakPart.endOfChapter`)

A verse that ends its chapter gets END_OF_CHAPTER on the same extent as END_OF_ALIYAH: the closing TIPCHA + SILLUQ
clauses after the last other disjunctive. Inside one melody call, a verse followed by another chapter counts as a
chapter end. For the last verse of a part, the caller says so (`endOfChapter`).

Evidence: 1:22, golden marks 1516–1527. The TIPCHA sings the END_OF_CHAPTER cadence: upbeat C on UM DA, then
`C b- a- g f e f g f c` = 329 293 261 247 220 207 220 247 220 165. With END_OF_CHAPTER off this verse is 8 marks
short. All ten chapter ends (1:22 2:23 3:15 4:17 5:14 6:14 7:10 8:17 9:32 10:3) match with it on. The megillot file
has 25 END_OF_CHAPTER contexts; tropedef.xml (Torah, Haftarah) has none, so the Torah gates cannot see this rule.

## E3 — no END_OF_ALIYAH at the end of the Esther call

The golden closing phrase of 10:3 (mark 12499 on) is the plain MERCHA `g g` before TIPCHA. END_OF_ALIYAH would give
`a- g f`. The haftarah capture does apply END_OF_ALIYAH (red (c) there). UNVERIFIED: whether a single Esther tab, or
the multi-tab call, ever sets it. `generatorChant` (src/ui/chant.ts) still sets END_OF_ALIYAH on every part and has
no END_OF_CHAPTER. UI follow-up: bead tt-b28 notes.

## E4 — chatef qamats reads O1 under any letter (`syllables/syllabify.ts` V3b)

V3 ("a chatef under a non-guttural reads AX, a vocal shewa") does not hold for chatef qamats. MFR:D.:FKAY (Mordechai,
about 45 verses) is golden `DD O1`, full length (326/245/163 as an ordinary pre-tonic syllable, not the shewa ×3).
Example: 2:5 mark 1842. Chatef patach and segol under a non-guttural are unchanged (Gen 1–6 evidence).

## E5 — S4b widened

See H5: a qadma before any later accent on the word, across a maqaf too.

## E6 — KARNEI_FARAH rest is `s` (applied 2026-12-05, bead tt-eej: see the end of this file)

7:9 HFMF84N]L, mark 8375: golden `JH<163,>`; the fallback gives `e`. The rest table is shared with Torah
(Num 34:16–35:8 has a KARNEI_FARAH), so applying it changes the pinned diagnostics in
`tests/fixtures/golden/m5-type-diagnostics.json` and tests/corpus/melody-smoke.test.ts. Those files belong to the
parallel UI/corpus work. To apply it, add `KARNEI_FARAH: 's'` to REST_AFTER, regenerate that fixture, and drop the
KARNEI_FARAH line from melody-smoke.

## E7 — W6b: a shewa after a companion-placed stress follows W7 (`syllables/syllabify.ts`)

W6 ("a shewa after the stressed vowel is silent") does not apply when that stress was placed by a pre- or
postpositive accent's companion. 6:13 WA/Y.O24)M:RW.04: golden `YO | M AX | RU` (mark 7576 is `M AX`), so the shewa
is vocal after the long holam (W7).

## E8 — two letter rules (`speak/generate.ts`)

- Mappiq he under a furtive patach is `HHHHAL` too. 5:14 G.FBO74H.A, mark 6580: `AH<326,247>HHHHAL<0,247>`.
- M1b: a yod mater after IY is sounded before a vowelled vav (it was already sounded before a bare vav). 8:9
  SIYWF81N, mark 9179: `S IY<245,247>Y <0,247>`.

## Remaining (the ratchet)

- 7:9 mark 8375: E6. FIXED 2026-12-05 (tt-eej).
- 6:13 mark 7576: a post-tonic vocal shewa. Golden `M AX<82>` then `R U<652>`; we give the moved note to the shewa
  (R-ALLOC-PT-SHEWA). FIXED by A11 (docs/M5-GATES.md): only the last post-tonic syllable takes the note in full.
- 9:27 from mark 11838 (HA/Y.:HW.DIYM04=05, TELISHA_KETANA before a paseq, right after a ketiv/qere): golden has no
  A6 compression and drops the final b-4 (R-PASEQ-TK). One case each.

## 2026-12-05 — E6 applied: KARNEI_FARAH rests `s` (bead tt-eej)

`REST_AFTER.KARNEI_FARAH = 's'` (163 ms) in `src/core/melody/rests.ts`. Golden: Esther 7:9 HFMF84N]L, mark 8375
`JH<163,>` (m5-2-esther-default.txt). The table is shared, so Torah's one KARNEI_FARAH (Num 35:5 B.F75/)AM.F84H, in
the NUM34:16-35:8 and NUM35:1-35:8 tabs) rests `s` too: UNVERIFIED for Torah (no Torah capture has it). 7:9 left the
Esther ratchet (`m5-2-esther-known-diffs.json`; 9:27 is the one entry left). The three `no rest length for
KARNEI_FARAH` lines left `m5-type-diagnostics.json` (regenerated with TT_UPDATE_RATCHET=1: NUM34:16-35:8,
NUM35:1-35:8, EST7:1-7:10), and the one in melody-smoke's diagnostic list went. Red: with the old table and the new
fixtures the Esther ratchet fails with a new `est 7:9 … [JH<326,>-]` (golden `[JH<163,>-]`); with the new table and the
old fixture melody-types fails on the two NUM lines.
