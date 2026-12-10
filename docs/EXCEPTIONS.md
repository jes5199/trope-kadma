# One-off exceptions log

jes (2026-12-10): "we need a place to log one-off exceptions, 1) in case we notice a pattern in them later 2) to double
check with ghidra or something later".

This file records each place where the original does something that only one word (or a handful) in the whole text
shows. That covers two kinds of case:
- we wrote a narrow rule for it, which is a port of observed behaviour and is not proven general;
- we keep it as a known difference, because nothing in the written text tells it apart from words that behave the
  other way.

The bar for keeping a sung or pronunciation difference is high (CLAUDE.md). Most entries are therefore "narrow rule,
unproven scope", not "kept".

**For a binary-analysis check (someone on the original's side of the clean-room wall).** Each entry says:
- what to feed the original;
- what it does;
- the question to answer.

All of it is stated in terms of the original's own inputs and outputs. You need nothing from this repo's code:
- **The word** is spelled as it appears in the original's content file `readings.jsonl` (its own encoding).
- **Every capture** is a speak string (the DECtalk text the original sends, with index marks). It is in
  `tests/fixtures/golden/<golden id>.txt` and also in the reference's handoff folders.
- **The question** is always a behavioural one, e.g. "is this word handled by a table or list of specific words, or by
  a test on some feature of the word, and which feature?".

What can come back (jes ruling, owner request, "yes we can port descriptions of algorithms"): the analyst's own description
of the algorithm (prose or pseudocode) and any data found (e.g. a word list's contents), written on the other side of
the wall. Not the decompiled text itself; this side never reads the binary or its decompilation (CLAUDE.md, CLEAN-ROOM
WALL). No analysis is tasked yet.

**Status values:**
- **open**: no rule yet, or two hypotheses not yet decided.
- **narrow rule**: a rule is shipped, but its scope is a guess.
- **resolved**: a capture or a check has decided it.
- **kept per-word**: a known difference we keep, with no feature to tell it apart.

Add an entry whenever a rule reaches fewer than about five words in the whole text, or a known difference is kept.
Update the status when a capture settles it.

---

## E1. Ps 16:5 M:NFT- ("my portion"): the qamats read "ah"
- **Status:** kept per-word (bead tt-6xne); tav hypothesis refuted by qa1 item 2.
- **Setting:** Sephardic - Syrian (Tehillim), default accent.
- **Golden:** ps-book1 (Book 1 whole), marks 5086-5113.
- **What the original does:** `N AH T` (qamats gadol).
- **What our rule does:** `N O T` (qamats qatan, because the syllable is unstressed and closed before a maqaf).
- **Why it is an exception:** the same written shape (a qamats in a closed, unstressed syllable before a maqaf, in the
  same melody) reads "o" in six other captured Psalms words: 89:48 Z:KFR-, 145:8 W./G:DFL-, 25:7, 74:18, 37:37 and 37:3.
  Across Psalms the shape reads "o" 27 times and "ah" 3 times. Only the letters differ.
- **Hypotheses:**
  - (a) a per-word list in the original;
  - (b) a feature of the letters, e.g. the closing letter tav, or nun before it. **Refuted for the tav** by qa1 item 2.
- **Settling capture (done):** reference batch qa1 item 2, golden qa1-2-1sa11_1 (custom reading, type Haftarah, Reading 1 =
  1SA11:1-11:1, Common Melody, blank accent, toolbar Play from w1; marks 0..67). 1Sa 11:1 K.:RFT-L/F71NW. (the same
  shape, closed by a tav) is sung `[K <0,220>AX<122,220> ][R <0,220>O <326,220>T <0,220> ]` (marks 51-52): `R O`, qatan,
  as our rule. The whole capture is byte for byte with our engine, with no change (tests/corpus/speak-qa1.test.ts). So a
  closing tav does not make the qamats gadol; (a) stands, or a feature not yet named (the nun before the qamats, the word
  being a construct noun). No capture asked for now.
- **Binary question:** does the original read the qamats of M:NFT- by looking the word up, or by a test, and if a test,
  on which letters?

## E2. Ps 141:6 W:/$FM:(71W. ("and they heard"): the qamats before a spoken shewa in a word ending in -u
- **Status:** resolved, hypothesis (b), by qa1 item 1. The rule is now R-QAMATS-SHEWA-U (it replaces
  R-QAMATS-SHEWA-PSALM, 124ad28): the book was not the feature.
- **Goldens:**
  - ps-book5 Ps 141:6 (Syrian) reads `SH AH` (mark 14984; b71-1 mark 206, the same).
  - qa1-1 Isa 29:18 W:/$FM:(94W. (custom reading, type Haftarah, Reading 1 = ISA29:18-29:18, Common Melody, blank
    accent, toolbar Play from w1; marks 0..48) reads `[SH<0,220>AH<326,220> ]` (mark 1).
  - b66-6 1Sa 15:14 B.:/)FZ:NF92Y (Haftarah, Common Melody) reads `JH O` (mark 811).
- **Shape:** each word has a qamats (no meteg, no hint, unstressed) right before a bare shewa that is read spoken: the
  shewa is not under a guttural, and the letter after it has no dagesh and carries a full vowel or is a shureq's onset.
- **The rule, stated on the written text:** that qamats is gadol when the letter after the shewa'd letter is bare and is
  followed by a shureq W. that is the word's last letter (the -u ending: W:/$FM:(W., $FM:(W., the shureq after (). Else it
  is qatan. In 1Sa 15:14 the letter after the shewa'd Z is N with its own qamats (NF92Y), so it stays `O`. The test is on
  the whole word: a -u ending before a maqaf (1Ki 8:50 P.F$:(W.-, 2Sa 7:23 HFL:K75W.-, Eze 36:5 NFT:N75W.-, all
  uncaptured) does not count and reads `O`; a capture of one of those would say whether the sub-word is the unit.
- **Reach:** 64 words in the whole text, 63 outside Psalms (58 written forms, in 1Sa, 2Ki, Amo, Eze, Hos, Isa, Jer, Jos,
  Mic, Neh, Zec), all read `O` before and `AH` now; captured: Ps 141:6 and Isa 29:18 only. The earlier estimate (37) is not
  reproduced; this is the count of the rule as written (tests/corpus/syllables-qamats-psalms.test.ts pins the list).
- **Hypotheses (settled):**
  - (a) the book or melody, Tehillim vs Prophets: refuted, Isa 29:18 in Common Melody reads `SH AH`;
  - (b) the -u ending, in every book: confirmed.
- **Red/green:** the qa1-1 byte gate is red on the old engine (first difference at mark 1, `SH O`), green with R-QAMATS-SHEWA-U.
- **Binary question (still worth asking):** is the original's test the written -u ending, a verb-form test, or the
  syllable after the shewa being the word's last?

## E3. Ps 51:12 B.:RF)- ("create"): a silent alef before a maqaf, read "o" (Psalms)
- **Status:** narrow rule, R-QAMATS-ALEF-MAQAF (124ad28).
- **Golden:** ps-book2, `R O<326,174>`.
- **Pattern:** a quiescent alef closing a sub-word before a maqaf, after a spoken shewa, reads qatan in Psalms.
- **Counterevidence:** 23 other captured alef-before-maqaf cases read "ah": 22 outside Psalms, and Ps 50:1, which has a
  silent shewa. 2Ki 4:15 reads `R AH`.
- **Binary question:** the same as E2. Is it the book, or something about this word?
- **Checked after qa1 (2026-12-10): stays Psalms-scoped.** Without the book scope the rule would read 2Ki 4:15
  Q:RF)-L/F92H. qatan, but golden b53-5b sings it `[R <0,196>AH<326,196>JH<10,> ]` (mark 856, Haftarah): the same written
  shape (a word-initial letter with a spoken shewa, R, qamats, quiescent alef, maqaf) reads `R AH` there and `R O` in Ps
  51:12. Nothing in the text tells them apart but the book (or the letters B. vs Q), so the scope stays.

## E4. Ps 55:19 and 55:22 Q:ARFB- ("approach"): after a hataf patah, read "ah"
- **Status:** narrow rule, R-QAMATS-CHATEF-MAQAF (124ad28). It reaches these two words only.
- **Golden:** ps-book2, `R AH V` in both.
- **Contrast:** after a plain shewa the same shape reads "o" in 5 captured verses. 74:5 B.I75/S:ABFK:- stays "o"; its
  closing kaf has a shewa.
- **Binary question:** does the hataf patah decide it?

## E5. Ps 68:21 W:/L"/YHWI71H: the divine name read Elohim, after a vowelled prefix
- **Status:** narrow rule, R-NAME-ELOHIM-PREFIX (9bb9453). It is the only word of its class in the text.
- **Goldens:**
  - b36-3 (Ps 68, default accent), marks 688-692.
  - dn1 items 4, 8, 12, 16, 20 and 24 (the six other accents).
- **What the original does:** `V AX | L EY | E1 | L O | H 'IY M`. The prefix keeps its tsere as its own syllable, and
  the name's E is a syllable of its own.
- **What a general reading would do:** merge the prefix vowel into the name, as the original does before Adonai (LA/YHWFH
  `L A1`, 485 words).
- **Binary question:** is Elohim-read YHWH after a prefix handled by its own branch, by a table entry, or as the plain
  consequence of how the yod with no vowel is treated?

## E6. Ps 26:1 W./BA/YHWF71H: the conjunction, the prefix and the name's first syllable sung in one note
- **Status:** narrow rule, R-NAME-SHUREQ-PREFIX (9bb9453). It is the only word in the text it reaches.
- **Goldens:**
  - ps-book1.
  - b65b-2 (Ps 26 as the call's first verse).
- **What the original does:** `U B A1<0,147>` in one mark, then `D O`. It is the only mark with two vowels in all 521
  goldens.
- **Contrast:** Ps 98:4 HFRI79Y(W. LA/YHWFH (the shureq ends the word before) sings `U | L A1` (m506-book4).
- **Binary question:** is the one-mark `U B A1` a deliberate rule, or an artefact of how the original splits syllables
  (e.g. the shureq taken as the prefix's onset)?

## E7. Eze 36:4 14Y:HWIH: a divine name with a telisha gedola and no companion
- **Status:** narrow rule, R-NAME-PREPOS-FIRST (01b93ea). It is the only such word in the readings.
- **Golden:** b65-8 (custom chapter EZE36:1-36:38, Common Melody, Play to end of Verse from 36:4 w1), marks 243-248.
- **What the original does:** the whole telisha gedola melody (six notes) is sung on the name's first syllable E1, and
  nothing of LO-HIM.
- **What a general reading would do:** sing the name whole, as it does with the companion accent or a postpositive.
- **Binary question:** does the original drop the name's later syllables because of the prepositive accent with no
  companion, or because of something about the name?

## E8. Ps 118:16 13Y:HWFH: a divine name with a dechi and no companion
- **Status:** open, a known difference still in the ratchet (m5-gates-known-diffs.json).
- **Golden:** ps-book5, marks 4727-4750.
- **What the original does:** `D O<326> | N 'AH<652>Y`, the stress on the name's last syllable.
- **What our rule does:** `D 'O<652> | N AH<489>`, the stress on its first syllable (a prepositive with no companion
  stresses its own letter).
- **Conflict with E7:** E7's telisha gedola puts everything on the first syllable; this dechi keeps the normal last
  syllable stress. Ps 118:16 is the only other name in the text with a prepositive accent and no companion.
- **Hypotheses:**
  - (a) the dechi does not move the stress;
  - (b) Adonai vs Elohim reading decides it. E7 is Elohim, this is Adonai.
- **Binary question:** which feature decides?

## E9. The glued `=` at a word's start: a note with no sound
- **Status:** resolved, R-GAP-SYLLABLE (b53 5c). Three positive words and one negative word.
- **Positive words:**
  - Ps 68:36 =B.FR71W.K: (b51-3, b53-5c);
  - Ps 127:1 =)IM- and =$F70W:]- (m5 gates).
- **What the original does:** a note with no phonemes, `[<0,hz><ms,hz><0,hz> ]`.
- **Negative:** Ps 78:31 =W./BAXW.R"73Y (ps-book3) sings no note, because the `=` comes before a shureq vav.
- **Binary question:** is the empty note a deliberate rule, or the original treating `=` as a silent letter?

## E10. Ps 77:1 (A75L-*Y:DIYTW.N: a prefix lent to the qere
- **Status:** a fix is shipping now (bead tt-wm2x). It is the same family as Lam 2:13 MF75H- (R-KETIV-STRESS).
- **Goldens:**
  - ps-book3 (Book 3 whole).
  - b69-6 (Ps 77 whole).
- **What the original does:** the stressed `'AH<326>`, at full length.
- **What we did:** `'AH<245>`, compressed by the qere's upbeats.

## E11. Ps 34:10 Y:R74)W. ("fear"): the resh after a vocal shewa opens the next syllable
- **Status:** narrow rule, R-SHEWA-OPEN (bead tt-ymiu). It moves a letter in four words of the data.
- **Golden:** ps-book1 (Book 1 whole), marks 14300-14301.
- **What the original does:** `Y AX<122,147> | R JH 'U`. The resh, which has no vowel, starts the next syllable.
- **What we did:** `Y AX R | JH 'U`. The resh closed the shewa's syllable, so that syllable took the munach's 174 Hz.
- **The rule:** a vocal shewa's syllable is open. The vowelless letters after it go to the next syllable's onset.
- **Evidence:** across all 521 goldens, no `AX` mark has a coda (45,882 marks end ` ]` and 179 end `-]`).
- **Reach:** 34:10 and 1Sa 12:24 Y:R74)W. (the same word), plus Gen 45:14 (AL-CAW.:)R"71Y and Jud 5:30 L:/CAW.:)R"71Y.
  In the last two a quiescent alef moves, so the glottal `JH` moves from the `V AX` mark to the `R EY` mark. None of the
  three is captured. No golden has a mark that starts with `JH` and then a consonant, so the alef case is unverified.
- **Settling capture:** Gen 45:14 (Vayigash) in any Torah style. `V AX | JH R EY` means the rule holds for the alef too;
  `V AX JH | R EY` means only a sounded letter moves.
- **Binary question:** does the original give a vocal shewa's syllable no coda at all? Or does it attach a vowelless
  letter to the following vowel in some other way?

## E12. Ps 39:5 )"11D:(]+F81H ("let me know"): the shewa after the mugrash's own letter is silent
- **Status:** narrow rule, R-SHEWA-MUGRASH (bead tt-ymiu). It changes one word: 39:5.
- **Golden:** ps-book1, marks 17662-17663.
- **What the original does:** `JH EY D | 'O`. The shewa under the dalet is silent.
- **What we did:** `JH EY | D AX`. W7 reads a shewa after a tsere as vocal.
- **The rule:** in Psalms, a shewa on the letter right after the letter whose vowel carries the mugrash (11) is silent.
- **Evidence:** the data writes `]+` (vocal) on every other such shewa that is spoken: 5 after a tsere, 7 after a holam
  haser, 17 after a qamats. A hint is needed only if the unhinted default is silent.
  - Ps 78:19 11$UL:XF81N `SH U L` is silent.
  - The rule does not apply with a letter between (holam male): 8:2 and 45:4 HO11WD:/KF81, 31:16, 35:25 and 78:53. All are
    captured and vocal.
  - It does not apply with the mugrash on another letter: 119:125 W:11/)"D:(F81H, the same word, captured and vocal.
  - It does not apply with a meteg: Gen 42:34 W:/)"75D:(F81H, vocal.
- **Rejected hypothesis:** "a shewa before a qamats qatan is silent". It also reaches only 39:5, but it explains none of
  the `]+` hints.
- **Binary question:** does the mugrash close its syllable, as a stress would? Or does the original read the `]+` on
  the ayin for the shewa?

## E13. Ps 59:1 LA/M:NAC."74XA ("for the conductor"), the only one of 55 without `]-`: the mem's shewa read vocal
- **Status:** narrow rule, R-SHEWA-ARTICLE widened (W9p; bead tt-ymiu). It reaches one word: 59:1.
- **Golden:** ps-book2 (Book 2 whole), marks 7839-7841.
- **What the original does:** `L AH | M AX<82> | N AH`.
- **What we did:** `L AH M | N AH`. That is one mark short, so every later mark in ps-book2 was numbered off.
- **The rule:** W9 (an undoubled mem after the article's patach is vocal when the next syllable is closed by a doubled
  letter with tsere, the piel participle) also applies after the prepositions LA/, BA/ and KA/. Each of these holds the
  article in its patach.
- **Evidence:**
  - The data writes `M:]-` (silent) on the other 54 LA/M:NAC."XA, a hint it needs only if the unhinted word reads vocal.
  - The word is silent where nothing is doubled: Jer 9:16 LA/M:QOWN:NO73WT (b25-3c/3d), Mal 3:5 W./BA/M:NF74):API80YM
    (m408), and Ps 69:21 W:11/LA/M:NAX:AMI81YM.
- **Binary question:** does the original read the shewa after a patach prefix by the shape of the next syllable (the
  W9 test)? Or does it read every unhinted shewa after a patach prefix that is not a yod as vocal?

## Still-open Psalms differences (the m5 ratchet: tests/fixtures/golden/m5-gates-known-diffs.json)
Each one is in Sephardic - Syrian, in the whole-book goldens. They are listed here so a pattern across them can be seen;
they are not yet known to be one-offs.

| Verse | Word | Original | Ours | Kind |
|---|---|---|---|---|
| 42:5 | (AD-B."71YT | MERCHA `B 'EY<326,147>` | DEFAULT `^d8 e8` (165) | oleh ve-yored grouping |
| 50:23 | Y:75KA60B.:DF71N/:NIY | `B AX<122,174>` | `B AX<82>` | the upbeat after an oleh on the same word |
| 69:15 | W./MI/M.A73(:AMAQ."Y | upbeats `U<489>` | 652 | upbeat length |
| 106:39 | B.:/MA71(AL:L"Y/HE75M | `AL AH<326>` | `AH<245>` | silluq upbeats |
| 125:3 | LO)-YI$:L:X73W. | DEFAULT `^d8 d8` | SOF_PASUK `^d4 d4` | trope group |
| 137:7 | the unit after YO70WM | `H AH<326,165>` | 147 Hz | pitch |
| 137:9 | W:/NIP."64C | `V AX<122>` | `V AX<82>` | the upbeat after a shalshelet |
