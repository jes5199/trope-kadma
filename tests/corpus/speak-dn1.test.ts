// THE dn1 GATE (reference batch dn1, Divine names Layer 1, 2026-12-09: tt-handoff/requests/js-divine-names-L1.md,
// tt-handoff/shots/dn1/README.txt, SHA256SUMS verified; copies in tests/fixtures/golden/dn1-*). The pronunciation of YHWH
// in the six non-default Accents: TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture (the reference restores a blank
// prefs baseline before each), What you hear > Accent set after the reading was opened, before Play (dn1-N-style.png).
//   Torah (items 1-3, 5-7, ...): Custom readings, type Torah, Rishon = the one verse only, the name left blank, Open,
//     "Ashkenazic - Common Melody", toolbar Play from w1 to the end (as b64): marks 0..N-1.
//   Psalms (items 4, 8, ...): Tehillim by Chapter "Tehillim Chapter 68", "Sephardic - Syrian", 68:21 w1 selected, Play to
//     end of Verse (the status bar read PSA 68:21 M'HUPACH with MUNACH): the chapter's own numbers, 674..705.
//   per accent (item order): GEN 18:14 (Adonai: AL onset after a vowel), DEU 32:6 (Adonai: no AL, closed syllable before,
//   R-NAME-AL-CLOSED), NUM 21:7 (Adonai: no AL, vowelled prefix, prefix bet plosive, R-DIVINE-PREFIX-BET), PSA 68:21
//   (Elohim: no AL, vowelled prefix).
// Accent in our engine: the panel's Accent is prefs.accent (the accent's name, '' = blank), which the play path
// (readerChant) passes to the speak generator as accentByName(prefs.accent) (src/core/speak/accents.ts ACCENT_DEFS).
// All 18 Torah items byte for byte at the first run, no engine change. The six Ps 68:21 items were one known diff, the
// same in every accent (tt-6rq1, as the default accent's b36-3): the original keeps the prefix lamed's tsere (`L EY`) and
// sings the name's E1 alone; byte for byte since R-NAME-ELOHIM-PREFIX. Results: docs/OBSERVED.md "reference batch dn1".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { ACCENT_DEFS } from '../../src/core/speak/accents';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SYRIAN = 'Sephardic - Syrian';

type Verse = { v: string; range?: string; first: number; last: number };
const VERSES: Verse[] = [
  { v: 'gen18_14', range: 'GEN18:14-18:14', first: 0, last: 45 },
  { v: 'deu32_6', range: 'DEU32:6-32:6', first: 0, last: 48 },
  { v: 'num21_7', range: 'NUM21:7-21:7', first: 0, last: 81 },
  { v: 'ps68_21', first: 674, last: 705 },
];
const ACCENTS: Array<[string, string]> = [['ashktrad', 'Ashkenazi Traditional'], ['ashkmodern', 'Ashkenazi Modern'], ['sephardi', 'Sephardi'],
  ['sephtrad', 'Sephardi Traditional'], ['ussephardi', 'U.S. Sephardi'], ['galician', 'Galician']];
// the reference's files in item order (README): golden name, sha256, bytes
const FILES: Array<[string, string, number]> = [
  ['dn1-1-gen18_14-ashktrad.txt', '71c7286165ee97ee48df05215b579c59d832ebbeefca844957f5f88ad5f649b2', 1827],
  ['dn1-2-deu32_6-ashktrad.txt', '52a0aa270f43dcba3a5ab9486f97fd36e01148efb9b52c373f52a8e5f2fb555f', 2002],
  ['dn1-3-num21_7-ashktrad.txt', '7844d326ecdc064a07d9f4ee40960bcc6c8db10c9af3ba8ae69d89dddf33d300', 3273],
  ['dn1-4-ps68_21-ashktrad.txt', 'f1675d13139e86b63430408db155a62c8c494397086f2760b3a65d5b769db859', 1445],
  ['dn1-5-gen18_14-ashkmodern.txt', '8d67ac4c4d43bb9eac7d5512605cefd9a24f61213ffffa8a7482b206470d1d91', 1809],
  ['dn1-6-deu32_6-ashkmodern.txt', '61a3cd1c11d3f5a158a60d487ff129ae561a1080f30264abfdf8278306c35e75', 1978],
  ['dn1-7-num21_7-ashkmodern.txt', 'a7e6dd1a504109852ff6d0612ca13693a486cf64b3176e8e2bb28b37d23048d6', 3233],
  ['dn1-8-ps68_21-ashkmodern.txt', '54eca01325f47271efc213e140327518109626108d97c989050f898ff1cd32d1', 1405],
  ['dn1-9-gen18_14-sephardi.txt', '873eb5255b32e6228ddb18ae765224c18947374bf1efce1c1778071a7832fe5e', 1809],
  ['dn1-10-deu32_6-sephardi.txt', '08cfaf9096bc1d7694e8f2cf27aa86f111ec8295b7769ea8f05d658e946a9e3d', 1978],
  ['dn1-11-num21_7-sephardi.txt', 'e8784435dc0dcc75922740f0963d800e708508a0829750284656ab859e1061e1', 3233],
  ['dn1-12-ps68_21-sephardi.txt', 'c655544683518f6f2a248ad836bcfcfba50f9d0e50bd36b53ade37b3e2fb2467', 1394],
  ['dn1-13-gen18_14-sephtrad.txt', 'c31b8b7e30a61b4ef0b964f5b5b06d84bdd26f99a468090eba71d1141cc0f1a5', 1827],
  ['dn1-14-deu32_6-sephtrad.txt', '040dac62d16efb18b5a9b8e5c216ef38ad2ae645fd070af6bd2f07c00892824d', 1995],
  ['dn1-15-num21_7-sephtrad.txt', '0a1b497e637c918341258af46aaa5a15f4e6ec4ab4b6c1e6569a2baf1dd69a0b', 3251],
  ['dn1-16-ps68_21-sephtrad.txt', '3be0d60f53cbdd9ed16db6d38f4dbec5f4b1ccf1a6dbca207536f18830778298', 1403],
  ['dn1-17-gen18_14-ussephardi.txt', 'd827776fabb4454ed4b3dbc4b7302b43a725ba7d108588e06dcf4bc9f0c8014f', 1839],
  ['dn1-18-deu32_6-ussephardi.txt', '47e153352efdd0a0b8cffdd40c2439ab5af648c220f142b2498f1f7ba63b060c', 1999],
  ['dn1-19-num21_7-ussephardi.txt', 'e9af412c9a9d1e0abd367b74dad374064f385151a903395c83d8b2a4fef2e9d8', 3275],
  ['dn1-20-ps68_21-ussephardi.txt', '03c47470c0b2a7e1a9f682a91d2078dd75aba1ba88174bbbc2fb5d6dcf242dd8', 1419],
  ['dn1-21-gen18_14-galician.txt', '2f3b9f800f9286b05074dd453e8571b7375eb7a2073f73877c7c215868482eca', 1835],
  ['dn1-22-deu32_6-galician.txt', 'e7e03c73318e56cb6602adc966646c3a6226db3fae0bed36991508e9453bc5ca', 1978],
  ['dn1-23-num21_7-galician.txt', '87b3214db080f4928051de04f83cfb919b9205e6369a21c6205c81ed64139017', 3257],
  ['dn1-24-ps68_21-galician.txt', 'ec26558cdac8f4ea893cc3353581800abf83257ac7dff65d4e9a041311ed7823', 1419],
];
type Case = Verse & { n: number; k: string; f: string; accent: string; sha: string; bytes: number };
const CASES: Case[] = ACCENTS.flatMap(([a, accent], i) => VERSES.map((v, j) => {
  const n = 4 * i + j + 1;
  if (FILES[n - 1][0] !== `dn1-${n}-${v.v}-${a}.txt`) throw new Error(`item ${n} is ${FILES[n - 1][0]}`);
  return { ...v, n, k: `${n}-${v.v}-${a}`, f: FILES[n - 1][0], accent, sha: FILES[n - 1][1], bytes: FILES[n - 1][2] };
}));
const PSALM = (c: Case) => !c.range;
const caseOf = (n: number) => CASES.find((c) => c.n === n)!;

const ps68 = (): SedrotOption => sedrot.find((r) => r.name === 'Tehillim by Chapter')!.options.find((o) => o.name === 'Tehillim Chapter 68')!;
/** The classic form's Open on an unnamed Torah reading with only Rishon set (as b64). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The app's call for `c` with the panel's Accent `accent` ('' = blank): the Torah items' toolbar Play on the one tab;
 *  the Psalm's Play to end of Verse from 68:21 w1. */
const run = (c: Case, accent = c.accent, style?: string): string => {
  const prefs = { ...DEFAULT_PREFS, accent };
  if (c.range) {
    const o = custom(c.range);
    const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), styleOf(o, style ?? CM), prefs);
    if ('error' in r) throw new Error(r.error);
    return r.chant.text;
  }
  const o = ps68(), t = tabParts(o)[0], l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const key = `${l.rows.findIndex((r) => r.chapter === 68 && r.verse === 21)}.0`;
  const r = readerChant(db, o, t.key, {}, playSpan({ kind: 'mode', mode: 'verse' }, { anchor: key, focus: key }, w.groups, l.nMain),
    styleOf(o, style ?? SYRIAN), prefs);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const unnumbered = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('dn1: the divine name YHWH in the six non-default Accents (one verse each)', () => {
  it('positive control: 24 items, 6 accents x 4 verses, the accents are accents.ts\'s six', () => {
    expect(CASES.length).toBe(24);
    expect(ACCENTS.map(([, a]) => a)).toEqual(ACCENT_DEFS.map((a) => a.name));
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(24);
  });
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}..${c.last}, 1 verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(verseEnds(g)).toBe(1);
    });
  }
  it('positive control: a Torah item opens one Rishon tab of type Torah; the Psalm is Tehillim Chapter 68 in Syrian', () => {
    for (const v of VERSES.filter((x) => x.range)) {
      const o = custom(v.range!);
      expect(tabParts(o).map((t) => `${t.label} ${t.raw}`)).toEqual([`Rishon ${v.range}`]);
      expect([o.type, styleOf(o, CM).name.trim()]).toEqual(['Torah', CM]);
    }
    expect(styleOf(ps68(), SYRIAN).name.trim()).toBe(SYRIAN);
  });
  for (const c of CASES.filter((x) => !PSALM(x))) {
    it(`BYTE GATE: ${c.k} (${c.range}, ${c.accent})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  for (const c of CASES.filter(PSALM)) {
    it(`BYTE GATE (R-NAME-ELOHIM-PREFIX, tt-6rq1): ${c.k} (Ps 68:21, ${c.accent})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('R-NAME-ELOHIM-PREFIX, the marks: the prefix keeps its tsere and the name\'s E1 is a mark of its own, in every accent', () => {
    const at = (n: number) => {
      const c = caseOf(n), o = splitMarks(run(c)).marks, g = splitMarks(golden(c.f)).marks;
      expect(o.length).toBe(g.length);
      return [o[15], o[16], g[15], g[16]];
    };
    const ours = (x: string[]) => [x[0], x[1]];
    expect(at(4)).toEqual(['[:index mark 689][L <0,147>EY<245,147> ]', '[:index mark 690][E1<245,147> ]', '[:index mark 689][L <0,147>EY<245,147> ]', '[:index mark 690][E1<245,147> ]']);
    for (const n of [8, 12, 16]) expect(at(n)).toEqual(at(4));
    expect(ours(at(20))).toEqual(['[:index mark 689][US_LL<0,147>EY<245,147> ]', '[:index mark 690][E1<245,147> ]']);
    expect(ours(at(24))).toEqual(['[:index mark 689][l <0,147>ah<245,147>y <0,147> ]', '[:index mark 690][eh<245,147> ]']);
  });
  it('red: each Torah golden against the blank accent, every other accent, or Moses Gaster is not byte-identical', () => {
    for (const c of CASES.filter((x) => !PSALM(x))) {
      const g = golden(c.f);
      // the blank default is close to Sephardi (docs/M5-ACCENTS.md: the fresh-default 147 config IS Accent Sephardi): our blank
      // call for Gen 18:14 is the Sephardi golden, so blank is no red for the Sephardi items
      const others = ['', ...ACCENTS.map(([, x]) => x)].filter((x) => x !== c.accent && !(x === '' && c.accent === 'Sephardi'));
      for (const a of others) expect(run(c, a) === g, `${c.k} vs '${a}'`).toBe(false);
      expect(run(c, c.accent, 'Sephardic - Moses Gaster(Spanish-Portuguese)') === g, `${c.k} vs Gaster`).toBe(false);
    }
  });
});
