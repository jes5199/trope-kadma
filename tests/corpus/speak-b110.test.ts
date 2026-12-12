// THE b110 GATE (reference batch 110, 2026-12-12: tt-handoff/shots/b110/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b110-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov-2025..1-Jan-2028), a fresh launch per
// capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each
// reading is opened from the picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Tisha B'Av 23-Jul-2026 "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody" (Jer 8:13-9:23), Weisberg, and
//      the "Eichah Melody:" row on its default Spiro (b110-1-style.png)                              80,797 B  marks 0..2119
//   2  Vayishlach 6-Dec-2025 "Shabbat" (Gen 32:4-36:43 in seven, Maftir 36:40-43), Moroccan (Idelsohn) 273,999 B  marks 0..6870
// Both picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 110".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', WEISBERG = 'Ashkenazic - Weisberg';
const SPIRO = 'Ashkenazic - Spiro';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const l = lines(iso, label, cycle), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

const TB = "Haftarah: Haftarat Tisha B'Av-Shacharit-";
type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; /** the lines the shot shows */ rowLines: string[];
  neighbour: string; other: string; /** the local day of the pick, the range it shows, the rows around it */ day: string; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-tishabav-haf-eichah', f: 'b110-1-tishabav-haf-eichah.txt', style: WEISBERG, bytes: 80797, last: 2119, ends: 34,
    sha: 'f3853356f12c3c2bcb6b7df9c24540f2b5bfd08f8aee923bc4dfd6dbcb41f933', tabs: ['R1=JER8:13-9:23'],
    iso: '2026-07-23', label: "Tisha B'Av", text: `${TB}Eichah Melody`, cycle: 0,
    rowLines: ["Tisha B'Av - Shacharit", "Tisha B'Av - Minchah", `${TB}Standard Melody`, `${TB}Eichah Melody`,
      "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim", "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim", 'Eichah/Lamentations'],
    neighbour: `${TB}Standard Melody`, other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026"] },
  { k: '2-vayishlach-shabbat', f: 'b110-2-vayishlach-shabbat.txt', style: IDELSOHN, bytes: 273999, last: 6870, ends: 157,
    sha: '6a25fe755a443c83767ef1e47206f9ca1fa883d4c0432d4ddb69b8f913c10500',
    tabs: ['KOHEN=GEN32:4-32:13', 'LEVI=GEN32:14-32:30', 'SHLISHI=GEN32:31-33:5', 'REVII=GEN33:6-33:20', 'CHAMISHI=GEN33:21-35:11',
      'SHISHI=GEN35:12-36:19', 'SHVII=GEN36:20-36:43', 'MAFTIR=GEN36:40-36:43'], iso: '2025-12-06', label: 'Vayishlach', text: 'Shabbat', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeishev)', 'Weekday', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The option's TYPEAUX melody on its default (the "Eichah Melody:" row of b110-1-style.png: Spiro), or none. */
const auxOf = (o: SedrotOption): Style | null => { const t = auxType(o); return t ? chosenStyle(styles, t, SPIRO)! : null; };
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), aux: Style | null = auxOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** The string cut into verses: each verse is its marks up to and including the one carrying its end ('.]'); the
 *  toolbar Play's closing mark after the last verse end goes with the last verse. */
const verses = (s: string) => {
  const out: string[] = []; let cur = '';
  for (const m of splitMarks(s).marks) { cur += m; if (m.includes('.]')) { out.push(cur); cur = ''; } }
  if (cur) out[out.length - 1] += cur;
  return out;
};

describe('b110: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label, c.cycle).items.map((i) => i.label)).toEqual(c.rowLines);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the two goldens are two different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its own capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), 0);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
  });
  // The brief expected b101 3's D'varim pattern (first and last verse standard). The Tisha B'Av line is not that: H19's
  // "all but the last two verses" (auxMelody.ts STANDARD_ENDS 'JER8:13-9:23': first 0, last 2), now on a whole capture.
  it('item 1: the "Eichah Melody" line sings Jer 8:13-9:21 in its TYPEAUX melody (Spiro), 9:22-23 in Weisberg', () => {
    const c = caseOf('1-tishabav-haf-eichah'), o = optOf(c), g = golden(c.f);
    expect(auxType(o)).toBe('Eichah');
    expect(auxOf(o)!.name.trim()).toBe(SPIRO);
    // a verse compared without its mark numbers (the two melodies split words into different mark counts)
    const nm = (x: string) => x.replace(/\[:index mark \d+\]/g, '');
    const gv = verses(g), plain = verses(run(c, o, styleOf(o, WEISBERG), null));
    expect([gv.length, plain.length]).toEqual([c.ends, c.ends]);
    // per verse: is it the all-Weisberg call's verse? Only the last two (9:22, 9:23); 8:13 is not (not D'varim's pattern)
    expect(gv.map((v, i) => nm(v) === nm(plain[i]))).toEqual(gv.map((_, i) => i >= gv.length - 2));
    // positive control: the comparison can say yes: the all-Weisberg call against itself, every verse
    expect(plain.every((v, i) => nm(v) === nm(plain[i]))).toBe(true);
    // red: without the second melody (all Weisberg, as the "Standard Melody" line sings it) it is not the golden
    expect(run(c, o, styleOf(o, WEISBERG), null) === g).toBe(false);
    // red: the second melody in another Eichah style (Rosen/JTS) changes 8:13-9:21 and leaves 9:22-23 alone
    const alt = chosenStyle(styles, 'Eichah', 'Ashkenazic - Rosen/JTS')!;
    expect(alt.name.trim()).toBe('Ashkenazic - Rosen/JTS');
    const av = verses(run(c, o, styleOf(o, WEISBERG), alt));
    expect(av.map((v, i) => nm(v) === nm(gv[i]))).toEqual(gv.map((_, i) => i >= gv.length - 2));
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.other, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-tishabav-haf-eichah'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
