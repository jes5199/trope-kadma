/**
 * The annual Torah-reading cycle: which parasha (or which holiday reading) is read on a given Shabbat, in Israel or
 * in the Diaspora. Written from the published rules (docs/M7-CALENDAR.md §2), not from any table or library:
 *
 *  1. The cycle starts on the first Shabbat after Sh'mini Atzeret (22 Tishrei) with B'reisheet.
 *  2. A Shabbat that is a festival day or a day of Chol HaMoed has the festival's reading instead; the Diaspora keeps
 *     the extra days (Sukkot 16 Tishrei, Pesach 22 Nisan, Shavuot 7 Sivan), Israel does not.
 *  3. Seven pairs may be read together: Vayakhel–P'kudei, Tazria–M'tzora, Acharei–K'doshim, B'har–B'chukotai,
 *     Chukkat–Balak, Mattot–Masei, Nitzavim–Vayeilech.
 *  4. Fixed points ("anchors"):
 *       - in a common year, Tzav is read on the last Shabbat before Pesach;
 *       - B'midbar is read on the last Shabbat before Shavuot;
 *       - D'varim is read on the last Shabbat on or before 9 Av (Shabbat Chazon), so Va'etchanan follows it;
 *       - Nitzavim is read on the last Shabbat before Rosh Hashanah.
 *     Between two anchors, the number of pairs read together is (parshiot to place) − (free Shabbatot), taken in a
 *     fixed order of preference within the stretch. When a stretch has MORE free Shabbatot than parshiot its closing
 *     anchor cannot hold; the stretch then runs on into the next one, which absorbs the extra Shabbat by reading one
 *     fewer pair together. Only the B'midbar anchor ever gives way, and the arithmetic shows exactly when: in Israel
 *     after an eighth day of Pesach on Shabbat in a leap year (the two locales then differ until Mattot–Masei), and
 *     in both locales in a leap year that begins on Thursday (all pairs apart, Mattot and Masei included; B'midbar two
 *     Shabbatot before Shavuot). The other three anchors are firm: a surplus there throws.
 *  5. Nitzavim–Vayeilech are read together unless two Shabbatot fall between Rosh Hashanah and Sukkot (Rosh Hashanah on
 *     Monday or Tuesday), in which case Vayeilech is read on Shabbat Shuva and Ha'azinu on the following Shabbat.
 *
 * The combination order inside each stretch is a stated rule of this module (UNVERIFIED against the original where the
 * docs say so); every computed year is checked against the anchors, and the unit tests pin 5785–5788.
 */
import {
  absToHebrew, dayOfWeek, hebrewToAbs, isLeapYear, roshHashanah, SHABBAT,
  AV, NISAN, SIVAN, TISHREI, type HDate,
} from './hebrew';

/** The 54 parshiot, spelled as sedrot.xml's READING names. */
export const PARSHIOT = [
  "B'reisheet", 'Noach', "Lech L'cha", 'Vayeira', 'Chayei Sarah', "Tol'dot", 'Vayeitzei', 'Vayishlach', 'Vayeishev',
  'Mikeitz', 'Vayigash', 'Vaychi',
  "Sh'mot", "Va'eira", 'Bo', "B'shalach", 'Yitro', 'Mishpatim', "T'rumah", "T'tzaveh", 'Ki Tissa', 'Vayakhel', "P'kudei",
  'Vayikra', 'Tzav', "Sh'mini", 'Tazria', "M'tzora", 'Acharei', "K'doshim", 'Emor', "B'har", "B'chukotai",
  "B'midbar", 'Nasso', "B'ha'alotcha", "Sh'lach", 'Korach', 'Chukkat', 'Balak', 'Pinchas', 'Mattot', 'Masei',
  "D'varim", "Va'etchanan", 'Eikev', "R'eh", 'Shoftim', 'Ki Teitzei', 'Ki Tavo', 'Nitzavim', 'Vayeilech', "Ha'azinu",
  "V'zot Hab'rachah",
] as const;
export type ParshaName = (typeof PARSHIOT)[number];
const IDX = (n: ParshaName): number => PARSHIOT.indexOf(n);

/** A pair that may be read together, named by its first parasha's index. */
type Pair = number;
const VP = IDX('Vayakhel'), TM = IDX('Tazria'), AK = IDX('Acharei'), BB = IDX("B'har");
const CB = IDX('Chukkat'), MM = IDX('Mattot'), NV = IDX('Nitzavim');
export const COMBINABLE: readonly Pair[] = [VP, TM, AK, BB, CB, MM, NV];

/** The sedrot READING name of a (possibly combined) unit. */
export const unitName = (first: number, combined: boolean): string =>
  combined ? `${PARSHIOT[first]}+${PARSHIOT[first + 1]}` : PARSHIOT[first];

export type Locale = 'israel' | 'diaspora';

/** Festival readings that displace a parasha on Shabbat, by Hebrew date. Returns the sedrot READING name. */
export function festivalReadingOn(h: HDate, locale: Locale): string | null {
  const diaspora = locale === 'diaspora';
  if (h.m === TISHREI) {
    if (h.d === 1 || h.d === 2) return 'Rosh Hashanah';
    if (h.d === 10) return 'Yom Kippur';
    if (h.d >= 15 && h.d <= 20) return 'Sukkot';
    if (h.d === 21) return 'Hoshana Rabbah';
    if (h.d === 22) return "Sh'mini Atzeret";
    if (h.d === 23 && diaspora) return 'Simchat Torah';
  }
  if (h.m === NISAN && (h.d >= 15 && h.d <= (diaspora ? 22 : 21))) return 'Pesach';
  if (h.m === SIVAN && (h.d === 6 || (h.d === 7 && diaspora))) return 'Shavuot';
  return null;
}

export type ShabbatReading =
  | { kind: 'parsha'; reading: string; parshiot: number[] }
  | { kind: 'holiday'; reading: string };

/** First Shabbat strictly after a fixed day. */
const shabbatAfter = (abs: number): number => abs + 1 + ((SHABBAT - dayOfWeek(abs + 1) + 7) % 7);
/** Last Shabbat strictly before a fixed day. */
const shabbatBefore = (abs: number): number => abs - 1 - ((dayOfWeek(abs - 1) - SHABBAT + 7) % 7);

export type CycleYear = {
  /** Hebrew year whose Tishrei starts the cycle (B'reisheet). */
  year: number;
  locale: Locale;
  /** Shabbat (fixed day) → reading, from B'reisheet to the last Shabbat before the next Rosh Hashanah. */
  readings: Map<number, ShabbatReading>;
  /** Pairs read together this cycle (first parasha's index). */
  combined: number[];
  /** Anchors that could not hold this year (rule 4), e.g. ["B'midbar"]. */
  runPast: string[];
};

/** A stretch of the cycle closed by an anchor: `lastParsha` is read on the last free Shabbat before `endBefore`.
 *  `firm` anchors never give way (a surplus there is a bug); the others may be run past (rule 4). */
type Stretch = { lastParsha: number; endBefore: number | null; pairs: Pair[]; firm: boolean };

const cycleCache = new Map<string, CycleYear>();

/** The whole annual cycle that starts with B'reisheet in Tishrei of `year`. */
export function cycleYear(year: number, locale: Locale): CycleYear {
  const key = `${year}|${locale}`;
  const hit = cycleCache.get(key);
  if (hit) return hit;

  const leap = isLeapYear(year);
  const first = shabbatAfter(hebrewToAbs({ y: year, m: TISHREI, d: 22 }));
  const nextRh = roshHashanah(year + 1);
  const last = shabbatBefore(nextRh);
  const free: number[] = [];
  const holidays = new Map<number, string>();
  for (let s = first; s <= last; s += 7) {
    const f = festivalReadingOn(absToHebrew(s), locale);
    if (f) holidays.set(s, f); else free.push(s);
  }

  // Rule 5: Nitzavim–Vayeilech together unless the next Rosh Hashanah is on Monday or Tuesday.
  const rhDow = dayOfWeek(nextRh);
  const nvTogether = !(rhDow === 1 || rhDow === 2);

  // Rule 4: stretches closed by anchors. Each anchor: the last free Shabbat before a date carries a given parasha.
  const pesach = hebrewToAbs({ y: year, m: NISAN, d: 15 });
  const shavuot = hebrewToAbs({ y: year, m: SIVAN, d: 6 });
  const tishaBAv = hebrewToAbs({ y: year, m: AV, d: 10 }); // "before 10 Av" = on or before 9 Av
  const stretches: Stretch[] = [];
  if (!leap) stretches.push({ lastParsha: IDX('Tzav'), endBefore: pesach, pairs: [VP], firm: true });
  stretches.push({ lastParsha: IDX("B'midbar"), endBefore: shavuot, pairs: leap ? [VP, TM, AK, BB] : [TM, AK, BB], firm: false });
  stretches.push({ lastParsha: IDX("D'varim"), endBefore: tishaBAv, pairs: [MM, CB], firm: true });
  stretches.push({ lastParsha: IDX('Nitzavim'), endBefore: null, pairs: [], firm: true });

  const combined = new Set<number>();
  if (nvTogether) combined.add(NV);
  let nextParsha = 0; // next parasha to place
  let slotIdx = 0; // next free Shabbat
  let carriedPairs: Pair[] = [];
  const runPast: string[] = [];
  const held: Stretch[] = [];
  for (let i = 0; i < stretches.length; i++) {
    const st = stretches[i];
    const endSlot = st.endBefore === null ? free.length : free.filter((s) => s < st.endBefore!).length;
    const slots = endSlot - slotIdx;
    const parshiot = st.lastParsha - nextParsha + 1;
    const pairs = [...carriedPairs, ...st.pairs];
    const need = parshiot - slots;
    if (need < 0) {
      // More Shabbatot than parshiot: this anchor cannot hold. Run on into the next stretch (rule 4).
      if (st.firm) throw new Error(`cycle ${year} ${locale}: ${-need} Shabbatot left over before ${PARSHIOT[st.lastParsha]}`);
      carriedPairs = pairs;
      runPast.push(PARSHIOT[st.lastParsha]);
      continue;
    }
    held.push(st);
    if (need > pairs.length) {
      throw new Error(`cycle ${year} ${locale}: stretch to ${PARSHIOT[st.lastParsha]} needs ${need} pairs, has ${pairs.length}`);
    }
    for (const p of pairs.slice(0, need)) combined.add(p);
    nextParsha = st.lastParsha + 1;
    slotIdx = endSlot;
    carriedPairs = [];
  }

  // Lay the units onto the free Shabbatot (Ha'azinu and, when apart, Vayeilech fall after Rosh Hashanah).
  const units: number[][] = [];
  for (let p = 0; p <= IDX('Nitzavim'); p++) {
    if (combined.has(p)) { units.push([p, p + 1]); p++; } else units.push([p]);
  }
  if (units.length !== free.length) {
    throw new Error(`cycle ${year} ${locale}: ${units.length} units for ${free.length} Shabbatot`);
  }
  const readings = new Map<number, ShabbatReading>();
  for (const [s, r] of holidays) readings.set(s, { kind: 'holiday', reading: r });
  free.forEach((s, i) => {
    const u = units[i];
    readings.set(s, { kind: 'parsha', reading: unitName(u[0], u.length === 2), parshiot: u });
  });

  const out: CycleYear = { year, locale, readings, combined: [...combined].sort((a, b) => a - b), runPast };
  verifyAnchors(out, free, held);
  cycleCache.set(key, out);
  return out;
}

/** Re-check every anchor that held on the laid-out year; a failure is a bug in the rules above, never accepted. */
function verifyAnchors(c: CycleYear, free: number[], held: Stretch[]): void {
  for (const st of held) {
    const before = st.endBefore === null ? free : free.filter((s) => s < st.endBefore!);
    const r = c.readings.get(before.at(-1)!)!;
    if (r.kind !== 'parsha' || !r.parshiot.includes(st.lastParsha)) {
      throw new Error(`cycle ${c.year} ${c.locale}: ${PARSHIOT[st.lastParsha]} is not at its anchor`);
    }
  }
}

/**
 * The reading for a Shabbat (fixed day number; must be a Saturday).
 * Between Rosh Hashanah and B'reisheet the Shabbatot read Vayeilech and/or Ha'azinu (end of the previous cycle).
 */
export function shabbatReading(abs: number, locale: Locale): ShabbatReading {
  if (dayOfWeek(abs) !== SHABBAT) throw new Error(`not a Shabbat: day ${abs}`);
  const h = absToHebrew(abs);
  const fest = festivalReadingOn(h, locale);
  if (fest) return { kind: 'holiday', reading: fest };
  if (h.m === TISHREI && h.d < 22) {
    // Before B'reisheet: Vayeilech (Shabbat Shuva, only when two Shabbatot precede Sukkot) or Ha'azinu.
    const rhDow = dayOfWeek(roshHashanah(h.y));
    const twoShabbatot = rhDow === 1 || rhDow === 2;
    if (twoShabbatot && h.d < 10) return { kind: 'parsha', reading: 'Vayeilech', parshiot: [IDX('Vayeilech')] };
    return { kind: 'parsha', reading: "Ha'azinu", parshiot: [IDX("Ha'azinu")] };
  }
  const r = cycleYear(h.y, locale).readings.get(abs);
  if (!r) throw new Error(`no reading computed for day ${abs}`);
  return r;
}

/**
 * The sedrot CYCLE of a separately read parasha of a sometimes-joined pair in triennial year `n` (bead tt-clf), e.g.
 * "2TST". Such parashiot have no plain CYCLE="N" options, only variants named <N><S|T><S|T><S|T>: the three letters
 * say, for years 1, 2 and 3 of the current triennial cycle, whether the pair is read Separately or Together, and
 * the variant's aliyot divide the pair's verses accordingly. The original never chooses the year by date (the user
 * picks it), so the cycle is the one the choice implies: the Shabbat's Hebrew year Y is year `n`, so years 1..3 are
 * Y-n+1 .. Y-n+3, each judged by this module's own calendar in `locale`. The letter of year `n` is always S here.
 * null when `reading` is not one parasha of a pair. Joined pairs (Vayakhel+P'kudei …) carry plain CYCLE="N"
 * options and need no variant (observed, reference msg 50678: 14-Mar-2026). UNVERIFIED against the original: no capture
 * shows a separately read parasha of a pair in a triennial year (docs/OBSERVED.md, tt-clf).
 */
export function triennialVariant(abs: number, reading: string, n: 1 | 2 | 3, locale: Locale): string | null {
  const i = PARSHIOT.indexOf(reading as ParshaName);
  const pair = COMBINABLE.find((p) => p === i || p + 1 === i);
  if (pair === undefined) return null;
  const y = absToHebrew(abs).y - n;
  const letters = [1, 2, 3].map((k) => (cycleYear(y + k, locale).combined.includes(pair) ? 'T' : 'S'));
  return `${n}${letters.join('')}`;
}
