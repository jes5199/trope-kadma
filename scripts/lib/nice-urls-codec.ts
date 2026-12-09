// The nice-URL slug table's builder (docs/NICE-URLS.md; phase 1 owner request, approved 2026-12-08). It reads the catalogue,
// the text and the tropedefs, and makes src/mobile/generated/nice-slugs.json: every slug the runtime codec
// (src/mobile/niceUrl.ts) needs, so the app and the edge worker (deploy/edge.ts) map addresses without the catalogue.
// scripts/nice-urls-proof.ts checks that the committed table is this builder's output, and proves the codec on it.
import fs from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../../src/core/xml';
setDomParser(new DOMParser());
import { parseSedrot, isMaftirOption, specialMaftirPart, tabParts, CHAPTER_TAB_TYPES, type SedrotReading, type SedrotOption } from '../../src/core/catalog/sedrot';
import { BOOK_CODES } from '../../src/core/catalog/range';
import { parseReadings, type ReadingsDb } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, defaultStyle, styleType } from '../../src/core/melody/styles';
import { canonicalSelection } from '../../src/ui/store';
import { slugify } from '../../src/mobile/profile';
import { openRef } from '../../src/mobile/reading';
import { BOOK_SLUG, niceSlug as slug, type NiceTable, type NiceOption, type NiceReading } from '../../src/mobile/niceUrl';

export const DATA = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
export const read = (rel: string) => fs.readFileSync(`${DATA}/${rel}`, 'utf8');
export const catalog: SedrotReading[] = parseSedrot(read('encodings/sedrot.xml'));
export const db: ReadingsDb = parseReadings(read('readings.jsonl'));
export const styles: Style[] = TROPEDEF_FILES.flatMap((f) => parseTropedefs(read(`encodings/${f}`), f));
export { slug };

/** Reading slugs: the catalogue name slugged, except these (long names whose short form is what people say). */
export const READING_SLUG: Readonly<Record<string, string>> = {
  'Tehillim by Chapter': 'tehillim',
  'Daily Tehillim (complete each month)': 'tehillim-monthly',
  'Daily Tehillim (complete each week)': 'tehillim-weekly',
  'Megillat Esther': 'esther',
  'Megillat Ruth': 'ruth',
  'Megillat Shir HaShirim (Song of Songs)': 'shir-hashirim',
  'Megillat Kohelet (Ecclesiastes)': 'kohelet',
  'Megillat Eichah (Lamentations)': 'eichah',
};
export const readingSlug = (name: string) => READING_SLUG[name] ?? slug(name);

const MEGILLAH_TYPES = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim']);
export const RESERVED = /^(annual-maftir|maftir-.*)$/;

/** An option's short slug in reading `r` (before uniqueness). */
export function shortOptionSlug(r: string, o: SedrotOption): string {
  const R = readingSlug(r), Rfull = slug(r);
  const stripR = (s: string) => { for (const p of [R, Rfull]) if (s.startsWith(`${p}-`)) return s.slice(p.length + 1); return s; };
  if (MEGILLAH_TYPES.has(o.type)) return slug(o.name.split(/\/| \(/)[0]).replace(/^(demo-)?megillat-/, '$1');
  if (o.type === 'Tehillim') return slug(o.name).replace(/^tehillim-/, '').replace(/^chapter-(\d+)$/, '$1');
  if (o.type === 'Haftarah') {
    let s = slug(o.name).replace(/^(haftarah|haftarat|haftarh)(-|$)/, '');
    s = s === R || s === Rfull ? '' : stripR(s);
    return s ? `haftarah-${s}` : 'haftarah';
  }
  if (isMaftirOption(o)) return slug(o.name).replace(/^shabbat-(?!triennial)/, '').replace(/triennial-year-(\d)/, 'triennial-$1');
  const s = stripR(slug(o.name)).replace(`shabbat-${R}-`, 'shabbat-').replace(/^shabbat-triennial-year-(\d)$/, 'triennial-$1').replace(/triennial-year-(\d)/g, 'triennial-$1');
  return s || slug(o.name);
}

/** Unique slugs for a list, in stages, each applied only to the slugs still clashing: (1) the short slug; (2) with the
 *  option's qualifiers (its compound triennial CYCLE, 1SST; its SPECIAL, ThreeTorahs -> three-torahs); (3) the full
 *  name slugged, with the qualifiers; (4) -2, -3 … in file order (the first keeps its slug). */
type SlugItem = { short: string; qual: string; full: string };
function uniqueSlugs(items: SlugItem[]): { slugs: string[]; clashes: string[] } {
  const join = (a: string, b: string) => (b && !a.endsWith(b) ? `${a}-${b}` : a);
  const stages: Array<(i: SlugItem) => string> = [(i) => i.short, (i) => join(i.short, i.qual), (i) => join(i.full, i.qual)];
  let cur = items.map(stages[0]);
  for (const st of stages.slice(1)) {
    const n = cur.reduce((m, s) => m.set(s, (m.get(s) ?? 0) + 1), new Map<string, number>());
    cur = cur.map((s, k) => (n.get(s)! > 1 ? st(items[k]) : s));
  }
  const clashes: string[] = [];
  const seen = new Map<string, number>();
  const slugs = cur.map((s) => {
    const n = (seen.get(s) ?? 0) + 1;
    seen.set(s, n);
    if (n > 1) clashes.push(s);
    return n === 1 ? s : `${s}-${n}`;
  });
  return { slugs, clashes };
}
const camel = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');
function slugItem(r: string, o: SedrotOption): SlugItem {
  let short = shortOptionSlug(r, o);
  if (RESERVED.test(short)) short = `reading-${short}`;
  const cyc = o.cycle && /^\d[ST]+$/.test(o.cycle) ? o.cycle.toLowerCase() : '';
  const sp = o.attr('SPECIAL') ? slug(camel(o.attr('SPECIAL')!)) : '';
  const qual = [cyc, sp && !short.includes(sp) ? sp : ''].filter(Boolean).join('-');
  return { short, qual, full: slug(o.name) };
}
/** A Maftir option that can be added to a Torah option (store.ts openedOption takes a CYCLE-less one; the picker also
 *  offers SPECIAL ones with CYCLE 0, Shushan Purim). */
export const isSpecialMaftir = (m: SedrotOption) => isMaftirOption(m) && (!!specialMaftirPart(m) || !!m.attr('SPECIAL'));

/** Short melody slugs: the style name slugged, "Ashkenazic - " / "Sephardic - " and a leading initial (J., N.) dropped,
 *  High Holiday styles without their "High Holiday" words; these few by hand. */
export const MELODY_SLUG: Readonly<Record<string, string>> = {
  'Sephardic - Syrian - Halab (Aleppo)': 'syrian',
  'Sephardic - Moses Gaster(Spanish-Portuguese)': 'spanish-portuguese',
  'Ashkenazic - Esther Binder - JTS with Jacobson extras': 'binder-jts-jacobson',
};
export function melodySlug(s: Pick<Style, 'name' | 'type'>): string {
  if (MELODY_SLUG[s.name]) return MELODY_SLUG[s.name];
  let x = slug(s.name).replace(/^(ashkenazic|sephardic)-/, '').replace(/^[a-z]-/, '');
  if (s.type === 'HiHoliday') x = x.replace(/-(hi-holiday|high-holiday|high-holy-days)(?=-|$)/, '');
  return x;
}

/** The tab info of an option's tabs: its first key, and (chapter-tab types) each section's chapters. */
function tabInfo(o: SedrotOption): Pick<NiceOption, 'f' | 'c'> {
  const tabs = tabParts(o);
  const out: Pick<NiceOption, 'f' | 'c'> = { f: tabs[0]?.key ?? '' };
  if (CHAPTER_TAB_TYPES.has(o.type)) {
    const c: [string, number, number][] = [];
    for (const t of tabs) {
      const ch = t.range.from.ch;
      if (!t.key.includes('.')) c.push([t.key, ch, ch]);
      else if (c.length) c[c.length - 1][2] = ch;
    }
    out.c = c;
  }
  return out;
}

/** The slug table (src/mobile/generated/nice-slugs.json). `override` (negative controls): change an option's slug. */
export function buildNiceTable(override?: (reading: string, optionIdx: number, s: string) => string): { table: NiceTable; clashes: string[] } {
  const readings: NiceReading[] = [];
  const clashes: string[] = [];
  for (const reading of catalog) {
    const optIdx = reading.options.flatMap((o, i) => (isMaftirOption(o) ? [] : [i]));
    const o = uniqueSlugs(optIdx.map((i) => slugItem(reading.name, reading.options[i])));
    const mIdx = reading.options.flatMap((m, i) => (isSpecialMaftir(m) ? [i] : []));
    const m = uniqueSlugs(mIdx.map((i) => ({ ...slugItem(reading.name, reading.options[i]), qual: '' })));
    clashes.push(...o.clashes.map((c) => `${reading.name}: ${c}`), ...m.clashes.map((c) => `${reading.name}: maftir-${c}`));
    const r: NiceReading = {
      n: reading.name, s: readingSlug(reading.name),
      o: optIdx.map((i, k) => ({ i, s: override ? override(reading.name, i, o.slugs[k]) : o.slugs[k], t: styleType(reading.options[i].type), ...tabInfo(reading.options[i]) })),
      m: mIdx.map((i, k) => [i, m.slugs[k]] as [number, string]),
    };
    // legacy-only ids (a Maftir option alone, Mikeitz~1): the Torah option canonicalSelection gives, with that Maftir
    const l: [number, number, number?][] = [];
    reading.options.forEach((mo, i) => {
      if (!isMaftirOption(mo)) return;
      const c = canonicalSelection(catalog, { reading: reading.name, optionIdx: i, partKey: 'MAFTIR' });
      // canonicalSelection leaves a SPECIAL Maftir with a CYCLE (Shushan Purim) alone: it is that Maftir on option 0
      if (c.optionIdx !== i) l.push(c.maftirIdx !== undefined ? [i, c.optionIdx, c.maftirIdx] : [i, c.optionIdx]);
      else if (isSpecialMaftir(mo)) l.push([i, 0, i]);
    });
    if (l.length) r.l = l;
    readings.push(r);
  }
  const books: NiceTable['books'] = {};
  for (const code of Object.keys(BOOK_CODES)) {
    const id = BOOK_CODES[code];
    const v: Record<string, number | [number, number]> = {};
    for (const ch of db.chapters(id)) {
      const vs = db.chapterVerses(id, ch).map((x) => x.verse);
      const first = Math.min(...vs), last = db.lastVerse(id, ch)!;
      v[ch] = first === 1 ? last : [first, last];
    }
    const chs = db.chapters(id);
    const probe = chs.length ? openRef({ kind: 'range', code, from: { ch: chs[0], v: 1 }, to: { ch: chs[0], v: 1 } }, catalog, db) : null;
    const t = probe && !('error' in probe) ? probe.styleType : null;
    books[code] = { s: BOOK_SLUG[code], t, v };
  }
  const melodies: NiceTable['melodies'] = {};
  for (const type of [...new Set(styles.map((s) => s.type))]) {
    const of = styles.filter((s) => s.type === type);
    const d = defaultStyle(styles, type);
    melodies[type] = { d: d ? slugify(d.style.name) : '', s: of.map((s) => [melodySlug(s), slugify(s.name)] as [string, string]) };
  }
  return { table: { v: 1, readings, books, melodies }, clashes };
}

/** The table as committed: one reading per line, so its diffs stay readable. */
export function tableJson(t: NiceTable): string {
  const head = JSON.stringify({ v: t.v });
  return `${head.slice(0, -1)},\n"readings":[\n${t.readings.map((r) => JSON.stringify(r)).join(',\n')}\n],\n"books":{\n${
    Object.entries(t.books).map(([k, b]) => `${JSON.stringify(k)}:${JSON.stringify(b)}`).join(',\n')}\n},\n"melodies":${JSON.stringify(t.melodies)}\n}\n`;
}
export const TABLE_PATH = new URL('../../src/mobile/generated/nice-slugs.json', import.meta.url);
