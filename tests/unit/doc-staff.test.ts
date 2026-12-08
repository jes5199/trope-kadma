// The continuous reading, Stage 2 (tt-8hr, docs/CONTINUOUS.md): the staff runs on over the document (ui/docStaff.ts)
// with each later tab's maroon marker on the same system ("Shlishi" over 2:20, shots/b4/1c), a repeat on a new system
// under "R2" (b4/3, b4/4b), the double bar at the reading's end and at a Torah book's end; and the End of Aliyah
// colours from the flags of a call over the document (HS1: a haftarah's non-last sections close plain).
// The melody is stubbed (one note per word): the decorations are what is tested; the real melody's staff == chant is
// gated per part elsewhere (staff-decor, m6 tests).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import type { StaffItem } from '../../src/core/staff/model';
import { layoutSystems } from '../../src/core/staff/layout';
import { partFlagsFor } from '../../src/ui/chant';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { docClosings, docStaff, type DocStaff } from '../../src/ui/docStaff';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const reading = (name: string) => catalog.find((r) => r.name === name)!;

/** one note per sung word, verses from the part's first row */
const stub = (rows: ReadingRow[]) => {
  const items: StaffItem[] = [];
  rows.forEach((r, v) => tokenizeVerse(r.text).forEach((_w, w) => items.push({
    kind: 'note', ev: items.length, verse: v, word: w, syl: 0, step: 4, acc: null, quarter: 0, glyph: { base: 'q', dots: 0 },
    slurToNext: false, lyric: { text: 'la', bold: false, hyphenAfter: false }, extender: false,
  })));
  return { events: items, items };
};
const build = (option: SedrotOption, ticked: Record<string, boolean> = {}) => {
  const doc = readingDoc(docParts(option, ticked, null), db, tabParts(option));
  const s = docStaff(doc, tabParts(option), (ps) => partFlagsFor(option.type, ps), (rows) => stub(rows), option.type);
  if ('error' in s) throw new Error(s.error);
  return { doc, s };
};
/** the first item of doc verse v */
const firstOf = (s: DocStaff, v: number) => s.items.findIndex((it) => it.verse === v);
const rc = () => {
  const r = catalog.find((x) => x.options.some((o) => o.type === 'Haftarah' && o.name === 'Shabbat Rosh Chodesh'))!;
  return r.options.find((x) => x.type === 'Haftarah' && x.name === 'Shabbat Rosh Chodesh')!;
};

describe('the staff runs on over the document (ui/docStaff.ts)', () => {
  it("B'reisheet: one staff; each later aliyah's marker on its first verse, no new system (b4/1c: \"Shlishi\" over 2:20)", () => {
    const bre = reading("B'reisheet").options.find((o) => o.name === 'Shabbat')!;
    const { doc, s } = build(bre);
    const shl = firstOf(s, docTab(doc, 'SHLISHI')!.start);
    expect(shl).toBeGreaterThan(0);
    expect(s.decor.markers?.get(shl)).toBe('Shlishi');
    expect([...(s.decor.markers?.values() ?? [])]).toEqual(['Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir']);
    expect(s.decor.marker).toBeNull(); // Rishon: no marker (R-MARK)
    expect(s.decor.breaks).toBeUndefined();
    expect(s.decor.end).toBe('double');
    // index marks: every part counted on from the one before
    expect(s.evStart.get('KOHEN#0')).toBe(0);
    expect(s.evStart.get('LEVI#0')).toBe(firstOf(s, docTab(doc, 'LEVI')!.start));
    // laid out: 2:19 and 2:20 on one system when it is wide enough, "Shlishi" over 2:20's label
    const from = firstOf(s, s.items[shl - 1].verse); // 2:19's first item
    const sys = layoutSystems(s.items.slice(from, shl + 3), s.rows, 1e6, (t) => t.length * 7,
      { bars: new Map(), end: null, marker: null, markers: new Map([[shl - from, s.decor.markers!.get(shl)!]]) });
    expect(sys.length).toBe(1);
    expect(sys[0].verseLabels.map((l) => [l.label, l.marker ?? null])).toEqual([['2:19', null], ['2:20', 'Shlishi']]);
  });

  it('Esther runs on from Ch. 1 into Ch. 2: no marker at Ch. 2, no system break, no bar (b4/1a)', () => {
    const { doc, s } = build(reading('Megillat Esther').options[0]);
    expect(s.decor.marker).toBe('R1');
    expect(s.decor.markers).toBeUndefined();
    expect(s.decor.breaks).toBeUndefined();
    expect(s.decor.bars.size).toBe(0);
    expect(doc.tabs.length).toBe(10);
  });

  it("Eichah's folded repeat 5:21: \"R2\" over it on the same system after Ch. 5 (R-REPEAT-RUN-ON, door b58), the double bar at the end", () => {
    const { doc, s } = build(reading('Megillat Eichah (Lamentations)').options[0]);
    const t = doc.tabs.at(-1)!;
    const at = firstOf(s, t.start + t.nMain);
    expect(s.decor.breaks).toBeUndefined();
    expect([...(s.decor.markers ?? new Map())]).toEqual([[at, 'R2']]);
    expect(s.evStart.get(`${t.key}#${t.nMain}`)).toBe(at);
    expect(s.decor.end).toBe('double');
  });

  it('the Rosh Chodesh haftarah: Section 2 (the repeated 66:23) under "R2", no forced system break (R-REPEAT-RUN-ON, UNVERIFIED for a tab repeat)', () => {
    const { doc, s } = build(rc());
    expect(s.decor.breaks).toBeUndefined();
    expect([...(s.decor.markers ?? new Map())]).toEqual([[firstOf(s, docTab(doc, 'R2')!.start), 'R2']]);
    expect(s.decor.marker).toBe('R1');
  });

  it("R-EOB-NO-BAR (door b55): Sh'vi'i ending a book before the Maftir has no bar mid-staff; the reading's end has the double bar", () => {
    // b55 staff-end/e55-*-staff0.png: B'har+B'chukotai Sh'vi'i 27:34, a dotted quarter rest, "Maftir" over 27:32, no bar
    const { doc, s } = build(reading('Vaychi').options.find((o) => o.type === 'Torah')!);
    const m = firstOf(s, docTab(doc, 'MAFTIR')!.start);
    expect(m).toBeGreaterThan(0);
    expect(s.decor.bars.size).toBe(0);
    expect(s.decor.markers?.get(m)).toBe('Maftir');
    expect(s.decor.end).toBe('double');
  });

  it('unticked trailing tabs: the document does not end the reading, no double bar', () => {
    const bre = reading("B'reisheet").options.find((o) => o.name === 'Shabbat')!;
    const { s } = build(bre, { SHVII: false, MAFTIR: false });
    expect(s.decor.end).toBeNull();
  });
});

describe('End of Aliyah over the document (ui/docStaff.ts docClosings)', () => {
  it("HS1: the Rosh Chodesh haftarah's Section 1 closes plain, Section 2 (the last) with End of Aliyah", () => {
    const o = rc();
    const doc = readingDoc(docParts(o, {}, null), db, tabParts(o));
    const c = docClosings(doc, (ps) => partFlagsFor(o.type, ps));
    expect([...c]).toEqual([['R1', { endOfAliyah: false, endOfBook: false }], ['R2', { endOfAliyah: true, endOfBook: false }]]);
  });
  it('HS1, a haftarah of two plain sections (Shavuot Day 2: HAB 2:20, HAB 3:1-19): only the last closes', () => {
    const r = catalog.find((x) => x.options.some((o) => o.type === 'Haftarah' && /Day 2/.test(o.name) && tabParts(o).length === 2 && tabParts(o)[0].range.book === 'hab'))!;
    const o = r.options.find((x) => x.type === 'Haftarah' && /Day 2/.test(x.name) && tabParts(x)[0].range.book === 'hab')!;
    const doc = readingDoc(docParts(o, {}, null), db, tabParts(o));
    expect([...docClosings(doc, (ps) => partFlagsFor(o.type, ps)).values()].map((x) => x.endOfAliyah)).toEqual([false, true]);
    // Section 2 unticked: Section 1 is the call's last part and closes (R-HS-ALONE, UNVERIFIED, as Play does)
    const one = readingDoc(docParts(o, { R2: false }, null), db, tabParts(o));
    expect([...docClosings(one, (ps) => partFlagsFor(o.type, ps)).values()].map((x) => x.endOfAliyah)).toEqual([true]);
  });
  it('Torah: every aliyah closes with End of Aliyah; Vaychi Sh\'vi\'i with End of Book', () => {
    const v = reading('Vaychi').options.find((o) => o.type === 'Torah')!;
    const doc = readingDoc(docParts(v, {}, null), db, tabParts(v));
    const c = docClosings(doc, (ps) => partFlagsFor(v.type, ps));
    expect([...c.values()].every((x) => x.endOfAliyah)).toBe(true);
    expect(c.get('SHVII')!.endOfBook).toBe(true);
  });
});
