// Reference batch 49 (tt-handoff/shots/b49/README.txt, TT6 6.0.422, 2026-12-07; bead tt-c57): staff barlines and end bars,
// screenshots only. The staff of the whole document (ui/docStaff.ts, as App draws it), chanted with the real default
// melody and the flags a call over the document gives each tab:
//   1   1-3a-esther-5_14-*: Esther, rows deep in the book (5:14 into 6:1–6:3): no barline anywhere; 5:14 ends with a
//       rest, then "6:1" (no marker) and the next words on the same row; no bar at the chapter's end.
//   2   2-haftarah-isa1_13-*: D'varim, "Haftarah - Standard melody" (Isa 1:1–27), 150 words on: no barline; 1:14 starts
//       mid-row after a rest.
//   3b  3b-esther-10_3-*: the book's end: a dotted quarter rest, then a thin-thin double bar, the rest of the row empty.
//   3c  3c-haftarah-isa1_27-*: the haftarah's end: the same.
//   3d  3d-torah-gen2_3-*: B'reisheet Rishon's end (2:3): no bar; a rest, then on the same row the maroon "Sheini" over
//       "2:4" and Sheini's first words.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, type StaffItem } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import { CHANT_OPTS, partFlagsFor } from '../../src/ui/chant';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { docStaff, type DocStaff } from '../../src/ui/docStaff';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const measure = (t: string) => t.length * 7;
const WIDE = 1e7; // one system: what sits on the same row is then the item order

function build(option: SedrotOption) {
  const style = defaultStyle(styles, styleType(option.type))!.style;
  const doc = readingDoc(docParts(option, {}, null), db, tabParts(option));
  const base = melodyOptsFor(CHANT_OPTS, option.type);
  const s = docStaff(doc, tabParts(option), (ps) => partFlagsFor(option.type, ps, style), (rows: ReadingRow[], f) => {
    const events = melodyFor(rows, style, { ...base, ...(f ?? {}) });
    return { events, items: staffItems(events, rows, translitLyrics(rows)) };
  }, option.type);
  if ('error' in s) throw new Error(s.error);
  return { doc, s };
}
const option = (reading: string, pred: (o: SedrotOption) => boolean) => catalog.find((r) => r.name === reading)!.options.find(pred)!;
/** the first item of the doc row of book ch:v */
const firstOf = (s: DocStaff, ch: number, v: number) => s.items.findIndex((it) => s.rows[it.verse].chapter === ch && s.rows[it.verse].verse === v);
const glyph = (it: StaffItem) => `${it.kind === 'rest' ? 'r' : ''}${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
/** every bar the laid-out staff draws, at the original's width and on one system */
const barsDrawn = (s: DocStaff, w: number) => layoutSystems(s.items, s.rows, w, measure, s.decor).flatMap((x) => x.bars.map((b) => b.kind));

describe('b49: Esther (Megillat Esther, default melody), the whole book as one staff', () => {
  const { s } = build(option('Megillat Esther', () => true));
  it('1/3a: no barline anywhere, none at a chapter end (5:14 → 6:1), no marker over a later chapter', () => {
    expect(s.items.length).toBeGreaterThan(5000); // positive control: the whole book is on the staff
    expect(s.decor.bars.size).toBe(0);
    expect(s.decor.markers).toBeUndefined();
    expect(s.decor.breaks).toBeUndefined();
    expect(barsDrawn(s, 1500)).toEqual(['double']); // the book's end only
    const at = firstOf(s, 6, 1);
    expect(at).toBeGreaterThan(0);
    expect(glyph(s.items[at - 1])).toBe('rq.'); // 5:14 closes with its dotted quarter rest, then 6:1 on the same row
  });
  it('3b: the book ends (10:3) with a rest, then the double bar', () => {
    expect(s.decor.end).toBe('double');
    const last = s.items.at(-1)!;
    expect([s.rows[last.verse].chapter, s.rows[last.verse].verse]).toEqual([10, 3]);
    expect(last.kind).toBe('rest');
    expect(glyph(last)).toBe('rq.'); // the shot's dotted quarter rest
    // thin-thin: two strokes, top line to bottom line, right after the rest; nothing drawn after them
    const systems = layoutSystems(s.items, s.rows, 1500, measure, s.decor);
    const d = drawSystem(systems.at(-1)!, { measure, width: 1500 });
    expect(d.barlines.length).toBe(2);
    expect(d.barlines.every((l) => l.y1 === d.top && l.y2 === d.staffLines[4].y1)).toBe(true);
    // right after the rest: no item starts past the bar
    expect(d.barlines[0].x1).toBeGreaterThan(Math.max(...d.hits.map((h) => h.x)));
    expect(d.staffLines[0].x2).toBe(1500); // the staff runs on, empty, to the pane's edge
  });
});

describe("b49: D'varim, \"Haftarah - Standard melody\" (Isa 1:1–27)", () => {
  const { s } = build(option("D'varim", (o) => o.type === 'Haftarah' && o.name === 'Haftarah - Standard melody'));
  it('2: no barline in or between rows; 1:14 starts after a rest', () => {
    expect(s.rows.length).toBe(27); // positive control
    expect(s.decor.bars.size).toBe(0);
    const at = firstOf(s, 1, 14);
    expect(s.items[at - 1].kind).toBe('rest');
    expect(barsDrawn(s, 1500)).toEqual(['double']);
  });
  it('3c: the haftarah ends (1:27) with a rest, then the double bar', () => {
    expect(s.decor.end).toBe('double');
    const last = s.items.at(-1)!;
    expect(s.rows[last.verse].verse).toBe(27);
    expect(last.kind).toBe('rest');
    expect(glyph(last)).toBe('rq.');
  });
});

describe("b49 3d: B'reisheet (Shabbat), Rishon's end at Gen 2:3", () => {
  const { doc, s } = build(option("B'reisheet", (o) => o.name === 'Shabbat'));
  it('no bar at the aliyah end; a rest, then "Sheini" over 2:4 on the same row', () => {
    const at = firstOf(s, 2, 4);
    expect(at).toBe(s.items.findIndex((it) => it.verse === docTab(doc, 'LEVI')!.start));
    expect(glyph(s.items[at - 1])).toBe('rq.');
    expect(s.decor.bars.has(at)).toBe(false);
    expect(s.decor.breaks?.has(at) ?? false).toBe(false); // not a new system
    expect(s.decor.markers?.get(at)).toBe('Sheini');
    // laid out: 2:3's end and 2:4 on one system, "Sheini" over "2:4", no bar between
    const from = firstOf(s, 2, 3);
    const [sys, ...more] = layoutSystems(s.items.slice(from, at + 3), s.rows, WIDE, measure,
      { bars: new Map(), end: null, marker: null, markers: new Map([[at - from, 'Sheini']]) });
    expect(more).toEqual([]);
    expect(sys.verseLabels.map((l) => [l.label, l.marker ?? null])).toEqual([['2:3', null], ['2:4', 'Sheini']]);
    expect(sys.bars).toEqual([]);
    // the only bar drawn in the whole B'reisheet staff: the reading's end (after the Maftir)
    expect(barsDrawn(s, 1500)).toEqual(['double']);
  });
});
