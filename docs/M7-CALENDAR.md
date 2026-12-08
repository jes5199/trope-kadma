# M7 calendar core: rules, mapping to sedrot, open questions

Bead `tt-88a`. Pure module `src/core/calendar/`, no UI. Written clean-room from the published rules of the fixed
Hebrew calendar and the annual reading cycle. No table, code or library (GPL or other) was consulted or copied, and
nothing under the old repo was read. Content names come from `encodings/sedrot.xml` (`TT_DATA_DIR`). What the
original shows comes from docs/OBSERVED.md (batch 1 "Readings picker", batch 3 picker extras, batches 7/8).

| File | What it does |
|---|---|
| `hebrew.ts` | Gregorian ↔ fixed day numbers; Hebrew ↔ fixed day numbers (molad and dechiyot); year length, kind and leap; month lengths and names; the picker's date format (`3-Oct-2026`). |
| `parsha.ts` | For a Shabbat and Israel/Diaspora: the parasha (single or combined) or the festival reading that displaces it. `cycleYear(y)` lays out a whole annual cycle and re-checks its anchors. |
| `schedule.ts` | `buildSchedule(from, to, locale)` builds the picker's dated entries (parshiot, holidays, Rosh Chodesh, daily Tehillim), each with its sedrot READING, its label and the per-day option. `shabbatSpecials` gives a Shabbat's SPECIAL tags. `resolveEntry` picks the sedrot OPTION/HAFTARAH. |

Tests: `tests/unit/calendar-hebrew.test.ts` (12), `tests/unit/calendar-parsha.test.ts` (13),
`tests/unit/calendar-schedule.test.ts` (30), `tests/corpus/calendar.test.ts` (11).

## 1. The calendar (hebrew.ts)

These are the classical rules, as set out in the standard codifications of the fixed calendar (e.g. the "Laws of the
Sanctification of the Month") and in every general reference on it:

- A day has 24 hours and an hour has 1080 parts (chalakim). The mean lunation is 29 d 12 h 793 p.
- The epoch molad (BaHaRaD) falls on day 2 (Monday) at 5 h 204 p, counted from 6 pm, for Tishrei of year 1.
  1 Tishrei of year 1 is fixed day −1373427 (Monday 7 Oct 3761 BCE, proleptic Julian). Fixed day 1 is
  1 Jan 1 CE (Gregorian).
- Leap years are positions 3, 6, 8, 11, 14, 17 and 19 of the 19-year cycle, i.e. `(7y+1) mod 19 < 7`. A cycle has
  235 months, so the months before year y are `⌊(235y − 234)/19⌋`.
- Rosh Hashanah is the molad's day, moved by four postponements:
  1. molad zaken: a molad at or after 18 h (noon) moves it to the next day;
  2. lo ADU rosh: it never falls on Sunday, Wednesday or Friday;
  3. GaTaRaD: in a common year, a Tuesday molad at or after 9 h 204 p moves it (to Thursday, via rule 2);
  4. BeTUTaKPaT: in the year after a leap year, a Monday molad at or after 15 h 589 p moves it to Tuesday.
- Year length is the gap between two Rosh Hashanahs: 353/354/355 (deficient/regular/complete), plus 30 in a leap
  year. Cheshvan has 30 days only in a complete year. Kislev has 29 only in a deficient one. Adar has 29 days in a
  common year; in a leap year Adar I has 30 and Adar II has 29.

The checks are as follows. The Gregorian conversion agrees with the platform `Date` on every day from 1800 to 2200;
`Date` is an independent implementation. Hebrew round-trips on every day from 1950 to 2070, and consecutive days are
contiguous. Over 5500–6100 the only lengths are 353–355 and 383–385, Rosh Hashanah never falls on Sun/Wed/Fri, and
exactly the 14 known year types occur. The fixed points hold: RH 5786 = 23 Sep 2025, RH 5787 = 12 Sep 2026,
RH 5788 = 2 Oct 2027, Pesach 5786 = 2 Apr 2026, Pesach 5787 = 22 Apr 2027.
Mutation check: removing GaTaRaD turns 3 of the hebrew tests red.

**Correction to the brief:** "Pesach 5787 = 2 Apr 2027" cannot be right. 15 Nisan is always 163 days before the
next Rosh Hashanah, and RH 5788 = 2 Oct 2027 (also in the brief), so Pesach 5787 = **22 Apr 2027**. 2 Apr is
**2026** (Pesach 5786). 2 Apr 2027 is 24 Adar II 5787. A test pins this.

## 2. The annual Torah-reading cycle (parsha.ts)

These are the standard rules of the annual cycle (as codified in the laws of Torah reading, Orach Chayim 428, and in
the usual mnemonics):

1. The cycle starts with B'reisheet on the first Shabbat after Sh'mini Atzeret (22 Tishrei).
2. A Shabbat that is a festival or Chol HaMoed day has the festival's reading. The Diaspora keeps the second days:
   Sukkot 16 Tishrei, Simchat Torah 23 Tishrei, Pesach 22 Nisan and Shavuot 7 Sivan. Israel does not.
3. Seven pairs can be combined: Vayakhel+P'kudei, Tazria+M'tzora, Acharei+K'doshim, B'har+B'chukotai,
   Chukkat+Balak, Mattot+Masei and Nitzavim+Vayeilech.
4. Anchors close stretches of the year:
   - in a common year, Tzav on the last Shabbat before Pesach (firm);
   - B'midbar on the last Shabbat before Shavuot ("pikdu v'itzru"); this one can give way, see below;
   - D'varim on the last Shabbat on or before 9 Av ("Chazon"; Va'etchanan follows it, "Nachamu") (firm);
   - Nitzavim on the last Shabbat before Rosh Hashanah (firm).
   In each stretch the number of combined pairs is (parshiot to place) − (free Shabbatot). They are taken in this
   order of preference:
   - before Pesach: Vayakhel+P'kudei;
   - Pesach → Shavuot: Tazria+M'tzora, Acharei+K'doshim, B'har+B'chukotai (in a leap year Vayakhel+P'kudei first);
   - Shavuot → 9 Av: Mattot+Masei, then Chukkat+Balak.
   When a stretch has more free Shabbatot than parshiot, its anchor cannot hold, and the stretch runs on into the
   next one, which then combines one pair fewer.
5. Nitzavim+Vayeilech are combined unless Rosh Hashanah is on Monday or Tuesday. Then two Shabbatot fall between
   Rosh Hashanah and Sukkot: Vayeilech is read on Shabbat Shuva and Ha'azinu after Yom Kippur.

Results, all derived from the rules and pinned in tests:

- **5786 (2025–26) and 5787 (2026–27)**: every Shabbat of calendar 2026 and 2027, in both locales, is pinned.
  B'reisheet falls on 10-Oct-2026 and Noach on 17-Oct-2026, as observed.
- **The Israel/Diaspora divergence in 2026 and 2027 starts after Shavuot, not after Pesach.** In both years the second
  day of Shavuot is a Shabbat (23 May 2026, 12 Jun 2027). Israel reads Nasso that day, and the two stay a week
  apart until the Diaspora reads **Chukkat+Balak** (27 Jun 2026, 17 Jul 2027) while Israel reads Balak. Neither
  year has an 8th day of Pesach on Shabbat (22 Nisan is a Thursday in both).
- Combined pairs by year type, both locales, over 600 years: an inline snapshot in the parsha test. It agrees with the
  well-known facts we know independently:
  - 5785: Vayakhel and P'kudei apart;
  - 5778: Israel reads B'har and B'chukotai apart after the 8th day of Pesach on Shabbat;
  - 5779 and 5782: Israel reads Mattot and Masei apart;
  - 5786: Nitzavim, Vayeilech and Ha'azinu on three Shabbatot.
- The arithmetic says **B'midbar is not always right before Shavuot**. In a leap year that begins on Thursday
  (383 or 385 days) every pair is read apart (Mattot and Masei too), and B'midbar is read two Shabbatot before
  Shavuot, with Nasso on the Shabbat before. The next such years are 5795 (Shabbat 9-Jun-2035 = Nasso) and 5798.
  This follows from counting Shabbatot alone, but nobody has observed it (reference request R8).

Mutation check: swapping the Mattot/Chukkat preference turns 4 parsha tests red.

## 3. The dated entries (schedule.ts) and their sedrot mapping

The READING names below are sedrot's own. Every entry in 13-Nov-2025..23-Dec-2027 maps to an existing READING and
OPTION, in both locales (`tests/corpus/calendar.test.ts`). Counts are asserted. Diaspora: 100 parsha, 30 holiday,
24 Rosh Chodesh, 771 + 771 Tehillim. Israel: 102 / 28 / 24 / 771 + 771. **The pinned list of unmapped entries is
empty, and so is the list of SPECIAL gaps.** A negative control shows that a bad READING or option is reported.

| Entry | sedrot READING | Per-day option (exact NAME) |
|---|---|---|
| Shabbat parasha | the parasha, or a combined one (`Vayakhel+P'kudei` …) | Torah `Shabbat` (or the `SPECIAL="ThreeTorahs"` option on Rosh Chodesh + Chanukah/Shekalim/HaChodesh); Haftarah and Maftir chosen by SPECIAL, see below |
| Rosh Hashanah (1–2 Tishrei, "d1/d2" observed) | `Rosh Hashanah` | `[Shabbat ]Rosh Hashanah Day 1-Holiday Melody`, `Rosh Hashanah Day 2-Holiday Melody` |
| Fast of Gedalia (3 Tishrei; Sunday if Shabbat) | `Fast of Gedalia` | `Public Fast Day` |
| Yom Kippur | `Yom Kippur` | `[Shabbat Yom Kippur-]Shacharit-Holiday Melody` |
| Sukkot (15–20 Tishrei) | `Sukkot` | `Diaspora - Day 1/2`, `Diaspora - Intermed. Day k - weekday/Shabbat`; Israel `Israel - Day 1`, `Israel - Intermed. Day k - weekday - (standard)` / `- Shabbat` |
| Hoshana Rabbah (21 Tishrei) | `Hoshana Rabbah` | `Hoshana Rabbah - Diaspora` / `- Israel (Standard)` |
| Sh'mini Atzeret (22 Tishrei) | `Sh'mini Atzeret` | Diaspora `Weekday - Diaspora - Most communities (RA opt 2)` or `Shabbat - Diaspora`; Israel `Israel (Simchat Torah)` |
| Simchat Torah (23 Tishrei, Diaspora only) | `Simchat Torah` | `Ashkenazim and some Sephardim` |
| Chanukah (25 Kislev + 8 days) | `Chanukah` | `Day 1 Weekday`, `Day n Weekday - Ashkenazim`, `Day 6/7 Weekday - Rosh Chodesh`, `Day n (Shabbat <parasha>[+Rosh Chodesh])` |
| Tenth of Tevet | `Tenth of Tevet` | `Public Fast Day` |
| Fast of Esther (13 Adar/Adar II; Thursday if Shabbat) | `Fast of Esther` | `Public Fast Day` |
| Purim (14 Adar/Adar II) | `Purim` | `Purim` |
| Pesach (15–22 / 15–21 Nisan) | `Pesach` | `Diaspora/Israel - Day 1 (Weekday/Shabbat)`, `Diaspora - Day 2`, `… Intermed. Day k (on Shabbat / on Sunday / on Monday / except …)`, `… Day 7 (…)`, `Diaspora - Day 8 (…)` |
| Shavuot (6–7 / 6 Sivan) | `Shavuot` | `Day 1`, `Day 2 (Weekday/Shabbat)` |
| 17 Tammuz, Tisha B'Av (Sunday if Shabbat) | `Seventeenth of Tammuz`, `Tisha B'Av` | `Public Fast Day`, `Tisha B'Av - Shacharit` |
| Rosh Chodesh `<month>` (30th + 1st, or the 1st; none for Tishrei) | `Rosh Chodesh` | `Rosh Chodesh`; in Chanukah `Chanukah Day 6` / `Chanukah Day 7` |
| Tehillim Day N (monthly; N = Hebrew day of month) | `Daily Tehillim (complete each month)` | `Tehillim Day N`; day 29 is `Tehillim Day 29 (of 29)` or `(of 30)` by the month's length; `Tehillim Day 30` |
| Tehillim weekday (weekly) | `Daily Tehillim (complete each week)` | `Tehillim Sunday` … `Tehillim Shabbat` |

**SPECIAL tags on a Shabbat** (`shabbatSpecials`, most specific first) and the sedrot SPECIAL they select:
- Shabbat Chanukah, Shabbat Chanukah II (the second Shabbat), Shabbat Chanukah + Rosh Chodesh, Chanukah Day n
  (maftir);
- Shabbat Shekalim (the Shabbat on or before 1 Adar, Adar II in a leap year), Shabbat Zachor (the Shabbat before
  Purim), Shabbat Parah (the Shabbat before HaChodesh), Shabbat HaChodesh (on or before 1 Nisan), Shabbat HaGadol
  (the Shabbat before Pesach), Shushan Purim (Shabbat 15 Adar; a tag only, never the default);
- Between Rosh Hashanah and Yom Kippur (3–9 Tishrei);
- Shabbat Rosh Chodesh (the 30th, or the 1st), plus "Shabbat Rosh Chodesh and Erev Rosh Chodesh" when the Shabbat
  is the 30th; Shabbat Erev Rosh Chodesh (the 29th);
- Pinchas: "After 17th of Tammuz" when Pinchas is one of the three Shabbatot that end with Shabbat Chazon,
  "Before 17th of Tammuz" otherwise.

`resolveEntry` takes the first tag the READING has an option for. Within that tag it prefers the option whose
`+Rosh Chodesh` / `+Erev Rosh Chodesh` name suffix matches the day; ties go to file order. With no tag it takes the
first HAFTARAH/Haftarah without a SPECIAL and the cycle-0 `Standard` Maftir. Observed and asserted: B'reisheet
10-Oct-2026 gives haftarah `Shabbat Erev Rosh Chodesh` (1SA20:18-20:42).

**Undated READINGs** (never in the schedule): the Demo readings, `V'zot Hab'rachah`, `Tehillim by Book/Chapter`,
the Megillot readings; also `Mattot`, `Masei`, `Nitzavim` and `Vayeilech`, which are read separately only in years
outside this range.

## 4. UNVERIFIED choices (pinned in the corpus test)

1. Multi-day holidays are **one entry with every date** ("d1/d2/…"). This is observed only for the two days of Rosh
   Hashanah and Rosh Chodesh. Sukkot (6 dates), Pesach (7–8) and Chanukah (8) are guesses; the picker may instead
   list each day, or only the first.
2. Hoshana Rabbah is its own entry (it is its own READING). Sukkot covers 15–20 Tishrei.
3. Israel: one `Sh'mini Atzeret` entry on 22 Tishrei with `Israel (Simchat Torah)`, and **no** `Simchat Torah`
   entry.
4. The default holiday option is the first in file order (Holiday Melody where both exist; Ashkenazi weekday Chanukah
   options; "(standard)" Israel Sukkot options).
5. Rosh Chodesh labels: only "Heshvan" is observed. "Kislev, Tevet, Sh'vat, Adar, Adar I, Adar II, Nisan, Iyar,
   Sivan, Tammuz, Av, Elul" are guesses. Rosh Chodesh Tishrei is not listed. Rosh Chodesh is listed even on Shabbat,
   with option `Rosh Chodesh`.
6. The haftarah/maftir chosen for every SPECIAL other than Shabbat Erev Rosh Chodesh is the first by file order
   (e.g. Tzav 27-Mar-2027 Parah → "Shabbat Parah: Sephardim and Chabad", because Tzav lists it first). The
   ThreeTorahs Torah option is assumed to be preselected on Mikeitz + Rosh Chodesh.
7. Tehillim: the monthly entry's label is the option name (observed for Day 23 only). Days 29/30 and the weekly
   cycle are listed one entry per day across the range (not observed).
8. Megillot are not dated (Purim, Pesach, Shavuot, Sukkot and Tisha B'Av carry them as options of their READING).
9. Book headers for parshiot are "Genesis" … "Deuteronomy" (the spelling is not observed). Holidays sit among the
   parshiot by date.

## 5. Open questions for the reference (`tropetrainer-revival`)

1. How are Sukkot, Pesach and Chanukah listed: one row with all dates, a row per day, or the first date only? Where
   do Hoshana Rabbah and Chol HaMoed go?
2. In Israel mode, is "Simchat Torah" listed (on 22 Tishrei), or only Sh'mini Atzeret?
3. What are the exact Rosh Chodesh labels for every month, Adar I/II included? Is Rosh Chodesh listed when it falls
   on Shabbat (17/18-Apr-2026)?
4. For each special Shabbat (list in R5), which Torah, Haftarah and Maftir option is preselected?
5. Tehillim filter: are all days of the range listed, or only today? How is day 29/30 labelled? What does the weekly
   cycle show?
6. Are fast days and Purim dated in the list, and with which label? Are Megillot dated under "Megillot only"?
7. The book header text, and where holidays sit among the book groups.
8. Is anything else listed that we do not generate (Yom HaAtzmaut, Shabbat Shuva as its own row, Purim Katan,
   Shushan Purim)?

## 6. Reference request list (precise)

All with the picker at its default range From 13-Nov-2025 To 23-Dec-2027, cycle "Annual (Complete) reading" and
filter "All Readings", unless stated otherwise.

- **R1.** In Diaspora: screenshot the **whole left column**, every scroll page, from 13-Nov-2025 to 23-Dec-2027.
  This is one set and answers Q1, Q3, Q6 and Q7 at once.
- **R2.** The same in Israel, at least **1-May-2026..31-Jul-2026** and **1-Jun-2027..31-Jul-2027**. We expect Israel
  Nasso 23-May-2026 … Balak 27-Jun-2026 against Diaspora Shavuot 22/23-May … Chukkat+Balak 27-Jun-2026, and Israel
  Nasso 12-Jun-2027 … Balak 17-Jul-2027. Also **20-Sep-2026..10-Oct-2026** in Israel, for Q2.
- **R3.** "Holidays only" filter, both locales, the whole range (fewer pages than R1).
- **R4.** "Tehillim" filter: the list around today (3-Dec-2026), and a 30th / 29th of a month: **10-Dec-2026**
  (30 Kislev 5787) and **8-Jan-2027** (29 Tevet, a 29-day month). Also the weekly-cycle rows.
- **R5.** Select each of these and screenshot the middle column (preselected Torah option and haftarah) and the
  Details pane, in Diaspora:
  - Mikeitz **20-Dec-2025** (Chanukah day 6 + Rosh Chodesh Tevet; ThreeTorahs)
  - Vayeishev **5-Dec-2026** (Chanukah day 1); Mikeitz **12-Dec-2026** (Chanukah day 8, Shabbat Chanukah II)
  - Mishpatim **14-Feb-2026** (Shekalim); T'tzaveh **28-Feb-2026** (Zachor); Ki Tissa **7-Mar-2026** (Parah);
    Vayakhel+P'kudei **14-Mar-2026** (HaChodesh); Tzav **28-Mar-2026** (HaGadol)
  - Vayakhel **6-Mar-2027** (Shekalim, leap year); Vayikra **20-Mar-2027** (Zachor); Tzav **27-Mar-2027** (Parah);
    Sh'mini **3-Apr-2027** (HaChodesh); M'tzora **17-Apr-2027** (HaGadol)
  - Tazria+M'tzora **18-Apr-2026** and K'doshim **8-May-2027** (Shabbat Rosh Chodesh Iyar); Va'eira **9-Jan-2027**
    (Shabbat Rosh Chodesh Sh'vat)
  - B'midbar **16-May-2026** and **5-Jun-2027**; Mishpatim **6-Feb-2027** (Shabbat Erev Rosh Chodesh)
  - Pinchas **4-Jul-2026** and **24-Jul-2027** (after 17 Tammuz)
  - Ha'azinu **19-Sep-2026** (Shabbat Shuva)
- **R6.** Select each holiday row and screenshot the preselected option: Rosh Hashanah **12-Sep-2026** (day 1 on
  Shabbat), Yom Kippur **21-Sep-2026**, Sukkot **26-Sep-2026** (day 1 on Shabbat), Sh'mini Atzeret **3-Oct-2026**
  (Shabbat) and Simchat Torah **4-Oct-2026**, Chanukah **15-Dec-2025**, Pesach **2-Apr-2026**, Shavuot
  **22-May-2026**, Rosh Chodesh Tevet **10-Dec-2026** (inside Chanukah).
- **R7.** "Megillot only" filter, the whole range (are the Megillot dated?).
- **R8.** Outside the range, with the −/+ year buttons, to check rules the default range does not exercise:
  - **Mar 2025** (Diaspora): Vayakhel **22-Mar-2025** and P'kudei **29-Mar-2025** apart;
  - **Sep 2025**: Nitzavim **20-Sep-2025**, Vayeilech **27-Sep-2025**, Ha'azinu **4-Oct-2025**;
  - **Apr–May 2029**, both locales: the 8th day of Pesach on Shabbat 7-Apr-2029; Israel B'har and B'chukotai apart;
  - **May–Aug 2035** (5795, a leap year from Thursday), Diaspora: do they show **Nasso on 9-Jun-2035** (the Shabbat
    before Shavuot) and **Mattot and Masei apart**? This is the one rule derived only from counting.
