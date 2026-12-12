// THE b101 GATE (reference batch 101, 2026-12-11: tt-handoff/shots/b101/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b101-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker range, cycle, row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Tol'dot 22-Nov-2025 "Haftarah" (Mal 1:1-2:7), Common Melody                               52,183 B  marks 0..1346
//   2  Ki Tavo 29-Aug-2026, cycle "Triennial reading - year 1" (row first, then cycle),
//      "Shabbat Triennial year 1" (Deu 26:1-27:10, 8 tabs), Avery/Binder                         86,744 B  marks 0..2232
//   3  D'varim 18-Jul-2026 "Haftarah - Eichah Melody" (Isa 1:1-27), Common Melody, and the
//      "Eichah Melody:" row on its default Spiro (b101-3-style.png)                               55,586 B  marks 0..1464
//   4  Ki Tavo 29-Aug-2026, cycle "Triennial reading - year 2", "Shabbat Triennial year 2"
//      (Deu 26:12-28:6, 8 tabs), Binder Mod 2                                                     91,861 B  marks 0..2358
// Item 2 differed from our call at the first run (ours 0..2234, 86,812 B): R-EOA-KQ-BACK (core/speak/sections.ts).
// Results: docs/OBSERVED.md "reference batch 101".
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
import { EOA_KQ_BACK, eoaKqBack, readingFlags } from '../../src/core/speak/sections';
import { DEFAULT_PREFS, resolveSelection, tabRows } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', AVERY = 'Ashkenazic - Avery/Binder', MOD2 = 'Ashkenazic - Binder Mod 2';
const SPIRO = 'Ashkenazic - Spiro';
const CAPTURE_DAY = absFromIso('2026-12-11');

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

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; rowLines: string[]; neighbour: string };
const TRI1 = ['KOHEN=DEU26:1-26:3', 'LEVI=DEU26:4-26:8', 'SHLISHI=DEU26:9-26:11', 'REVII=DEU26:12-26:15', 'CHAMISHI=DEU26:16-26:19',
  'SHISHI=DEU27:1-27:4', 'SHVII=DEU27:5-27:10', 'MAFTIR=DEU27:7-27:10'];
const TRI2 = ['KOHEN=DEU26:12-26:15', 'LEVI=DEU26:16-26:19', 'SHLISHI=DEU27:1-27:3', 'REVII=DEU27:4-27:8', 'CHAMISHI=DEU27:6-27:10',
  'SHISHI=DEU27:11-28:3', 'SHVII=DEU28:4-28:6', 'MAFTIR=DEU28:4-28:6'];
const KI_TAVO_REST = ["Shabbat afternoon (Nitzavim)", 'Weekday', 'Haftarah'];
const CASES: Case[] = [
  { k: '1-tol-haf', f: 'b101-1-tol-haf.txt', style: CM, bytes: 52183, last: 1346, ends: 21,
    sha: '382c711659e778dfe95ae331b64848affbfda66c79e82c331e963fff7179d559', tabs: ['R1=MAL1:1-2:7'], iso: '2025-11-22', label: "Tol'dot", text: 'Haftarah', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeitzei)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '2-kitavo-tri1-avery', f: 'b101-2-kitavo-tri1-avery.txt', style: AVERY, bytes: 86744, last: 2232, ends: 33,
    sha: '2bf0d2b0cab520b9a3a213504755e7f7b9b2eea37a626e418fb838f5ff25ec96', tabs: TRI1, iso: '2026-08-29', label: 'Ki Tavo', text: 'Shabbat Triennial year 1', cycle: 1,
    rowLines: ['Shabbat Triennial year 1', ...KI_TAVO_REST], neighbour: 'Weekday' },
  { k: '3-dvarim-haf-eichah', f: 'b101-3-dvarim-haf-eichah.txt', style: CM, bytes: 55586, last: 1464, ends: 27,
    sha: '972d63c7af2739249a7abfc9f93fe90d4481675af3e68b975d222a84447ebdda', tabs: ['R1=ISA1:1-1:27'], iso: '2026-07-18', label: "D'varim", text: 'Haftarah - Eichah Melody', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday', 'Haftarah - Eichah Melody',
      'Haftarah - Standard melody'], neighbour: 'Haftarah - Standard melody' },
  { k: '4-kitavo-tri2-binder2', f: 'b101-4-kitavo-tri2-binder2.txt', style: MOD2, bytes: 91861, last: 2358, ends: 46,
    sha: '266b6bbbd340f91bd3fd4e8b3b5f3561bcca3ee5457fb3c2e8b3647380856152', tabs: TRI2, iso: '2026-08-29', label: 'Ki Tavo', text: 'Shabbat Triennial year 2', cycle: 2,
    rowLines: ['Shabbat Triennial year 2', ...KI_TAVO_REST], neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The option's TYPEAUX melody on its default (the "Eichah Melody:" row of b101-3-style.png: Spiro), or none. */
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
/** each verse's last pitch (Hz), in call order: 155 (d) is an END_OF_ALIYAH close in Avery/Binder, 138 (c) a plain one */
const closes = (s: string) => splitMarks(s).marks.filter((m) => m.includes('.]')).map((m) => Number([...m.matchAll(/,(\d+)>/g)].pop()![1]));

describe('b101: four whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around('Ki Tavo 29-Aug-2026')).toEqual(['Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026']);
    expect(around("D'varim 18-Jul-2026")).toEqual(['Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"]);
    expect(around("Tol'dot 22-Nov-2025")[0]).toBe('Rosh Chodesh Kislev 21-Nov-2025');
  });
  it('items 2 and 4: the cycle dropdown decides the line (Annual lists "Shabbat", a triennial year only its own year)', () => {
    expect(lines('2026-08-29', 'Ki Tavo', 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines('2026-08-29', 'Ki Tavo', 1).items.map((i) => i.label)).not.toContain('Shabbat Triennial year 2');
    expect(lines('2026-08-29', 'Ki Tavo', 2).items.map((i) => i.label)).not.toContain('Shabbat Triennial year 1');
  });
  it('item 3: the "Eichah Melody" line sings Isa 1:2-26 in its TYPEAUX melody (Spiro), 1:1 and 1:27 in Common Melody', () => {
    const c = caseOf('3-dvarim-haf-eichah'), o = optOf(c), g = golden(c.f);
    expect(auxType(o)).toBe('Eichah');
    expect(auxOf(o)!.name.trim()).toBe(SPIRO);
    // red: without the second melody (all Common Melody, as the "Standard melody" line) it is not the golden
    expect(run(c, o, styleOf(o, CM), null) === g).toBe(false);
    // and it is b25 3a's string (Play to end of Aliyah, same melodies) with the toolbar Play's last mark added
    const b25 = golden('b25-3a-dvarim-haftarah-eichah-melody.txt');
    expect(splitMarks(b25).marks.length).toBe(c.last);
    expect(g.startsWith(b25.slice(0, b25.length - 20))).toBe(true);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the Binder pair: item 2 in Binder Mod 2 and item 4 in Avery/Binder are not the goldens
    const c2 = caseOf('2-kitavo-tri1-avery'), c4 = caseOf('4-kitavo-tri2-binder2');
    expect(run(c2, optOf(c2), styleOf(optOf(c2), MOD2)) === golden(c2.f)).toBe(false);
    expect(run(c4, optOf(c4), styleOf(optOf(c4), AVERY)) === golden(c4.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-tol-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
});

describe('R-EOA-KQ-BACK (b101 2): a part ending on a ketiv/qere verse, the call not going on to the next verse', () => {
  const c2 = caseOf('2-kitavo-tri1-avery'), c4 = caseOf('4-kitavo-tri2-binder2');
  it('the golden: Deut 27:9 closes like 27:10 (END_OF_ALIYAH, 155 Hz) in Sh\'vi\'i and in the Maftir; 26:3 … 27:4 only at part ends', () => {
    // verse closes in call order: 26:1-3 | 26:4-8 | 26:9-11 | 26:12-15 | 26:16-19 | 27:1-4 | 27:5-10 | 27:7-10
    const eoa = closes(golden(c2.f)).map((hz, i) => (hz === 155 ? i : -1)).filter((i) => i >= 0);
    expect(eoa).toEqual([2, 7, 10, 14, 18, 22, 27, 28, 31, 32]); // 27 and 31 are Deut 27:9
    // item 4 (Binder Mod 2: an END_OF_ALIYAH close ends on d, 155 Hz, a plain one on f, 185 Hz): 27:9 (index 19, in
    // Chamishi DEU27:6-27:10, then Shishi from 27:11) closes plain; only the eight part ends close on d
    const eoa4 = closes(golden(c4.f)).map((hz, i) => (hz === 155 ? i : -1)).filter((i) => i >= 0);
    expect(eoa4).toEqual([3, 7, 10, 15, 20, 39, 42, 45]);
  });
  it('R-EOA-KQ-BACK fires on Sh\'vi\'i (then the Maftir jumps back to 27:7) and the Maftir (the call ends), not on b101 4\'s Chamishi', () => {
    const tabs2 = tabParts(optOf(c2)), tabs4 = tabParts(optOf(c4));
    const rows = (t: (typeof tabs2)[number]) => { const r = tabRows(t, db); if ('error' in r) throw new Error(r.error); return r.rows; };
    expect(tabs2.map((t, i) => eoaKqBack(rows(t), tabs2[i + 1]))).toEqual([false, false, false, false, false, false, true, true]);
    expect(tabs4.map((t, i) => eoaKqBack(rows(t), tabs4[i + 1]))).toEqual([false, false, false, false, false, false, false, false]);
    const f2 = readingFlags('Torah', tabs2), f4 = readingFlags('Torah', tabs4);
    expect(tabs2.map((t, i) => !!f2(i, rows(t)).endOfAliyahPrev)).toEqual([false, false, false, false, false, false, true, true]);
    expect(tabs4.map((t, i) => !!f4(i, rows(t)).endOfAliyahPrev)).toEqual(new Array(8).fill(false));
  });
  it('red: without the rule item 2 is our planned call (0..2234, 86,812 B), first differing at mark 1964 (Deut 27:9 LA/YHWF73H)', () => {
    const o = optOf(c2), c4o = optOf(c4);
    EOA_KQ_BACK.on = false;
    let off: string, off4: string;
    try { off = run(c2, o); off4 = run(c4, c4o); } finally { EOA_KQ_BACK.on = true; }
    expect([off.length, splitMarks(off).marks.length]).toEqual([86812, 2235]);
    expect(firstDiff(off, golden(c2.f))!.mark).toBe(1964);
    expect(off4).toBe(golden(c4.f)); // the rule does not touch item 4
  });
  it('red: the rule without its layout condition (every part ending on a ketiv/qere verse) breaks b101 4 and b91 4', () => {
    // b101 4: Chamishi DEU27:6-27:10, then Shishi from 27:11 (Binder Mod 2); b91 4: Mishpatim year 2, R'vi'i
    // EXO22:19-22:26 (22:26 K:SW.TOH / K:SW.TOW), then Chamishi from 22:27 (Common Melody). Both sing the verse before plain.
    const b91 = { ...c4, f: 'b91-4-mishpatim-tri2.txt', style: CM, iso: '2027-02-06', label: 'Mishpatim', text: 'Shabbat Triennial year 2', cycle: 2 as Cycle };
    const o4 = optOf(c4), o91 = optOf(b91);
    expect([run(c4, o4), run(b91, o91)]).toEqual([golden(c4.f), golden(b91.f)]);
    EOA_KQ_BACK.layout = false;
    let r4: string, r91: string;
    try { r4 = run(c4, o4); r91 = run(b91, o91); } finally { EOA_KQ_BACK.layout = true; }
    expect(firstDiff(r4, golden(c4.f))!.mark).toBe(1321); // Deut 27:9 LA/YHWF73H in Chamishi
    expect(r91 === golden(b91.f)).toBe(false);
  });
  it('reach: in the whole catalogue (every Torah option with its Maftir, every tab played) the rule fires on Ki Tavo year 1 only', () => {
    const hits: string[] = [];
    for (const r of sedrot) for (const o of r.options) {
      if (o.type === 'Maftir' || o.type === 'Haftarah') continue;
      let tabs; try { tabs = tabParts(o); } catch { continue; }
      tabs.forEach((t, i) => {
        const tr = tabRows(t, db);
        if (!('error' in tr) && eoaKqBack(tr.rows, tabs[i + 1]) && !['Haftarah', 'Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim'].includes(o.type)) hits.push(`${r.name} | ${o.name} | ${t.key}=${t.raw}`);
      });
    }
    expect(hits).toEqual(['Ki Tavo | Shabbat Triennial year 1 | SHVII=DEU27:5-27:10', 'Ki Tavo | Shabbat Triennial year 1 | MAFTIR=DEU27:7-27:10']);
  });
});
