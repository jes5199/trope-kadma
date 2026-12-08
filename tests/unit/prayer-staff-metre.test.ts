// b14 2 (shots/b14/2a, 2b; README.txt item 2, correcting b10 4 for metred music): 2.1's Ein Keiloheinu is 4/4, "4/4"
// after the clef and a barline after every measure, the phrase barlines too (one mid-measure: "ei-nu. | A- | tah hu");
// its end "ha-sa-mim. __", the double bar, a red bar. Kaddish Yatom has no notes (b33 4: an empty staff, lyrics only). Avot and Ashrei carry no
// metre and keep the phrase barlines alone (b10 4, tests/unit/prayer-staff-marks.test.ts). The metre is read from the
// data (Elem Time_Sig_Num/Den): src/ui/prayers/staff.ts prayerDecor.
import { readData, readData2009 } from '../helpers/data';
import { parsePrayer } from '../../src/core/prayers/parse';
import { altVerses, meter, prayerStaff, type PrayerStaff } from '../../src/ui/prayers/staff';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import { phraseBarKeys, phraseBars } from '../../src/ui/Staff';

const EIN = '1.2.3.470.3_Shab_Musaf_Orth_Ein Keiloheinu_Freudenthal.xml';
const AVOT = '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml';
const ASHREI = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml';
const KADDISH = '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml';
const load = (f: string) => prayerStaff(parsePrayer(readData(`prayers/${f}`)));
const ok = (s: PrayerStaff) => { if ('error' in s) throw new Error(s.error); return s; };
const measure = (t: string) => t.length * 7;

/** The lyrics between barlines, from the metre's start: "Ein kei lo hei nu," per measure ('' for extenders). */
function measures(s: ReturnType<typeof ok>): string[] {
  const at = [...s.decor!.timeSigs!.keys()][0];
  const cuts = [at, ...[...s.decor!.bars.keys()].filter((i) => i > at).sort((a, b) => a - b), s.items.length];
  const out: string[] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    out.push(s.items.slice(cuts[k], cuts[k + 1]).map((it) => (it.kind === 'note' ? it.lyric?.text ?? '_' : 'r')).join(' '));
  }
  return out;
}

describe('the prayer staff\'s metre (b14 2)', () => {
  const ein = ok(load(EIN));
  it('positive control: Ein Keiloheinu\'s data turns 4/4 at an Elem; meter() reads 4/4 and 6/8, not -1/-1 0/0 1/1', () => {
    expect(meter([4, 4])).toBe(1);
    expect(meter([6, 8])).toBe(0.75);
    expect([meter([-1, -1]), meter([0, 0]), meter([1, 1])]).toEqual([null, null, null]);
    expect([...(ein.decor!.timeSigs ?? new Map()).values()]).toEqual([[4, 4]]);
  });
  it('a barline after every measure (2a: line 1, measure by measure)', () => {
    expect(measures(ein).slice(0, 5)).toEqual([
      'Ein kei lo hei _ nu,', 'ein ka do nei _ nu,', 'ein k\' mal kei nu,', 'ein k\' mo shi ei nu.', 'Mi chei lo hei nu,',
    ]);
  });
  it('2b: the phrase barline mid-measure ("ei-nu. | A- | tah hu"), then full measures to "ha-sa-mim. __" and the double bar', () => {
    expect(measures(ein).slice(-5)).toEqual(['A', 'tah hu she hik ti ru', 'a vo _ tei nu', 'l\' fa _ ne _ cha et k\'', 'to ret ha sa mim. _']);
    // the "A" before it is the phrase's barline (a red bar), the one after it the measure's
    const a = ein.items.map((it, i) => (it.kind === 'note' && it.lyric?.text === 'A' ? i : -1)).reduce((x, y) => Math.max(x, y), -1);
    expect(ein.decor!.bars.has(a) && ein.decor!.bars.has(a + 1)).toBe(true);
    const keys = phraseBarKeys(ein.items, ein.ends);
    const ia = ein.items[a];
    expect(ia.kind === 'note' && keys.starts.has(`${ia.verse}.${ia.word}`)).toBe(true);
    expect(ein.decor!.end).toBe('double');
    expect(ein.decor!.bars.has(ein.items.length - 1)).toBe(false); // no single bar before the closing note
    // the last line: the double bar after "mim. __", then the red bar (the last word is EOP)
    const sys = layoutSystems(ein.items, ein.rows, 1300, measure, ein.decor).at(-1)!;
    const d = drawSystem(sys, { measure, width: 1300 });
    const dbl = sys.bars.at(-1)!;
    expect(dbl.kind).toBe('double');
    const red = phraseBars(d, keys).filter((b) => b.x1 > sys.items.at(-1)!.x);
    expect(red).toHaveLength(1);
    expect(red[0].x1).toBeGreaterThan(dbl.x);
  });
  it('the "4/4" is drawn where the metre starts, its two numbers over the staff\'s halves, with room before the note', () => {
    const at = [...ein.decor!.timeSigs!.keys()][0];
    const systems = layoutSystems(ein.items, ein.rows, 1300, measure, ein.decor);
    const sys = systems.find((s) => s.items.some((p) => p.item === ein.items[at]))!;
    expect(sys.timeSigs).toHaveLength(1);
    const p = sys.items.find((q) => q.item === ein.items[at])!;
    expect(sys.timeSigs![0].x + 20).toBeLessThanOrEqual(p.x);
    const d = drawSystem(sys, { measure, width: 1300 });
    expect(d.timeSigs.map((t) => t.text)).toEqual(['4', '4']);
    expect(d.timeSigs[0].y).toBeLessThan(d.timeSigs[1].y);
    expect(systems.flatMap((s) => s.timeSigs ?? [])).toHaveLength(1); // only where it starts, not on every line (2b)
  });
  it('control: Avot and Ashrei carry no metre: no time signature, the phrase barlines alone (b10 4)', () => {
    for (const f of [AVOT, ASHREI]) {
      const s = ok(load(f));
      expect(s.decor!.timeSigs).toBeUndefined();
      const k = phraseBarKeys(s.items, s.ends);
      expect(s.decor!.bars.size).toBe(k.starts.size);
    }
  });
  // b33 4 corrects b14 2's "text only": Kaddish has no NOTES, but its staff is drawn, empty, with the lyrics
  // (tests/unit/prayer-staff-b33.test.ts). No metre, no measure bars.
  it('Kaddish Yatom has no notes: every item silent, no time signature, no measure barline', () => {
    const k = ok(load(KADDISH));
    expect(k.items.every((i) => i.kind === 'note' && i.silent)).toBe(true);
    expect(k.decor!.timeSigs).toBeUndefined();
    expect([...k.decor!.bars.values()].every((b) => b === 'phrase')).toBe(true);
  });
});

// b19 2 (shots/b19/2-shabbat-avot-staff-0..3.png, 2-free-label-zoom.png; README.txt items 2-3): a metre WITHIN a prayer.
// Shabbat Avot starts unmetred; "b'-a-ha-vah. 𝄾", a short phrase barline, a double bar, "4/4" mid-staff, then
// Zochreinu (its lyrics maroon) in measures; "cha-yim. 𝄾", the short phrase barline, a double bar with "[Free]" over it,
// and "Me-lech o-zeir" on is unmetred again. The data: Elem 118 ("Zoch") Time_Sig 4/4, Elem 159 ("Me-") -1/-1. 2.1's
// phrase barline (free music and metred alike) spans the staff's middle, its 2nd line to its 4th (b19 2, 3-wkavot,
// 3-ashrei, 3-einkel "ei-nu. | A- | tah": short, then the measure's full barline).
const SHAB = '1.2.3.210.1.1b_Shab_Shach_Orth_Avot_HShMlch Avot.xml';
describe('a metre within a prayer (b19 2: Shabbat Avot\'s Zochreinu)', () => {
  const s = ok(load(SHAB));
  const lyr = (i: number) => { const it = s.items[i]; return it.kind === 'note' ? it.lyric?.text ?? '_' : 'r'; };
  const at = (t: string) => s.items.findIndex((it) => it.kind === 'note' && it.lyric?.text === t);
  const zoch = at('Zoch'), me = at('Me');
  it('positive control: the data turns 4/4 at "Zoch" and free at "Me-lech"', () => {
    expect(zoch).toBeGreaterThan(0);
    expect(me).toBeGreaterThan(zoch);
    expect([...s.decor!.timeSigs!.entries()]).toEqual([[zoch, [4, 4]]]);
  });
  it('a phrase barline and a double bar before "Zoch"; before "Me-lech" the same, with "[Free]" over it', () => {
    expect(s.decor!.bars.get(zoch)).toBe('phrase-double');
    expect(s.decor!.bars.get(me)).toBe('phrase-double');
    expect([...(s.decor!.barLabels ?? new Map()).entries()]).toEqual([[me, '[Free]']]);
  });
  it('measure barlines inside the span only, as the shots (staff-0 line 4 to staff-1 line 5)', () => {
    const inside = [...s.decor!.bars.entries()].filter(([i]) => i > zoch && i < me);
    expect(inside.every(([, k]) => k === 'single')).toBe(true);
    const cuts = [zoch, ...inside.map(([i]) => i).sort((a, b) => a - b), me];
    const ms = cuts.slice(0, -1).map((c, k) => s.items.slice(c, cuts[k + 1]).map((_, j) => lyr(c + j)).join(' '));
    expect(ms).toEqual(['Zoch _ rei nu', 'l\' _ cha _ yim, r', 'me lech cha feitz', 'ba _ cha _ yim, r v\'',
      'chot vei nu b\'', 'sei _ fer ha cha yim, l\'', 'ma an cha e lo', 'him cha yim. r']);
    // outside it, the phrase barlines alone, short
    const outside = [...s.decor!.bars.entries()].filter(([i]) => i < zoch || i > me);
    expect(outside.length).toBeGreaterThan(0);
    expect(outside.every(([, k]) => k === 'phrase')).toBe(true);
  });
  it('drawn: the short stroke (2nd to 4th line), the double bar, then "4/4" mid-staff; "[Free]" over the second double bar', () => {
    const systems = layoutSystems(s.items, s.rows, 1300, measure, s.decor);
    const sz = systems.find((y) => y.items.some((p) => p.item === s.items[zoch]))!;
    const d = drawSystem(sz, { measure, width: 1300 });
    const pz = sz.items.find((p) => p.item === s.items[zoch])!;
    const strokes = d.barlines.filter((l) => l.x1 < pz.x).sort((a, b) => a.x1 - b.x1).slice(-3);
    expect(strokes.map((l) => l.y2 - l.y1)).toEqual([16, 32, 32]); // short (2 spaces), then the double's two full strokes
    expect(strokes[0].y1).toBe(d.top + 8);
    expect(strokes[1].x1 - strokes[0].x1).toBeGreaterThanOrEqual(6);
    expect(strokes[2].x1 - strokes[1].x1).toBe(4);
    expect(sz.timeSigs).toHaveLength(1);
    expect(sz.timeSigs![0].x).toBeGreaterThan(strokes[2].x1);
    expect(sz.timeSigs![0].x + 20).toBeLessThanOrEqual(pz.x);
    expect(sz.items[0].item).not.toBe(s.items[zoch]); // mid-staff, not after the clef
    const sm = systems.find((y) => y.items.some((p) => p.item === s.items[me]))!;
    const dm = drawSystem(sm, { measure, width: 1300 });
    const pm = sm.items.find((p) => p.item === s.items[me])!;
    const dbl = dm.barlines.filter((l) => l.x1 < pm.x && l.y2 - l.y1 === 32).sort((a, b) => a.x1 - b.x1).slice(-2);
    expect(dm.barLabels).toHaveLength(1);
    expect(dm.barLabels[0].text).toBe('[Free]');
    expect(Math.abs(dm.barLabels[0].x - dbl[0].x1)).toBeLessThanOrEqual(6); // over the double bar
    expect(dm.barLabels[0].y).toBeLessThan(dm.top); // above the staff
  });
  it('Zochreinu\'s lyrics maroon: the verse said only on some days (O6), Avot V3 weekday and Shabbat alike', () => {
    expect([...(s.alt ?? [])]).toEqual([2]);
    expect([...(ok(load(AVOT)).alt ?? [])]).toEqual([2]);
    for (const f of [EIN, ASHREI]) expect(ok(load(f)).alt?.size ?? 0).toBe(0);
    // b30 1: only the O digits make a verse maroon; Kaddish V10 (NO6 digit 15, the text V11 replaces, teal in the text
    // pane) is not maroon, V11 (O6 digit 15) is. altVerses asked directly (the staff: prayer-staff-b33.test.ts).
    const kad = parsePrayer(readData(`prayers/${KADDISH}`));
    expect([kad.verses[9].opts.NO6, kad.verses[10].opts.O6].map((b) => b.indexOf('1'))).toEqual([15, 15]); // positive control
    expect([...altVerses(kad)]).toEqual([10]);
    // the lyric, hyphen and extender texts carry their verse, for the colour
    const systems = layoutSystems(s.items, s.rows, 1300, measure, s.decor);
    const d = drawSystem(systems.find((y) => y.items.some((p) => p.item === s.items[zoch]))!, { measure, width: 1300 });
    const z = d.lyrics.find((t) => t.text === 'Zoch')!;
    expect(z.verse).toBe(2);
    expect(d.extenders.some((t) => t.verse === 2) && d.hyphens.some((t) => t.verse === 2)).toBe(true);
  });
});

describe('b19 3: where the time signature is, and where none is', () => {
  it('Ein Keiloheinu, 2.1\'s own (2009) text: "4/4" right after the first line\'s clef, before the first note; no bar there', () => {
    // 3-einkel-staff-0.png. The 2009 text starts at "Ein kei-lo-hei-nu" with Elem 0 Time_Sig 4/4.
    const ein = ok(prayerStaff(parsePrayer(readData2009(`prayers/${EIN}`))));
    expect([...ein.decor!.timeSigs!.keys()]).toEqual([0]);
    expect(ein.decor!.bars.has(0)).toBe(false);
    const sys = layoutSystems(ein.items, ein.rows, 1300, measure, ein.decor)[0];
    expect(sys.bars.filter((b) => b.x < sys.items[0].x)).toEqual([]);
    expect(sys.timeSigs![0].x).toBeLessThan(sys.items[0].x);
    expect(sys.timeSigs![0].x).toBeLessThanOrEqual(45);
    expect(ein.decor!.barLabels).toBeUndefined();
  });
  it('Ein Keiloheinu, the 2014 text we play: its three opening verses unmetred, then as Shabbat Avot: phrase bar, double bar, "4/4" at "Ein"', () => {
    const ein = ok(load(EIN));
    const [at] = [...ein.decor!.timeSigs!.keys()];
    const it0 = ein.items[at];
    expect(it0.kind === 'note' && it0.lyric?.text).toBe('Ein');
    expect(at).toBeGreaterThan(0);
    expect(ein.decor!.bars.get(at)).toBe('phrase-double');
    expect([...ein.decor!.bars.entries()].filter(([i]) => i < at).every(([, k]) => k === 'phrase')).toBe(true);
    expect(ein.decor!.barLabels).toBeUndefined(); // metred to the end: no "[Free]"
  });
  it('Weekday Avot and Ashrei: no time signature, no "[Free]", phrase barlines (short) alone', () => {
    for (const f of [AVOT, ASHREI]) {
      const s = ok(load(f));
      expect(s.decor!.timeSigs).toBeUndefined();
      expect(s.decor!.barLabels).toBeUndefined();
      expect(new Set(s.decor!.bars.values())).toEqual(new Set(['phrase']));
    }
  });
});
