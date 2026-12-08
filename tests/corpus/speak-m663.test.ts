// THE M663 GATES (reference msg 50669, bead tt-jv2). Four captures of the original app's speak() string, Common melody,
// Diaspora, annual cycle, baseline prefs, toolbar Play, BYTE FOR BYTE (copies in tests/fixtures/golden/, sha256 pinned
// below; originals in $TT_HANDOFF/speak/m663/ with their SHA256SUMS):
//   1. m663-1-vayeitzei-shabbat.txt: Vayeitzei Shabbat, Play on Rishon (marks 0–8320). First showed G3 (no AL for
//      the ayin after a hataf: Gen 28:22 mark 790).
//   2. m663-2-erevrc-haftarah.txt: Haftarah "Shabbat Erev Rosh Chodesh" 1SA20:18-42 (Mishpatim, 6-Feb-2027), marks
//      0–1547. First showed: MERCHA BEFORE=MUNACH before MUNACH_LEGARMEH in every style (1SA20:21 mark 160), the ketiv
//      accent's rest (K3, 1SA20:24 mark 341) and the lent prefix's compression (K2, 1SA20:38 mark 1251).
//   3. m663-3-roshchodesh-weekday.txt: Rosh Chodesh (Kislev 2026), Play on Rishon (marks 0–880). Matched already.
//   4. m663-4-vaetchanan-revii.txt: Va'etchanan Shabbat, every tab ticked (m663-vaetchanan-tabs.png), Play on the
//      R'vi'i tab (Deu 5:1-18) through Maftir: marks 3939–8472, the whole call sliced at the shown tab (R-PLAY-LATER-
//      TAB). First showed S5: no '.' and no silluq on a verse without 00 (Deut 5:9, 5:13, 5:14), a '.' and a silluq on
//      the lower accentuation's `00]L` words inside a row (Deut 5:17).
// Every call goes through the app's Play path: readerChant (src/ui/readerPlay.ts), as App.onPlay.
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { readerChant } from '../../src/ui/readerPlay';
import { firstDiff } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

type Case = { file: string; sha: string; reading: string; option: string; tab: string; first: number; last: number };
const CASES: Case[] = [
  { file: 'm663-1-vayeitzei-shabbat.txt', sha: '9c9ffa99246a7e6177ad6e5625f2d4ee5b93c4d7f035b1ef9814c276fed0581b',
    reading: 'Vayeitzei', option: 'Shabbat', tab: 'KOHEN', first: 0, last: 8320 },
  { file: 'm663-2-erevrc-haftarah.txt', sha: '99c747fd5f39f7c79d6a4cd5d534bf01506148b4df4305a4505afdb34ace358e',
    reading: 'Mishpatim', option: 'Shabbat Erev Rosh Chodesh', tab: '', first: 0, last: 1547 },
  { file: 'm663-3-roshchodesh-weekday.txt', sha: '4335cfd38972c2a0e469f14ce9fdc5c284a8796afdf851c82b354133c5150412',
    reading: 'Rosh Chodesh', option: 'Rosh Chodesh', tab: 'KOHEN', first: 0, last: 880 },
  { file: 'm663-4-vaetchanan-revii.txt', sha: '25f748b7591bc27f408572c80160ebbe5b3f7c4c6169878cc0bd6508a70d75c6',
    reading: "Va'etchanan", option: 'Shabbat', tab: 'REVII', first: 3939, last: 8472 },
  // reference msg 50672 (tt-sr7): K2 with a 2-syllable lent prefix (Ex 21:8 `):A$ER-*LO) **L/OW`) and K3 on a non-tipcha
  // ketiv accent (Ezek 37:22 `*YIH:YEH-(OWD03`). Originals in $TT_HANDOFF/speak/m671/ with SHA256SUMS.
  { file: 'm671-1-mishpatim-kohen.txt', sha: '769f04d97e60a3183f5e66299a8f5db85e9df9b148027f510a9014e2438f707f',
    reading: 'Mishpatim', option: 'Shabbat', tab: 'KOHEN', first: 0, last: 5850 },
  { file: 'm671-2-vayigash-haftarah.txt', sha: '8e2e4e0fc07697a5655c7c7138412a216e3769f3bf0f8572639de88e1a54540a',
    reading: 'Vayigash', option: 'Haftarah', tab: '', first: 0, last: 975 },
];

function optionOf(c: Case) {
  const o = catalog.find((r) => r.name === c.reading)?.options.find((x) => x.name === c.option);
  if (!o) throw new Error(`no option ${c.reading} / ${c.option}`);
  return o;
}
/** App.onPlay: the shown tab, every tab ticked (the default), no word selected, the default style of the type. */
function play(c: Case) {
  const o = optionOf(c);
  const tab = c.tab || tabParts(o)[0].key;
  const style = chosenStyle(styles, styleType(o.type), undefined)!;
  const r = readerChant(db, o, tab, {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
}
const marksOf = (s: string) => [...s.matchAll(/\[:index mark (\d+)\]/g)].map((m) => Number(m[1]));

it('positive control: the copies are the door\'s files; each covers the marks it claims, in Common melody', () => {
  for (const c of CASES) {
    const g = readEvidence(c.file);
    expect(createHash('sha256').update(g).digest('hex'), c.file).toBe(c.sha);
    const m = marksOf(g);
    expect([m[0], m.at(-1), m.length], c.file).toEqual([c.first, c.last, c.last - c.first + 1]);
    const o = optionOf(c);
    expect(chosenStyle(styles, styleType(o.type), undefined)!.name, c.file).toBe('Ashkenazic - Common Melody');
  }
  expect(optionOf(CASES[1]).type).toBe('Haftarah');
  expect(tabParts(optionOf(CASES[3])).map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
});

for (const c of CASES) {
  it(`GATE: ${c.file} (${c.reading} / ${c.option}, Play on ${c.tab || 'the first tab'}) byte for byte`, () => {
    const ours = play(c).text, golden = readEvidence(c.file);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  });
}

it('Play from a later tab = the whole call (every ticked tab from the first) sliced at the shown tab', () => {
  const c = CASES[3], o = optionOf(c);
  const style = chosenStyle(styles, styleType(o.type), undefined)!;
  const SP = { start: null, end: null, repeat: false };
  const full = readerChant(db, o, 'KOHEN', {}, SP, style, DEFAULT_PREFS);
  const revii = readerChant(db, o, 'REVII', {}, SP, style, DEFAULT_PREFS);
  if ('error' in full || 'error' in revii) throw new Error('no chant');
  const f = full.chant.text, r = revii.chant.text;
  expect(r.slice(r.indexOf('[:index mark 3939]'))).toBe(f.slice(f.indexOf('[:index mark 3939]')));
  expect(revii.from).toBe(3);
  // an unticked earlier tab leaves the call: R'vi'i then starts the call's numbering later
  const unticked = readerChant(db, o, 'REVII', { KOHEN: false }, SP, style, DEFAULT_PREFS);
  if ('error' in unticked) throw new Error(unticked.error);
  expect(marksOf(unticked.chant.text)[0]).toBeLessThan(3939);
});
