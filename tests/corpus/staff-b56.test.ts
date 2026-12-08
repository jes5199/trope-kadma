// Reference batch 56 (tt-handoff/shots/b56/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified). Staff ends.
//
// staff-end/e56-num36-<style>-staff{,3,5,7,9}.png: Mattot+Masei (11-Jul-2026, "Shabbat"), the Maftir tab (Num 36:11–13),
// a fresh launch per style, the staff pane after 0/3/5/7/9 wheel notches, in Spiro, Chabad, Moses Gaster, Common Melody,
// Avery/Binder, Weisberg, J.Jacobson, N.Schwartz. staff-end/e56-exo40-<style>-staff*.png: P'kudei (13-Mar-2027), the
// Maftir tab (Exo 40:34–38), in Yerushalmi, Common Melody, Avery/Binder, Weisberg, Spiro, J.Jacobson, Chabad, Rosowsky.
// Read off the shots (the double bar located by its two 28–45 px vertical strokes 4 px apart, then a 3x crop of the end):
//   - all 16 end the Maftir's last verse (36:13 "yar-dein y'-rei-cho", 40:38 "b'-chol mas-ei-hem") with a dotted quarter
//     rest and the thin-thin double bar, the staves below empty (as b55's Leviticus);
//   - staff0 of every style (and item 7's full shot): Sh'vi'i's own last verse (36:13; 40:38, the end of the book inside
//     the reading) ends with its dotted quarter rest, then the boxed "Maftir 36:11" / "Maftir 40:34" on the SAME row, no
//     bar (R-EOB-NO-BAR, b55: now seen for Numbers and Exodus too). That is why item 7's Maftir staff "starts before
//     40:34": the staff is the whole reading's, and the row holding 40:34 begins with Sh'vi'i's 40:38.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { staffItems, staffSpelling } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import { CHANT_OPTS, partFlagsFor } from '../../src/ui/chant';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { docStaff } from '../../src/ui/docStaff';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const opt = (row: string) => catalog.find((r) => r.name === row)!.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;

const READINGS = [
  { k: 'num36', option: opt('Mattot+Masei'), book: 'num', end: [36, 13], maftir: [36, 11],
    styles: ['Ashkenazic - Spiro', 'Ashkenazic - Chabad', 'Sephardic - Moses Gaster(Spanish-Portuguese)', 'Ashkenazic - Common Melody',
      'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg', 'Ashkenazic - J.Jacobson', 'Ashkenazic - N.Schwartz'] },
  { k: 'exo40', option: opt("P'kudei"), book: 'exo', end: [40, 38], maftir: [40, 34],
    styles: ['Sephardic - Yerushalmi', 'Ashkenazic - Common Melody', 'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg',
      'Ashkenazic - Spiro', 'Ashkenazic - J.Jacobson', 'Ashkenazic - Chabad', 'Ashkenazic - Rosowsky'] },
];
const build = (option: ReturnType<typeof opt>, name: string) => {
  const style = chosenStyle(styles, 'Torah', name)!;
  const doc = readingDoc(docParts(option, {}, null), db, tabParts(option));
  const base = melodyOptsFor(CHANT_OPTS, option.type);
  const s = docStaff(doc, tabParts(option), (ps) => partFlagsFor(option.type, ps, style), (rows: ReadingRow[], f) => {
    const events = melodyFor(rows, style, { ...base, ...(f ?? {}) });
    return { events, items: staffItems(events, rows, translitLyrics(rows), undefined, staffSpelling(style)) };
  }, option.type);
  if ('error' in s) throw new Error(s.error);
  return { style, doc, s };
};
const glyph = (it: { kind: string; glyph: { base: string; dots: number } }) => `${it.kind === 'rest' ? 'r' : ''}${it.glyph.base}${it.glyph.dots ? '.' : ''}`;

for (const R of READINGS) {
  describe(`b56 staff ends: ${R.option.name} of ${R.k === 'num36' ? 'Mattot+Masei' : "P'kudei"}, the whole reading's staff, 8 styles`, () => {
    it('positive control: the reading\'s last tab is MAFTIR, its verses the README\'s; Sh\'vi\'i ends on the same verse', () => {
      const tabs = tabParts(R.option);
      expect(tabs.map((t) => t.key).slice(-2)).toEqual(['SHVII', 'MAFTIR']);
      const doc = readingDoc(docParts(R.option, {}, null), db, tabs);
      const m = docTab(doc, 'MAFTIR')!;
      expect([doc.rows[m.start].book, doc.rows[m.start].chapter, doc.rows[m.start].verse]).toEqual([R.book, ...R.maftir]);
      expect([doc.rows[m.start - 1].chapter, doc.rows[m.start - 1].verse]).toEqual(R.end);
      expect([doc.rows.at(-1)!.chapter, doc.rows.at(-1)!.verse]).toEqual(R.end);
    });
    it.each(R.styles)('%s: the Maftir ends with a dotted quarter rest and the double bar; Sh\'vi\'i\'s end with its rest, then "Maftir", no bar', (name) => {
      const { style, doc, s } = build(R.option, name);
      expect(style.name.trim()).toBe(name);
      const last = s.items.at(-1)!;
      expect([s.rows[last.verse].chapter, s.rows[last.verse].verse, last.verse]).toEqual([...R.end, s.rows.length - 1]);
      expect(glyph(last)).toBe('rq.');
      expect(s.decor.end).toBe('double');
      const m = s.items.findIndex((it) => it.verse === docTab(doc, 'MAFTIR')!.start);
      const before = s.items[m - 1];
      expect([s.rows[before.verse].chapter, s.rows[before.verse].verse, glyph(before)]).toEqual([...R.end, 'rq.']);
      expect(s.decor.bars.size).toBe(0); // R-EOB-NO-BAR
      expect(s.decor.markers?.get(m)).toBe('Maftir');
      expect(s.decor.breaks?.has(m) ?? false).toBe(false); // the same row as Sh'vi'i's end
      const measure = (t: string) => t.length * 7;
      const systems = layoutSystems(s.items, s.rows, 1500, measure, s.decor);
      expect(systems.flatMap((x) => x.bars.map((b) => b.kind))).toEqual(['double']);
      const d = drawSystem(systems.at(-1)!, { measure, width: 1500 });
      expect(d.barlines.length).toBe(2);
      expect(d.barlines[0].x1).toBeGreaterThan(Math.max(...d.hits.map((h) => h.x)));
    });
  });
}

describe('b56 item 7: P\'kudei\'s Maftir staff starts before 40:34 (Common Melody): the row holding 40:34 begins in Sh\'vi\'i', () => {
  // 7-exo40-maftir-trope-colours-full.png: the staff pane's top row is "bo l'-ei-nei chol-beit yis-ra-eil … b'-chol
  // mas-ei-hem" (Sh'vi'i's 40:38), its dotted quarter rest, then the boxed "Maftir 40:34" and "Vay-chas he-a-nan …" on
  // the same row. Where a row breaks is the layout's (Num 36:11 happens to begin a row in the Common Melody shot
  // e56-num36-common-staff.png; it does not in Spiro, Chabad, Gaster …): the rule is only that the Maftir asks for no break.
  it('our layout at a 1,500 px staff: 40:34\'s first note is mid-row, after 40:38\'s closing rest', () => {
    const R = READINGS[1];
    const { doc, s } = build(R.option, 'Ashkenazic - Common Melody');
    const m = s.items.findIndex((it) => it.verse === docTab(doc, 'MAFTIR')!.start);
    const measure = (t: string) => t.length * 7;
    const systems = layoutSystems(s.items, s.rows, 1500, measure, s.decor);
    const sys = systems.find((x) => x.items.some((p) => p.item === s.items[m]))!;
    const k = sys.items.findIndex((p) => p.item === s.items[m]);
    expect(k).toBeGreaterThan(0);
    expect([s.rows[sys.items[0].item.verse].verse, glyph(sys.items[k - 1].item)]).toEqual([38, 'rq.']);
    expect(sys.verseLabels.find((l) => l.marker)).toMatchObject({ label: '40:34', marker: 'Maftir' });
  });
});
