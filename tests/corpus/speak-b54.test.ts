// THE b54 GATE (reference batch 54, 2026-12-08: tt-handoff/shots/b54/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b54-*). TT6 6.0.422, baseline profile, a fresh launch for each capture, default accent. Noach
// (17-Oct-2026) > "Haftarah: Sephardim and Chabad" (sedrot.xml R1="ISA54:1-54:10"), 54:1 w1 clicked, Play (with
// options) > Play to end of Aliyah = the whole haftarah, in six Haftarah melodies none of which had been captured:
//   1 Ashkenazic - Binder            21,718 B  marks 0–570      4 Ashkenazic - Chabad                    19,907 B  0–515
//   2 Ashkenazic - Weisberg          21,524 B  marks 0–564      5 Ashkenazic - Eliot Vogel               20,530 B  0–534
//   3 Ashkenazic - Spiro             20,996 B  marks 0–548      6 Sephardic - Syrian - Halab (Aleppo)   19,783 B  0–511
// Each has 10 verse ends. Through the app's play path (playSpan → readerChant, DEFAULT_PREFS). All six were byte for
// byte at the first run, with no change to the engine. Results: docs/OBSERVED.md "reference batch 54".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType, stylesOfType } from '../../src/core/melody/styles';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const SEPH: SedrotOption = sedrot.find((r) => r.name === 'Noach')!.options.find((o) => o.name === 'Sephardim and Chabad')!;

type Case = { k: string; f: string; style: string; bytes: number; last: number; sha: string };
const CASES: Case[] = [
  { k: 'binder', f: 'b54-noach-binder-play-to-end-of-aliyah.txt', style: 'Ashkenazic - Binder', bytes: 21718, last: 570, sha: '972cc3f453c144a487ec92b9b95c9579e52b41dc584a6dac00be943c230c1416' },
  { k: 'weisberg', f: 'b54-noach-weisberg-play-to-end-of-aliyah.txt', style: 'Ashkenazic - Weisberg', bytes: 21524, last: 564, sha: '184ce6a63f0f3386e679643d20111907bc91fffdc71ea829d55b33dcfb6f1ee2' },
  { k: 'spiro', f: 'b54-noach-spiro-play-to-end-of-aliyah.txt', style: 'Ashkenazic - Spiro', bytes: 20996, last: 548, sha: 'c096fb5784bf743c3e63fdab51e11de45a7a52bfafb49552b012e1e32a31ec74' },
  { k: 'chabad', f: 'b54-noach-chabad-play-to-end-of-aliyah.txt', style: 'Ashkenazic - Chabad', bytes: 19907, last: 515, sha: '03853f5e51df46ab02baefadd1ce748f10f9401d8a912f5e48b05753024e5c61' },
  { k: 'eliotvogel', f: 'b54-noach-eliotvogel-play-to-end-of-aliyah.txt', style: 'Ashkenazic - Eliot Vogel', bytes: 20530, last: 534, sha: 'b947dd05183e291895e099cdc7a2e46ee87692db6cae0c507d5c742a4f60ba49' },
  { k: 'halab', f: 'b54-noach-halab-play-to-end-of-aliyah.txt', style: 'Sephardic - Syrian - Halab (Aleppo)', bytes: 19783, last: 511, sha: 'c3e015ae16b0d6f4b5fa72ff29a73c4542701724593a3c6bc12e1f14a1b07c2c' },
];
const file = (c: Case) => c.f;
const styleOf = (name: string) => chosenStyle(styles, styleType(SEPH.type), name)!;
const tab = () => {
  const t = tabParts(SEPH)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (style: Style) => {
  const w = tab();
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, SEPH, w.t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b54: Isa 54:1–10 (Noach, Sephardim and Chabad) in six Haftarah melodies', () => {
  it('positive control: the reading is one tab ISA54:1-54:10 (10 verses), first word 0.0; the Haftarah melody list is the 25 of haft-melody-list.png, in order', () => {
    expect(SEPH.parts.map((p) => p.raw)).toEqual(['ISA54:1-54:10']);
    const r = tab().l.rows;
    expect(r.map((x) => `${x.chapter}:${x.verse}`)).toEqual(Array.from({ length: 10 }, (_, i) => `54:${i + 1}`));
    // haft-melody-list.png, top to bottom (the picker's Haftarah melody dropdown)
    expect(stylesOfType(styles, 'Haftarah').map((s) => s.name)).toEqual([
      'Ashkenazic - Common Melody', 'Ashkenazic - Rosowsky', 'Ashkenazic - Rosenbaum/Lipton', 'Ashkenazic - Propis', 'Ashkenazic - Weisberg',
      'Ashkenazic - Binder/Avery (Reform Standard)', 'Ashkenazic - Binder/Avery Mod 2', 'Ashkenazic - Binder/Avery Mod 3', 'Ashkenazic - Binder',
      'Ashkenazic - Chabad', 'Ashkenazic - Spiro', 'Ashkenazic - N.Schwartz', 'Ashkenazic - Grob', 'Ashkenazic - Kreinces', 'Ashkenazic - Eliot Vogel',
      'Ashkenazic - British', 'Ashkenazic - Urstein', 'Ashkenazic - Goldenberg', 'Ashkenazic - Zemel', 'Ashkenazic - Spiro/Weber High Sof Pasuk',
      'Ashkenazic - Schubert', 'Ashkenazic - King', 'Sephardic - Syrian - Halab (Aleppo)', 'Sephardic - Moroccan', 'Sephardic - Moses Gaster(Spanish-Portuguese)',
    ]);
  });
  for (const c of CASES) {
    it(`positive control: ${file(c)} is the door's file (${c.bytes} B, marks 0–${c.last}); the style is the one named`, () => {
      const g = golden(file(c)), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(styleOf(c.style).name).toBe(c.style);
    });
  }
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(file(c)))).size).toBe(6);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.style}`, () => {
      const o = run(styleOf(c.style)), g = golden(file(c));
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden against a neighbour style is not byte-identical (Binder ≠ Binder/Avery; Weisberg ≠ Eliot Vogel; Spiro ≠ Spiro/Weber; Halab ≠ Moroccan)', () => {
    const pairs: Array<[string, string]> = [['binder', 'Ashkenazic - Binder/Avery (Reform Standard)'], ['weisberg', 'Ashkenazic - Eliot Vogel'],
      ['spiro', 'Ashkenazic - Spiro/Weber High Sof Pasuk'], ['halab', 'Sephardic - Moroccan'], ['chabad', 'Ashkenazic - Common Melody']];
    for (const [k, other] of pairs) expect(run(styleOf(other)) === golden(file(CASES.find((c) => c.k === k)!))).toBe(false);
  });
});

// Eliot Vogel (the request: "MONOSYLLABIC and BEFORE_BEFORE contexts no capture has exercised"). Which of them this capture
// selects decides what the byte gate above verified.
describe('b54 5: the Eliot Vogel contexts this haftarah reaches', () => {
  it('BEFORE_BEFORE and MONOSYLLABIC selections in Isa 54:1–10 (Eliot Vogel), as the gate verifies them', () => {
    const s = styleOf('Ashkenazic - Eliot Vogel');
    const tr: MelodyTrace = { units: [], selections: [], diag: [] };
    melodyFor(tab().l.rows, s, melodyOptsFor({ voiceAdj: 0 as const }, 'Haftarah'), tr);
    const hits = tr.selections.flatMap((x, i) => {
      if (!x || !Object.keys(x.context.attrs).some((a) => a === 'BEFORE_BEFORE' || a === 'MONOSYLLABIC')) return [];
      const u = tr.units[i];
      return [`${u.verse.chapter}:${u.verse.verse} w${u.word + 1} ${x.trope} ${Object.entries(x.context.attrs).map(([a, v]) => `${a}=${v}`).join(' ')}`];
    });
    // positive control: the trace is the haftarah's (every unit has its selection), and BEFORE contexts are seen by this probe
    expect(tr.selections.length).toBe(tr.units.length);
    expect(tr.units.length).toBeGreaterThan(100);
    const before = tr.selections.filter((x) => x && 'BEFORE' in x.context.attrs).length;
    expect(before).toBeGreaterThan(0);
    // the styles' contexts that would apply: an ETNACHTA on a monosyllable, or a unit two before the named trope
    const mono = tr.units.filter((u) => u.name === 'ETNACHTA' && u.stressSyl === 0).length;
    console.log(`units ${tr.units.length}, BEFORE contexts selected ${before}, ETNACHTA on stress syllable 0: ${mono}`);
    expect(mono).toBe(0);
    console.log(`Eliot Vogel BEFORE_BEFORE/MONOSYLLABIC selections:\n${hits.join('\n') || '(none)'}`);
    expect(hits).toEqual(EV_HITS);
  });
});
const EV_HITS: string[] = [];
