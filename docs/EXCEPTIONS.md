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

## Psalms differences settled by fix-psalms-melody
Each was in the m5 ratchet (tests/fixtures/golden/m5-gates-known-diffs.json), Sephardic - Syrian, whole-book goldens.
All are fixed now; only Ps 16:5 (E1) stays in the ratchet.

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
