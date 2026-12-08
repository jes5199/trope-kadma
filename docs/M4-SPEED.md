# M4 Speed and Voice volume: what they do to the speak() string

Date: 2026-12-03. Evidence: the original app's own speak() strings (reference msg 50425), all for B'reisheet Shabbat,
Rishon shown, every tab ticked, no selection, 207 config: the same 7,832-mark call as
`dectalk-speak-breisheet-rishon-207.txt`. Files `tests/fixtures/golden/m4-1-speed-*.txt`, `m4-2-voicevol-*.txt`,
`m4-2-instrvol-*.txt`. Tables: `src/core/speak/speed.ts`. Gate: `tests/corpus/speak-speed.test.ts` (every position,
byte for byte).

## Speed

14 positions (0–13 lit bars of a 13-bar row), default 4. Two things change: the header's `[:rate N]` and every note
and rest duration `<ms,…>`. Nothing else changes: pitches, phonemes, glottals `JH<10,>` and the `<0,hz>` cluster
markers are the same.

### Decoding

Each capture was parsed mark by mark (`parseSpeak`) and lined up with our melody events for the same call (7,832
events, kind and D letter known). At every position, every D letter has **exactly one** ms value in the capture (no
position mixes two values for one letter), so the speed is one tempo per position:

| pos | file | `[:rate]` | t | t. | s | s. | e | e. | q | q. | bpm interval (all 8 letters) | bpm |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | bars00 (= min) | 90 | 208 | 313 | 417 | 625 | 833 | 1250 | 1667 | 2500 | [17.996, 18.000] | 18 |
| 1 | bars01 | 90 | 170 | 256 | 341 | 511 | 682 | 1023 | 1364 | 2045 | [22.000, 22.002] | 22 |
| 2 | bars02 | 90 | 129 | 194 | 259 | 388 | 517 | 776 | 1034 | 1552 | [29.000, 29.004] | 29 |
| 3 | bars03 | 90 | 99 | 148 | 197 | 296 | 395 | 592 | 789 | 1184 | [37.999, 38.023] | 38 |
| 4 | bars04-default | 97 | 82 | 122 | 163 | 245 | 326 | 489 | 652 | 978 | [45.989, 46.012] | 46 |
| 5 | bars05 | 105 | 69 | 104 | 139 | 208 | 278 | 417 | 556 | 833 | [53.989, 54.005] | 54 |
| 6 | bars06 | 120 | 61 | 92 | 123 | 184 | 246 | 369 | 492 | 738 | [60.976, 61.017] | 61 |
| 7 | bars07 | 135 | 48 | 72 | 96 | 144 | 192 | 288 | 385 | 577 | [77.990, 78.023] | 78 |
| 8 | bars08 | 145 | 45 | 68 | 90 | 136 | 181 | 271 | 361 | 542 | [82.988, 83.026] | 83 |
| 9 | bars09 | 150 | 42 | 63 | 83 | 125 | 167 | 250 | 333 | 500 | [89.955, 90.000] | 90 |
| 10 | bars10 | 150 | 31 | 46 | 61 | 92 | 123 | 184 | 246 | 369 | [121.951, 122.117] | 122 |
| 11 | bars11 | 150 | 24 | 36 | 48 | 73 | 97 | 145 | 194 | 290 | [154.905, 155.039] | 155 |
| 12 | bars12 | 150 | 21 | 31 | 42 | 63 | 83 | 125 | 167 | 250 | [179.641, 180.000] | 180 |
| 13 | max | 200 | 17 | 26 | 35 | 52 | 69 | 104 | 139 | 208 | [215.827, 216.606] | 216 |

The interval is the set of real bpm for which `(60 / bpm) · D · 2 · 1000` rounds to every observed value (same
pipeline as `dur2ms`, multiplier 2). Each interval holds exactly one integer, and that integer reproduces all eight
letters (rests use the same letters and the same values). **The multiplier does not interact:** only the product
bpm/multiplier matters, so the table is given with the existing multiplier 2.

### The rounding rule: ties go up

Three cells sit exactly on a half at the integer bpm, and all three go **up**:

| pos | letter | exact value | capture | half-to-even would give |
|---|---|---|---|---|
| 0 (bpm 18) | t. | 312.5 | 313 | 312 |
| 9 (bpm 90) | t. | 62.5 | 63 | 62 |
| 12 (bpm 180) | s. | 62.5 | 63 | 62 |

`dur2ms` therefore now rounds half up (`floor(x + 0.5)`), not half-to-even. Bpm 46 has no tie, so every earlier gate
is unaffected (all still green). The pre-golden plan's "traced helper example" (e. at 72 bpm = 312) assumed
half-to-even; its unit test now says 313. **Alternative reading (byte-identical on this evidence):** the engine's bpm
is a non-integer just below 18, 90 and 180 (each interval above allows it) with half-to-even rounding. The two cannot
be told apart from strings; the table of integer bpm with ties up is the simplest rule that reproduces every byte.

Red by perturbation (run once, then reverted): with `dur2ms` back on half-to-even, the gate fails at exactly the three
tie positions, 0 (mark 0, `AX<312>` vs `<313>`), 9 (mark 0) and 12 (mark 39), and stays green on the other eleven.

### Is there a formula?

No closed form reproduces all 14. Five values are multiples of 72/4 = 18 (18 = 72·¼, 54 = 72·¾, 90 = 72·1¼,
180 = 72·2½, 216 = 72·3), consistent with "bpm = 72 × a speed factor" (the plan's R-TEMPO note), but the factors of the
other nine (22/72, 29/72, 38/72, 46/72, 61/72, 78/72, 83/72, 122/72, 155/72) are not a geometric or linear series
(successive ratios 1.22, 1.32, 1.31, 1.21, 1.17, 1.13, 1.28, 1.06, 1.08, 1.36, 1.27, 1.16, 1.20). The rate table is
flat at the ends (90 for 0–3, 150 for 9–12) while the bpm keeps moving. So both are tables (`SPEED_BPM`,
`SPEED_RATE`).

### Corrections to the batch-5 note

`bars11 == bars12` (docs/OBSERVED.md batch 5) is not so: the two files are the same **size** (as are bars12 and max,
and bars07–09) but differ from byte 173 on (bpm 155 vs 180; e = 97 vs 83 ms). Same-size pairs are an artefact of the
ms values having the same digit counts. The gate's red (d) pins this. `min` is byte-identical to `bars00`.

## Voice volume

7 positions (0–6 lit bars of 6), default 3. Only the header's `[:volume att NN]` changes: 0 → `00`, 1 → `50`,
2 → `60`, 3 → `70`, 4 → `80`, 5 → `90`, 6 → `99` (two digits). `[:volume set 99]` is fixed. Gated byte for byte at all
seven positions.

**Decision: the Voice level goes into the string only, the voice's Web Audio bus stays at unity.** The original
applies it inside DECtalk, and so do we: the PCM level is DECtalk's. A Web Audio gain on top would attenuate twice.
Checked on the engine (`tests/dectalk/voice-att.test.ts`, Gen 1:1 marks 0–5): att 00 is digital silence (peak 0) with
the same sample count and the same index marks as att 70, so Voice at 0 still times the highlight and the Instr.
track; peaks 00 → 0, 50 → 2779, 60 → 3926, 70 → 5545, 80 → 7833, 90 → 11064, 99 → 15098 (about +3 dB per 10).

## Instr. volume

Never enters the string: `m4-2-instrvol-min.txt` and `-max.txt` are byte-identical to the default call. It stays a Web
Audio gain on the Instr. track. The original draws 6 bars (shots/m4/sliders-default.png, sl-m4-2-instrvol-{min,max}.png:
6 lit at max, none at min), default 3 lit: so 7 positions, default 3, like Voice. The gain curve (level/6)² is ours
(UNVERIFIED R-VOL).

## UNVERIFIED

- **R-SPEED-LIVE:** changing Speed or Voice volume during a chant applies from the next Play. The original rebuilds
  the string; whether it restarts the running chant (and from where) is not observed. Instr. applies at once.
- **R-TEMPO (rounding):** integer bpm with ties up vs. a non-integer bpm just below 18/90/180 with half-to-even: the
  strings cannot tell them apart (above).
- **R-VOL:** the Instr. gain curve.
- Only one reading (B'reisheet, Common Melody, 207 config) is captured at the non-default positions; the tables are
  assumed to apply to every reading type and style.
