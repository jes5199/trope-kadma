// THE M11 CUSTOM-READING PLAY GATE. What Play speaks on a custom reading, against the original's own speak() strings,
// BYTE FOR BYTE (reference msg 50622; copies in tests/fixtures/golden/, sha256 pinned below):
//   - m553c-custom-torahfull-play.txt: "Reference Torah full" (the reference's save file, tests/fixtures/m11/), Rishon shown,
//     every tab ticked, Play. 54,602 B, marks 0–1405: Rishon GEN1:1-1:5 … Shvii DEU34:10-34:12 AND Maftir
//     GEN50:24-50:26 (marks 1199–1405 are "Vayomer Yosef"). The reference's note said the call stops before Maftir; the
//     bytes say otherwise and win (docs/OBSERVED.md batch M11).
//   - m553c-custom-maftir-play.txt: the Maftir tab shown, Play. 8,335 B, marks 1199–1405: the same call from Maftir's
//     first mark, marks not renumbered (the header and the tail equal the full call's).
//   - m553c-custom-shishi-tab-play.txt (reference msg 50632, c47): the Shishi tab shown, Play. 26,218 B, marks 739–1405: the
//     same call from Shishi's first mark.
// The parts come from the app's own path: the reference's XML → parseCustomXml → customCatalog → tabParts → partRows →
// customPlayParts → playChant with partFlagsFor (as App.onPlay does).
// The capture also gates two engine rules it first showed (red before them, docs/CUSTOM-READINGS.md "Gates"):
// '.' at a part boundary inside a repeated verse (1:5 at the end of Rishon, mark 179), no '.' on a verse without sof
// pasuq (Ex 20:2–4, marks 550, 577, 657), and MERCHA BEFORE="MUNACH" before a MUNACH_LEGARMEH (Ex 20:4, marks 636–638).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { tabParts } from '../../src/core/catalog/sedrot';
import { customCatalog, customPlayParts, parseCustomXml } from '../../src/core/custom/custom';
import { DEFAULT_PREFS, partRows } from '../../src/ui/store';
import { readerChant } from '../../src/ui/readerPlay';
import { partFlagsFor, playChant } from '../../src/ui/chant';
import { firstDiff } from '../../src/core/speak/golden';
import { loadCorpus } from '../../scripts/lib/melody-golden';
import { readData, readEvidence } from '../helpers/data';

const FULL = 'm553c-custom-torahfull-play.txt', MAFTIR = 'm553c-custom-maftir-play.txt', SHISHI = 'm553c-custom-shishi-tab-play.txt';
const style = loadCorpus('dectalk-speak-breisheet-rishon-207.txt').style;
const db = parseReadings(readData('readings.jsonl'));
const xml = fs.readFileSync(path.resolve(__dirname, '../fixtures/m11/custom-sedrot-final.xml'), 'utf8');
const reading = customCatalog(parseCustomXml(xml).list, db).find((r) => r.title === 'Door Torah full')!;
const option = reading.options[0];
const tabs = tabParts(option);

/** App.onPlay for a custom reading (readerPlay.ts readerChant, THE play path), `shown` the shown tab, no word selected. */
function play(shown: string, ticked: Record<string, boolean> = {}) {
  const r = readerChant(db, option, shown, ticked, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
}
/** The same, through the pieces (customPlayParts → partRows → playChant): must agree with readerChant. */
function playParts2(shown: string) {
  const { parts, from } = customPlayParts(tabs, shown, {});
  const rows = parts.map((p) => { const r = partRows(p, db); if ('error' in r) throw new Error(r.error); return r.rows; });
  return playChant(rows, from ? { part: from, verse: 0, word: 0 } : null, style, {}, partFlagsFor(option.type, parts, style));
}

it('positive control: the copies are the door\'s files, and the reading is the 8 tabs of the save file', () => {
  const sha = (f: string) => createHash('sha256').update(readEvidence(f)).digest('hex');
  expect(sha(FULL)).toBe('1c5b7a3bad25d5e405b978f2bf0c3a2a89002382cc589399efa0e7e37f2ec29f');
  expect(sha(MAFTIR)).toBe('a20f9c35b9bfb6929f1f340ac6c9b044cc837abf2328c69197c78658c34ca874');
  expect(sha(SHISHI)).toBe('1afc710e790176213c2c69fa1d4a9b186187ef68e35fd2bd33bd253185d44b5e');
  expect(readEvidence(FULL).length).toBe(54602);
  expect(readEvidence(MAFTIR).length).toBe(8335);
  expect(option.type).toBe('Torah');
  expect(tabs.map((t) => `${t.key} ${t.raw}`)).toEqual([
    'KOHEN GEN1:1-1:5', 'LEVI GEN1:5-1:7', 'SHLISHI GEN1:8-1:10', 'REVII EXO20:1-20:4', 'CHAMISHI LEV19:1-19:2',
    'SHISHI NUM6:22-7:2', 'SHVII DEU34:10-34:12', 'MAFTIR GEN50:24-50:26']);
  // the two captures share the header, and the Maftir one is the full one's tail from mark 1199
  const f = readEvidence(FULL), m = readEvidence(MAFTIR);
  expect(m.slice(0, m.indexOf('[:index mark 1199]'))).toBe(f.slice(0, f.indexOf('[:index mark 0]')));
  expect(m.slice(m.indexOf('[:index mark 1199]'))).toBe(f.slice(f.indexOf('[:index mark 1199]')));
});

it('GATE: Play on Rishon, every tab ticked = Rishon … Shvii AND Maftir, 1,406 marks, byte for byte', () => {
  const c = play('KOHEN');
  expect(c.first).toBe(0);
  expect(c.notes.length).toBe(1406);
  expect(firstDiff(c.text, readEvidence(FULL))?.report ?? null).toBeNull();
  expect(c.text === readEvidence(FULL)).toBe(true);
  expect(playParts2('KOHEN').text).toBe(c.text);
  expect(playParts2('SHISHI').text).toBe(play('SHISHI').text);
  // the overlapping verse 1:5 is sung twice: at the end of Rishon and at the start of Sheini
  const marksOf = (part: number, verse: number) => [...c.marks.entries()].filter(([, w]) => w.part === part && w.verse === verse).map(([m]) => m);
  const rishon15 = marksOf(0, 4), sheini15 = marksOf(1, 0);
  expect([rishon15[0], rishon15.at(-1)]).toEqual([141, 180]);
  expect(sheini15[0]).toBe(181);
  expect([rishon15.length, sheini15.length]).toEqual([40, 41]);
});

it('GATE: Play on the Maftir tab = the same call from Maftir\'s first mark (1199–1405), byte for byte', () => {
  const c = play('MAFTIR');
  expect(c.first).toBe(1199);
  expect([...c.marks.keys()].at(-1)).toBe(1405);
  expect(c.text === readEvidence(MAFTIR)).toBe(true);
});

it('GATE: Play on the Shishi tab = the same call from Shishi\'s first mark (739–1405), byte for byte', () => {
  const c = play('SHISHI');
  expect(c.first).toBe(739);
  expect(c.text === readEvidence(SHISHI)).toBe(true);
  const f = readEvidence(FULL), s = readEvidence(SHISHI);
  expect(s.slice(s.indexOf('[:index mark 739]'))).toBe(f.slice(f.indexOf('[:index mark 739]')));
});

describe('the gate goes red (it can fail)', () => {
  it('red (a): the call without Maftir (the door\'s description) → FAIL: it ends at mark 1198', () => {
    const c = play('KOHEN', { MAFTIR: false });
    const d = firstDiff(c.text, readEvidence(FULL));
    console.log(`red (a) gate output:\n${d?.report.split('\n')[0]}`);
    expect(d).not.toBeNull();
    expect(c.notes.length).toBe(1199);
  });
  it('red (b): Maftir alone, marks renumbered from 0 (a call of its own) → FAIL at the first mark', () => {
    const c = play('MAFTIR', Object.fromEntries(tabs.map((t) => [t.key, t.key === 'MAFTIR'])));
    const d = firstDiff(c.text, readEvidence(MAFTIR));
    console.log(`red (b) gate output:\n${d?.report.split('\n').slice(0, 3).join('\n')}`);
    expect(c.first).toBe(0);
    expect(d).not.toBeNull();
  });
  it('red (c): Shishi started at Chamishi (one tab early) → FAIL at the first mark', () => {
    const c = play('CHAMISHI');
    const d = firstDiff(c.text, readEvidence(SHISHI));
    console.log(`red (c) gate output:\n${d?.report.split('\n')[0]}`);
    expect(d).not.toBeNull();
  });
});
