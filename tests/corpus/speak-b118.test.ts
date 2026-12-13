// THE b118 GATE (reference batch 118, 2026-12-12: tt-handoff/shots/b118/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b118-*). The greedy verify plan (docs/verify-plan.md): a whole triennial reading in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov-2025..1-Jan-2028), a fresh launch per
// capture, the row selected first and then the cycle dropdown on "Triennial reading - year 2" (*-picker.png), defaults
// (Accent blank), every tab ticked (*-top.png), toolbar Play from Rishon w1 to the end, one speak call. Details = our tabs.
//   1  R'eh 8-Aug-2026 "Shabbat Triennial year 2" (Deu 12:29-14:29 in seven, Maftir 14:22-29),
//      Sephardic - Syrian - Halab (Aleppo)                                                     129,750 B  marks 0..3290
//   2  Vayeira 31-Oct-2026 "Shabbat Triennial year 2" (Gen 19:1-20:18 in seven, Maftir 20:15-18), Ashkenazic - Rosowsky
//      (plain, not High Silluq)                                                               134,994 B  marks 0..3458
//      byte for byte after R-GROUP-NEXT-SAME (units.ts; Gen 20:6 G.A74M, marks 2487-2489) and R-SHEWA-PATACH-HE-HOLAM
//      (syllabify.ts, E41, settled by reference b118a; Gen 20:17 W:/)AM:HOTF73Y/W, marks 3211-3213 and 3405-3407).
// The pick was made on 2026-12-12 (the picker shot's range); the test pins that capture day, not the clock.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { OUTER_NEXT_SAME } from '../../src/core/melody/units';
import { SHEWA_PATACH_HE_HOLAM } from '../../src/core/syllables/syllabify';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const HALAB = 'Sephardic - Syrian - Halab (Aleppo)', CM = 'Ashkenazic - Common Melody';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}

const C = {
  k: '1-reeh-tri2', f: 'b118-1-reeh-tri2.txt', style: HALAB, bytes: 129750, last: 3290, ends: 59,
  sha: '2b2d14c08a8ac360c786e4c57f43cc09e4b65a6e05f8958f7d5cb32d2dbd5888',
  tabs: ['KOHEN=DEU12:29-13:1', 'LEVI=DEU13:2-13:6', 'SHLISHI=DEU13:7-13:12', 'REVII=DEU13:13-13:19', 'CHAMISHI=DEU14:1-14:8',
    'SHISHI=DEU14:9-14:21', 'SHVII=DEU14:22-14:29', 'MAFTIR=DEU14:22-14:29'],
  iso: '2026-08-08', label: "R'eh", text: 'Shabbat Triennial year 2', cycle: 2 as Cycle, group: "Torah readings (R'eh)",
  /** the first group's lines and the Haftarah group, as b118-1-picker.png shows them */
  shown: ['Shabbat Triennial year 2', 'Shabbat afternoon (Shoftim)', 'Weekday'], haftarah: ["Haftarah readings (R'eh)", ['Haftarah']] as const,
  neighbour: 'Weekday', other: CM,
  day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028',
  around: ['Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026'],
};
const optOf = () => line(C.iso, C.label, C.text, C.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (o: SedrotOption = optOf(), style: Style = styleOf(o, C.style)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b118: a whole triennial reading in its melody (the greedy verify plan)', () => {
  it(`positive control: ${C.f} is the door's file (${C.bytes} B, marks 0–${C.last}, ${C.ends} verse ends)`, () => {
    const g = golden(C.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C.sha, C.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C.last, C.last + 1]);
    expect(verseEnds(g)).toBe(C.ends);
  });
  it(`positive control: ${C.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
    const gs = rowOf(C.iso, C.label, C.cycle).groups;
    expect(gs[0].title).toBe(C.group);
    expect(gs[0].items.map((i) => i.label)).toEqual(C.shown);
    expect([gs[1].title, gs[1].items.map((i) => i.label)]).toEqual([C.haftarah[0], [...C.haftarah[1]]]);
    const o = optOf();
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(C.tabs);
    expect(styleOf(o, C.style).name.trim()).toBe(C.style);
    expect(typeLabel(styleType(o.type))).toBe('Torah');
    expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim())).toContain(C.style);
    expect(auxType(o)).toBeNull();
  });
  it(`BYTE GATE: ${C.k}`, () => {
    const o = run(), g = golden(C.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('the range and rows the pick was made in, from its capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(absFromIso(C.day), 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe(C.range);
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(C.around[1]);
    expect(i).toBeGreaterThan(0);
    expect(rs.slice(i - 1, i + 2)).toEqual(C.around);
  });
  it('the cycle dropdown: the year-2 line exists only with "Triennial reading - year 2"; Annual and years 1 and 3 do not offer it', () => {
    for (const cy of [0, 1, 3] as const) expect(rowOf(C.iso, C.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain(C.text);
    expect(rowOf(C.iso, C.label, C.cycle).groups[0].items.map((i) => i.label)).toContain(C.text);
  });
  it('red: the golden against a neighbour melody, a neighbour line, the other triennial years, a one-byte change', () => {
    const o = optOf(), g = golden(C.f), s = styleOf(o, C.other);
    expect(s.name.trim()).toBe(C.other);
    expect(run(o, s) === g, `vs ${C.other}`).toBe(false);
    const n = line(C.iso, C.label, C.neighbour, C.cycle);
    expect(run(n, styleOf(n, C.style)) === g, `vs ${C.neighbour}`).toBe(false);
    for (const [cy, t] of [[1, 'Shabbat Triennial year 1'], [3, 'Shabbat Triennial year 3']] as const) {
      const y = line(C.iso, C.label, t, cy);
      expect(run(y, styleOf(y, C.style)) === g, t).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const call = run(), flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g)).toBe('byte-identical');
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
}, 600000);

// item 2: Vayeira triennial year 2 in Rosowsky, byte for byte after R-GROUP-NEXT-SAME (Gen 20:6) and
// R-SHEWA-PATACH-HE-HOLAM (Gen 20:17, settled by reference b118a).
describe('b118 2: Vayeira triennial year 2 in Rosowsky (R-GROUP-NEXT-SAME, R-SHEWA-PATACH-HE-HOLAM)', () => {
  const F2 = 'b118-2-vayeira-tri2.txt', ROSOWSKY = 'Ashkenazic - Rosowsky';
  const opt2 = () => line('2026-10-31', 'Vayeira', 'Shabbat Triennial year 2', 2);
  const call2 = () => { const o = opt2(); return run(o, styleOf(o, ROSOWSKY)); };
  const offA = <T>(f: () => T): T => { OUTER_NEXT_SAME.on = false; try { return f(); } finally { OUTER_NEXT_SAME.on = true; } };
  const offB = <T>(f: () => T): T => { SHEWA_PATACH_HE_HOLAM.on = false; try { return f(); } finally { SHEWA_PATACH_HE_HOLAM.on = true; } };
  const bodies = (s: string) => splitMarks(s).marks.map((m) => m.replace(/^\[:index mark \d+\]/, ''));
  it('positive control: the door\'s file (134,994 B, marks 0-3458, 60 verse ends) and the tabs its Details show', () => {
    const g = golden(F2), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual(['621d210a8ce6ffb0b4ddd098727648641a72e4d9190cc4cbfb1b23473fa24444', 134994]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 3458, 3459]);
    expect(verseEnds(g)).toBe(60);
    expect(tabParts(opt2()).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=GEN19:1-19:11', 'LEVI=GEN19:12-19:20', 'SHLISHI=GEN19:21-19:29',
      'REVII=GEN19:30-19:38', 'CHAMISHI=GEN20:1-20:8', 'SHISHI=GEN20:9-20:14', 'SHVII=GEN20:15-20:18', 'MAFTIR=GEN20:15-20:18']);
    expect(styleOf(opt2(), ROSOWSKY).name.trim()).toBe(ROSOWSKY);
  });
  it('BYTE GATE: 2-vayeira-tri2', () => {
    const o = call2(), g = golden(F2);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('Gen 20:6 G.A74M (C a C, marks 2487-2489) and Gen 20:17 W:/)AM:HOTF73Y/W (`JH AH | M AX | H O`, marks 3211-3213, 3405-3407) as golden', () => {
    const g = golden(F2), o = call2();
    expect(splitMarks(g).marks.slice(2487, 2490)).toEqual(["[:index mark 2487][GG<0,277>'AH<326,277>-] ", "[:index mark 2488]['AH<326,233>-] ",
      "[:index mark 2489]['AH<326,277>M <0,277> ]"]);
    expect(bodies(g).slice(3211, 3214)).toEqual(['[JH<10,>AH<245,233> ]', '[M <0,233>AX<82,233> ]', '[H <0,233>O <245,233> ]']);
    expect(bodies(g).slice(3405, 3408)).toEqual(bodies(g).slice(3211, 3214));
    for (const r of [[2487, 2490], [3211, 3214], [3405, 3408]]) expect(bodies(o).slice(r[0], r[1])).toEqual(bodies(g).slice(r[0], r[1]));
  });
  it('red: R-GROUP-NEXT-SAME off sings Gen 20:6 G.A74M as MUNACH DEFAULT (a g) and breaks at mark 2487', () => {
    const o = offA(call2), g = golden(F2);
    expect(firstDiff(o, g)?.mark).toBe(2487);
    expect(splitMarks(o).marks.slice(2487, 2489)).toEqual(["[:index mark 2487][GG<0,233>'AH<326,233>-] ", "[:index mark 2488]['AH<326,207>M <0,207> ]"]);
    expect(OUTER_NEXT_SAME).toEqual({ on: true });
  });
  it('red: R-SHEWA-PATACH-HE-HOLAM off closes `JH AH M | H O` and breaks at mark 3211, one mark short twice, and nowhere else', () => {
    const o = offB(call2), g = golden(F2), ob = bodies(o), gb = bodies(g);
    expect(firstDiff(o, g)?.mark).toBe(3211);
    expect(gb.length - ob.length).toBe(2);
    expect(ob.slice(0, 3211)).toEqual(gb.slice(0, 3211));
    expect(ob.slice(3211, 3213)).toEqual(['[JH<10,>AH<326,233>M <0,233> ]', '[H <0,233>O <326,233> ]']);
    expect(ob.slice(3213, 3404)).toEqual(gb.slice(3214, 3405));
    expect(ob.slice(3404, 3406)).toEqual(ob.slice(3211, 3213));
    expect(ob.slice(3406)).toEqual(gb.slice(3408));
    expect(SHEWA_PATACH_HE_HOLAM).toEqual({ on: true, male: false });
  });
  it('red: the golden against High Silluq, a neighbour line and the other triennial years is not byte-identical', () => {
    const g = golden(F2), o = opt2(), hs = styleOf(o, 'Ashkenazic - Rosowsky (High Silluq)');
    expect(hs.name.trim()).toBe('Ashkenazic - Rosowsky (High Silluq)');
    expect(run(o, hs) === g).toBe(false);
    const n = line('2026-10-31', 'Vayeira', 'Weekday', 2);
    expect(run(n, styleOf(n, ROSOWSKY)) === g).toBe(false);
    for (const [cy, t] of [[1, 'Shabbat Triennial year 1'], [3, 'Shabbat Triennial year 3']] as const) {
      const y = line('2026-10-31', 'Vayeira', t, cy);
      expect(run(y, styleOf(y, ROSOWSKY)) === g, t).toBe(false);
    }
  });
}, 600000);
