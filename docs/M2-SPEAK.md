# M2 speak-string generator (Task 10b)

`src/core/speak/generate.ts` turns melody events and the syllabifier's letters into the original app's DECtalk
`speak()` command string. Every rule was learned from the app's own strings
(`tests/fixtures/golden/dectalk-speak-breisheet-rishon{,-207}.txt`), and the strings are the gate.

## Result

| Range | 207 config (voiceAdj 0) | 147 config (voiceAdj −6, voice block) |
|---|---|---|
| Gen 1:1–2:3 (KOHEN, marks 0–1831): **hard gate**, the whole string | byte-identical | byte-identical |
| Gen 2:4–6:8 + maftir (marks 1832–7831): ratchet | 0 diffs | 0 diffs |
| The whole call (8 parts, 7,832 marks, 305 KB) | byte-identical | byte-identical |

Gates: `tests/corpus/speak-golden.test.ts` (byte gate, ratchet against `m2-known-diffs.json#speak`, red checks),
`tests/unit/speak-generate.test.ts` (per-rule examples), `tests/dectalk/speak-marks.test.ts` (the engine gives the
same PCM as the golden substring for Gen 1:1, and its callbacks report marks 0…24).

## API

```ts
speakReading(parts: SpeakPart[], style, opts: SpeakOpts): { text, events, marks: MarkRef[] }
speakString(rows, style, opts & { endOfAliyah? }): string     // one part
markMap(events): MarkRef[]       // mark N → { kind:'note', verse, word, syl, first, last } | { kind:'rest', verse, afterWord }
CAPTURE_207 = { voiceAdj: 0,  bpm: 46, voiceBlock: false, glottal: 'written' }
CAPTURE_147 = { voiceAdj: -6, bpm: 46, voiceBlock: true,  glottal: 'sound' }
```

The app sends a whole reading in **one** call: every aliyah and then the maftir. Each part gets its own melody
(END_OF_ALIYAH at the end of the part). The call has one header, marks numbered on across the parts, and one trailer.

**Mark numbers.** `[:index mark N]` uses N = the event's index in the call, starting at 0, with notes and rests
both counted. The DECtalk callback reports N unchanged. `[:index start 250]` does not offset it (seen on the
engine: 0…93 for Gen 1:1–1:3). So `marks[N]` is the word to highlight when callback N fires.

## String shape

- **Header:** `[:phon arpa on] [:volume set 99] [:index start 250] ` + (voice block `' [:name paul][:dv hs 105 gf 65] '`)
  + `[:lang he] [:comma -40] [:period -140] [:volume att 70] [:rate 97][:mode reading on] [jh-]`.
- **Note group:** `[` onset? `'`? VOWEL`<ms,hz>` coda? term.
  - The onset goes only on a syllable's first note, at that note's hz.
  - The coda goes only on its last note, at that note's hz.
  - `'` marks every note of the stressed syllable.
  - Phoneme names are padded to 2 characters (`O `, `U `, `B `).
- **Term:** `-] ` when the next note is the same syllable (melisma), `.]` on the verse's last note, else ` ]`.
- **Rest:** `[JH<ms,>-]`.
- **Trailer:** `  [JH]`.
- **Cluster:** a cluster is the onset or the coda. It is the letters' phoneme strings concatenated, with **one**
  `<0,hz>` after the last. A cluster that contains the alef glottal `JH<10,>` gets no `<0,hz>`. Examples:
  `R JH<10,>`, `JH<10,>T  ]`, `JH<10,>CZ ]` (8 + 6 + 3 + 1 + 1 cases). Multi-letter examples: `Y V <0,hz>`, and
  tsadi `T S <0,hz>`.

## Rules (counts: 207 capture, Gen 1:1–6:8, 4,513 syllables)

| id | rule | evidence |
|---|---|---|
| C1 | Consonants as [plain, dagesh] (table below). Dagesh lene and dagesh forte give the same string. | all onsets/codas |
| C2 | Tsadi is `T S ` and `TTSS` (dagesh). Zayin is `ZZ ` and `ZZ`. Tav with dagesh is `T`, with no pad. | 95 / 6 / 27 / 4 / 92 |
| G1 | Alef onset: `JH<10,>`. Ayin onset: nothing. Coda alef: `JH<10,>`. Coda ayin: nothing. | 419 / 157 / 124 / 33 |
| G2 | Alef or ayin right after the previous syllable's vowel letter, in the same maqaf sub-word (a `/` may come between), with "the same vowel": `AL<0,hz>`. | 113 (+35 divine name) |
| G2-207 | Same vowel = the same *written* vowel class: {A, :A}, {F, O, :F}, {E, :E, :}, {"}, {I}, {U, shureq}. Qamats goes with holam, not with patach. | |
| G2-147 | Same vowel = the same *VowelSound* class: {AH, A1}, {EH, E1, AX}, {EY}, {IY}, {O}, {U}. | |
| M1 | Coda yod after IY / EY / EH (directly after the vowel letter) is silent. Before a bare vav it is kept: `-IYW` → `IY Y V`. | 271 / 5 |
| M2 | A bare vav right after O (holam male) or IY (ketiv `HIW)`) is silent. | 108 / 4 |
| M3 | Suffix `-FYW` (read -av): the yod is silent, the vav is `V `. | 5 |
| M4 | Coda he with no vowel is silent. Mappiq `H.` is `HHHHAL`. He with a silent shewa is `H `. | 200 / 11 / 14 |
| F1 | Furtive patach: the vowel comes first, then its guttural (`AH<…>CH<0,hz>`; ayin gives nothing). | 9 / 14 |
| S1 | Shureq: the letter before `W.` is the onset, and `W.` gives only the vowel `U`. | |
| N1 | The divine name read as Adonai: `AL A1 \| D O \| N 'AH Y`. After a vowelled prefix the yod is silent (`L A1 \| D O \| N 'AH Y`). UNVERIFIED: the Elohim reading (`L`, `H`, `M`); there is no Y:HWIH in Gen 1–6. | 36 |

Consonant table, [plain, with dagesh]:

| | | | | | | | |
|---|---|---|---|---|---|---|---|
| B `V `/`B ` | G `G `/`GG` | D `D `/`DD` | H `H ` | W `V `/`VV` | Z `ZZ `/`ZZ` | X `CH` | + `T `/`TT` |
| Y `Y `/`YY` | K `CZ`/`K ` | L `L ` | M `M `/`MM` | N `N `/`NN` | S `S `/`SS` | P `F `/`P ` | C `T S `/`TTSS` |
| Q `K `/`KK` | R `R ` | $ `SH` | & `S `/`SS` | T `T `/`T` | | | |

## The two captures (AL vs JH, 30 marks)

The captures disagree in 30 note marks, and only on G2. Within each capture, the same word is consistent every
time.

- In the 207 capture, AL also appears after qamats before holam: `HF/)OWR`, `WF/)OK"L`, `HF/(OWP` (12 marks).
- In the 147 capture, AL also appears after qamats before patach or chatef-patach: `HF/):ADFMFH`, `HF/)AXAT`,
  `RF(AT` (18 marks).

The 147 rule compares VowelSounds. The 207 rule compares written vowels, with Ashkenazic qamats grouped with holam.
**Settled (reference msg 50515, docs/M5-ACCENTS.md):** the Accent selects the rule (Sephardi, Sephardi Traditional and
U.S. Sephardi compare sounds; blank, both Ashkenazi accents and Galician compare written vowels). Voice selects the
voice block and voiceAdj. The 147 capture is Voice Baritone + Accent Sephardi, byte for byte over all 7,832 marks.

## Red checks

- **(a)** Shin set to `S` in the table: the gate fails at mark 2 (`[S <0,233>'IY…` vs `[SH<0,233>'IY…`).
- **(b)** The 147 glottal rule on the 207 capture: the gate fails at mark 112 (`HF/)OWR`).
- **(c)** The 207 header on the 147 capture: the gate fails at the header.
- **Source edit:** tav-with-dagesh changed from `T` to `T ` in the source: the gate fails at mark 262
  (`[T <0,185>'AH` vs `[T<0,185>'AH`). The edit was reverted.
