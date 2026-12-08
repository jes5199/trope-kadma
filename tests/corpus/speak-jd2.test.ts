// THE jd2 GATE (tt-jd2, reference msg 50725, speak/jd2/, copied to tests/fixtures/golden/jd2-*.txt with the reference's
// SHA256SUMS as jd2-SHA256SUMS). "Play (with options)" from a selected word, through the app's play path (playSpan with
// the tab's groups from tabWords, then readerChant with the default prefs), BYTE FOR BYTE. Setup: baseline prefs, every
// tab ticked.
// (1) Tazria+M'tzora (18-Apr-2026), Haftarah "Shabbat Rosh Chodesh": Section 1 = ISA 66:1-24, Section 2 = ISA 66:23.
//     From the first word of 66:24 (Section 1): to end of Verse = marks 1480–1550; to end of Aliyah = 1480–1616, which
//     RUNS ON THROUGH SECTION 2 (a Haftarah's sections are one aliyah, HS-ALIYAH in docs/OBSERVED.md).
// (2) Megillat Eichah, Ch. 5 tab, from the first word of 5:22: to end of Verse = 6367–6392; to end of Aliyah =
//     6367–6426, the folded repeat 5:21 included.
// (3) A double-click on a ketiv label (Ch. 5, the 5:21 repeat's) played the tab's default first word, LAM 5:1 (marks
//     5786–5789): the label is no click target, the selection stayed on the tab's first word.
// (4) (reference msg 50729) Shavuot, Haftarah Day 2 (Diaspora): Section 1 = HAB 2:20, Section 2 = HAB 3:1-19 (NOT a
//     repeat). From the first word of 2:20 (Section 1): to end of Aliyah = 0–824, on through ALL of Section 2 to 3:19's
//     last word. This CONFIRMS HS-ALIYAH over the alternative "only a repeat section joins the tab before it".
// KNOWN (tt-pi3, R-PREFIX-LAM, m5-gates-known-diffs.json m5-6): our Eichah Lam 1:1–4:22 is one mark shorter than the
// original's (two until W6e fixed Lam 1:12, 2026-12-05), so every Eichah Ch. 5 mark of ours is the golden's minus 1. The
// Eichah cases are gated byte for byte with our marks renumbered +1 (`shift`), and the shift itself is asserted: fixing
// the last mark of tt-pi3 turns these red, then drop `shift`.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

const haftarah = sedrot.find((r) => r.name === "Tazria+M'tzora")!.options.find((o) => o.type === 'Haftarah' && o.name === 'Shabbat Rosh Chodesh')!;
const shavuot2 = sedrot.find((r) => r.name === 'Shavuot')!.options.find((o) => o.type === 'Haftarah' && o.name === 'Haftarah Day 2')!;
const eichah = sedrot.find((r) => r.name === 'Megillat Eichah (Lamentations)')!.options[0];

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}
const ISA = tab(haftarah, 'R1');
const LAM5 = tab(eichah, 'R1.5');
const HAB = tab(shavuot2, 'R1');

type Case = { file: string; o: SedrotOption; tab: string; req: PlayRequest; at: string; marks: [number, number]; what: string; shift?: number };
const PI3 = 0; // tt-pi3: none left (Lam 1:12 fixed by W6e, Lam 4:3 by W6f, reference b12)
/** `text` with every index mark renumbered by `by` */
const renumber = (text: string, by: number) => text.replace(/\[:index mark (\d+)\]/g, (_, n) => `[:index mark ${Number(n) + by}]`);
const mode = (m: 'verse' | 'aliyah'): PlayRequest => ({ kind: 'mode', mode: m });
const CASES: Case[] = [
  { file: 'jd2-1-isa66-24-verse.txt', o: haftarah, tab: 'R1', req: mode('verse'), at: '23.0', marks: [1480, 1550], what: 'ISA 66:24 to end of Verse' },
  { file: 'jd2-1-isa66-24-aliyah.txt', o: haftarah, tab: 'R1', req: mode('aliyah'), at: '23.0', marks: [1480, 1616], what: 'ISA 66:24 to end of Aliyah: on through Section 2' },
  { file: 'jd2-2-lam5-22-verse.txt', o: eichah, tab: 'R1.5', req: mode('verse'), at: '21.0', marks: [6367, 6392], what: 'LAM 5:22 to end of Verse', shift: PI3 },
  { file: 'jd2-2-lam5-22-aliyah.txt', o: eichah, tab: 'R1.5', req: mode('aliyah'), at: '21.0', marks: [6367, 6426], what: 'LAM 5:22 to end of Aliyah: the folded repeat 5:21 included', shift: PI3 },
  { file: 'jd2-3-ketiv-dblclick-5-21rep.txt', o: eichah, tab: 'R1.5', req: { kind: 'dbl', key: '0.0' }, at: '0.0', marks: [5786, 5789], what: 'double-click on a ketiv label = the tab\'s first word, LAM 5:1', shift: PI3 },
  { file: 'jd2-4-shavuot2-sec1-aliyah.txt', o: shavuot2, tab: 'R1', req: mode('aliyah'), at: '0.0', marks: [0, 824], what: 'Shavuot Day 2 HAB 2:20 to end of Aliyah: on through all of Section 2 (not a repeat)' },
];

const ours = (c: Pick<Case, 'o' | 'tab' | 'req' | 'at'>) => {
  const w = c.o === shavuot2 ? HAB : c.tab === 'R1' ? ISA : LAM5;
  const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
  const style = chosenStyle(styles, styleType(c.o.type), undefined)!;
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r;
};

it('positive control: the copies are the door\'s bytes, every jd2 string is gated, the tabs are the captured ones', () => {
  const sums = golden('jd2-SHA256SUMS').trim().split('\n').map((l) => l.split(/\s+/) as [string, string]);
  expect(sums.length).toBe(6);
  for (const [h, f] of sums) expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, f))).digest('hex'), f).toBe(h);
  expect(CASES.map((c) => c.file).sort()).toEqual(sums.map(([, f]) => f).sort());
  expect(tabParts(haftarah).map((t) => t.key)).toEqual(['R1', 'R2']);
  expect(ISA.l.rows.length).toBe(24);
  expect([ISA.l.rows[23].chapter, ISA.l.rows[23].verse]).toEqual([66, 24]);
  expect(tabParts(shavuot2).map((t) => [t.key, t.range.book, t.range.from.ch, t.range.from.v, t.range.to.ch, t.range.to.v])).toEqual([['R1', 'hab', 2, 20, 2, 20], ['R2', 'hab', 3, 1, 3, 19]]);
  expect(HAB.l.rows.length).toBe(1);
  expect([LAM5.l.nMain, LAM5.l.rows.length]).toEqual([22, 23]);
  expect([LAM5.l.rows[21].verse, LAM5.l.rows[22].verse]).toEqual([22, 21]);
  expect(chosenStyle(styles, styleType(haftarah.type), undefined)!.name).toBe('Ashkenazic - Common Melody');
});

describe('GATE: jd2 partial plays, byte for byte', () => {
  for (const c of CASES) it(`${c.file}: ${c.what} → marks ${c.marks[0]}–${c.marks[1]}`, () => {
    const g = golden(c.file);
    const o = ours(c).chant;
    const by = c.shift ?? 0;
    const text = renumber(o.text, by);
    expect(firstDiff(text, g)?.report ?? null).toBeNull();
    expect(text === g).toBe(true);
    expect([o.first + by, o.last + by]).toEqual(c.marks);
    expect(o.marks.size).toBe(c.marks[1] - c.marks[0] + 1);
  });
  it('the Haftarah\'s to-end-of-Aliyah ends in Section 2 (part 1 of the call)', () => {
    const r = ours(CASES[1]);
    expect(r.chant.marks.get(r.chant.last)?.part).toBe(1);
    expect((r.playing[1] as { key: string }).key).toBe('R2');
  });
  it('Shavuot Day 2: to end of Aliyah from Section 1 ends at Section 2\'s last word (3:19), Section 2 being no repeat', () => {
    const r = ours(CASES[5]);
    expect((r.playing[1] as { key: string }).key).toBe('R2');
    expect(r.chant.marks.get(r.chant.last)?.part).toBe(1);
    // the Section-1-only span (to end of Verse = Section 1's end, the repeat-only rule's answer) misses the golden
    const s1 = ours({ ...CASES[5], req: mode('verse') }).chant;
    expect(s1.last).toBeLessThan(824);
    expect(firstDiff(s1.text, golden(CASES[5].file))).not.toBeNull();
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  const MISS: Record<string, Pick<Case, 'o' | 'tab' | 'req' | 'at'>> = {
    'jd2-1-isa66-24-verse.txt': { o: haftarah, tab: 'R1', req: mode('verse'), at: '22.0' },
    'jd2-1-isa66-24-aliyah.txt': { o: haftarah, tab: 'R1', req: mode('verse'), at: '23.0' }, // stopping at Section 1's end
    'jd2-2-lam5-22-verse.txt': { o: eichah, tab: 'R1.5', req: mode('aliyah'), at: '21.0' },
    'jd2-2-lam5-22-aliyah.txt': { o: eichah, tab: 'R1.5', req: mode('verse'), at: '21.0' }, // the repeat left out
    'jd2-3-ketiv-dblclick-5-21rep.txt': { o: eichah, tab: 'R1.5', req: { kind: 'dbl', key: '22.5' }, at: '22.5' }, // the ketiv's qere
    'jd2-4-shavuot2-sec1-aliyah.txt': { o: shavuot2, tab: 'R1', req: mode('verse'), at: '0.0' }, // stopping at Section 1's end (the repeat-only rule)
  };
  for (const c of CASES) it(`red: ${c.file}`, () => {
    const d = firstDiff(renumber(ours(MISS[c.file]).chant.text, c.shift ?? 0), golden(c.file));
    expect(d).not.toBeNull();
  });
});
