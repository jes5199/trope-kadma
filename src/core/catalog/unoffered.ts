/**
 * The catalogue options the original (TropeTrainer 6) offers in no list: no row of its calendar lists, at any ±year
 * offset, in either locale, with any filter or cycle, shows them. The single source for
 *  - the front page's denominator (scripts/validation-index.ts: `stats.total` is the catalogue's non-Maftir options with
 *    parts, 1075, less these: "the readings the original offers"; `stats.catalogue` keeps the whole catalogue's counts);
 *  - tests/corpus/m7-picker.test.ts's reachability pin (our picker model leaves exactly these unopened: tt-6xb).
 * Bead tt-sfbi (jes: "I want a real number for the page"). docs/OBSERVED.md "2026-12-13 the offered denominator".
 *
 * An entry is listed only when it is PROVEN unoffered, in one of two ways:
 *  - 'A' structural: the calendar (or the original's list structure) makes it impossible in every year. The calendar
 *    claims are checked over Hebrew years 5600-6000, which hold all 14 year types (keviot), so they hold in every year:
 *    tests/corpus/unoffered.test.ts.
 *  - 'C' observed: the date it would belong to does occur, the original's list there was seen not to offer it, and our
 *    picker model, which matches the original row for row on every row compared (m7 r5, b126a, b127b), offers it on no
 *    row at offsets −30..+60.
 * A line our model offers only on a far row ('B') is never listed here until the reference confirms the original does not
 * offer it there either. Reading names are sedrot.xml's READING names; `idx` is the option's index in that READING.
 * The Megillot rule: the original's "Megillot only" opens the "Megillot" reading (Megillot #0-#4, counted), never the
 * five separate Megillat READINGs (listed here), so each Megillah's content is counted once.
 */
export type UnofferedGroup = 'A' | 'C';
export type Unoffered = { reading: string; idx: number; group: UnofferedGroup; reason: string };

/** `${reading} #${idx}`, the key m7-picker.test.ts and scripts/validation-index.ts match on. */
export const optionKey = (reading: string, idx: number): string => `${reading} #${idx}`;

const DEMO = 'Demo: the activated original lists no Demo reading anywhere (door b21 item 1, b80 item 4); a capture of one is a Custom reading of its range';
const MEGILLAH = 'Megillot: the original\'s "Megillot only" list opens the "Megillot" reading (Details "Megillot: Megillat Esther", b21 meg-esther.png), whose options #0-#4 have these ranges and are counted; no list names the separate READING';
const CHANUKAH_HAF = 'the Shabbat occurs (Mikeitz, Vayeishev on Chanukah), but the original\'s row lists only "Haftarah" there (m7 r5 rows, b21); the Shabbat Chanukah haftarot are the Chanukah row\'s #43-#45';
const NEVER = (what: string) => `${what} in no year (all 14 keviot, Diaspora and Israel: tests/corpus/unoffered.test.ts); the original offers none at the nearest dates (b53 item 3)`;
const REGULAR = (r: string) => `the date occurs (every ${r} Shabbat), but the original lists other lines there: none of these at the nearest dates in either locale (door b53 item 3, tests/corpus/m7-b53-haftarot.test.ts)`;

export const UNOFFERED: readonly Unoffered[] = [
  ...['Demo - Haftarah', 'Demo - Megillat Eichah', 'Demo - Megillat Esther', 'Demo - Megillat Kohelet', 'Demo - Megillat Ruth',
    'Demo - Megillat Shir HaShirim', 'Demo - Tehillim', 'Demo - Torah'].map((reading) => ({ reading, idx: 0, group: 'A' as const, reason: DEMO })),
  ...['Megillat Eichah (Lamentations)', 'Megillat Esther', 'Megillat Kohelet (Ecclesiastes)', 'Megillat Ruth', 'Megillat Shir HaShirim (Song of Songs)']
    .map((reading) => ({ reading, idx: 0, group: 'A' as const, reason: MEGILLAH })),
  { reading: 'Sukkot', idx: 3, group: 'A', reason: '"Diaspora - Shabbat Day 2": Sukkot day 1 (15 Tishrei) has Rosh Hashanah\'s weekday, never Friday (lo ADU), so day 2 is never Shabbat' },
  { reading: 'Rosh Chodesh', idx: 2, group: 'A', reason: '"Chanukah Day 7": Rosh Chodesh Tevet always starts on Chanukah\'s sixth day (30 Kislev, or 1 Tevet in a short Kislev), and the row offers its first day\'s line (R-RC-FIRST-DAY-OPTION; m7 pg07-r12, b60 israel-opened.png)' },
  { reading: "Acharei+K'doshim", idx: 12, group: 'A', reason: NEVER('"Shabbat Erev Rosh Chodesh": combined Acharei+K\'doshim falls on the Shabbat before a Rosh Chodesh') },
  { reading: "Acharei+K'doshim", idx: 13, group: 'A', reason: NEVER('"Shabbat HaGadol": combined Acharei+K\'doshim falls on 8-14 Nisan') },
  { reading: "Acharei+K'doshim", idx: 14, group: 'C', reason: `"Regular - Ashkenazim": ${REGULAR("Acharei+K'doshim")}` },
  { reading: "Acharei+K'doshim", idx: 15, group: 'C', reason: `"Regular - Sephardim and Italian": ${REGULAR("Acharei+K'doshim")}` },
  { reading: "M'tzora", idx: 15, group: 'A', reason: NEVER('"Shabbat Rosh Chodesh": M\'tzora alone falls on Rosh Chodesh') },
  { reading: 'Mikeitz', idx: 21, group: 'C', reason: `"Shabbat Chanukah": ${CHANUKAH_HAF}` },
  { reading: 'Mikeitz', idx: 22, group: 'C', reason: `"Shabbat Chanukah": ${CHANUKAH_HAF}` },
  { reading: 'Mikeitz', idx: 23, group: 'C', reason: `"Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh": ${CHANUKAH_HAF}` },
  { reading: 'Mikeitz', idx: 24, group: 'C', reason: `"Shabbat Chanukah II": ${CHANUKAH_HAF}` },
  { reading: "P'kudei", idx: 30, group: 'A', reason: NEVER('"Shabbat Parah: Sephardim and Chabad": P\'kudei alone falls on Shabbat Parah') },
  { reading: "P'kudei", idx: 31, group: 'A', reason: NEVER('"Shabbat Parah: Ashkenazim": P\'kudei alone falls on Shabbat Parah') },
  { reading: 'Tazria', idx: 21, group: 'A', reason: NEVER('"Shabbat Rosh Chodesh": Tazria alone falls on a Rosh Chodesh other than 1 Nisan (that one is Shabbat HaChodesh, whose row offers the HaChodesh+Rosh Chodesh haftarot)') },
  { reading: "Tazria+M'tzora", idx: 14, group: 'A', reason: NEVER('"Shabbat HaGadol": combined Tazria+M\'tzora falls on 8-14 Nisan') },
  { reading: "Tazria+M'tzora", idx: 15, group: 'C', reason: `"Regular": ${REGULAR("Tazria+M'tzora")}` },
  { reading: 'Vayakhel', idx: 22, group: 'C', reason: '"Maftir Parashas Shekalim": Vayakhel does fall on Shabbat Shekalim (6-Mar-2027), and the original lists "Shabbat Shekalim" with that Maftir instead (b21 item 4, vayakhel2027-annual.png)' },
  { reading: 'Vayakhel', idx: 32, group: 'A', reason: NEVER('"Shabbat HaChodesh: Ashkenazim": Vayakhel alone falls on Shabbat HaChodesh') },
  { reading: 'Vayakhel', idx: 33, group: 'A', reason: NEVER('"Shabbat HaChodesh: Most Sephardim": Vayakhel alone falls on Shabbat HaChodesh') },
  { reading: 'Vayakhel', idx: 34, group: 'A', reason: NEVER('"Shabbat HaChodesh: Some Sephardim and Chabad": Vayakhel alone falls on Shabbat HaChodesh') },
  { reading: "Vayakhel+P'kudei", idx: 9, group: 'A', reason: NEVER('"Ashkenazim" (the plain haftarah): combined Vayakhel+P\'kudei falls on a Shabbat that is not Shekalim, Parah or HaChodesh (b81 item 3: it is Parah or HaChodesh)') },
  { reading: "Vayakhel+P'kudei", idx: 10, group: 'A', reason: NEVER('"Sephardim" (the plain haftarah): combined Vayakhel+P\'kudei falls on a Shabbat that is not Shekalim, Parah or HaChodesh (b81 item 3)') },
  { reading: "Vayakhel+P'kudei", idx: 12, group: 'A', reason: NEVER('"Shabbat Shekalim: Ashkenazim": combined Vayakhel+P\'kudei falls on Shabbat Shekalim') },
  { reading: "Vayakhel+P'kudei", idx: 13, group: 'A', reason: NEVER('"Shabbat Shekalim: Sephardim and Chabad": combined Vayakhel+P\'kudei falls on Shabbat Shekalim') },
  { reading: 'Vayeishev', idx: 13, group: 'C', reason: `"Shabbat Chanukah": ${CHANUKAH_HAF}` },
];

export const UNOFFERED_KEYS: ReadonlySet<string> = new Set(UNOFFERED.map((u) => optionKey(u.reading, u.idx)));
