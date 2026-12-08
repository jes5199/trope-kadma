// THE b2 GATES (bead tt-1vl, reference msg 50819: speak strings $TT_HANDOFF/speak/b2/, shots shots/b2/, both with
// SHA256SUMS; copies in tests/fixtures/golden/b2-*.txt, sha256 pinned below). Common melody, Diaspora, annual cycle,
// baseline prefs, every tab ticked, the picker's preselected line opened. Every call goes through the app's Play path
// (readerChant, src/ui/readerPlay.ts), BYTE FOR BYTE.
// Whole-tab Plays (toolbar Play, no word selected):
//   1.  b2-1-mikeitz-kohen.txt: Mikeitz 20-Dec-2025 "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", Kohen
//       (GEN41:1-14) to the end of the call, marks 0–9051. Gen 41:9's silluq is written as a meteg (group A of
//       no-notes.test.ts): it ends at marks 508–514 with '.' and JH978.
//   1b. b2-1b-emor-levi.txt: Emor 2-May-2026 Shabbat, Levi (LEV21:16-22:16), marks 732–6640. Lev 21:18 (silluq written
//       as a meteg) ends at marks 853–856; the furtive patach has its own mark and carries the '.'.
//   3.  b2-3-bhaalotcha-shishi.txt: B'ha'alotcha 6-Jun-2026 Shabbat, Shishi (NUM10:35-11:29), marks 4512–7924. The
//       inverted nuns (group D) are not sung: 10:35 ends '.'+JH978 (mark 4574 starts 10:36), 10:36 the same (4604 = 11:1).
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { openTarget, pickerRange, pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { DEFAULT_PREFS, resolveSelection, tabRows } from '../../src/ui/store';
import { isReadPrefix, playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { wordInfo } from '../../src/ui/wordInfo';
import { statusTrope } from '../../src/ui/StatusBar';
import { melodyFor } from '../../src/core/melody/events';
import { staffItems, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { firstDiff } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(catalog.map((r) => [r.name, r]));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const { from, to } = pickerRange(absFromIso('2026-12-04'), 0);
const rows = pickerRows(from, to, 'diaspora', 'all');

type Case = { file: string; sha: string; row: string; date: string; line: string; tab: string; tabRaw: string; first: number; last: number };
const CASES: Case[] = [
  { file: 'b2-1-mikeitz-kohen.txt', sha: '038fea9ea33a1ddcdfa96aa8472625418ecf7fda7b408e2a29b56e5a6cdb4066',
    row: 'Mikeitz', date: '20-Dec-2025', line: "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", tab: 'KOHEN',
    tabRaw: 'GEN41:1-41:14', first: 0, last: 9051 },
  { file: 'b2-1b-emor-levi.txt', sha: '6e6eb8d411904c0df18738a78a62ee93f8aadb5eea968e6ed018e08b2dfb0c1e',
    row: 'Emor', date: '2-May-2026', line: 'Shabbat', tab: 'LEVI', tabRaw: 'LEV21:16-22:16', first: 732, last: 6640 },
  { file: 'b2-3-bhaalotcha-shishi.txt', sha: 'ba686ffaa4be82a96f03fb89fa8249e6b44bc14ac2df29efe80f3fc6a414afdd',
    row: "B'ha'alotcha", date: '6-Jun-2026', line: 'Shabbat', tab: 'SHISHI', tabRaw: 'NUM10:35-11:29', first: 4512, last: 7924 },
];

function opened(c: Pick<Case, 'row' | 'date'>) {
  const r = rows.find((x) => x.label === c.row && x.dates === c.date);
  if (!r) throw new Error(`no row ${c.row} ${c.date}`);
  const o = rowOptions(r, byName.get(r.reading)!, 'diaspora');
  const item = o.groups[o.preselected[0]].items[o.preselected[1]];
  const sel = openTarget(o.reading, item);
  if (!sel) throw new Error('nothing to open');
  const res = resolveSelection(catalog, sel);
  if (!res.ok) throw new Error(res.message);
  return { item, option: res.option };
}
function play(c: Case) {
  const { option } = opened(c);
  const style = chosenStyle(styles, styleType(option.type), undefined)!;
  const r = readerChant(db, option, c.tab, {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
}
const marksOf = (s: string) => [...s.matchAll(/\[:index mark (\d+)\]/g)].map((m) => Number(m[1]));

it('positive control: the copies are the door\'s files; each covers the marks it claims; the picker opens the shot\'s line and tab', () => {
  for (const c of CASES) {
    const g = readEvidence(c.file);
    expect(createHash('sha256').update(g).digest('hex'), c.file).toBe(c.sha);
    const m = marksOf(g);
    expect([m[0], m.at(-1), m.length], c.file).toEqual([c.first, c.last, c.last - c.first + 1]);
    const { item, option } = opened(c);
    expect(item.label, c.file).toBe(c.line);
    expect(tabParts(option).find((t) => t.key === c.tab)?.raw, c.file).toBe(c.tabRaw);
    expect(chosenStyle(styles, styleType(option.type), undefined)!.name, c.file).toBe('Ashkenazic - Common Melody');
  }
});

for (const c of CASES) {
  it(`GATE: ${c.file} (${c.row} ${c.date} "${c.line}", Play on ${c.tab}) byte for byte`, () => {
    const ours = play(c).text, golden = readEvidence(c.file);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  });
}

// 2. Gen 33:4 (Vayishlach 6-Dec-2025 "Shabbat", Sh'lishi GEN32:31-33:5; shots/b2/2-*.png). The read prefix עַל־
//    (`(AL-*CAW.F)RO/W`, w5) is a stop of its own when stepping word by word (2-step-back-5: "(GEN 33:4) Trope:" with
//    nothing after it, no box in the text or the staff), between וַיִּפֹּל (w4) and the qere צַוָּארָיו (w6). The staff
//    labels the qere's notes "al - tza - va - rav", its box from "tza" (2-qere-selected). "Play to end of Verse":
//    - b2-2-qere-to-end-of-verse.txt, from the qere: marks 1948–1962, AL (1947) left out;
//    - b2-2-blank-trope-step-to-end-of-verse.txt, from the prefix's stop: marks 1943–1962, i.e. from the word BEFORE
//      the stop (VAYIPOL 1943–1946), AL (1947) included.
const PREFIX: Record<string, string> = {
  'b2-2-qere-to-end-of-verse.txt': '4ac5a43c94fa404f3f2b6da9210529809f8df8cd67eb657c9b08ca3cf2a5d52d',
  'b2-2-blank-trope-step-to-end-of-verse.txt': '7ba2ee4be14d555242d1a3330399a77d2de7a8938704474e64d2be6e4472363c',
};
describe('Gen 33:4: the read prefix is a stop of its own; Play from the qere leaves its syllables out', () => {
  const { option } = opened({ row: 'Vayishlach', date: '6-Dec-2025' });
  const t = tabParts(option).find((x) => x.key === 'SHLISHI')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const V = l.rows.findIndex((r) => r.chapter === 33 && r.verse === 4);
  const style = chosenStyle(styles, styleType(option.type), undefined)!;
  const verseFrom = (key: string) => {
    const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: key, focus: key }, w.groups, l.nMain);
    const r = readerChant(db, option, 'SHLISHI', {}, sp, style, DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    return r.chant;
  };
  it('positive control: the copies are the door\'s bytes; the tab is the shot\'s', () => {
    for (const [f, h] of Object.entries(PREFIX)) expect(createHash('sha256').update(readEvidence(f)).digest('hex'), f).toBe(h);
    expect(t.raw).toBe('GEN32:31-33:5');
    expect(l.rows[V].text.split(' ').slice(4, 7)).toEqual(['WA/Y.IP.O71L', '(AL-*CAW.F)RO/W', '**CAW.F)RF73/YW]q']);
  });
  it('stepping: w4, the prefix w5, the qere w6 in turn; the prefix has no trope (status "Trope: ") and no box', () => {
    const i = w.order.indexOf(`${V}.4`);
    expect(w.order.slice(i, i + 3)).toEqual([`${V}.4`, `${V}.5`, `${V}.6`]);
    const info = wordInfo('gen', w.info, V, 5)!;
    expect(info.trope).toBeNull();
    expect(statusTrope(info, 'Ashkenazi', null)).toBe('');
    expect(isReadPrefix(w.info[V].words?.[5]?.segments)).toBe(true);
    expect(isReadPrefix(w.info[V].words?.[6]?.segments)).toBe(false);
    expect(isReadPrefix(w.info[V].words?.[4]?.segments)).toBe(false);
  });
  it('the staff: the qere\'s notes are "al - tza - va - rav"; only AL is lent (the box starts at "tza")', () => {
    const ev = melodyFor(l.rows, style, { voiceAdj: 0 });
    const items = staffItems(ev, l.rows, translitLyrics(l.rows));
    const qere = items.filter((x) => x.kind === 'note' && x.verse === V && x.word === 6 && x.lyric) as StaffNote[];
    expect(qere.map((x) => x.lyric!.text)).toEqual(['al', 'tza', 'va', 'rav']);
    expect(qere.map((x) => !!x.lent)).toEqual([true, false, false, false]);
    expect(items.some((x) => x.kind === 'note' && x.verse === V && x.word === 5)).toBe(false);
  });
  it('GATE: b2-2-qere-to-end-of-verse.txt: from the qere, marks 1948–1962 (AL left out), byte for byte', () => {
    const o = verseFrom(`${V}.6`), g = readEvidence('b2-2-qere-to-end-of-verse.txt');
    expect(firstDiff(o.text, g)?.report ?? null).toBeNull();
    expect(o.text === g).toBe(true);
    expect([o.first, o.last]).toEqual([1948, 1962]);
  });
  it('GATE: b2-2-blank-trope-step-to-end-of-verse.txt: from the prefix\'s stop, marks 1943–1962 (from VAYIPOL), byte for byte', () => {
    const o = verseFrom(`${V}.5`), g = readEvidence('b2-2-blank-trope-step-to-end-of-verse.txt');
    expect(firstDiff(o.text, g)?.report ?? null).toBeNull();
    expect(o.text === g).toBe(true);
    expect([o.first, o.last]).toEqual([1943, 1962]);
    expect(o.marks.get(1943)).toMatchObject({ verse: V, word: 4 });
  });
  it('red: the two strings are not each other, and from VAYIPOL itself is the prefix stop\'s string', () => {
    expect(firstDiff(verseFrom(`${V}.6`).text, readEvidence('b2-2-blank-trope-step-to-end-of-verse.txt'))).not.toBeNull();
    expect(firstDiff(verseFrom(`${V}.5`).text, readEvidence('b2-2-qere-to-end-of-verse.txt'))).not.toBeNull();
    expect(verseFrom(`${V}.4`).text).toBe(readEvidence('b2-2-blank-trope-step-to-end-of-verse.txt'));
  });
});
