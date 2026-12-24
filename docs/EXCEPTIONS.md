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
- **Status:** narrow rule, R-QAMATS-NUN-MAQAF (syllabify.ts Q1n, 2026-12-12; bead tt-6xne): a qamats under a nun,
  closed by a bare letter before a maqaf, is gadol. Reach over the whole data: 16:5 alone. Tav hypothesis refuted by qa1
  item 2. Was kept per-word; under the HIGH bar (CLAUDE.md) a letter feature that no captured word contradicts is a rule.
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
- **Why the nun:** of the captured qamats-closed-before-maqaf words, the gadol ones are M:NFT- (nun) and Q:ARFB- (after a
  chatef: E4); every qatan one has another letter under its qamats (Z:KFR- kaf, G:DFL- dalet, $:MFR- mem, $:KFN- kaf,
  K.:RFT- resh). The data has no other qamats under a nun closed by a non-quiescent letter before a maqaf (T.:NFH-, NF)-
  … end in a quiescent he or alef, gadol by Q2 anyway), so the rule changes no other word.
- **Binary question:** does the original read the qamats of M:NFT- by looking the word up, or by a test, and if a test,
  on which letters (the nun, or something else such as the word being a construct noun)?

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
  the whole word: a -u ending before a maqaf (1Ki 8:50 P.F$:(W.-, 2Sa 7:23 HFL:K75W.-, Eze 36:5 NFT:N75W.-) does not
  count and reads `O`.
- **Boundary resolved by qa2 (2026-12-10):** qa2-1 1Ki 8:50 P.F$:(W.-B/F92K: (custom reading, type Haftarah, Reading 1 =
  1KI8:50-8:50, Common Melody, blank accent, toolbar Play from w1; marks 0..65) sings `[P <0,196>O <245,196> ]` (marks
  28-30 `P O | SH AX | U`). The unit is the whole word, not the sub-word before the maqaf: our engine read `O` already
  and the gate is byte for byte with no change (speak-qa2). Without the maqaf the same letters P.F$:(W. read `AH` (the
  red control). 2Sa 7:23 and Eze 36:5 follow by the same rule (uncaptured).
- **Reach:** 64 words in the whole text, 63 outside Psalms (58 written forms, in 1Sa, 2Ki, Amo, Eze, Hos, Isa, Jer, Jos,
  Mic, Neh, Zec), all read `O` before and `AH` now; captured: Ps 141:6 and Isa 29:18 only. The earlier estimate (37) is not
  reproduced; this is the count of the rule as written (tests/corpus/syllables-qamats-psalms.test.ts pins the list).
- **Hypotheses (settled):**
  - (a) the book or melody, Tehillim vs Prophets: refuted, Isa 29:18 in Common Melody reads `SH AH`;
  - (b) the -u ending, in every book: confirmed.
- **Red/green:** the qa1-1 byte gate is red on the old engine (first difference at mark 1, `SH O`), green with R-QAMATS-SHEWA-U.
  The qa2-1 gate is green on the engine as it stood (the maqaf boundary needed no change).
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
- **Status:** narrow rule, R-DECHI-SHEWA-OWN (fix-psalms-melody). It is the only such word in the readings.
- **Golden:** ps-book5, marks 4727-4750 (4729-4731 the name).
- **What the original does:** `AL A1 | D O<326> | N 'AH<652>Y`, the stress on the name's last syllable.
- **What we did:** `D 'O<652> | N AH<489>`. A prepositive with no companion stresses its own letter (S2); the yod has
  only a shewa, so the stress went to the next vowel.
- **The rule:** a dechi (13) with no companion, on a letter that has a shewa (no vowel of its own to stress), leaves the
  word its last-vowel stress. Every other dechi with no companion in the data (all in Psalms) sits on a full
  vowel and still stresses it; 104:9 &AM:T.F is S2c's (the 75 of the word before).
- **Reconciled with E7:** E7's telisha gedola (14) on Eze 36:4 14Y:HWIH sings the whole melody on the yod's syllable and
  mutes the rest (R-NAME-PREPOS-FIRST); that rule leaves the dechi out. The two names differ in three ways at once (the
  accent: telisha gedola vs dechi; the reading: Elohim vs Adonai; the book: Prophets vs Psalms), and each is the only
  word of its kind, so the rules are written on the accent, the one feature the written text gives a reason for.
- **Hypotheses still open:**
  - (a) the accent decides (our rules);
  - (b) the reading decides: Elohim is sung on its first syllable, Adonai keeps its stress.
- **Settling capture:** none exists in the data. A custom reading cannot change the accent, so only a binary check can
  tell (a) from (b).
- **Binary question:** for a prepositive accent with no companion on a letter without a vowel, where does the original put
  the stress, and does the accent or the name's reading decide it?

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
- **Status:** narrow rule, R-SHEWA-OPEN (bead tt-ymiu), restated by reference qa3 (tt-le55, closed). It moves a letter in two
  words of the data. **The alef case is resolved by qa3:** a quiescent alef stays with the shewa.
- **Goldens:** ps-book1 (Book 1 whole), marks 14300-14301; qa3-1 (Gen 45:14, Torah custom reading, Common Melody),
  marks 11-12.
- **What the original does:**
  - 34:10: `Y AX<122,147> | R JH 'U`. The resh, which has no vowel, starts the next syllable.
  - Gen 45:14 (AL-CAW.:)R"71Y: `VV AX JH | R 'EY` (`[VV<0,138>AX<82,138>JH<10,> ][R <0,207>'EY<326,207>-]`). The
    quiescent alef stays in the shewa's syllable; only the resh opens the next.
- **What we did:**
  - 34:10: `Y AX R | JH 'U`. The resh closed the shewa's syllable, so that syllable took the munach's 174 Hz.
  - Gen 45:14, under the first form of the rule (523cd60): `V AX | JH R 'EY`. The alef moved with the resh.
- **The rule (restated):** a vocal shewa's syllable does not close on a sounded letter. The vowelless letters after it
  go to the next syllable's onset, from the first letter that is not a quiescent alef. A quiescent alef right after the
  shewa stays as its coda.
- **Evidence:** across all the goldens, no `AX` mark has a sounded coda (45,882 marks end ` ]` and 179 end `-]`). The
  one `AX` mark with a coda is qa3-1 mark 11, the quiescent alef `JH<10,>`.
- **Reach:** the resh moves in 34:10 and 1Sa 12:24 Y:R74)W. (the same word). The alef stays with the shewa in Gen
  45:14 (captured, byte for byte) and Jud 5:30 L:/CAW.:)R"71Y (the same stem, uncaptured).
- **Binary question (still open):** does the original give a vocal shewa's syllable no sounded coda at all? Or does it
  attach a vowelless consonant to the following vowel in some other way, and treat a quiescent alef as part of the
  vowel before it?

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

## E14. Lev 21:4 L:/H"73XAL./O75W00: a tipcha on the verse's last word, before its silluq
- **Status:** RESOLVED (reference qa4 3). R-TIPCHA-SILLUQ (reference b74 2), the Psalms tarcha rule (S4k) widened to every book,
  holds outside Leviticus. It reaches three words in the text: Lev 21:4 and Num 15:21 L:/DORO73T"Y/KE75M00 (both
  captured), and Hos 11:6 MI75/M.O(:ACO73WT"Y/HE75M00 (not captured).
- **Settling capture:** qa4-3-num15_21 (custom Torah NUM15:21-15:21, Common Melody), marks 27-33: `D O | R O<326,277>-
  O<326,233> | T EY | CZ 'EH<489,207>- 'EH<489,155>M`. The tipcha's notes on `R O` carry no `'`; the silluq's `CZ 'EH`
  does. Byte for byte at the first run (gate speak-qa4).
- **Golden:** b74-2-acharei-kdoshim-pm (Acharei+K'doshim "Shabbat afternoon (Emor)", Schubert), marks 158-162.
- **What the original does:** the tipcha's three notes on `H EY` carry no stress mark (`EY<326,233>- EY<326,277>-
  EY<652,207>`); only the silluq's `L 'O` is stressed.
- **What we did:** stressed both accents' syllables (`'EY` on the tipcha's notes).
- **Binary question:** is the tipcha before a silluq on one word treated as a meteg (secondary stress) by a general rule
  on the accent pair, and does the same hold for every conjunctive/disjunctive before a silluq on its word?

## E15. Lev 21:10 (AL-RO)$/O74W05]+: a munach + paseq outside a revia phrase, sung as munach legarmeh
- **Status:** RESOLVED (reference qa4 1 and 2; bead tt-fbws closed). R-LEGARMEH-HINT (reference b74 2) is the paseq's written
  hint, both ways: `05]+` makes the munach a legarmeh in any group, `05]-` keeps it a plain munach in any group (a revia
  group included). It reaches four words: Lev 21:10, Gen 28:9 and Isa 42:5 (captured), Lev 10:6 )AL-?T.IP:RF74(W.05]+
  (not captured).
- **Golden:** b74-2-acharei-kdoshim-pm (Schubert), marks 459-465.
- **What the original does:** the munach legarmeh's own melody, `AH<326,207>L | R O<326,207> | SH 'O<245,185>-
  'O<245,207>- 'O<245,233>- 'O<245,185>- 'O<326,207>` (Schubert's MUNACH_LEGARMEH, g, then f g a f g), though the word is
  in the pashta's phrase (next: $E70MEN HA/M.I$:XFH03).
- **What we did:** plain MUNACH (`C` on all four notes): until now a munach + paseq was a legarmeh only in a revia phrase,
  and every captured unhinted munach + paseq outside one sings MUNACH (Gen 1:21 in 10 styles, Num 11:26, 32:29, 32:33,
  Deu 5:8, 7:1, Lev 23:20, Gen 37:22, 42:21, 43:11, Exo 34:6, Est 9:9, Gen 39:10, Isa 66:19, 66:20, Zec 4:2).
- **Hypotheses:**
  - (a) the data's `]+` after the paseq (only these three words) marks a legarmeh (implemented);
  - (b) a munach + paseq before a mahpach is a legarmeh (Lev 21:10, Lev 10:6, Ruth 1:2). Ruth 1:2 $:N"75Y-BFNF74Y/W05
    has no hint and is captured only in the two Ruth styles, whose legarmeh and munach defaults are the same notes, so it
    does not decide.
  - The data's one `05]-` (Isa 42:5 HF/)"74L05]-, in a revia phrase) may be the converse (a plain munach): confirmed by
    qa4 2 and applied.
- **Settling captures (reference qa4, gate speak-qa4):**
  - qa4-1-gen28_9 (custom Torah GEN28:9-28:9, Schubert), marks 24-32: )E75T-MFX:ALA74T05]+ sings MUNACH_LEGARMEH,
    `EH | M AH | CH A1` on g, then `L 'AH` f g a f g, then the paseq pause. The next word is B.AT-YI$:MF("63)L, a kadma,
    not a mahpach: (a) holds and (b) is refuted. Byte for byte at the first run.
  - qa4-2-isa42_5 (custom Haftarah ISA42:5-42:5, Common Melody, whose MUNACH_LEGARMEH `a D D- D E D` differs from its
    MUNACH `a D`), marks 8-10: HF/)"74L05]- sings plain MUNACH, `H AH<326,165> | JH 'EY<326,220>L`, then the 326 ms
    paseq pause, though it is in a revia group. Ours sang the legarmeh figure (the revia rule; first differing mark 9).
    Fixed by the converse: `05]-` keeps the base trope (tropeNames.ts legarmehName). So `]-` means "not a legarmeh".
- **Binary question:** what makes the original name a munach + paseq "legarmeh": the phrase, the next accent, or the
  `]+`/`]-` written after the paseq?

## E16. Ps 50:23 and 137:9: no rhythm assimilation (A6) after an oleh or a shalshelet
- **Status:** narrow rule, R-A6-OLEH-SHALSHELET (fix-psalms-melody). It changes two verses in all of Psalms: these.
- **Setting:** Sephardic - Syrian (Tehillim), whose style assimilates rhythm (ASSIMILATE_RHYTHM="True": the unit after
  a conjunctive has its upbeats compressed as if it had one more syllable before the stress, k + 1).
- **Goldens:**
  - ps-book2 50:23 Y:75KA60B.:DF71N/:NIY (an oleh, then its yored on the same word): the yored's upbeat shewa
    `B AX<122,174>` (mark 4567). We sang `B AX<82>`.
  - ps-book5 137:9 W:/NIP."64C after $E/Y.O)X"65Z (an illuy after a shalshelet with no paseq): `V AX<122,147>` (mark
    13445). We sang `V AX<82>`.
- **The rule:** in Psalms the oleh (60) and the shalshelet without paseq (65) are sung with no rest and head no group, as
  conjunctives are, but they do not assimilate the unit after them: they count as disjunctives for A6.
- **Evidence:** every captured unit whose A6 shows in its durations (2,005 in the five whole-book goldens):
  - after an oleh: one shows, 50:23, no A6. 68:20 60YO71WM (the yored owns no syllable) assimilates the REVIA after
    it; the yored does that (R-A6-YORED), so it is no longer looked past.
  - after a shalshelet: one shows, 137:9, no A6.
  - the other two accents that are disjunctive in prose but conjunctive here do assimilate: the tarcha (220 units) and
    the illuy (23).
- **Binary question:** does the original keep a list of the accents that assimilate the next word, and is the oleh or the
  shalshelet on it?

## E17. Ps 106:39 B.:/MA71(AL:L"Y/HE75M: no A6 into a silluq from a conjunctive on its own word
- **Status:** narrow rule, R-A6-SILLUQ-WORD (fix-psalms-melody). It changes one verse in Psalms.
- **Goldens:** m506-book4 and m506-ps106, 106:39 marks 19-21 of the verse (book4 8451-8453): `AL AH<326> | L AX<82> |
  L EY<326>` (k 3). We sang `AH<245>` and `EY<245>` (k 3 + 1).
- **Contrast:** the same word with a mercha and an etnachta, 106:29 B.:/MA71(AL:L"Y/HE92M (book4 8180-8182), sings A6
  (`AL AH<245>`). So do 224 captured silluqs after a conjunctive on the word before, and 25 other units after a mercha on
  their own word.
- **The rule:** a conjunctive on the silluq's own word does not assimilate it.
- **Reach:** in the whole text, 8 verse-final words carry a conjunctive and the silluq. In Psalms only 106:39 changes
  (38:19 and 81:13, a tarcha on the word, show no difference). Outside Psalms: Hos, Lev, Num and Song of Songs, one each,
  uncaptured.
- **Binary question:** is it the silluq, or the verse end, that stops the assimilation?

## E18. Ps 137:7 13HF/)O74M:RI25YM: a munach before its word's dechi, with a legarmeh after
- **Status:** narrow rule, R-MUNACH-DECHI-LEGARMEH (fix-psalms-melody). It changes one verse: 137:7.
- **Golden:** ps-book5 mark 13384: `H AH<326,165> | AL O<326,174>`. That is MUNACH BEFORE=DECHI `^d8 ^e8 f8`, with the
  d8 dropped (TRUNCATE_EXTRA_UPBEATS: one syllable for two upbeats). We sang TROPE_GROUP=ETNACHTA `^d8 f8`, `H AH<147>`.
- **The rule:** R-MUNACH-DECHI-WORD lets a munach on the dechi's own word take the group of the unit after the dechi
  (94:7, 98:6, 106:28 and three more, all captured: TROPE_GROUP=ETNACHTA). When that unit is a legarmeh (a unit
  before a paseq, here (F70RW.05), it does not: its neighbours see the paseq (R-PESIK-NEXT), so there is no group to take.
- **Other hypothesis:** the unit before differs too: 137:7's munach follows a yored, the six others open their verse.
- **Settling capture:** none in the data (the only such word). A binary check: is the legarmeh the feature?

## E19. Ps 42:5 (AD-B."71YT: a mercha before an oleh ve-yored takes the group after the yored
- **Status:** narrow rule, R-GROUP-PAST-YORED (fix-psalms-melody). It changes one verse: 42:5.
- **Golden:** ps-book2 mark 602: `B 'EY<326,147>`, the mercha TROPE_GROUP=REVIA `^d8 d8` (the REVIA W:/TOWDF81H is two
  words after the yored). We sang DEFAULT `^d8 e8` (165 Hz).
- **The rule:** the yored heads its group for its rest and its own context (R-OLEH-YORED), but the units before the oleh
  take their TROPE_GROUP from the head after the yored.
- **Evidence:** the four merchas right before an oleh, all captured: 15:5, 35:10 and 74:9 (an etnachta or a dechi after
  the yored, for which MERCHA has no TROPE_GROUP context) stay DEFAULT; 42:5 (a REVIA after) sings TROPE_GROUP=REVIA.
  The 189 other units before an oleh (galgal, mehuppakh) have no TROPE_GROUP context.
- **Binary question:** does the original skip the oleh ve-yored when it finds a unit's trope group?

## E20. Ps 125:3 LO)-YI$:L:X73W.: a tarcha two units from the silluq sings DEFAULT
- **Status:** narrow rule, R-TARCHA-NEAR (fix-psalms-melody). It changes one verse: 125:3.
- **Golden:** ps-book5 marks 10123-10126: `L O<326> | Y IY<326> | L AX<82> | CH 'U<326>`, TIPCHA DEFAULT `^d8 d8`. We sang
  TROPE_GROUP=SOF_PASUK `^d4 d4`.
- **The rule:** the tarcha is in the silluq's SOF_PASUK group only with the silluq next (4 captured: 69:15 and three
  more) or one conjunctive after it (146:3, a mercha). 125:3 has two (HA/C.AD.IYQI63YM, B.:/(AW:LF64TFH).
- **Other hypothesis:** the azla (63) between, not the count.
- **Binary question:** how far back does the original's SOF_PASUK group reach?

## E21. Ps 69:15 W./MI/M.A73(:AMAQ."Y: a hataf after the stress compresses the upbeats
- **Status:** rule widened, R-A6-POSTCHATEF (A11b, R-A6-POSTSHEWA, now counts a hataf too; fix-psalms-melody). It
  changes one verse in Psalms.
- **Golden:** ps-book2 marks 12910-12911: the tarcha's upbeats d4 on U and MI `<489>` (e., k 2 + 1). We sang `<652>`.
- **The rule:** a post-tonic hataf syllable (here (:A, after the tarcha's syllable) counts like a post-tonic vocal shewa
  in A11b: it adds 1 to the upbeat count.
- **Reach:** 50 words in the whole text have a post-tonic hataf not followed by a dagesh (23 in Psalms). In Psalms only
  69:15 changes; every capture outside Psalms is unchanged.
- **Binary question:** does the original count every post-tonic reduced vowel (shewa and hataf) the same way?

## E22. Jer 1:19 W:/LO)-Y74W.K:LW. ("they shall prevail"): the shewa after a munach-stressed shureq is vocal
- **Status:** narrow rule, R-SHUREQ-SHEWA-CONJ (syllabify.ts W6u, reference b77 4). It reaches this one word in the data.
- **Golden:** b77-4-shmot-sephardim-haf (Sh'mot "Haftarah: Sephardim", Jer 1:1-2:3, Rosowsky), marks 1084-1088.
- **What the original does:** `V AX<82> | L O JH | Y 'U | CZ AX<61> | L U`. The shewa under the kaf is vocal, its own
  syllable, and the conjunction's upbeat compresses one more step (82).
- **What we did:** `V AX<122> | L O JH | Y 'U CZ | L U`: the shewa after the stressed vowel silent (W6), one mark short,
  every later mark numbered off.
- **The rule:** outside Psalms, a stem shureq (not the conjunction W./) stressed by a conjunctive (munach 74, mercha 71,
  galgal 93), followed by a bare shewa under a non-guttural and then a plain letter with a full vowel (or a shureq's
  onset): the shewa is vocal. It is W6q's (R-QAMATS-SHEWA-CONJ, a qamats stressed by a conjunctive) with the shureq in
  the qamats's place: both are long vowels; Psalms' W6c already reads both vocal.
- **Reach:** Jer 1:19 alone (the data's only shureq stressed by a conjunctive before a shewa and a plain letter outside
  Psalms). Every other capture is unchanged.
- **Binary question:** is the "W6" silent-after-stress test skipped for every long vowel stressed by a conjunctive, or
  only for some vowels? Which accents count?

## E23. W:/LF/R75)W.B"NIY ("to the Reubenites", Jos 1:12): a bare resh before alef-shureq opens that syllable
- **Status:** narrow rule, R-BARE-ALEF-SHUREQ (syllabify.ts Q2r and lettered, reference b77 2). It reaches seven words, all
  the gentilic re'uveni with the article or l- (Num 26:7, 34:14; Deu 3:12, 3:16, 4:43, 29:7; Jos 1:12).
- **Golden:** b77-2-simchat-torah-israel-haf (Sh'mini Atzeret In Israel, Jos 1:1-18, Moses Gaster), marks 796-800.
- **What the original does:** `V AX | L AH | R JH U | V EY | N 'IY`. The resh, which carries no vowel sign at all (the
  text writes no shewa), starts the alef-shureq syllable, and the qamats before it is gadol.
- **What we did:** `V AX | L O R | JH U | ...`: the resh closed the qamats's syllable, so the qamats read qatan (Q1).
  Same marks, 7 bytes longer.
- **The rule:** a letter with no vowel sign, no dagesh, not ) H W or Y, inside its sub-word, right before a vowelless
  alef and its shureq, opens the shureq's syllable together with the alef; a qamats before it is in an open syllable,
  gadol (Q2r). Mater letters keep their place: yavi'u WA/Y.FBI73Y)W. still sings the yod as the coda (captured often).
- **Binary question:** does the original treat any vowelless non-mater letter as an onset of the next vowel (as a vocal
  shewa), or is this specific to letters before an alef?

## E24. The picker's "− year" onto Yom Kippur: the range centres on its eve (not a sung difference)
- **Status:** narrow rule, R-YEAR-YK-EVE (picker.ts stepYear, EVE_CENTRED; references qa7 and qa8 1). It reaches one row
  label, Yom Kippur.
- **Observed:** Yom Kippur 12-Oct-2024 −year shows 4-Sept.-2022..13-Oct.-2024 (centre 24-Sep-2023); Yom Kippur 25-Sep-2023
  −year shows 14-Sept.-2021..24-Oct.-2023 (centre 4-Oct-2022). Both centres are 9 Tishrei, a day before the Yom Kippur row.
  Rosh Hashanah (qa6), Pesach (qa8 2) and Chanukah (b17) centre on their first day.
- **What we did:** centred on the row, so each range ended a day late (same rows listed).
- **Binary question:** does the original date Yom Kippur internally from 9 Tishrei (its eve, Kol Nidre), and does any
  other holiday carry such an offset (Tisha B'Av, a fast that starts the evening before)?

## E25. Exo 39:34 HA/M:]-)FD.FMI80YM ("dyed red"): a qamats before a doubled dalet is qatan; batim keeps its gadol
- **Status:** narrow rule, R-QAMATS-BATIM (syllabify.ts Q3t, reference b81 3). It narrows R-QAMATS-BGDKPT (Q3b, reference b36),
  which had kept every qamats before a doubled begadkefat gadol. It changes one word in the data, Exo 39:34.
- **Golden:** b81-3-vp-hachodesh (Vayakhel+P'kudei "Shabbat HaChodesh", Exo 35:1-40:38 + 12:1-20, Moroccan (Idelsohn)),
  mark 7903.
- **What the original does:** `H AH M | JH O | DD AH | M 'IY M`. The qamats under the alef reads qatan, `O`.
- **What we did:** `JH AH` (gadol), because Q3b exempted every begadkefat letter's dagesh from Q3.
- **The rule:** Q3 (an unstressed qamats without meteg before a doubled letter with a vowel is qatan) holds before a
  doubled begadkefat too, except in batim: B + qamats + T. (B.FT."Y, BFT.IYM …), the data's other 53 words of this shape,
  all `B AH` where captured (Ps 49:12 golden b36-1 mark 252, Exo 12:7, 12:15, 25:27, 26:29, Gen 42:19, Lam 5:2 …).
  The other five spellings of me'oddamim write the qatan hint on the qamats (M:)F]+D.FMI) and read `O` by it; 39:34
  writes the hint on the mem's shewa instead (M:]-), so only the rule reads it.
- **Binary question:** is the begadkefat exception the letter pair B-qamats-T (a word rule for batim), a dagesh lene
  test that only T. passes here, or a dictionary entry? Does the original read the ]- after M: as the shewa's hint only?

## E26. Exo 20:15 WA/Y.FNU80(W. ("they trembled"): the ayin before a shureq after a qubuts is AL
- **Status:** narrow rule, R-G2-SHUREQ-ONSET (generate.ts intervocalic, reference b83 3). It reaches three words of the data:
  Exo 20:15 (captured), Isa 6:4 WA/Y.FNU33(W.03 and Qoh 12:3 $E/Y.FZU33(W.03 (UNVERIFIED).
- **Golden:** b83-3-shavuot-d1 (Shavuot Day 1, Exo 19:1-20:23 + Num 28:26-31, Moroccan (Idelsohn)), mark 1941.
- **What the original does:** `V AH | YY AH | N 'U | AL U`: the vowelless ayin opening the shureq's syllable sings the
  glottal `AL<0,hz>`, as G2 does between two like vowels.
- **What we did:** `U` alone (9 B short), because G2 compared the ayin's own vowel, and a letter before a shureq vav has
  none.
- **The rule:** a vowelless alef/ayin whose next letter is its shureq W. (same sub-word) takes that U for G2: AL after a
  written u vowel (qubuts). Not after a shureq vav, G2v's case, where an ayin stays silent: ps-book5 Ps 107:27 YFN25W.(W.
  (mark 640) and 109:10 YFN74W.(W. (mark 1606) sing `U`, as Ps 37:17 Z:ROW(O74WT.
- **Binary question:** is it qubuts against shureq vav before the ayin, or alef against ayin under G2v (no alef case is
  read in the data: Num 32:7 *T:NW.)W.N is a ketiv)?

## E27. Lev 10:4 14QIR:B62W.]3 ("come near"): a telisha gedola with no companion beside a gershayim sings on its stress
- **Status:** narrow rule, R-PREPOS-SHARED-STRESS (stress.ts, reference b93 1). It reaches one word of the data in a reading
  (Lev 10:4, captured, every Torah style); the data's only other prepositive-without-companion word with a stressing accent
  of its own, Gen 5:29 14ZE62H, is one syllable and unchanged.
- **Golden:** b93-1-shmini-shabbat (Sh'mini "Shabbat", Lev 9:1-11:47 + 11:45-47, Moroccan (Idelsohn)), marks 1373-1386.
- **What the original does:** `K IY<652,220>R` (unstressed), then on `V 'U` the GERSHAYIM's `D F E D C# b` and then the
  TELISHA_GEDOLA's `g a b- a g a` (13 notes on one syllable, the order Gen 5:29 showed).
- **What we did:** stressed QIR (S2: a prepositive with no companion stresses its own first letter) and sang the telisha's
  melisma there, the gershayim's on VU (one mark fewer).
- **The rule:** a prepositive accent (10, 13, 14) with no companion on a sub-word that carries a stressing accent of its own
  (not pre/postpositive, companion, meteg or a non-stress sign) takes that accent's syllable.
- **Binary question:** does the original place a prepositive by the word's other accent, or by a lexical stress (the
  `]3` written after both words)?

## E28. Lev 10:12 W:/)EL-)I63YTFMF71R05 ("and to Itamar"): kadma + mercha + paseq takes no rest
- **Status:** narrow rule, R-PESIK-CONJ-ALL-BOOKS (units.ts, reference b93 1), widening R-PESIK-CONJ (reference b36, Tehillim) to
  every book. It reaches one word in a catalogue reading, Lev 10:12 (captured in Moroccan (Idelsohn)); the prose data's
  only other such word, Neh 8:7 W:/$"R"71B:YF74H05]3, is in no catalogue reading.
- **Golden:** b93-1-shmini-shabbat, marks 1790-1792.
- **What the original does:** `M 'AH<326,233>- 'AH<326,220>R` and straight on to `B AH<326,220>` (B.FNFY/W02): no rest.
- **What we did:** a paseq word's rest e, `[JH<326,>-]` (one mark more).
- **The rule:** as R-PESIK-CONJ: a paseq word whose last unit is a MERCHA or MUNACH after another unit on the word is a
  conjunctive and a paseq that is no unit's (no rest; its next is PESIK). In the other Torah styles the widening also moves
  the notes around it (the unit is no group head): UNVERIFIED (no capture).
- **Binary question:** is the rest dropped because the paseq follows a conjunctive on a word with two accents, or because
  of the kadma before it (an azla legarmeh's s rest is R-PESIK-WORD's)?

## E29. 1Ki 6:1 ZI81W (the month Ziv): a bare vav after a hiriq is the consonant v
- **Status:** narrow rule, R-HIRIQ-VAV (generate.ts letter, reference b96 5). It reaches the data's only two such words, 1Ki
  6:1 ZI81W (captured, the T'rumah haftarah) and 1Ki 6:37 ZI75W00 (UNVERIFIED: in no catalogue reading).
- **Golden:** b96-5-trumah-haf (T'rumah 21-Feb-2026 "Haftarah", 1Ki 5:26-6:13, Common Melody), mark 459.
- **What the original does:** `ZZ 'IY ... 'IY<652,165>V <0,165>`: the vav is sung as the coda V.
- **What we did:** no V (9 B short), because M2 made every bare vav right after an `IY` silent.
- **The rule:** after a hiriq the bare vav is silent only when an alef follows: the perpetual qere hi' written HIW) (200
  words in the data, every one before its alef). Everywhere else it is the consonant.
- **Binary question:** is the silent vav after a hiriq a rule about the following alef, or a word entry for HIW)?

## E30. Isa 60:21 YI74YR:$W. ("they shall inherit"): the shewa after a hiriq-yod stressed by a munach is vocal
- **Status:** rule, R-LONG-SHEWA-CONJ (syllabify.ts shewa W6l, reference b96 4), the rest of W6q (qamats, R-QAMATS-SHEWA-CONJ)
  and W6u (shureq, R-SHUREQ-SHEWA-CONJ). It changes 14 words outside Psalms; Isa 60:21 is the only one captured. The
  other 13 (holam: Gen 19:5 and 26:32 WA/Y.O7x)M:RW., Hab 2:8 and 2:17, Isa 29:20, Jer 46:8 and 46:9, Eze 22:27, Isa
  51:7, Amo 9:5, Eze 36:14, Mic 6:11; tsere: Jer 17:19 Y"74C:)W.) are UNVERIFIED: every corpus gate is the same with the
  holam and tsere in or out.
- **Golden:** b96-4-kitavo-haf (Ki Tavo 29-Aug-2026 "Haftarah", Isa 60:1-22, Common Melody), marks 1070-1072.
- **What the original does:** `Y 'IY | R AX<61> | SH U`: the shewa is a syllable of its own.
- **What we did:** `Y 'IY R | SH U` (W6: silent after the stressed vowel), one mark and 31 B short.
- **The rule:** outside Psalms, after a hiriq-yod, holam or tsere stressed by a conjunctive (munach, mercha, galgal),
  with only a quiescent mater between, a bare shewa before a plain letter with a full vowel is vocal. Psalms' W6c already
  reads every such word so (Ps 37:22, the same YI74YR:$W., is vocal in the ps-book1 and b96-6 goldens).
- **Binary question:** does the original test "long vowel under a conjunctive accent" (then the holam and tsere words go
  the same way), or a list of vowels? One capture of Gen 19:5 or Hab 2:8 would tell.
- **Answered for the holam (reference b97 1):** golden b97-1-toldot-shabbat (Tol'dot 22-Nov-2025 "Shabbat", Moroccan
  (Idelsohn)) Gen 26:32 WA/Y.O71)M:RW. `V AH | YY 'O | M AX<61> | R U` (marks 2217-2220): the holam under a mercha, with the
  quiescent alef between, reads the shewa vocal, as this rule does. Without the rule our call was one mark and 38 B short
  from mark 2218. Two words of the 14 are now captured (Isa 60:21 hiriq-yod, Gen 26:32 holam); the tsere (Jer 17:19)
  stays UNVERIFIED.

## E31. Eze 43:11 W:/KFL-*CW.RFTOW **C63W.ROTF70/YW: a qere with a two-syllable lent prefix and two accents
- **Status:** narrow rule, R-LENT-SPLIT (allocate.ts, events.ts; reference b96 3), widening K2 / R-LENT-UNIT. Reach (every
  style of the book's type, each qere verse alone, rule on vs off): one verse, Eze 43:11, in 25 Haftarah styles (Common
  Melody captured; the other 24 UNVERIFIED). No other qere in the data has a lent prefix and two units.
- **Golden:** b96-3-ttzaveh-haf (T'tzaveh 20-Feb-2027 "Haftarah", Eze 43:10-27, Common Melody), marks 143-147.
- **What the original does:** the KADMA (on CU) sings its upbeats on the lent W:/KFL- at k = 0, `V AX<163>`, `CZ O<489>L`;
  the MAHPAKH (on TF) sings its one upbeat on RO at s. 245 (k 1 + the 2 lent syllables + A6 = 4).
- **What we did:** `V AX<122>`, `CZ O<326>L` (k 2) and `R O<326>` (k 1 + A6). Same size, different bytes.
- **The rule:** (1) a unit that is not its word's last and owns only lent pre-tonic syllables compresses them as k = 0,
  for any number of lent syllables (K2 had one: 1Sa 20:38 )ET-); (2) the word's last unit counts the lent syllables an
  earlier unit sings. Ex 21:8 )A$ER-*LO) **L/OW (two lent syllables, one unit, the last) keeps its normal count.
- **Binary question:** does the original count the second unit's upbeats from the word's start (the four syllables
  before TF's stress, + A6, would also give s.), or add the lent prefix's syllables, as here? A qere with a lent prefix, two
  units and two or more pre-tonic syllables of its own in the second unit would tell them apart; the data has none.

## E32. Gen 45:23 14NO75&:)O44T ("carrying"): a 75 before the shewa in a telisha gedola word closes its syllable
- **Status:** narrow rule, R-PREPOS-75 (syllabify.ts shewa W7t; reference b98 1); its trigger, the telisha, confirmed by
  reference b106b (below). Reach (every word of readings.jsonl, rule
  on vs off): one word, Gen 45:23, captured in Moroccan (Idelsohn); other styles UNVERIFIED.
- **Golden:** b98-1-vayigash-moroccan (Vayigash 27-Dec-2025 "Shabbat", Gen 44:18-47:27, Moroccan (Idelsohn)), mark 1853.
- **What the original does:** `N O S | JH 'O` (the shewa silent), though the holam is unstressed (the telisha's
  companion 44 stresses )O).
- **What we did:** W7 read the long holam with a meteg as open, `N O | S AX | JH 'O`: one mark and 32 characters too
  many, every later mark numbered one off.
- **The rule:** outside Psalms, in a word whose stress a prepositive's companion places (in the prose books only the
  telisha gedola 14 + 44 has one), a 75 on the vowel before a bare shewa makes the shewa silent, as a stress there would
  (W6). Not a 35: the same verse's NO35&:)I73YM is vocal in the same golden, and so is Lev 4:15 14W:/SF35M:K44W. (golden
  b86-5, a telisha word with a 35). Not any 75: Gen 42:34 W:/)"75D:(F81H (a revia word) is vocal, `EY | D AX | 'AH`
  (golden b2-1-mikeitz-kohen marks 4906-4908). Not Psalms: 106:30 13P.I75YN:XF25S (dechi + companion + 75) is vocal
  (m506-ps106 marks 757-759).
- **Binary question (ANSWERED, reference b106b: the telisha):** is it the telisha that matters, or the holam (Gen 42:34's
  75 is on a tsere)? Reference b106b captured both candidates as one-verse custom ranges in Common Melody: Gen 37:25
  NO75&:)I81YM (golden b106b-1-custom-gen37, marks 62-63) and Deu 31:25 NO75&:)"91Y (golden b106b-2-custom-deu31, marks
  14-15), a 75 on the same holam with no prepositive, both sing the shewa vocal, `N O | S AX`. The meteg'd holam alone
  does not close the syllable: the rule keeps its prepositive condition and its name. Both byte for byte with the rule
  on or off (it does not reach them); the "holam" reading (the 75 alone, PREPOS_75.anyWord) breaks both at the word, one
  mark short (speak-b106b's red). Open only in that no other telisha gedola word with a 75 before a shewa exists in the
  data, so the other styles of Gen 45:23 stay UNVERIFIED.

## E33. Deu 18:10 B.:N/O75W-W./BIT./O73W ("his son or his daughter"): a holam male's vav before the conjunction vav is v
- **Status:** narrow rule, R-MATER-VAV-BEFORE-VAV (generate.ts letter, reference b99 2). It reaches the data's only word where
  a vav mater stands right before another vav (here across the maqaf, before the shureq conjunction W.): Deu 18:10,
  captured in Moroccan (Idelsohn); every other style UNVERIFIED.
- **Golden:** b99-2-shoftim-shabbat (Shoftim 15-Aug-2026 "Shabbat", Deu 16:18-21:9, Moroccan (Idelsohn)), mark 1910.
- **What the original does:** `B AX | N <0,233>O <245,233>V <0,233> | U | V IY | T 'O`: the vav is sung as the coda V.
- **What we did:** `N O` (M2: a bare vav right after O is silent), 9 B short, every mark otherwise the same.
- **The rule:** a bare vav after O (or IY, or O and a quiescent alef) is silent unless the next letter is a vav; then it
  is the consonant.
- **Binary question:** is it the next VAV (a letter test) or the maqaf joining two sub-words (the original reading the
  compound as one word, so NOWW. has two vavs in a row)? The data has no OW W. inside one word, nor a holam male before
  a maqaf and another letter that would tell them apart.

## E34. Isa 27:8 B.:/SA)S.:)F73H ("in measure"): the shewa under a doubled letter after a quiescent alef is vocal
- **Status:** narrow rule, R-SHEWA-DAGESH-ALEF (syllabify.ts shewa W5a, reference b99 3), widening W5 (dagesh forte after a
  vowel). Reach (every word of the readings, rule on vs off): Isa 27:8 alone, captured in Common Melody; every other
  style UNVERIFIED.
- **Golden:** b99-3-shmot-haf-ashk (Sh'mot 10-Jan-2026 "Haftarah: Ashkenazim", Isa 27:6-28:13, 29:22-23, Common Melody),
  marks 66-69.
- **What the original does:** `B AX<82> | S AH JH<10,> | SS AX<82> | JH<10,>'AH<489>`: the shewa under S. is a syllable.
- **What we did:** `B AX<122> | S AH JH SS | JH 'AH` (W5 asked for the dagesh letter RIGHT after the vowel; with the alef
  between, W7 decided: silent after a short patach), one mark and 37 B short.
- **The rule:** W5 also holds with only quiescent alefs between the vowel and the dagesh letter: after a vowel sound a
  dagesh is forte (no lene), so the shewa under it is vocal.
- **Binary question:** does the original skip any quiescent letter (a mater yod or vav too) before testing W5, or only an
  alef? The data has no vowel + mater + dagesh letter with a shewa that is not already W5's or W8's.

## E35. Deu 27:9-27:10 (Ki Tavo year 1's Sh'vi'i and Maftir): the verse before a ketiv/qere last verse closes with END_OF_ALIYAH
- **Status:** narrow rule, R-EOA-KQ-BACK (core/speak/sections.ts eoaKqBack, reference b101 2). Layout vs style SETTLED by reference
  b106a (2026-12-11): the layout (below). Reach (every Torah option of the catalogue with its Maftir, every tab played):
  Ki Tavo "Shabbat Triennial year 1" Sh'vi'i DEU27:5-27:10 and Maftir DEU27:7-27:10, nothing else; captured in
  Avery/Binder (b101-2) and Binder Mod 2 (b106a-1); the other styles follow the layout, UNVERIFIED. A call that ENDS on another tab
  whose last verse has a ketiv/qere (that tab played alone, or Play to end of Aliyah) also takes it, UNVERIFIED: Gen 24:14,
  24:33, 34:12, Exo 16:7, 22:26, Num 1:16, Deu 22:29, 27:10 as tab ends.
- **Golden:** b101-2-kitavo-tri1-avery (Ki Tavo 29-Aug-2026 "Shabbat Triennial year 1", Deu 26:1-27:10, 8 tabs,
  Avery/Binder), marks 1964-1972 (Sh'vi'i) and 2166-2173 (Maftir).
- **What the original does:** Deut 27:9 LA/YHWF73H ):ELOHE75Y/KF sings TIPCHA END_OF_ALIYAH `^d10 C8 a8` and SILLUQ
  END_OF_ALIYAH `^a10 g8 d3` (155 155 277 233 | 233 233 207 155 Hz), as 27:10 does, in both parts. The other 31 verses
  close on their part ends only.
- **What we did:** 27:9 plain (TIPCHA DEFAULT `^g8 a10 C12 g8`, SILLUQ DEFAULT ending on c), two marks and 68 B more.
- **The rule:** a Torah part whose last verse has a ketiv/qere, and after which the call does not go on to the next verse
  (the next part jumps back, or the call ends), closes its verse before the last with END_OF_ALIYAH too.
- **Why this shape:** a text-only rule is red on b101-4 (Binder Mod 2, the same 27:9 and 27:10 ending Chamishi
  DEU27:6-27:10, then Shishi from 27:11: 27:9 plain) and on b91 4 (Mishpatim year 2, R'vi'i ending on the ketiv/qere
  verse Exo 22:26, then 22:27: 22:25 plain). The call going on is what tells b101-2 from those two. A rule without the
  ketiv/qere is red on every gated Sh'vi'i before a Maftir and every gated end of a call (penultimate verses plain).
- **Settled (reference b106a, the melodies swapped):** b106a-1, year 1 in Binder Mod 2 (0..2200, 85,651 B), closes 27:9 with
  END_OF_ALIYAH in Sh'vi'i and the Maftir (marks 1928-1931: `N 'AH<489,277> | 'AH<652,233>Y`, as 27:10); b106a-2, year 2
  in Avery/Binder (0..2424, 94,105 B), closes 27:9 in Chamishi plain (marks 1351-1354, then Shishi from 27:11). Same as
  b101 with the styles exchanged: it is the LAYOUT, not the melody. The rule as written makes all four byte for byte
  (speak-b106a: rule off, b106a-1 goes red at mark 1928; without the layout condition, b106a-2 goes red at 1351).
- **Binary question (still open):** is the trigger the ketiv/qere itself, or something else that 27:10 alone has among
  the gated part ends? And does a call ending on another ketiv/qere tab (the list above) take it?

## E36. Deu 25:17 B.:/C"35)T/:KE71M ("when you came out"): the shewa after a tsere and a quiescent alef is silent
- **Status:** CONFIRMED (reference b108a): R-SHEWA-ALEF-CLOSED (syllabify.ts shewa W7a, reference b104 2). Reach (every word of
  the readings, rule on vs off, scripts/shewa-study.ts): 4 words, all the infinitive C")T + a suffix: Deu 25:17 (b104-2),
  1Ki 2:37 and Mic 7:15 C")T/:KF (b108a-1, b108a-2: custom one-verse Haftarah ranges), captured in Common Melody, all
  three silent as the rule predicts; 1Ki 2:42 UNVERIFIED (the same word, C")T/:KF); every other style UNVERIFIED.
- **b108a (2026-12-12):** 1Ki 2:37 marks 10-11 and Mic 7:15 marks 3-4 sing `T S EY JH<10,>T | CZ 'AH`, the shewa under
  T silent, both calls byte for byte with the rule on; the rule off breaks each at the word, one mark more
  (tests/corpus/speak-b108a.test.ts). The binary question below stays open (the data has no other unhinted word), but
  every word of the reach but one is now captured.
- **Golden:** b104-2-kiteitzei-tri3 (Ki Teitzei 22-Aug-2026 "Shabbat Triennial year 3", Deu 24:14-25:19 and Maftir
  25:17-19, Common Melody), marks 1415-1417 (Sh'vi'i) and 1627-1629 (Maftir).
- **What the original does:** `B AX<122> | T S EY JH<10,>T | CZ 'EH M`: the shewa under T is silent, T closes the
  syllable after the alef; the prefix's shewa then gets the longer `AX<122>`.
- **What we did:** `B AX<82> | T S EY JH<10,> | T AX<82> | CZ 'EH M` (W7: the vowel before is a tsere, long: vocal),
  one mark and 37 B more each time, 2 marks and 74 B over the call.
- **The rule:** with a quiescent alef between the vowel and the shewa'd letter, the shewa is silent, except after a
  holam (WA/Y.O)M:RW., 168 captured words, vocal: the holam + alef is a holam male).
- **Why this shape:** a tsere right before the shewa'd letter stays vocal (captured: 1Ki 8:66 WA/Y."L:K74W., 2Ki 7:12
  WA/Y."C:)70W., 1Ki 18:37 W:/Y"75D:(W.). The data's own hints agree with a silent default after vowel + alef: every
  other tsere or qamats + alef + shewa word of the text writes `]+` (vocal), 11 words (Deu 16:3, 16:6, 23:5, 24:9, Jos
  2:10, Jud 5:4, Ps 68:8, 121:8 C")T:]+; Gen 32:7 LI/Q:RF75)T:]+; Lev 9:7, Isa 6:7 XA+.F)T:]+), a hint needed only if
  the unhinted word reads silent. A patach + alef is already silent (W7 short: Deu 1:44 LI/Q:RA)T/:KE80M, captured).
- **Binary question:** is it the alef (any quiescent letter after a vowel other than holam closing the syllable), or
  the tsere's length test failing when the next letter is not the shewa'd one? And is the holam an exception because
  the original reads O + alef as a holam male, like O + W? The data cannot tell: the only unhinted words are these four.
  Settling capture: any of 1Ki 2:37, 2:42, Mic 7:15 (bead tt-d80a): 1Ki 2:37 and Mic 7:15 captured in b108a, silent.

## E37. Song 7:3 $FR:R/"K:03 ("your navel"): the qamats before a shewa between two identical letters is qatan
- **Status:** narrow rule, R-QAMATS-SHEWA-W8 (syllabify.ts qamats Q1w, reference b105 2), widening R-QAMATS-SHEWA's Q1q and
  Q1u to W8's vocal shewa. Reach (every word of the readings, rule on vs off): Song 7:3, captured in Spiro, and Isa 10:31
  NFD:DF73H, CONFIRMED (b111a-1, custom ISA10:31-10:31, type Haftarah, Common Melody: `N O | D AX | D 'AH`, marks 0-2,
  byte for byte; rule off: `N AH`, first difference at mark 0; speak-b111.test.ts); every other such qamats carries a
  meteg (gadol) or ends the word in -u (Q1u, gadol: Eze 28:19, Isa 52:14 $FM:M..W., Jos 6:15 SFB:B71W.).
- **Golden:** b105-2-shirhashirim (Pesach 2-Apr-2026 > 9-Apr-2026 "Shir HaShirim", Song 1:1-8:14, Spiro), mark 4395.
  b111a-1-custom-isa10 (custom ISA10:31-10:31, type Haftarah, Common Melody), marks 0-2.
- **What the original does:** `SH O | R AX | R 'EY CZ`: the qamats is qatan, the shewa under the first resh vocal.
- **What we did:** `SH AH | R AX | R 'EY CZ`: Q1q leaves W8's shape out (the shewa is vocal by W8, not by
  R-QAMATS-SHEWA), so the qamats fell through to "open syllable before a vocal shewa", gadol. One vowel, same length.
- **The rule:** as Q1q/Q1u: an unhinted, unstressed qamats with no meteg right before W8's vocal shewa is qatan, gadol
  when the word ends in the shureq after the shewa'd letter.
- **Binary question:** is Isa 10:31 NFD:DF73H (nad'dah, a verb's -ah ending) qatan too, or does the original keep -ah
  with -u (gadol)? SETTLED by b111a-1: qatan (`N O`); only the -u ending keeps the qamats gadol.

## E38. Num 11:26 HF/)O92H:EL/FH ("to the tent"): an EXTRA note sounds on the earlier post-tonic syllable too
- **Status:** narrow rule, R-EXTRA-A11 (allocate.ts EXTRA_A11, reference b109 1), widening A11 (two or more post-tonic
  syllables) to R-EXTRA's notes. Reach (every distinct Torah option of the catalogue, 830, in both styles with EXTRA
  notes, rule on vs off: tests/debug reach run, 2026-12-12): ONE word, Num 11:26 HF/)O92H:EL/FH (ETNACHTA, mil'el, two
  post-tonic syllables), in the annual and the triennial B'ha'alotcha lines. Captured in "Sephardic - Moroccan -
  (Idelsohn)" (b109-1) and CONFIRMED in "Sephardic - Moroccan - Casablanca" (b111b-1, custom NUM11:26-11:26, ETNACHTA
  `^d ^c e-4 7-20 EXTRA`: `H E1<245,196>-] [E1<61,116>`, marks 98-102, byte for byte; rule off: one mark and 31 B
  short; speak-b112.test.ts). Not Idelsohn-only. The corpus's EXTRA notes are all Torah: Idelsohn ETNACHTA, MUNACH_LEGARMEH and
  YETIV, Casablanca ETNACHTA; no MUNACH_LEGARMEH or YETIV word has two post-tonic syllables.
- **Golden:** b109-1-bhaalotcha-shabbat (B'ha'alotcha 6-Jun-2026 "Shabbat", Idelsohn), marks 5387-5391.
  b111b-1-custom-num11 (custom NUM11:26-11:26, type Torah, Casablanca), marks 98-102.
- **What the original does:** `'O a 652 | H E1 a 245, E1 c 61 | L AH a 652, AH c 122`: the chataf HE passes the copied
  `a` on short (A11: 4 → 5 × 3 = 15, s.) and then the EXTRA `c` short too (20 → 25 × 3 = 75, f.).
- **What we did:** `H E1<245,220> ]`, the EXTRA on LAH only: one mark and 32 B fewer over the call (the plan's 266,614).
- **The rule:** with two or more post-tonic syllables, each one before the last sings the EXTRA notes after the passed-on
  note, timed as A11's: Round(d × 5/4) × 3 (× 3 again on a vocal shewa: UNVERIFIED, no such word).
- **Binary question:** does a non-last post-tonic syllable pass on EVERY note the last one sings (the moved/copied note
  and the EXTRA notes alike), or only the EXTRA ones after a copied (A3) note? The one word copies (ETNACHTA's single main
  note); a word whose last note MOVES and carries an EXTRA would tell, and the data has none.

## E39. 2Ki 5:17 )IM-LA/YHWF75H ("but to the LORD"): a prefixed divine name after a maqaf keeps its prefix's vowel
- **Status:** narrow rule, R-NAME-PREFIX-MAQAF (syllabify.ts nameOfHashem, switch NAME_PREFIX_MAQAF, reference b106 3),
  narrowing N1's "a vowelled prefix makes the yod silent" to a prefix in the word's first sub-word. Reach (every word of
  readings.jsonl, every prefix spelling before YHWH, and the prayer texts): ONE word, 2Ki 5:17, captured in Common
  Melody (the Tazria haftarah). The 391 other LA/YHWFH (and every WA/, B.A/, K.A/ name) open their word; the prayer
  texts have 152 files with LA/YHWH and none after a maqaf.
- **Golden:** b106-3-tazria-haf (Tazria 10-Apr-2027 "Haftarah", 2Ki 4:42-5:19, Common Melody), marks 1447-1451.
- **What the original does:** `IY M | L AH | AL A1 | D O | N 'AH`: the prefix sings its own patach, and the yod its A1
  with the AL onset, as a name with no prefix after a vowel (b11 Lam 3:18 M"/Y:HWF75H `M EY | AL A1`).
- **What we did:** `IY M | L A1 | D O | N 'AH`, the prefix carrying the name's A1 as in Gen 4:3 LA75/YHWF75H: one mark
  fewer, and the SILLUQ's upbeats 326 instead of 245.
- **The rule:** a vowelled prefix right before YHWH (read Adonai) in a sub-word after a maqaf keeps its own vowel; the
  yod is sung A1 with its AL onset.
- **Binary question:** is it the maqaf (the prefix not opening the word) or the word before (a closed )IM, the name's
  "word" beginning mid-phrase)? The data has no other prefixed name after a maqaf to tell; a prayer text or a custom
  passage cannot supply one either.

## E40. 2Ki 5:18 YIS:LAX- *NF)- Y:HWF71H ("the LORD pardon"): an unread ketiv before a maqaf is the next word's empty first note, and the name loses its last syllable
- **Status:** narrow rule, R-KETIV-MAQAF-LEAD (units.ts joinMaqafWords, switch KETIV_MAQAF_LEAD; references b106 3 and
  b111c; tt-1t1x). Reach (every row of readings.jsonl, rule on against off, speak-b111c's reach test): ONE word, this
  one. The data has two ketivs with no qere: this and Ruth 3:12 *)IM, which has no maqaf and sings nothing (golden
  m5-6-ruth, unchanged).
- **Goldens:** the same word in four calls and two melodies. b106-3-tazria-haf (Tazria 10-Apr-2027 "Haftarah", Common
  Melody, marks 1542-1547); b111c-1 (custom 2KI5:18-5:18, Common Melody, marks 88-93); b111c-2 (the same range in
  Spiro, marks 99-104); b111c-3 (custom 2KI5:17-5:18, Common Melody, marks 185-190). All four byte for byte.
- **What the original shows:** the unread NA inline between YISLACH- and the name, small, red and raised, with its
  vowel, a red maqaf and a red accent; the maqaf after YISLACH light grey (b111c/text-na-zoom-x3.png).
- **What the original sings:** after RIM.O80N's rest, `[<0,hz>'<326,hz><0,hz> ]` (a stressed note with no phonemes),
  `AL A1`, then the MERCHA on `D O`, and no `N 'AH Y`. The MERCHA's notes are the melody's own for the place: Common
  Melody mid-reading `D O<326,196>-` `O<489,165>` (b106-3), in the reading's last verse `D O<326,293>` (b111c-1, -3),
  Spiro `D O<652,247>` (b111c-2); the two notes before it are plain upbeats (165, 220, 185). YIS:LAX- sings nothing in
  any of the four, though the verse's first half sings a plain YIS:LA71X Y:HWF73H whole. The next word's upbeats are
  compressed after the MERCHA as after any conjunctive (A6): `L AX<82> | AH<245>V | DD AX<82>`.
- **What we did:** none of the three words (the ketiv's tokens, joined to the name by R-MAQAF-SPACE, silenced the whole
  word, so the MERCHA had no unit): three or four marks short, and the next word's AH 326.
- **The rule:** a ketiv with no qere written with a maqaf and then a space is joined to the next word as its first
  syllable, stressed as a word of its own (R-MAQAF-SPACE), with no phonemes (it is not read: the note of
  R-PSALM-EMPTY-SYL). It adds nothing to the syllable count: the joined word keeps the next word's own number of
  syllables, so its syllables move one place on and the last is not sung; the accent sings on the last one left. The
  timing (245) is no rule of its own: the MERCHA is now a unit, and A6 follows.
- **Why this reading:** the count is the name's own three in both melodies and both places (an added syllable would
  sing `N 'AH Y`; a dropped ketiv would not sing the empty note), the empty note carries the `'` that R-MAQAF-SPACE
  gives a joined word's last syllable (Ps 68:13 `V 'AH T`), and the MERCHA's notes land on the last sung syllable in
  every melody and context captured. Spiro and Common Melody differ only in the MERCHA's own notes.
- **Binary questions (UNVERIFIED, the data cannot ask them):** a ketiv of two syllables (two empty notes and two
  syllables lost, or one?); a next word that is not the divine name (is the loss the name's or any word's?). The data
  has no other such ketiv, and a custom passage cannot add one. Also unasked: a Play that starts on the name (we lend
  the empty note as R-PSALM-EMPTY-SYL's is lent).

## E41. Gen 20:17 W:/)AM:HOTF73Y/W ("and his maidservants"): the shewa after a patach, before a He with a holam haser, is vocal
- **Status:** narrow rule, R-SHEWA-PATACH-HE-HOLAM (syllabify.ts shewa W7h, switch SHEWA_PATACH_HE_HOLAM; references b118 2
  and b118a; tt-nhk9). Reach (every word of readings.jsonl, rule on against off, speak-b118a's reach test): two words,
  both the plural of )FMFH: Gen 20:17 (captured) and Neh 7:67 W:/)AM:HO75T"Y/HEM03 (in no catalogue reading; UNVERIFIED).
- **Goldens:** b118-2-vayeira-tri2 (Vayeira 31-Oct-2026 "Shabbat Triennial year 2", Rosowsky), marks 3211-3213 (Sh'vi'i)
  and 3405-3407 (the Maftir): `V AX | JH AH<245> | M AX<82> | H O<245>`.
- **What we did:** W7, a shewa after a short vowel is silent: `JH AH<326> M | H O<326>`, one mark short each time.
- **The rule:** a bare shewa right after an unstressed patach, on the letter before a He with a holam haser (no vav
  after it), is vocal.
- **The counter-case in the same word family:** golden b113-3 (Sh'mini haftarah, Rosowsky) 2Sa 6:20 )AM:HO74WT, a holam
  male, sings `JH AH<326> M | H 'O<245>` (mark 1377): silent. Without the holam haser condition the rule broke that gate
  at mark 1377. 2Sa 6:20 also differs by its stress (the munach on the He's holam) and by having no W:/ prefix; any of
  the three separates the pair, and on the catalogue they agree (only Neh 7:67, with a 75 on its holam, could tell the
  stress reading apart).
- **Why this reading:** the counter-cases are captured silent. Before a He with holam after a hiriq: b118a-1 Deu 28:28
  W./B:/TIM:HOWN `T IYM | H 'O`, b118a-2 Jer 46:9 W:/HIT:HOL:LW. `H IYT | H O` (custom ranges, Common Melody, asked to
  tell this rule from a wider "He with holam" one, which they rule out). After a patach before a He with another vowel:
  Exo 35:1 WA/Y.AQ:H"L `YY AH K | H 'EY L`. The grammars call the shewa of )AM:HOT medium (the singular )FMFH has a vowel
  there).
- **Binary questions (UNVERIFIED):** the holam haser, the unstressed He or the prefix (above); the patach or the alef
  before it (the same words either way); Neh 7:67 itself.

## Psalms differences settled by fix-psalms-melody
Each was in the m5 ratchet (tests/fixtures/golden/m5-gates-known-diffs.json), Sephardic - Syrian, whole-book goldens.
All are fixed now; Ps 16:5 (E1), the last, left the ratchet with R-QAMATS-NUN-MAQAF.

| Verse | Word | Original | Was | Rule |
|---|---|---|---|---|
| 42:5 | (AD-B."71YT | MERCHA `B 'EY<326,147>` | DEFAULT `^d8 e8` (165) | R-GROUP-PAST-YORED (E19) |
| 50:23 | Y:75KA60B.:DF71N/:NIY | `B AX<122,174>` | `B AX<82>` | R-A6-OLEH-SHALSHELET (E16) |
| 69:15 | W./MI/M.A73(:AMAQ."Y | upbeats `U<489>` | 652 | R-A6-POSTCHATEF (E21) |
| 106:39 | B.:/MA71(AL:L"Y/HE75M | `AL AH<326>` | `AH<245>` | R-A6-SILLUQ-WORD (E17) |
| 118:16 | 13Y:HWFH | `D O<326> \| N 'AH<652>Y` | `D 'O<652>` | R-DECHI-SHEWA-OWN (E8) |
| 125:3 | LO)-YI$:L:X73W. | DEFAULT `^d8 d8` | SOF_PASUK `^d4 d4` | R-TARCHA-NEAR (E20) |
| 137:7 | 13HF/)O74M:RI25YM | `H AH<326,165>` | 147 Hz | R-MUNACH-DECHI-LEGARMEH (E18) |
| 137:9 | W:/NIP."64C | `V AX<122>` | `V AX<82>` | R-A6-OLEH-SHALSHELET (E16) |

## E42. Exo 18:7 and 33:8 HF/)O75HEL/FH ("into the tent"): A11's short note is one rounding of d × 15/4
- **Status:** narrow rule, R-A11-ROUND (allocate.ts A11_ROUND, a11Dur; reference b201 6 and 9, bead tt-jfde). A11 (two or
  more post-tonic syllables: the ones before the last pass the moved or copied note on short) timed that note
  Round(d × 5/4) × 3; it is Round(d × 15/4), a half up. The two part only on codes 1 and 3 (and the tie 6, 22.5 → 23,
  which half-even would put a letter shorter): every earlier A11 golden (codes 4, 5, 6, 8, 20) sings the same either way.
- **Golden:** b201-6-yitro-triennial-1-binder (Exo 18:7) mark 368 and b201-9-ki-tissa-shabbat-2027-binder (Exo 33:8)
  mark 4921, both Binder, SILLUQ DEFAULT `^g8 f8 c3`.
- **What the original does:** `H AH g 326 | 'O f 326 | H E1 c 326 | L AH c 652.`: the chataf HE passes the moved c3 on as
  e (3 × 15/4 = 11.25 → 11), LAH sings it q (A2, 3 × 5/4 → 4).
- **What we did:** `H E1<245,138>` (Round(3 × 5/4) = 4, × 3 = 12, s.), the same mark count and nothing else different.
- **Common Melody** sings the same two verses with `^g8 a6 f5`: the HE s 163 under either rounding (18.75 → 19 or 18;
  b151-3, b155-4, b179-2, b65-1, b134-1).
- **Binary question:** is the factor applied before the rounding for the A3 copy too (a copied code-3 or code-1 note on a
  non-last post-tonic syllable)? No golden has one; the rule takes it the same way.
## E43. Gen 1 creation-day phrases in Binder: a style with the IN_CREATION_DAY contexts but no Gen 1 tooltips sings them festively
- **Status:** narrow rule, R-CREATION-DAY-WORDS (passages.ts CREATION_DAY_WORDS, creationDayAttribs; reference b204-16, bead
  tt-ybdj). The festive words of the Chatan Bereishit tab were read from the style's own Simchat Torah MELODY tooltips (TYPE
  "TIP", "On Simchat Torah: Chanted with 'Festive' melody.") for GEN1:5, 8, 13, 19, 23 and 31. "Ashkenazic - Binder" (and
  "Binder/Mod 1", "Binder Mod 2") has the IN_CREATION_DAY contexts but none of those tooltips, so we sang the six phrases
  plainly. The original sings them festively, on the words every tooltip-bearing style names (Gen 1:5 w8-11, 1:8 w5-8, 1:13,
  1:19, 1:23 w1-4, 1:31 w7-10; eleven styles, all the same words).
- **Golden:** b204-16-shmini-atzeret-israel-simchat-torah-binder (Sh'mini Atzeret 3-Oct-2026 In Israel, "Israel (Simchat
  Torah)", Binder): marks 2193, 2344, 2602, 2886, 3111 and 3665 each start a phrase (`V AH Y` at 277, not 174), 72 marks in all.
- **What the original does:** sings each "va-yehi erev va-yehi voker yom ..." with Binder's IN_CREATION_DAY contexts.
- **What we did:** sang them with the ordinary trope contexts (the same mark count; 12 marks of each phrase differ).
- **Binary question:** is the creation-day word range a fixed table in the program (the tooltips being only tooltips), or read
  from some style (the default, or the first that has them)? The two readings agree on every style in the data.

## E44. Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)": the malformed Sheini range GEN50:18-GEN50:21 (kept, deliberate)
- **Status:** kept as a known difference, a deliberate improvement (jes's standing decision, bead tt-w8ej: when the original's
  own data is broken, fix it in ours; confirmed for this line by jes via maintainer on 2026-12-23, "sounds like the class of bug we
  fix"). Seen twice: reference b143-7 (Common Melody, 2026-12-14) and reference b214-1 (Binder, 2026-12-22;
  bead tt-0o1w; the fresh-launch rerun b214-1r byte-identical). sedrot.xml writes this line's Sheini as
  `LEVI="GEN50:18-GEN50:21"`, the only range end of 3,800+ in the file with a book code (pinned in speak-b143 and speak-b214).
- **Golden:** b214-1-yom-kippur-minchah-alt-mishk-hanefesh-binder (39,045 B, marks 0..1014, 18 verse ends) and
  b143-7-yom-kippur-minchah-alt-mishk-hanefesh-cm (40,569 B, 0..1059).
- **What the original does:** sings Gen 50:14-26 once and then Shlishi's 50:22-26 a second time (Binder: marks 731..1013 are
  447..729 again, the JH at 730 between). It sings 50:21's last words mid-tab, not as the end of Sheini. Our engine sings both
  goldens byte for byte from the line with Sheini read as GEN50:18-50:26, every other attribute as written (the byte gates).
  Its screen (b214 run-1r strips) keeps Shlishi highlighted during 50:25 of the first pass and through the repeat, with
  "(Reading continues with an earlier verse:)" before the repeat; its tab prints "Gen. 50:18-GEN50:21".
- **What we do:** read the range as written, GEN50:18-50:21 (core/catalog/range.ts parseRange: the repeated book is the
  same book), and sing the reading once: Binder 0..729, 27,977 B, 13 verse ends. Against b214-1: marks 0..435 byte for byte;
  50:21's close (ours 436..445, an aliyah end, one mark fewer than the original's 436..446); then ours 446..728 is the
  original's 447..729 with the marks one lower; no repeat.
- **Why kept (the high bar):** the only rule that reproduces it is "a range end that carries a book code runs to the end of
  its chapter (or book: 50:26 is both)", a rule that exists for one typo in the data and changes no other line; nothing in
  the line's name or tabs asks for 50:22-26 twice, and the original's own tab highlight does not follow its sung Sheini
  either. jes can reverse this (then: the rule above, red/green on b143-7 and b214-1).
- **Gen 50:21 captured on its own (reference b217-16, 2026-12-23):** a custom Torah reading, Rishon = GEN50:21-50:21 only, in
  Binder: 1,984 B, marks 0..48, byte for byte with ours (speak-b217). With it every verse of this line has a byte-exact Binder
  witness, so the validation index counts the line whole in Binder (13 of 13, was 12; mobile-validation's b214 and b217
  blocks). That credit comes from the verse witnesses, not from b214-1, which stays a known difference; Common Melody stays
  12 of 13. Nothing else here changes: the line is still sung once, as above.
- **Gen 50:21 captured on its own in Common Melody (reference b218-1, 2026-12-23):** the same custom reading in "Ashkenazic - Common
  Melody": 2,079 B, marks 0..51 (another string than b217-16's Binder one), byte for byte with ours (speak-b218). The line is now
  whole in Common Melody too (13 of 13, was 12; mobile-validation's b214, b217 and b218 blocks), again by the verse witnesses, not
  by b143-7, which stays a known difference. The line is still sung once.
- **Binary question:** how does the original parse a range end that repeats the book code ("GEN50:21" after the dash), and
  what does a failed or partial parse of the end yield (the chapter's last verse, the book's, or a sentinel)?
