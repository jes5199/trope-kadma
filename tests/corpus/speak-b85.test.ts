// THE b85 GATE (reference batch 85, 2026-12-11: tt-handoff/shots/b85/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b85-*). Batch 5 of the greedy verify plan (docs/verify-plan.md): four whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end, each opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs).
//   1  Tehillim > Tehillim by Chapter > "Tehillim Chapter 98" (Ps 98:1-9, one tab), Syrian           10,847 B  marks 0..277
//   2  Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad" (1Ki 8:54-66),
//      N.Schwartz                                                                                     36,153 B  marks 0..933
//      (our call before b85 was 0..932, 36,120 B: 1Ki 8:65 MI/L.:/BO71W) sang MERCHA BEFORE="MUNACH_LEGARMEH"; fixed by
//      R-BEFORE-LEGARMEH-BASE, src/core/melody/context.ts)
//   3  B'shalach 31-Jan-2026 "Shabbat" (Exo 13:17-17:16 in seven, Maftir 17:14-16), Moroccan (Idelsohn)
//                                                                                                    240,141 B  marks 0..6019
//   4  Tehillim > Tehillim by Chapter > "Tehillim Chapter 26" (Ps 26:1-12, one tab), Syrian          12,179 B  marks 0..310
// Results: docs/OBSERVED.md "reference batch 85".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { attrHolds } from '../../src/core/melody/context';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', SYRIAN = 'Sephardic - Syrian', SCHWARTZ = 'Ashkenazic - N.Schwartz';
const CM = 'Ashkenazic - Common Melody';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
/** Tehillim only: the row `label`, its lines. */
function tLines(label: string) {
  const row = pickerRows(CAPTURE_DAY - 400, CAPTURE_DAY + 400, 'diaspora', 'tehillim').find((x) => x.label === label);
  if (!row) throw new Error(`no ${label} row`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function open(l: ReturnType<typeof lines>, text: string): SedrotOption {
  const it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const line = (iso: string, label: string, text: string) => open(lines(iso, label), text);
const psalm = (text: string) => open(tLines('Tehillim by Chapter'), text);

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; rowLines: string[] }; psalm?: string };
const SHMINI_HAF = "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad";
const CASES: Case[] = [
  { k: '1-ps98', f: 'b85-1-ps98.txt', style: SYRIAN, bytes: 10847, last: 277, ends: 9,
    sha: 'a219e6dcf952b05c1a47837026f4a9d273474273d0dc61abe90a1df002148a38',
    tabs: ['R1=PSA98:1-98:9'], psalm: 'Tehillim Chapter 98' },
  { k: '2-shmini-haf', f: 'b85-2-shmini-haf.txt', style: SCHWARTZ, bytes: 36153, last: 933, ends: 13,
    sha: '2618d7ca8b17cef40bb19b8bec663facd1c74f26c31d4ae4f2c4462a8f8b2586',
    tabs: ['R1=1KI8:54-8:66'],
    pick: { iso: '2026-10-03', label: "Sh'mini Atzeret", text: SHMINI_HAF,
      rowLines: ['Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)",
        "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", SHMINI_HAF] } },
  { k: '3-bshalach', f: 'b85-3-bshalach.txt', style: IDELSOHN, bytes: 240141, last: 6019, ends: 119,
    sha: '55ec6a33a45fb10ada03ba61c7fb2dc49852e2f5ad18310de1d208514933300e',
    tabs: ['KOHEN=EXO13:17-14:8', 'LEVI=EXO14:9-14:14', 'SHLISHI=EXO14:15-14:25', 'REVII=EXO14:26-15:26', 'CHAMISHI=EXO15:27-16:10',
      'SHISHI=EXO16:11-16:36', 'SHVII=EXO17:1-17:16', 'MAFTIR=EXO17:14-17:16'],
    pick: { iso: '2026-01-31', label: "B'shalach", text: 'Shabbat',
      rowLines: ['Shabbat', 'Shabbat afternoon (Yitro)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] } },
  { k: '4-ps26', f: 'b85-4-ps26.txt', style: SYRIAN, bytes: 12179, last: 310, ends: 12,
    sha: '6b1ab9724c0836e9d44d05de1510afae407b7a5c73921c3d58bba487406014a7',
    tabs: ['R1=PSA26:1-26:12'], psalm: 'Tehillim Chapter 26' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text) : psalm(c.psalm!));
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b85: four whole readings, each in its melody (batch 5 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing exactly the lines its picker shot shows' : ''}`, () => {
      if (c.pick) expect(lines(c.pick.iso, c.pick.label).items.map((i) => i.label)).toEqual(c.pick.rowLines);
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('items 1 and 4: Tehillim by Chapter lists Chapters 97..110 and 25..38 in order (b85-1-picker.png, b85-4-picker.png)', () => {
    const ls = tLines('Tehillim by Chapter').items.map((i) => i.label);
    for (const first of [97, 25]) {
      const i = ls.indexOf(`Tehillim Chapter ${first}`);
      expect(ls.slice(i, i + 14)).toEqual(Array.from({ length: 14 }, (_, k) => `Tehillim Chapter ${first + k}`));
    }
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'mini Atzeret 3-Oct-2026")).toEqual(['Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026']);
    expect(around("B'shalach 31-Jan-2026")).toEqual(['Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026']);
  });
  it('R-BEFORE-LEGARMEH-BASE: BEFORE sees a munach legarmeh as MUNACH, so BEFORE="MUNACH_LEGARMEH" never holds', () => {
    const leg = { name: 'MERCHA', next: 'MUNACH_LEGARMEH' };
    expect([attrHolds('BEFORE', 'MUNACH_LEGARMEH', leg), attrHolds('BEFORE', 'MUNACH', leg)]).toEqual([false, true]);
    // L1 kept, now for every trope; a plain munach and other names unchanged
    expect(attrHolds('BEFORE', 'MUNACH', { name: 'PASHTA', next: 'MUNACH_LEGARMEH' })).toBe(true);
    expect(attrHolds('BEFORE', 'MUNACH', { name: 'MERCHA', next: 'MUNACH' })).toBe(true);
    expect(attrHolds('BEFORE', 'TIPCHA', leg)).toBe(false);
  });
  it('R-BEFORE-LEGARMEH-BASE control: N.Schwartz (Haftarah) has MERCHA BEFORE="MUNACH_LEGARMEH" `^d8 d4` and MERCHA DEFAULT `^d6 f10 d4`; the golden sings the DEFAULT at 1Ki 8:65 (marks 783-786)', () => {
    const c = caseOf('2-shmini-haf'), s = styleOf(optOf(c), SCHWARTZ), m = s.tropes.get('MERCHA')!;
    const notes = (k: string, v: string) => m.contexts.find((x) => x.attrs[k] === v)!.notes.map((n) => `${n.pitch}${n.duration}`);
    expect(notes('BEFORE', 'MUNACH_LEGARMEH')).toEqual(['d8', 'd4']);
    expect(notes('DEFAULT', 'TRUE')).toEqual(['d6', 'f10', 'd4']);
    const g = splitMarks(golden(c.f)).marks;
    expect(g.slice(783, 787).map((x) => x.replace(/^\[:index mark \d+\]/, ''))).toEqual(
      ['[M <0,165>IY<489,165> ]', '[L <0,165>AX<163,165> ]', "[V <0,196>'O <326,196>-] ", "['O <652,165>JH<10,> ]"]);
  });
  it('R-BEFORE-LEGARMEH-BASE red: with the BEFORE="MUNACH_LEGARMEH" context made to hold (renamed BEFORE="MUNACH"), item 2 is our old call: 0..932, first differing mark 783', () => {
    const c = caseOf('2-shmini-haf'), o = optOf(c), s = styleOf(o, SCHWARTZ), m = s.tropes.get('MERCHA')!;
    const forced = { ...m, contexts: m.contexts.map((x) => (x.attrs.BEFORE === 'MUNACH_LEGARMEH' ? { ...x, attrs: { ...x.attrs, BEFORE: 'MUNACH' } } : x)) };
    const old = run(c, o, { ...s, tropes: new Map([...s.tropes, ['MERCHA', forced]]) });
    expect(splitMarks(old).marks.length).toBe(933);
    expect(Buffer.byteLength(old, 'latin1')).toBe(36120);
    expect(report(old, golden(c.f))).toMatch(/^first differing mark: 783 /);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.psalm ? null : CM;
      if (!other) continue;
      const s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const c2 = caseOf('2-shmini-haf');
    expect(run(c2, line('2026-10-03', "Sh'mini Atzeret", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim"), styleOf(optOf(c2), SCHWARTZ)) === golden(c2.f)).toBe(false);
    const c3 = caseOf('3-bshalach');
    expect(run(c3, line('2026-01-31', "B'shalach", 'Weekday'), styleOf(optOf(c3), IDELSOHN)) === golden(c3.f)).toBe(false);
    for (const [k, other] of [['1-ps98', 'Tehillim Chapter 97'], ['4-ps26', 'Tehillim Chapter 25']] as const) {
      const c = caseOf(k), o = psalm(other);
      expect(run(c, o, styleOf(o, SYRIAN)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
}, 600000);
