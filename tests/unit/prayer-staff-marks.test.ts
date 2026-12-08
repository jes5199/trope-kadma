// The prayer staff's marks as shots/tef21/demo-shabbat-avot.png (PRAYERS.md §8): the nusach symbol before a lyric drawn
// apart (teal), a short raised red bar after a phrase's last word (EOP), and the box on the selected syllable ("A" of
// "A-do-nai"), not the whole word. Pure parts (Staff.tsx leadingMark / phraseBars, staffGeometry sylBox) over the
// real Avot staff, laid out with a fixed-width measure.
import { readData } from '../helpers/data';
import { parsePrayer } from '../../src/core/prayers/parse';
import { NUSACH_GLYPHS, prayerStaff } from '../../src/ui/prayers/staff';
import { leadingMark, phraseBarKeys, phraseBars } from '../../src/ui/Staff';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem, sylBox, wordBox } from '../../src/ui/staffGeometry';
import { PRAYER_DECOR } from '../../src/ui/prayers/staff';

const AVOT = '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml';
const EIN = '1.2.3.470.3_Shab_Musaf_Orth_Ein Keiloheinu_Freudenthal.xml';
const st = prayerStaff(parsePrayer(readData(`prayers/${AVOT}`)));
if ('error' in st) throw new Error(st.error);
const measure = (t: string) => t.length * 7;
const draws = layoutSystems(st.items, st.rows, 900, measure, PRAYER_DECOR).map((s) => drawSystem(s, { measure, width: 900 }));

describe('prayer staff marks (demo-shabbat-avot.png)', () => {
  it('a known nusach glyph leading a lyric is split off; a plain lyric or a bare glyph is not', () => {
    expect(NUSACH_GLYPHS).toContain('◁');
    expect(leadingMark('◁A', NUSACH_GLYPHS)).toBe(1);
    expect(leadingMark('|||a', NUSACH_GLYPHS)).toBe(3); // the longest glyph wins over '||'
    expect(leadingMark('A', NUSACH_GLYPHS)).toBe(0);
    expect(leadingMark('◁', NUSACH_GLYPHS)).toBe(0);
    expect(leadingMark('◁A', undefined)).toBe(0);
  });
  // b7 7-phrasebar-*-2.5x.png (reference msg 51002): the red bar is in the LYRIC row just left of the NEXT phrase's first
  // syllable (and its nusach symbol: "|←Zoch-"), after the rest; the last phrase's bar stands at the end (under the
  // final double bar in 2.1), right of its notes.
  const keys = phraseBarKeys(st.items, st.ends);
  const order = (k: string) => k.split('.').map(Number);
  const byOrder = (a: string, b: string) => order(a)[0] - order(b)[0] || order(a)[1] - order(b)[1];
  it('the keys: each phrase end\'s following word starts a phrase (Avot\'s last word has no EOP: no last bar)', () => {
    expect(st.ends?.size).toBeGreaterThan(3);
    expect(keys.starts.size).toBe(st.ends!.size);
    expect(keys.last.size).toBe(0);
  });
  it('a raised bar on the lyric line just left of the second phrase\'s first syllable, not after the first phrase', () => {
    const first = draws[0];
    const bars = phraseBars(first, keys);
    expect(bars.length).toBeGreaterThan(0);
    for (const b of bars) {
      expect(b.x1).toBe(b.x2);
      expect([b.y1, b.y2]).toEqual([first.lyricY - 23, first.lyricY - 6]);
    }
    const start = [...keys.starts].sort(byOrder)[0];
    const [v, w] = order(start);
    const firstHit = first.hits.filter((h) => h.verse === v && h.word === w).sort((a, b) => a.x - b.x)[0];
    expect(firstHit).toBeDefined();
    const bar = Math.min(...bars.map((b) => b.x1));
    expect(bar).toBeLessThan(firstHit.bx1);
    expect(bar).toBeGreaterThan(firstHit.bx1 - 8);
    // and right of everything before it (the first phrase's notes and the rest after them)
    const before = first.hits.filter((h) => h.x < firstHit.x);
    expect(bar).toBeGreaterThanOrEqual(Math.max(...before.map((h) => h.x + h.width)) - 8);
    expect(phraseBars(first, { starts: new Set(), last: new Set() })).toEqual([]);
  });
  it('the last phrase (Ein Keiloheinu, its last note EOP): at the end of the staff, right of its last item', () => {
    const ek = prayerStaff(parsePrayer(readData(`prayers/${EIN}`)));
    if ('error' in ek) throw new Error(ek.error);
    const k = phraseBarKeys(ek.items, ek.ends);
    expect(k.last.size).toBe(1);
    const ds = layoutSystems(ek.items, ek.rows, 900, measure, PRAYER_DECOR).map((s) => drawSystem(s, { measure, width: 900 }));
    const lastDraw = ds[ds.length - 1];
    const bars = phraseBars(lastDraw, { starts: new Set(), last: k.last });
    expect(bars).toHaveLength(1);
    expect(bars[0].x1).toBeGreaterThanOrEqual(Math.max(...lastDraw.hits.map((h) => h.x + h.width)) - 1);
  });
  it('the selected syllable is boxed alone: narrower than its word', () => {
    const sylOf = new Map(st.items.flatMap((it) => (it.kind === 'note' ? [[it.ev, it.syl] as const] : [])));
    const ref = { verse: 0, word: 0 };
    const word = wordBox(draws[0], ref)!;
    const syl0 = sylBox(draws[0], ref, (ev) => sylOf.get(ev) === 0)!;
    expect(syl0.x).toBe(word.x);
    expect(syl0.w).toBeLessThan(word.w);
    expect(sylBox(draws[0], ref, () => false)).toBeNull();
  });
});

// b8 6/7 (shots/b8/7-tef-ashrei-phrase-at-line-start.png, 7-tef-line-start-zoom.png, 7-tef-previous-line-end-zoom.png):
// 2.1 draws a staff barline where each phrase starts (after the phrase-end rest, "chah shim-cha ... va-ed. __ 𝄾 | B'-chol");
// a phrase at a line start reads clef, the rest, the barline, then the red bar just left of the first syllable "Ga";
// the previous line ends on the phrase's last note, no bar at its end.
describe('a phrase at a line start (b8 7, Ashrei)', () => {
  const ASHREI = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml'; // the 2.1 demo's Ashrei
  const as = prayerStaff(parsePrayer(readData(`prayers/${ASHREI}`)));
  if ('error' in as) throw new Error(as.error);
  const k = phraseBarKeys(as.items, as.ends);
  const wk = (i: number) => { const it = as.items[i]; return it?.kind === 'note' ? `${it.verse}.${it.word}` : null; };
  /** item i is the first note of a phrase-starting word */
  const startItem = (i: number) => { const w = wk(i); return w !== null && k.starts.has(w) && wk(i - 1) !== w; };
  it('a staff barline before every phrase\'s first note (after its rest), a final double bar', () => {
    expect(k.starts.size).toBeGreaterThan(10);
    const firsts = as.items.flatMap((_, i) => (startItem(i) ? [i] : []));
    expect(firsts.length).toBe(k.starts.size);
    expect([...as.decor!.bars.keys()].sort((a, b) => a - b)).toEqual(firsts);
    expect(as.decor!.end).toBe('double');
    expect(as.decor!.labels).toBe(false);
  });
  it('wherever a phrase starts a system: clef, its rest, the barline, the red bar left of the first syllable; the previous system ends on a note with no red bar', () => {
    let seen = 0;
    for (let width = 500; width <= 1400; width += 7) {
      const systems = layoutSystems(as.items, as.rows, width, measure, as.decor);
      systems.forEach((s, si) => {
        if (si === 0) return;
        const firstNote = s.items.findIndex((p) => p.item.kind === 'note');
        if (firstNote < 0) return;
        const ni = as.items.indexOf(s.items[firstNote].item);
        if (!startItem(ni) || as.items[ni - 1]?.kind !== 'rest') return;
        seen++;
        expect(s.items[0].item.kind).toBe('rest'); // the rest came along: clef, rest, ...
        expect(firstNote).toBe(1);
        expect(s.bars.length).toBeGreaterThan(0);
        expect(s.bars[0].x).toBeGreaterThan(s.items[0].x);
        expect(s.bars[0].x).toBeLessThan(s.items[1].x); // ... the barline, then the note
        const d = drawSystem(s, { measure, width });
        const red = phraseBars(d, k);
        const hit = d.hits.find((h) => h.ev === s.items[1].item.ev)!;
        expect(red.some((b) => b.x1 < hit.bx1 && b.x1 > hit.bx1 - 8)).toBe(true);
        const prev = systems[si - 1];
        expect(prev.items.at(-1)!.item.kind).toBe('note');
        const pd = drawSystem(prev, { measure, width });
        const pEnd = Math.max(...pd.hits.map((h) => h.x + h.width));
        expect(phraseBars(pd, k).every((b) => b.x1 < pEnd - 8)).toBe(true);
      });
    }
    expect(seen).toBeGreaterThan(5); // positive control: the case was met
  });
});

// b10 4 (shots/b10/4a-4d, tef-staff-scroll/): in the whole Avot and Ashrei staff no line ends on a rest (a phrase-end
// rest that does not fit goes to the next line's start; lines end "rest | first note"); staff barlines only right
// before the red phrase bars, none after a comma's rest ("tif-tach, 𝄾 u-fi"); Avot ends continuation note, eighth rest,
// double bar, no red bar; Ashrei ends "ha-l'-lu-yah. __" with no rest, the double bar, a red bar just after it.
describe('the 2.1 prayer staff, whole prayers (b10 4)', () => {
  const ASHREI = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml';
  const load = (f: string) => { const s = prayerStaff(parsePrayer(readData(`prayers/${f}`))); if ('error' in s) throw new Error(s.error); return s; };
  const avot = load(AVOT), ashrei = load(ASHREI);
  it('no line ends on a rest (Avot, Ashrei, at every width tried); a rest still ends a line before its phrase\'s barline when both fit', () => {
    let lines = 0, restThenBar = 0;
    for (const s of [avot, ashrei]) {
      for (let width = 500; width <= 1400; width += 7) {
        const systems = layoutSystems(s.items, s.rows, width, measure, s.decor);
        systems.slice(0, -1).forEach((sys, si) => {
          lines++;
          expect(sys.items.at(-1)!.item.kind, `width ${width} line ${si}`).toBe('note');
          const n = sys.items.length;
          if (n > 1 && sys.items[n - 2].item.kind === 'rest' && sys.bars.length && sys.bars.at(-1)!.x > sys.items[n - 2].x) restThenBar++;
        });
      }
    }
    expect(lines).toBeGreaterThan(500);
    expect(restThenBar).toBeGreaterThan(0); // "...va-dor. __ 𝄾 | So-meich" ends a line
  });
  it('staff barlines only where a red phrase bar is (Avot: 5, before Ba-ruch, ha-Eil, Zoch-rei-nu, Me-lech, *Ba-ruch)', () => {
    for (const s of [avot, ashrei]) {
      const k = phraseBarKeys(s.items, s.ends);
      const barred = [...s.decor!.bars.keys()].map((i) => { const it = s.items[i]; return it.kind === 'note' ? `${it.verse}.${it.word}` : '?'; });
      expect(new Set(barred)).toEqual(k.starts);
      expect(barred.length).toBe(k.starts.size);
    }
    expect(avot.decor!.bars.size).toBe(5);
    // a comma's rest inside a phrase (Avot "tif-tach, 𝄾 u-fi") is not followed by a barline
    const commaRests = avot.items.flatMap((it, i) => (it.kind === 'rest' && i + 1 < avot.items.length && !avot.decor!.bars.has(i + 1) ? [i] : []));
    expect(commaRests.length).toBeGreaterThan(0);
  });
  const lastSystem = (s: typeof avot) => {
    const sys = layoutSystems(s.items, s.rows, 1200, measure, s.decor).at(-1)!;
    return { sys, d: drawSystem(sys, { measure, width: 1200 }) };
  };
  it('Avot ends: the continuation note, an eighth rest, the double bar; no red bar', () => {
    const [n, r] = avot.items.slice(-2);
    expect(n.kind === 'note' && n.extender).toBe(true);
    expect(r.kind).toBe('rest');
    expect(r.kind === 'rest' && r.glyph).toEqual({ base: 'e', dots: 0 }); // an eighth rest
    const { sys, d } = lastSystem(avot);
    expect(sys.bars.at(-1)!.kind).toBe('double');
    expect(sys.bars.at(-1)!.x).toBeGreaterThan(sys.items.at(-1)!.x);
    expect(phraseBars(d, phraseBarKeys(avot.items, avot.ends)).filter((b) => b.x1 > sys.items.at(-1)!.x)).toEqual([]);
  });
  it('Ashrei ends "yah. __" (no rest), the double bar, then a red bar just right of it', () => {
    const [y, c] = ashrei.items.slice(-2);
    expect(y.kind === 'note' && y.lyric?.text).toMatch(/yah/);
    expect(c.kind === 'note' && c.extender).toBe(true);
    const { sys, d } = lastSystem(ashrei);
    const dbl = sys.bars.at(-1)!;
    expect(dbl.kind).toBe('double');
    const red = phraseBars(d, phraseBarKeys(ashrei.items, ashrei.ends)).filter((b) => b.x1 > sys.items.at(-1)!.x);
    expect(red).toHaveLength(1);
    expect(red[0].x1).toBeGreaterThan(dbl.x + 4); // right of both strokes
    expect(red[0].x1).toBeLessThan(dbl.x + 4 + 20);
  });
});
