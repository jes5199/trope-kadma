// THE b111 1 GATE (reference batch 111 item 1, 2026-12-12: tt-handoff/shots/b111/README.txt and tabprobe/README.txt,
// SHA256SUMS verified; copy in tests/fixtures/golden/b111-1-yk-reform-holiday.txt). TT6 6.0.422 under Wine, Diaspora,
// the +1 year range (12-Dec-2026..20-Jan-2029), a fresh launch, defaults (Accent blank), every tab ticked, "Ashkenazic -
// Binder Hi Holiday (Mod)" in What you hear, toolbar Play.
//   1  Yom Kippur 30-Sep-2028 "Shabbat Shacharit Reform-Holiday Melody"                         27,702 B  marks 0..739
// sedrot.xml writes this line's R'vi'i..Shv'i'i with no book ("30:5-30:7" ...). The original shows them as "30:. 5-30:7"
// and cannot reach them: a click on one returns to Rishon (tabprobe), and Play makes ONE call of tabs 1-3 only
// (DEU29:9-30:4, 10 verses, the same string in three fresh runs). Ours infers the book from the line's previous range
// (core/catalog/sedrot.ts, prevBook; core/catalog/range.ts parseRange inheritBook) and plays all seven. jes ruled
// (2026-12-12) to keep that: a deliberate improvement on the original, a known non-sung difference (docs/OBSERVED.md
// "reference batch 111 item 1"). So the byte gate is our call of tabs 1-3 alone (R'vi'i..Shv'i'i unticked).
// Also here: R-PPP-ROW (tt-qmqe), the custom dialog's Isaiah 66 verse list 01..24 (reference, shots/b111c/isaiah66).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings, PPP_ROW } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { verseList, toVerseList, rangeProblem } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'latin1');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const READINGS = readData('readings.jsonl');
const db = parseReadings(READINGS);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER_HH = 'Ashkenazic - Binder Hi Holiday (Mod)', BINDER_HIGH = 'Ashkenazic - Binder High Holiday', CM = 'Ashkenazic - Common Melody';
const F = 'b111-1-yk-reform-holiday.txt', SHA = 'cf735cfb7b7aa0904c34f0026a6ea6cbb9e5cb966f9487a545c5ed88cc189ca7';
const LINE = 'Shabbat Shacharit Reform-Holiday Melody';
const TABS = ['KOHEN=DEU29:9-29:11', 'LEVI=DEU29:12-29:14', 'SHLISHI=DEU30:1-30:4', 'REVII=30:5-30:7', 'CHAMISHI=30:8-30:10',
  'SHISHI=30:11-30:16', 'SHVII=30:17-30:20'];
/** Tabs 1-3 only: what the original's Play reaches. */
const FIRST_THREE = { REVII: false, CHAMISHI: false, SHISHI: false, SHVII: false };

/** The capture day's +1 year range (pinned, not the clock): its Yom Kippur 30-Sep-2028 row's lines. */
function ykLines() {
  const r1 = pickerRange(absFromIso('2026-12-12'), 1);
  const c = absFromIso('2028-09-30');
  const row = pickerRows(r1.from, r1.to, 'diaspora', 'all').find((x) => x.abs === c && /Yom Kippur/.test(x.label));
  if (!row) throw new Error('no Yom Kippur row on 2028-09-30');
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { r1, row, reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(text: string): SedrotOption {
  const l = ykLines(), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play from Rishon w1 with `ticked`. */
const run = (o: SedrotOption, ticked: Record<string, boolean>, style: Style = styleOf(o, BINDER_HH)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, ticked, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b111 1: Yom Kippur 2028 "Shabbat Shacharit Reform-Holiday Melody" in Binder Hi Holiday, tabs 1-3', () => {
  it(`positive control: ${F} is the door's file (27,702 B, marks 0–739, 10 verse ends, ending at the [JH] tail)`, () => {
    const g = golden(F), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([SHA, 27702]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 739, 740]);
    expect((g.match(/\.\]/g) ?? []).length).toBe(10);
    expect(g.endsWith('[:index mark 739][JH<978,>-]  [JH]')).toBe(true);
  });
  it('positive control: the line opens the seven tabs sedrot.xml writes (R\'vi\'i..Shv\'i\'i book-less), in Binder Hi Holiday', () => {
    const o = line(LINE);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(TABS);
    expect(tabParts(o).every((t) => t.range.book === 'deu')).toBe(true); // the book inferred from SHLISHI's DEU
    expect(styleOf(o, BINDER_HH).name.trim()).toBe(BINDER_HH.trim());
  });
  it('BYTE GATE: b111-1, tabs 1-3 (DEU29:9-30:4) played from Rishon', () => {
    const o = run(line(LINE), FIRST_THREE), g = golden(F);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('known diff: original stops after tab 3; we play all 7 (deliberate, jes ruled)', () => {
    // The original's Play, every tab ticked, is the golden: one call, tabs 1-3. Ours, every tab ticked, is the golden's
    // tabs 1-3 and then R'vi'i..Shv'i'i (Deu 30:5-30:20, 16 more verses) in the same call. Not sung differently: up to
    // where the original stops, the verses are the same; ours goes on.
    const all = run(line(LINE), {}), g = golden(F);
    expect(all === g).toBe(false);
    expect((all.match(/\.\]/g) ?? []).length).toBe(26); // 10 + 16 verse ends
    const m = splitMarks(all).marks, gm = splitMarks(g).marks;
    expect(m.length).toBeGreaterThan(gm.length);
    // the first 739 marks (to Deu 30:4's last word, before the reading's closing tail) are the golden's, mark for mark
    expect(m.slice(0, 739)).toEqual(gm.slice(0, 739));
  });
  it('our tab labels carry the inferred book: "Deu. 30:5-30:7" (the original prints "30:. 5-30:7")', () => {
    expect(tabParts(line(LINE)).map((t) => tabLabel(t.range))).toEqual(['Deu. 29:9-29:11', 'Deu. 29:12-29:14', 'Deu. 30:1-30:4',
      'Deu. 30:5-30:7', 'Deu. 30:8-30:10', 'Deu. 30:11-30:16', 'Deu. 30:17-30:20']);
  });
  it('the +1 year range from the capture day (pinned, not the clock), and the row\'s lines include this one', () => {
    const l = ykLines();
    expect(`${rangeLabel(l.r1.from)}..${rangeLabel(l.r1.to)}`).toBe('12-Dec.-2026..20-Jan.-2029');
    expect(l.items.map((i) => i.label)).toContain(LINE);
  });
  it('red: the golden against the whole line, a neighbour melody, a neighbour line, and a one-byte change', () => {
    const o = line(LINE), g = golden(F);
    // a neighbour HiHoliday melody (a name of another type would fall back to the type's default, Binder Hi Holiday)
    const hh = styleOf(o, BINDER_HIGH);
    expect(hh.name.trim()).toBe(BINDER_HIGH);
    expect(run(o, FIRST_THREE, hh) === g).toBe(false);
    expect(run(o, { SHLISHI: false, REVII: false, CHAMISHI: false, SHISHI: false, SHVII: false }) === g).toBe(false);
    // the row's "Reform-Standard Melody" line: the same seven ranges, TYPE Torah, so Common Melody
    const n = line('Shabbat Shacharit Reform-Standard Melody'), cm = styleOf(n, CM);
    expect([tabParts(n).map((t) => `${t.key}=${t.raw}`), cm.name.trim()]).toEqual([TABS, CM]);
    expect(run(n, FIRST_THREE, cm) === g).toBe(false);
    const call = run(o, FIRST_THREE), flipped = call.slice(0, 1000) + (call[1000] === 'A' ? 'B' : 'A') + call.slice(1001);
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
});

describe('R-PPP-ROW (tt-qmqe): a row whose text is only the data\'s "PPP" marker is no verse', () => {
  it('the custom dialog lists Isaiah 66 as 01..24 and its End is 24, as the original (shots/b111c/isaiah66)', () => {
    const v = verseList(db, 'ISA', 66);
    expect([v.length, v[0], v[v.length - 1], v.every((x, i) => x === i + 1)]).toEqual([24, 1, 24, true]);
    expect(toVerseList(db, 'ISA', 66, 20, 66)).toEqual([20, 21, 22, 23, 24]);
    expect(db.lastVerse('isa', 66)).toBe(24);
    expect(rangeProblem(db, 'haftarah', 'ISA66:1-66:25')).not.toBeNull();
    expect(rangeProblem(db, 'haftarah', 'ISA66:1-66:24')).toBeNull();
  });
  it('reach: Isa 66:25 is the only row the rule removes; no line of sedrot.xml reads it', () => {
    const rows = READINGS.split('\n').filter(Boolean).map((l) => JSON.parse(l) as { book: string; chapter: number; verse: number; text: string });
    expect(rows.length).toBeGreaterThan(12000); // positive control: the corpus is there
    expect(rows.filter((r) => /^P+$/.test(r.text.trim())).map((r) => `${r.book} ${r.chapter}:${r.verse}`)).toEqual(['isa 66:25']);
    const sx = readData('encodings/sedrot.xml');
    expect(sx).toContain('ISA66:1-66:24'); // positive control: Isaiah 66 is read (the Shabbat Rosh Chodesh haftarah)
    expect(sx).not.toMatch(/ISA66:\d+-66:25|ISA66:25/);
  });
  it('red: R-PPP-ROW off lists Isaiah 66 to 25 again', () => {
    PPP_ROW.on = false;
    try {
      const off = parseReadings(READINGS);
      expect(verseList(off, 'ISA', 66).length).toBe(25);
      expect(off.lastVerse('isa', 66)).toBe(25);
    } finally { PPP_ROW.on = true; }
    expect(verseList(parseReadings(READINGS), 'ISA', 66).length).toBe(24);
  });
});
