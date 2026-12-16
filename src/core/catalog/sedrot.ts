import { parseXml } from '../xml';
import { looksLikeRange, parseRange, type VerseRange } from './range';
import { categoryFor, type Category } from './categories';
import { chapterLength } from './chapters';

/** Fixed part order, with display labels. R1..R6 are labelled "Reading n". */
export const PART_ORDER = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'] as const;
const LABELS: Record<string, string> = {
  KOHEN: 'Rishon', LEVI: 'Sheini', SHLISHI: 'Shlishi', REVII: "R'vi'i", CHAMISHI: 'Chamishi',
  SHISHI: 'Shishi', SHVII: "Sh'vi'i", MAFTIR: 'Maftir',
  // Simchat Torah's sections, as the original's tabs label them (shots/m16/m16-c-simchat-torah-open.png)
  CHATANHATORAH: 'Chatan HaTorah', CHATANBEREISHEETBARA: 'Chatan Bereisheet Bara',
  R1: 'Reading 1', R2: 'Reading 2', R3: 'Reading 3', R4: 'Reading 4', R5: 'Reading 5', R6: 'Reading 6',
};

/** `hideRange`: the tab shows only its label, no range line under it (a whole-chapter "Ch. N" tab).
 *  `note`: the section's `<key>NOTE` attribute (e.g. R2NOTE), verbatim; the text pane shows it in parentheses above the
 *  section (docs/OBSERVED.md batch 10, Shavuot Day 2: "(Most congregations following the German and Italian rituals
 *  start here:)").
 *  `again`: in a megillah, a later section that repeats verses of this tab's chapter (Eichah R2=LAM5:21, Kohelet
 *  R2=QOH12:13). It is not a tab of its own: the text pane shows it after this tab's verses (batch 10). */
export type Part = { key: string; label: string; range: VerseRange; raw: string; hideRange?: boolean; note?: string; again?: Part };
export type SedrotOption = {
  element: 'OPTION' | 'HAFTARAH';
  type: string;
  name: string;
  category: Category;
  /** CYCLE verbatim (e.g. "2TST"), or null when absent. */
  cycle: string | null;
  /** WRAPPED, case-insensitive; absent counts as false. */
  wrapped: boolean;
  /** Every attribute, name and value verbatim (case preserved). */
  attrs: Record<string, string>;
  /** Case-insensitive attribute lookup. */
  attr(name: string): string | undefined;
  parts: Part[];
  /** The Maftir tab a Torah option gets from the reading's TYPE="Maftir" option of the same CYCLE (see
   *  attachMaftirs), with that option's index in reading.options; null when none applies. Not in `parts`, which
   *  stay exactly the element's own range attributes. */
  maftir: { part: Part; from: number } | null;
};
/** `title`: the reader's heading when it is not "<name>: <option>" (a custom reading shows its own name, M11). */
export type SedrotReading = { name: string; options: SedrotOption[]; title?: string };

function attrsOf(el: Element): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (let i = 0; i < el.attributes.length; i++) out.push([el.attributes[i].name, el.attributes[i].value]);
  return out;
}

export function parseSedrot(xml: string): SedrotReading[] {
  const doc = parseXml(xml);
  const readings: SedrotReading[] = [];
  const els = doc.getElementsByTagName('READING');
  for (let i = 0; i < els.length; i++) {
    const rel = els[i];
    const reading: SedrotReading = { name: rel.getAttribute('NAME') ?? '', options: [] };
    for (let n = rel.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 1) continue;
      const el = n as Element;
      const tag = el.tagName;
      if (tag !== 'OPTION' && tag !== 'HAFTARAH') continue;
      const list = attrsOf(el);
      const attrs: Record<string, string> = {};
      for (const [k, v] of list) attrs[k] = v;
      const lower = new Map(list.map(([k, v]) => [k.toLowerCase(), v]));
      // Resolve ranges in document order. A book-less range inherits the book of the previous range of the
      // SAME element only (deliberately never across OPTIONs: a missing book there throws).
      const found: Array<{ key: string; raw: string; range: VerseRange }> = [];
      let prevBook: string | undefined;
      for (const [k, v] of list) {
        if (!looksLikeRange(v)) continue;
        const range = parseRange(v, prevBook);
        prevBook = range.book;
        found.push({ key: k.toUpperCase(), raw: v, range });
      }
      const rank = (k: string) => (PART_ORDER as readonly string[]).indexOf(k);
      const fixed = found.filter((f) => rank(f.key) >= 0).sort((a, b) => rank(a.key) - rank(b.key));
      const extra = found.filter((f) => rank(f.key) < 0);
      const parts: Part[] = [...fixed, ...extra].map((f) => {
        const note = lower.get(`${f.key.toLowerCase()}note`);
        return { key: f.key, label: LABELS[f.key] ?? f.key, range: f.range, raw: f.raw, ...(note && { note }) };
      });
      const type = attrs.TYPE ?? '';
      const name = attrs.NAME ?? '';
      reading.options.push({
        element: tag, type, name, category: categoryFor({ type, name }),
        cycle: lower.get('cycle') ?? null,
        wrapped: (lower.get('wrapped') ?? '').toLowerCase() === 'true',
        attrs, attr: (a) => lower.get(a.toLowerCase()), parts, maftir: null,
      });
    }
    attachMaftirs(reading);
    readings.push(reading);
  }
  return readings;
}

export const isMaftirOption = (o: SedrotOption): boolean => o.type === 'Maftir';

/**
 * The original's tab row is the option's aliyot plus a Maftir tab (docs/OBSERVED.md batch 1, B'reisheet): the
 * Maftir comes from the TYPE="Maftir" OPTION with the same CYCLE under the same READING. Applies to TYPE="Torah"
 * options that have a CYCLE and no MAFTIR range of their own. When several Maftir options share the cycle, the
 * first in document order wins (counted in tests/corpus/catalog.test.ts). Maftir options without a CYCLE (Shabbat
 * Rosh Chodesh, Shekalim, Chanukah …) are date-specific and attach to nothing here.
 *
 * Holidays (bead tt-kmn): a holiday option is CYCLE="5" and its reading's Maftir option is CYCLE="0" ("Standard"),
 * so the same-cycle match finds nothing. A CYCLE="5" option takes the reading's first CYCLE="0" Maftir instead.
 * Observed: Simchat Torah "Ashkenazim and some Sephardim" (TYPE="Torah") ends with Maftir Num. 29:35-30:1
 * (shots/m16/m16-c-simchat-torah-open.png; the capture m16-c chants it after Chatan Bereishit Bara), and Shabbat Rosh
 * Hashanah Day 1-Holiday Melody (TYPE="HiHoliday") ends with Maftir Num. 29:1-29:6 (shots/m5/m5-5-rh-open.png), so
 * HiHoliday options take it too. Which CYCLE 0 Maftir, and when none: R-MAFTIR-CYCLE4 below.
 */
export const HOLIDAY_CYCLE = '5';
const MAFTIR_TAKERS: ReadonlySet<string> = new Set(['Torah', 'HiHoliday']);
/*
 * R-MAFTIR-CYCLE4 (references b60, b65 6; tt-hq3y): a CYCLE 5 option takes the last CYCLE 0 Maftir BEFORE it; with none
 * before, the first after it, unless the option right after it is CYCLE 4 (its own Shabbat-afternoon reading): then it
 * has no Maftir. Shots: Sh'mini Atzeret "Shabbat - Diaspora" (b65-6b) and "Israel (Simchat Torah)" (b60, b65-6a: no
 * Maftir tab, no Details line), each followed by a CYCLE 4 option, the Maftir at the end; "Weekday - Diaspora (RA opt 1)"
 * and "… (RA opt 2)" (b65-6c, followed by CYCLE 5) show NUM29:35-30:1; Shavuot "Day 2 (Shabbat)" (b65-6d), followed by
 * CYCLE 4 but after the "Both Days" Maftir, shows NUM28:26-28:31; Rosh Hashanah Day 2 Holiday/Standard/Sephardim (b65-6e)
 * and Day 1 (b60), Simchat Torah (m16) show theirs. "Before or first after" changes no other option of the data.
 *
 * R-MAFTIR-SPECIAL-DAY (reference b152 1, tt-w0e0): the CYCLE 4 clause skips an option tied to a day of its holiday (a
 * SPECIAL attribute, "Day 1"): it takes the first Maftir after it as any other. Rosh Hashanah "Rosh Hashanah-Standard
 * Melody (Reform Svc 2-B'reisheet)" (SPECIAL="Day 1", followed by the CYCLE 4 "Mincha on Shabbat" options) opens with
 * six tabs, Maftir NUM29:1-29:6 last, and its Details list it (b152-1-picker.png, -top.png; the call is 0..2132, 83,025
 * characters; without the rule it stopped at mark 1827). The two Sh'mini Atzeret options the clause was written for
 * have no SPECIAL. Over the whole data it changes this one option: the clause took three, and the other two are those.
 * (A test on the CYCLE 4 option's name, "Mincha on Shabbat" against "Shabbat afternoon", splits the data the same way.)
 */
export const MAFTIR_SPECIAL_DAY = { on: true };
export function attachMaftirs(reading: SedrotReading): void {
  reading.options.forEach((o, i) => {
    if (!MAFTIR_TAKERS.has(o.type) || o.cycle === null || o.parts.some((p) => p.key === 'MAFTIR')) return;
    const want = o.cycle === HOLIDAY_CYCLE ? '0' : o.cycle;
    const isM = (m: SedrotOption) => isMaftirOption(m) && m.cycle === want;
    const before = o.cycle === HOLIDAY_CYCLE ? reading.options.slice(0, i).map((m, j) => (isM(m) ? j : -1)).filter((j) => j >= 0).pop() : undefined;
    const dayOwn = MAFTIR_SPECIAL_DAY.on && !!o.attr('SPECIAL');
    const from = before ?? (o.cycle === HOLIDAY_CYCLE && reading.options[i + 1]?.cycle === '4' && !dayOwn ? -1 : reading.options.findIndex(isM));
    const part = from >= 0 ? reading.options[from].parts.find((p) => p.key === 'MAFTIR') : undefined;
    if (part) o.maftir = { part, from };
  });
}

/**
 * "Use annual maftir (end of annual reading)" (bead tt-j9w, reference msg 50635): the annual Maftir that replaces a
 * triennial option's own. It comes from the STDMAFTIR range on the TYPE="Maftir" option the Torah option takes its
 * Maftir from (attachMaftirs). In the data only years 1 and 2 carry STDMAFTIR (year 3 already ends the parasha), which
 * is what the reference observed: the box changes years 1 and 2 and not year 3. STDMAFTIR is not always the reading's
 * CYCLE 0 Maftir (Acharei, Masei, Tazria+M'tzora differ), so the range is taken as written. Returned keyed and
 * labelled as a Maftir tab; undefined when the option has none.
 */
export function annualMaftirPart(reading: SedrotReading, o: SedrotOption | undefined): Part | undefined {
  if (!o?.maftir) return undefined;
  const std = reading.options[o.maftir.from]?.parts.find((p) => p.key === 'STDMAFTIR');
  return std && { ...std, key: 'MAFTIR', label: LABELS.MAFTIR };
}

/** The option with its Maftir tab replaced by the annual one (a new object: the catalog's option is not changed). */
export function withAnnualMaftir(o: SedrotOption, part: Part): SedrotOption {
  return { ...o, maftir: { part, from: o.maftir!.from } };
}

/** The option's MAFTIR part when it is a date-specific Maftir (TYPE="Maftir", no CYCLE: Shabbat Shekalim, Chanukah
 *  Day n, Shabbat Rosh Chodesh …), else undefined. */
export function specialMaftirPart(o: SedrotOption | undefined): Part | undefined {
  if (!o || !isMaftirOption(o) || o.cycle !== null) return undefined;
  return o.parts.find((p) => p.key === 'MAFTIR');
}

/**
 * A Torah option opened with a date-specific Maftir (bead tt-nhr): the same option, its own MAFTIR range (if any) left
 * out and `maftir` set to the special one, so tabParts gives the aliyot then the special Maftir tab, as the picker's
 * Details shows (Mishpatim 14-Feb-2026: Kohen … Shvii, then "Maftir: EXO30:11-30:16"). `name` is the picker's Torah
 * label ("Shabbat Shekalim"), which the title and the Manage sections heading show. A new object: the catalog's
 * option is not changed.
 */
export function withSpecialMaftir(o: SedrotOption, from: number, part: Part, name: string): SedrotOption {
  return { ...o, name, parts: o.parts.filter((p) => p.key !== 'MAFTIR'), maftir: { part, from } };
}

/** Reading types whose tabs are one per chapter ("Ch. N"). Esther and Psalms are observed (docs/OBSERVED.md batch 3:
 *  "Ch. 1" … "Ch. 10" for EST1:1-10:3, "Ch. 150" for PSA150:1-150:6); Eichah, Ruth/Kohelet/Shir HaShirim and the
 *  multi-chapter Tehillim days are UNVERIFIED (same shape of data: one whole-book or multi-chapter R section). */
export const CHAPTER_TAB_TYPES: ReadonlySet<string> = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim']);

/**
 * One tab per chapter of an R section. The first chapter keeps the part's key (the picker opens `parts[0].key`, and
 * old addresses name it); the others are `<key>.<chapter>`. A tab spanning its whole chapter hides its range line
 * (as in the original's Esther and Psalm tabs); a partial one (Demo PSA150:1-150:3, the Eichah repeat R2=LAM5:21)
 * shows it (UNVERIFIED: no screenshot of a partial chapter tab).
 */
export function chapterTabs(p: Part): Part[] {
  const { book, from, to } = p.range;
  const out: Part[] = [];
  for (let ch = from.ch; ch <= to.ch; ch++) {
    const len = chapterLength(book, ch);
    if (len === undefined) throw new Error(`no chapter length for ${book} ${ch} (${p.raw})`);
    const lo = ch === from.ch ? from.v : 1;
    const hi = ch === to.ch ? to.v : len;
    out.push({
      ...(ch === from.ch && p.note && { note: p.note }),
      key: ch === from.ch ? p.key : `${p.key}.${ch}`,
      label: `Ch. ${ch}`,
      range: { book, from: { ch, v: lo }, to: { ch, v: hi } },
      raw: p.raw,
      ...(lo === 1 && hi === len && { hideRange: true }),
      ...(ch === to.ch && p.again && { again: p.again }),
    });
  }
  return out;
}

/** The tab label of an R section by reading type: a Haftarah's R<n> is "Section <n>" (the original's
 *  "Section 1 / Isa. 54:1-55:5"; its picker calls them "Reading section <n>"). */
function sectionLabel(o: SedrotOption, p: Part): Part {
  const m = /^R(\d)$/.exec(p.key);
  return m && o.type === 'Haftarah' ? { ...p, label: `Section ${m[1]}` } : p;
}

/**
 * Megillot (docs/OBSERVED.md batch 10): a section that repeats verses of the last chapter of the section before it (Eichah
 * R2=LAM5:21-5:21 after R1=LAM1:1-5:22; Kohelet R2=QOH12:13 after QOH1:1-12:14, UNVERIFIED) is a repeat: it does not
 * get a tab, it rides on that chapter's tab as `again`. Chapter-split then gives the last chapter tab the `again`.
 */
function foldRepeats(parts: Part[]): Part[] {
  const out: Part[] = [];
  for (const p of parts) {
    const prev = out.at(-1);
    // p repeats verses of prev: same book, one chapter (prev's last), between prev's first verse in that chapter and
    // its end. A section before prev's start in that chapter, or reaching past its end, keeps its own tab.
    const ch = p.range.from.ch;
    const prevLo = prev && prev.range.from.ch === ch ? prev.range.from.v : 1;
    const inside = prev && p.range.book === prev.range.book && ch === p.range.to.ch && ch === prev.range.to.ch
      && p.range.from.v >= prevLo && p.range.to.v <= prev.range.to.v && !prev.again;
    if (inside) out[out.length - 1] = { ...prev, again: p };
    else out.push(p);
  }
  return out;
}

/** The option's tabs: its own parts (labelled by reading type, chapter-split for CHAPTER_TAB_TYPES), then its
 *  Maftir. Torah, Maftir and High Holiday options keep the aliyah names. */
export function tabParts(o: SedrotOption): Part[] {
  const own = CHAPTER_TAB_TYPES.has(o.type) ? foldRepeats(o.parts).flatMap(chapterTabs) : o.parts.map((p) => sectionLabel(o, p));
  return o.maftir ? [...own, o.maftir.part] : own;
}
