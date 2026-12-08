# M1 Reader: visual verification

Driven with `scripts/screenshot.ts` (Playwright + cached headless Chromium, 1366x900) against the Vite dev
server on 127.0.0.1:5199. Each run records `pageerror` and `console` errors, counts the `⟦…⟧` unknown-notation
markers in the Hebrew pane, collects `.range-error` elements, clicks word 2, and reads the status bar.
Usage: `npx tsx scripts/screenshot.ts <out.png> '<hash>' [--full]`.

## Genesis (default reading), `docs/evidence/m1-genesis.png`

Compared against the original TropeTrainer 6 capture (`docs/evidence/genesis-trope-highlighting.png`).

| Check | Result |
|---|---|
| Words per line 7/8/7/6/7/7 match the original | PASS |
| Enlarged bet present in word 1 | PASS |
| Status bar shows MUNACH after clicking word 2 (בָּרָ֣א) | PASS |
| Paseq present | PASS |

## Per-reading results

All screenshots viewed by eye. "Click" = clicking word 2 updated the status bar.

| Reading | Hash | Unknown markers | Range errors | Console errors | Click -> status | Screenshot | Result |
|---|---|---|---|---|---|---|---|
| Haftarah: B'reisheet / Most Ashkenazim (ISA 42:5-43:10, 353 words) | `#B'reisheet/11/R1` | 0 | 0 | 0 | `(ISA 42:5)  Trope: MUNACH LEGARMEH` | `docs/evidence/m1-haftarah.png` | PASS |
| Megillat Esther (EST 1:1-10:3, 2652 words) | `#Megillat%20Esther/0/R1` | 0 | 0 | 0 | `(EST 1:1)  Trope: MUNACH` | `docs/evidence/m1-esther.png` | PASS |
| Tehillim by Chapter, Psalm 150 (PSA 150:1-6) | `#Tehillim%20by%20Chapter/149/R1` | 0 | 0 | 0 | `(PSA 150:1)  Trope: AZLA LEGARMEH` | `docs/evidence/m1-tehillim150.png` | PASS |
| HiHoliday: Rosh Hashanah Day 1, Rishon (GEN 21:1-4) | `#Rosh%20Hashanah/0/KOHEN` | 0 | 0 | 0 | `(GEN 21:1)  Trope: MERCHA` | `docs/evidence/m1-hiholiday.png` | PASS |
| Ketiv/qere: Noach, Shabbat Triennial year 2, Rishon (GEN 8:15-22) | `#Noach/4/KOHEN` | 0 | 0 | 0 | `(GEN 8:15)  Trope: TIPCHA` | `docs/evidence/m1-ketiv.png` | PASS |
| Vayishlach / Shabbat / Chamishi (GEN 33:21-35:11) | `#Vayishlach/0/CHAMISHI` | 0 | 1 (expected) | 0 | n/a (no words) | `docs/evidence/m1-vayishlach-chamishi.png` | PASS (known error shown inline) |

Notes:
- Ketiv/qere (GEN 8:17): the ketiv הוצא renders in light grey immediately before the qere הֵיצֵא. This follows the
  render.ts display rule that is marked UNVERIFIED against the original app.
- Vayishlach Chamishi shows the red inline message "This part's verse range could not be read. GEN33:21-35:11:
  start verse missing: gen 33:21", with the aliyah tabs and the status bar intact. It is not a blank page.
- Esther, 2652 words, loaded and rendered with no problems at the default viewport.
- The Haftarah and Tehillim click-test words are "word 2" of the verse, which in both is a word bearing a paseik
  (`|`), so the status text is the paseq naming rule's output (see "Paseq fix" below): `MUNACH LEGARMEH` and `AZLA LEGARMEH`. We did not cross-check these against the original app.
- Line breaks come from Kinnor data. Some lines hold one word (Rosh Hashanah line 1 holds only וַיהוָה;
  Genesis 8:15 line 1 holds וַיְדַבֵּר). Genesis 1 line counts match the original; other readings have not been compared.

## Test-suite totals

```
npm run typecheck       tsc --noEmit: no errors
npm test                Test Files  12 passed (12) / Tests  219 passed (219)
npm run check:wlc       verses compared: 12011; Kinnor words: 131974; WLC words: 131890
                        identical words: 129721 (98.29% of Kinnor words); diffs: 2467
                        OK: every diff is a classified edition difference; zero bugs
npm run check:attachment  verses aligned: 12011; skeleton-equal word pairs: 130608
                        all 4105 prepositive codes: wrong-letter 1, no-accent 7, any-mismatch 12
                        OK (gates: wrong-letter <= 3, no-accent <= 10)
```

## Known limitations

- Vayishlach Chamishi (`GEN33:21-35:11`) cannot load: Genesis 33:21 is missing from `readings.jsonl`. This is a
  Kinnor data gap; the UI shows it as an inline error.
- The ketiv/qere display rule is unverified against the original app.
- Staff notation and audio are not part of M1 (placeholder staff and disabled Play/Stop).
- Visual comparison with the original is done only for Genesis; the other readings were checked for load errors,
  unknown markers, console errors and click behaviour, not against original screenshots.
- Verification covers one reading per category, not the whole catalog.

## Paseq fix (status bar named paseq words "PASEIK")

`wordTrope` now returns `{ name, beforePesik }`: 05 is dropped when another accent is present and reported as
`beforePesik`. `displayName(tradition, name, { beforePesik })` picks the `ON_ONE_WORD_BEFORE_PESIK_VALUE` attribute,
then the root attribute (AZLA), then the tradition's `<NAME>_LEGARMEH` entry, then an UNVERIFIED generic
"<name> LEGARMEH". No word in the corpus has 05 as its only accent (1,269 words carry 05).

Dev server screenshots, word 2 clicked, default tradition (ASHKENAZ): `#Tehillim%20by%20Chapter/149/R1` gives
`(PSA 150:1)  Trope: AZLA LEGARMEH` (was `PASEIK`, then `KADMA LEGARMEH`); `#B'reisheet/11/R1` gives
`(ISA 42:5)  Trope: MUNACH LEGARMEH` (from the `MUNACH_LEGARMEH` entry).

RULING (confirmation requested live from the original app): a kadma-shaped accent (63) before a paseq is named
AZLA LEGARMEH. Evidence in `tropenames3.xml`: the root `NAME="AZLA" HEB_VALUE=")AZ:LF63)"` carries
`ON_ONE_WORD_BEFORE_PESIK_VALUE="AZLA LEGARMEH"`; an `AZLA_LEGARMEH` CHR has Hebrew ending `63YH05`; and
TAAMEI_EMET maps KADMA before a pesik to "AZLA LEGARMEH". `displayName` therefore looks up AZLA's pesik variant
(tradition, then root) and the `AZLA_LEGARMEH` CHR before the generic rule.

## Final-review fixes

Malformed hash (`#%`) no longer throws (notice text now lives in `selection.ts`); `/content/` rejects non-loopback
Host headers with 403 (DNS rebinding); `expandRange` throws RangeError for a missing middle chapter or a reversed
range; book inheritance in `sedrot.ts` is limited to the same element (deliberate deviation from "first range in the
same READING", for safety); `AliyahTabs` is keyed by reading and option so tick state resets.
