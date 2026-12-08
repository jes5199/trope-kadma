# M5 "What you hear": Accent, and the other panel options in the speak() string

Date: 2026-12-03. Evidence: the original app's own speak() strings (reference msg 50515, docs/OBSERVED.md batch 12),
`tests/fixtures/golden/m428-*.txt`. Every capture is the same call: B'reisheet Shabbat, Common Melody, every tab ticked,
Play from 1:1, default speed and volume, with ONE option changed. Every capture has 7,832 marks, the same as the
default call (`dectalk-speak-breisheet-rishon-207.txt`), so each is compared with the default mark by mark. Code:
`src/core/speak/accents.ts`, `hearOpts.ts`, `generate.ts`, `src/core/melody/rests.ts shortRest`. Gate:
`tests/corpus/speak-hear.test.ts`. **Every option is byte-identical to its capture** (19 captures). No ratchet is needed.

| Option | Capture | Before | After | Rule |
|---|---|---|---|---|
| Sing or Speak words off | m428-sing-off-instr-on | header differs (we sent `att 00`) | byte-identical | ` [:volume att 70] ` → `[:Vol att 0]` |
| Pitch +12 / +2 / −3 | m428-pitch-* | 1,104 / 7,832 marks (6,728 differ: every note) | byte-identical | semitones added to T in `hz(n, T)` |
| Voice ×6 | m428-voice-1..6 | header differs; 1,104 / 7,832 marks for Child, Soprano, Baritone, Bass | byte-identical | header block + voiceAdj |
| Shorten trope pauses | m428-shorten-on | 6,741 / 7,832 (1,091 rests differ) | byte-identical | rest ×¼, minimum t, except a paseq's |
| Rising last note unticked | m428-rising-off | = default | = default | no change in this call (tt-cqx) |
| Instrument ticked | m428-instr-on | = default | = default | never in the string |
| Accent ×6 | m428-accent-1..6 | 4,829 / 5,653 / 7,802 / 7,534 / 6,395 / 1,281 of 7,832 marks | byte-identical | the tables below |

For Rising and Instrument the gate is the capture-equality line (the original's capture with the option changed equals
its default capture). hearOpts never reads either field, so "ours = the capture" holds by construction: it is kept in
the test as documentation (the option does not reach the string; matches the capture), not as a gate.

## Pitch

Only the `<ms,hz>` pitches change. Each of the 10 distinct default pitches maps to exactly one value. Every value is
`hz(n, T + k)` with k the semitones, using the existing pitch formula unchanged: +12: 207 → 415, 138 → 277; +2:
207 → 233; −3: 207 → 174, 311 → 261. A frequency ratio 2^(k/12) on the default Hz does NOT reproduce them (red (2)),
because the formula rounds the equal-tempered frequency, not the default's integer.

The extremes do not clamp either (m524a/b, speak-hear GATE 8): Megillat Esther, the whole book, with Voice Bass + Pitch
"-12 tones" and Voice Child + Pitch "+12 tones" has the default capture's 20,225 pitch tokens with its 11 distinct
values mapped one-to-one (default 147…392, Bass −12 36…98, Child +12 415…1108). Our call is our default call under the
same map, so it differs from these captures only in the 2 verses of the Esther ratchet (7:9, 9:27).

## Voice

| Voice | Header block after `[:index start 250] ` (verbatim, spacing included) | voiceAdj |
|---|---|---|
| Child | `[:name dennis] [:dv hs 100 sx 1 ap 208 as 100 b4 2048 b5 2048 bf 0 br 47 f4 2500 f5 2500 g1 69 g2 69 g3 52 g4 50 g5 81 gf 68 gh 70 gn 71 gv 65 hr 20 la 0 lx 75 nf 0 pr 210 qu 50 ri 40 sm 30 sr 22] ` | +6 |
| Soprano | ` [:name betty][:dv hs 105 gf 60] ` | +6 |
| Alto | ` [:name betty][:dv hs 105 gf 60] ` | 0 |
| Tenor | ` [:name dennis][:dv hs 110 gf 68] ` | 0 |
| Baritone | ` [:name paul][:dv hs 105 gf 65] ` | −6 |
| Bass | ` [:name paul] [:dv hs 115] ` | −12 |

The register is a whole number of semitones (the four voiceAdj values the engine already had). There is no clamp to a
voice range: each of the 10 default pitches maps to exactly one value per voice (Child 207 → 293, Bass 207 → 104).
The "small per-note variation" in the ratios is just hz()'s rounding. Soprano and Child differ only in the header, and
so do Alto and Tenor. Alto and Tenor have the default body.

**The fresh-default capture (`dectalk-speak-breisheet-rishon.txt`, the "147 config") is Voice Baritone + Accent
Sephardi, byte for byte** (all 7,832 marks; gated). This settles the open question of docs/M2-SPEAK.md G2: the Accent
selects the glottal mode.

## Shorten trope pause between words

Only rests change. Each rest's duration integer (q. 3, q 4, e. 6, e 8, s. 12, s 16, t 32) is ×4, capped at 32 (t):

| default | shortened | count |
|---|---|---|
| q. 978 (verse end) | s. 245 | 150 |
| q 652 | s 163 | 150 |
| e. 489 | t. 122 | 214 |
| e 326 | t 82 | 334 |
| s. 245 | t 82 | 208 |
| s 163 | t 82 | 35 |
| e 326 after a paseq word (REST_PESIK) | **unchanged** | 13 (Gen 1:5 L/F/)OWR05, mark 149; 1:10; 1:21 …) |

UNVERIFIED (R-SHORTEN-H): the Tehillim verse end h (1,304) → e by the same rule.

## Rising last note (tt-cqx, UNVERIFIED)

Unticking it gives the default call. With the A9 behaviour that the panel text describes (the style flag
ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE"), 60 words of this call would change, the first at mark 56 (Gen 1:2 R74W.XA),
then Gen 1:6 WA/Y.O73)MER and others (red (6)). So in this run the checkbox did not act like the style flag. It is stored
only. Captures have been asked for (reference msg 50519).

## Accent

The header, the marks, the durations, the pitches and the stress marks are the default's. Only letters → phonemes
change, in four layers: (1) the consonant table (letter → [plain, with dagesh]), (2) the vowel token per vowel class,
(3) a glide put before the coda on a syllable's last note, (4) G2's glottal mode (which vowels count as "the same" for
the intervocalic `AL`). Evidence: per note, the syllable's letters (our analysis) against the capture's onset, vowel and
coda; every class below maps to ONE value across the whole call unless a rule is given.

Vowel classes: qamats = qamats gadol (default `AH` from F), qatan = qamats qatan (`O` from F), holam = any other `O`
(holam, holam male, the divine name's), u = shureq and qibbuts.

### 1. Ashkenazi Traditional (m428-accent-1; 3,003 marks differ from the default)

- Vowels: qamats → `O2` (1,508 notes), holam → `O2` (972), with the glide `Y ` before the coda on the syllable's last
  note (569 of 569: `['O2<…>Y <0,hz> ]`, `Y JH<10,>`, `Y S `). Qatan stays `O ` (57). The rest are unchanged.
  The glide stays when the coda is already a yod: Gen 12:2 G.O73Y is `['O2<326,233>Y Y <0,233> ]` (golden m524c, Lech
  L'cha with this accent, mark 65). An earlier review fix (89d81da, "R-HOLAM-YOD") dropped the glide there; m524c
  proves that wrong and it is reverted (gated: speak-hear GATE 9, red (9)).
- Consonants (the ASHKENAZI table): tav ת plain `T ` → `S ` (onset 74, coda 223), tav with dagesh `T` → `T ` (93), kaf
  plain `CZ` → `CH` (onset 84, coda 47), kaf with dagesh `K ` → `C ` (96), tsadi `T S ` → `T S` (onset 34, coda 65),
  zayin `ZZ ` → `ZZ` (27). Qof (`K `) and tet (`T `) are unchanged.
- Glottal: written (as the default).

### 2. Ashkenazi Modern (m428-accent-2; 2,179 marks)

As 1 without the holam change: qamats → `O2` (1,508), holam stays `O ` with no glide. The same ASHKENAZI consonants.

### 3. Sephardi (m428-accent-3; 30 marks)

Only the glottal mode: `sound` (qamats = patach for G2). 19 `JH<10,>` → `AL` (Gen 1:26 HF75/):ADFMF73H, mark 1227),
8 `AL` → `JH<10,>` ()ET-HF/)O73WR, mark 112), 2 `` → `AL` (RF(A71T, mark 7476), 1 `AL` → `` (W:/HF/(O73WP, mark 1089).
These are the same 30 marks by which the 147 and 207 captures differ.

### 4. Sephardi Traditional (m428-accent-4; 298 marks)

Glottal mode `sound`, plus ayin = `NG` in every position: onset `` → `NG` (167: (AL-P.:N"74Y, mark 48), intervocalic
`AL` → `NG` (29: WA/Y.A74(A&, mark 224), coda `` → `NG` (48: RFQI73Y(A, mark 197). Zayin `ZZ ` → `ZZ` (27).

### 5. U.S. Sephardi (m428-accent-5; 1,437 marks)

- Vowels: segol → `US_EH` (all 657 notes). The stress mark and the onset's `<0,hz>` come before it:
  `[R <0,207>'US_EH<…>`, `[JH<10,>US_EH<…>`, `['US_EH<…>`.
- Consonants (US_SEPHARDI): no gemination: a dagesh only hardens B K P (NN → `N ` 31, GG → `G ` 26, MM → `M ` 24, DD →
  `D ` 16, KK → `K ` 12, SS → `S ` 11, TTSS → `T S ` 7, VV → `V ` 5, TT → `T ` 2, zayin with dagesh `ZZ` → `Z ` 4); yod with
  dagesh stays `YY` (176). Lamed → `US_LL` (all 272 onsets and 190 codas). Kaf plain → `CH` (126). Zayin → `Z ` (18).
  Tav with dagesh → `T ` (91).
- Glottal: `sound` (the same 30 marks as 3).

### 6. Galician (m428-accent-6; 6,551 marks)

- Lower-case phonemes. Consonants (GALICIAN): `v b g d h zz t y ch k l m n s f p t s k r sh s` (tav plain `s `, kaf
  plain `ch`), no gemination, but chet stays `CH`, the alef glottal stays `JH<10,>`, and a resh with dagesh stays `R `
  (m524d Hab 3:13 R.O)$, mark 514; the only one captured). The intervocalic and
  divine-name `AL` → `al` (157). Mappiq he `HHHHAL` → `hhHHAL` (11). The divine name's `D N Y` → `d n y`.
- Vowels: patach and chataf patach → `ah`, segol and chataf segol → `eh`, chataf qamats → `u ` (m524d Hab 3:7
  )FH:FL"Y, mark 283; the only one captured), hiriq → `iy`, shureq and qibbuts → `iy`
  (319), shewa → `ax`, qatan → `O ` (57), tsere → `ah` plus the glide `y ` on the last note (349 of 349, the yod mater
  included: B."71YN `b 'ah y n`). Holam → `oy` on the syllable's last note (569) and `O ` on a melisma's earlier notes
  (403).
- **Qamats gadol** → `O ` in a closed syllable and `u ` in an open one (1,508 notes, all reproduced; `qamatsClosed`).
  Closed means that the next letter of the sub-word has no full vowel (a shewa or a chataf: HF75Y:TF71H `h O`, )EXF75D
  `'O d`), or is a yod (HA/M.F75YIM `m 'O | y iy m`), or is a final he with mappiq (L:/MIYN/F80H. `n 'O … hhHHAL`).
  Open means that the next letter is a quiescent alef or a silent final he (B.FRF74) `r 'u JH`, Y:HWF71H `n 'u y`), or
  the onset of a shureq (T.FM75W.T `t u | m`), or carries a chataf qamats (m524d Hab 3:7 )FH:FL"Y `JH u | h u`, marks
  282–283; a chataf patach closes: HF/):ADFMFH `h O`), or there is no next letter.
  R-GAL-QAMATS: fitted on this call and the Shavuot Day 2 haftarah (m524d); confirmed unchanged on the Shabbat HaGadol
  haftarah (2026-12-07, reference batch 23, b23-1 Mal 3:4–24 + 3:23: 154 open, 51 closed notes, all the capture's). Its reach
  to other books stays UNVERIFIED (a fitted rule).

### Outside the m428 call (R-ACCENT-UNSEEN)

Batch m524 (speak-hear GATE 7 and 9, byte for byte) captured two more calls with an accent:

- **m524d-hab-shavuot2-galician** (Shavuot Day 2 haftarah, Haftarah style, Galician; marks 0–825). The divine name read
  as Elohim takes the accent like any word: Hab 3:19 Y:HWIH (marks 774–777) is `eh | l oy | h 'iy | 'iy m` (default
  `E1 | L O | H IY M`): the accent's consonants, chataf segol `eh`, the holam's last-note `oy`, hiriq `iy`. The Adonai
  after it is `ah | d oy | n 'O | 'O y`. Chataf qamats is `u` and makes the qamats before it open (above), and a dagesh
  resh stays `R `. The earlier rule (89d81da: Elohim keeps the default tokens under every accent) was wrong.
- **m524c-lechlecha-ashk-trad** (Lech L'cha, Common Melody, Ashkenazi Traditional; marks 0–6927). Gen 15:2 Y:EHWIH, the
  Elohim reading with a chataf segol on the yod (marks 3441–3444), is `E1 | L O2 Y | H 'IY | 'IY M`: the holam takes
  `O2` and the glide. (Our syllabifier did not read that spelling as the divine name at all; R-SYL N1 now accepts it,
  also in the default call.) The glide before a yod coda (Gen 12:2) is above.

So the accent applies to the Elohim reading under every accent (captured: Galician and Ashkenazi Traditional here;
Ashkenazi Modern, Sephardi, Sephardi Traditional and U.S. Sephardi in reference batch 23b below, where their tables touch only
U.S. Sephardi's lamed `US_LL`). Chataf qamats is captured under all six: Galician `u`, the other five `O1` (Ashkenazi
Traditional b23-3, the other four b23b).

**Jerusalem's carried hiriq (Galician captured, b23-1).** A hiriq like any other: Galician Mal 3:4 is `sh u | l 'u |
iy m` (marks 20–22), and a qamats gadol before the carried hiriq is an open syllable (`u`). The other accents have no
hiriq token, so `IY` (UNVERIFIED). The dotless shin `#` is not read at all (W9), under every accent. The
accents are captured with Common Melody (Torah) and the Haftarah style (m524d); megillot and Tehillim use the same
speakBody, so the same tables are assumed to apply there (tests/unit/accents.test.ts pins the predictions).

### Reference batch 23 (2026-12-07, bead tt-eyk; tests/corpus/speak-b23.test.ts)

Six more calls, each byte for byte with no code change (Play to end of Aliyah, fresh launch, one accent set):

| Capture | Reading | Accent | Marks | Settles |
|---|---|---|---|---|
| b23-1 | Shabbat HaGadol haftarah, Mal 3:4–24 + 3:23 again | Galician | 0–1286 | carried hiriq `iy`, the qamats before it open (marks 20–22); R-GAL-QAMATS on Malachi |
| b23-2a | Shavuot Day 2 (Shabbat) Rishon, Deu 14:22–29 | Ashkenazi Modern | 0–651 | the tables on Deuteronomy |
| b23-2b | the same | U.S. Sephardi | 0–651 | the tables on Deuteronomy |
| b23-3 | Noach haftarah (Most Ashkenazim), Isa 54:1–55:5 | Ashkenazi Traditional | 0–1112 | chataf qamats `O1`, the qamats before it `O2` (Isa 54:2, marks 69–70) |
| b23-4a | B'reisheet Rishon, Gen 1:1–2:3 | Sephardi | 0–1830 | = m428-accent-3's phonemes there |
| b23-4b | the same | Sephardi Traditional | 0–1830 | = m428-accent-4's phonemes there |

No b23 call held the Elohim reading (Gen 1 has the word )ELOHIYM, Deu 14 only Adonai) or a chataf qamats under
Ashkenazi Modern, Sephardi, Sephardi Traditional or U.S. Sephardi; reference batch 23b asked for them.

### Reference batch 23b (2026-12-07, bead tt-eyk; tests/corpus/speak-b23b.test.ts)

The m524d call (Shavuot Day 2 haftarah, Hab 2:20 + 3:1–19, Common Melody, toolbar Play from w1, marks 0–825) under
the four accents still on prediction. All four byte for byte with no code change:

| Capture | Accent | Bytes | Hab 3:19 Y:HWIH (Elohim), marks 774–777 | Hab 3:7 )FH:FL"Y, marks 282–283 |
|---|---|---|---|---|
| b23b-hab-ashkmodern | Ashkenazi Modern | 31,937 | `E1 \| L O \| H 'IY \| 'IY M` (= default) | `JH O2 \| H O1` |
| b23b-hab-sephardi | Sephardi | 31,939 | = default | `JH AH \| H O1` |
| b23b-hab-sephtrad | Sephardi Traditional | 32,260 | = default | `JH AH \| H O1` |
| b23b-hab-ussephardi | U.S. Sephardi | 32,286 | `E1 \| US_LL O \| H 'IY \| 'IY M` | `JH AH \| H O1` |

So the Elohim reading and chataf qamats are now captured under all six accents; the predictions in
tests/unit/accents.test.ts were right and are now checked against these captures. Still open: Jerusalem's carried hiriq
under the five non-Galician accents (UNVERIFIED, `IY` predicted), R-GAL-QAMATS beyond Gen 1–6, Hab 3, Mal 3, and the
accents with the megillot and Tehillim styles.
