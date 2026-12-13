// THE b117 GATE (reference batch 117, 2026-12-12: tt-handoff/shots/b117/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b117-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from Rishon w1 to the end. Each reading is opened from the picker row and line its
// *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Simchat Torah 4-Oct-2026 "Some Sephardim" (Deu 33:1-34:12 in six, Chatan Bereisheet Bara Gen 1:1-2:3, Maftir
//      Num 29:35-30:1), the default range, Annual, Ashkenazic - N.Schwartz                       160,330 B  marks 0..4091
//   2  Ki Tissa 27-Feb-2027 "Shabbat Triennial year 3" (Exo 33:12-34:35, Maftir 34:33-35), the default range, the cycle
//      dropdown on "Triennial reading - year 3" (row selected first), Ashkenazic - Common Melody    115,451 B  marks 0..2984
// Both picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 117".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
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
const CM = 'Ashkenazic - Common Melody', SCHWARTZ = 'Ashkenazic - N.Schwartz';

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

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; /** the first group's heading and the lines in view */ group: string;
  shown: string[]; neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it */
  day: string; offset: number; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-simchat-some-seph-schwartz', f: 'b117-1-simchat-some-seph-schwartz.txt', style: SCHWARTZ, bytes: 160330, last: 4091, ends: 81,
    sha: 'b71bd1195455badf27262365888877fdecfbed31d102a559a3f5320410f825f3',
    tabs: ['KOHEN=DEU33:1-33:7', 'LEVI=DEU33:8-33:12', 'SHLISHI=DEU33:13-33:17', 'REVII=DEU33:18-33:23', 'CHAMISHI=DEU33:24-33:26',
      'CHATANHATORAH=DEU33:27-34:12', 'CHATANBEREISHEETBARA=GEN1:1-2:3', 'MAFTIR=NUM29:35-30:1'],
    iso: '2026-10-04', label: 'Simchat Torah', text: 'Some Sephardim', cycle: 0, group: 'Torah readings (Simchat Torah)',
    shown: ['Ashkenazim and some Sephardim', 'Some Sephardim'],
    neighbour: 'Ashkenazim and some Sephardim', other: CM,
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026"] },
  { k: '2-kitissa-tri3', f: 'b117-2-kitissa-tri3.txt', style: CM, bytes: 115451, last: 2984, ends: 50,
    sha: '12461560f59a971055380b8bcd09cd56d00dd36cb7a4d3037ec6f0823f5cc487',
    tabs: ['KOHEN=EXO33:12-33:16', 'LEVI=EXO33:17-33:23', 'SHLISHI=EXO34:1-34:9', 'REVII=EXO34:10-34:17', 'CHAMISHI=EXO34:18-34:21',
      'SHISHI=EXO34:22-34:26', 'SHVII=EXO34:27-34:35', 'MAFTIR=EXO34:33-34:35'],
    iso: '2027-02-27', label: 'Ki Tissa', text: 'Shabbat Triennial year 3', cycle: 3, group: 'Torah readings (Ki Tissa)',
    shown: ['Shabbat Triennial year 3', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    neighbour: 'Weekday', other: 'Ashkenazic - Binder',
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b117: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row whose first group lists the lines its picker shot shows`, () => {
      const g0 = rowOf(c.iso, c.label, c.cycle).groups[0];
      expect(g0.title).toBe(c.group);
      expect(g0.items.map((i) => i.label)).toEqual(c.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim()), c.k).toContain(c.style);
      expect(auxType(o), c.k).toBeNull();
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
  it('the range and rows each pick was made in, from its capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b117-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
  });
  it('the cycle dropdown: item 2\'s line exists only with "Triennial reading - year 3"; Annual and the other years do not offer it', () => {
    const c = caseOf('2-kitissa-tri3');
    for (const cy of [0, 1, 2] as const) expect(rowOf(c.iso, c.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain(c.text);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // item 2 against triennial year 1 / year 2 (the same row, the other cycles)
    const c2 = caseOf('2-kitissa-tri3');
    for (const [cy, t] of [[1, 'Shabbat Triennial year 1'], [2, 'Shabbat Triennial year 2']] as const) {
      const n = line(c2.iso, c2.label, t, cy);
      expect(run(c2, n, styleOf(n, CM)) === golden(c2.f), t).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-simchat-some-seph-schwartz'), call = run(c1), g1 = golden(c1.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
