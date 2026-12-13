// THE b118a GATE (reference batch 118a, 2026-12-12: tt-handoff/shots/b118a/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b118a-*). Asked to settle b118 item 2's second difference (bead tt-nhk9): Gen 20:17
// W:/)AM:HOTF73Y/W sounds its shewa in the original. Is that every shewa before a He with holam, or narrower? Two custom
// readings, one verse each, a fresh launch, Readings > Custom readings, the range in the first slot only
// (b118a-N-dialog.png), Open, "Ashkenazic - Common Melody" (b118a-N-style.png), toolbar Play from w1, one speak call:
//   1  DEU28:28-28:28, type Torah, the Rishon slot           1,256 B  marks 0..29   W./B:/TIM:HOWN  `T IYM | H 'O`: silent
//   2  JER46:9-46:9, type Haftarah, Reading 1               2,491 B  marks 0..63   W:/HIT:HOL:LW.  `H IYT | H O`: silent
// Both silent after a hiriq: not "He with holam". The rule is R-SHEWA-PATACH-HE-HOLAM (syllabify.ts W7h; docs/EXCEPTIONS.md
// E41): after a patach. Results: docs/OBSERVED.md "reference batch 118a".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx, SHEWA_PATACH_HE_HOLAM } from '../../src/core/syllables/syllabify';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad', ROSOWSKY = 'Ashkenazic - Rosowsky';
/** The classic Custom readings form's Open, unnamed, only the first slot set (b118a-N-dialog.png). */
const custom = (type: 'torah' | 'haftarah', range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type, slots: type === 'torah' ? { KOHEN: range } : { R1: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
const play = (o: SedrotOption, style: Style = styleOf(o, CM)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksAt = (s: string, ns: number[]) => { const m = splitMarks(s).marks; return ns.map((n) => m[n]); };
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const withRule = <T>(on: boolean, f: () => T, male = false): T => {
  SHEWA_PATACH_HE_HOLAM.on = on; SHEWA_PATACH_HE_HOLAM.male = male;
  try { return f(); } finally { SHEWA_PATACH_HE_HOLAM.on = true; SHEWA_PATACH_HE_HOLAM.male = false; }
};

const CASES = [
  { k: '1-custom-deu28', f: 'b118a-1-custom-deu28.txt', type: 'torah' as const, slot: 'KOHEN', range: 'DEU28:28-28:28', next: 'DEU28:29-28:29', other: ROSOWSKY,
    bytes: 1256, last: 29, sha: '3647351ebbf24e3aca3a65533630299946b65b3397ae5422106f7ea040e84e00',
    /** W./B:/TIM:HOWN: `T IYM | H 'O | 'O N` */ word: [22, 23, 24] },
  { k: '2-custom-jer46', f: 'b118a-2-custom-jer46.txt', type: 'haftarah' as const, slot: 'R1', range: 'JER46:9-46:9', next: 'JER46:10-46:10', other: CHABAD,
    bytes: 2491, last: 63, sha: 'd8ede670b5cef171f6533359b4d89aaf0629bd814d5179fe117887fc4e3442d4',
    /** W:/HIT:HOL:LW.: `V AX | H IYT | H O | L AX | L 'U` */ word: [8, 9, 10, 11, 12] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;

describe('b118a: Deu 28:28 and Jer 46:9 as custom ranges in Common Melody (R-SHEWA-PATACH-HE-HOLAM, E41)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, one verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(1);
    });
    it(`positive control: the custom ${c.type} reading opens one tab, ${c.slot}=${c.range}, in Common Melody`, () => {
      const o = custom(c.type, c.range);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`${c.slot}=${c.range}`]);
      expect(styleOf(o, CM).name.trim()).toBe(CM);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(custom(c.type, c.range)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
    it(`red: ${c.k} against the next verse, another melody, and a one-byte change is not byte-identical`, () => {
      const g = golden(c.f);
      expect(play(custom(c.type, c.next)) === g).toBe(false);
      const o = custom(c.type, c.range);
      // (Chabad's Torah melody sings Deu 28:28 exactly as Common Melody: Rosowsky is the Torah neighbour)
      expect(styleOf(o, c.other).name.trim()).toBe(c.other);
      expect(play(o, styleOf(o, c.other)) === g).toBe(false);
      const call = play(o), flipped = call.slice(0, 500) + (call[500] === 'A' ? 'B' : 'A') + call.slice(501);
      expect(report(call, g)).toBe('byte-identical');
      expect(report(flipped, g)).not.toBe('byte-identical');
    });
  }
  it('the shewa before a He with holam is silent after a hiriq, in both goldens and in ours (not a "He with holam" rule)', () => {
    const d = caseOf('1-custom-deu28'), j = caseOf('2-custom-jer46');
    expect(marksAt(golden(d.f), d.word).map((m) => m.replace(/<[0-9,]*>/g, ''))).toEqual(
      ['[:index mark 22][T IYM  ]', "[:index mark 23][H 'O -] ", "[:index mark 24]['O N  ]"]);
    expect(marksAt(golden(j.f), j.word).map((m) => m.replace(/<[0-9,]*>/g, ''))).toEqual(
      ['[:index mark 8][V AX ]', '[:index mark 9][H IYT  ]', '[:index mark 10][H O  ]', '[:index mark 11][L AX ]', "[:index mark 12][L 'U -] "]);
    for (const c of CASES) expect(marksAt(play(custom(c.type, c.range)), c.word), c.k).toEqual(marksAt(golden(c.f), c.word));
  });
  // with the holam male allowed too, the rule reaches 2Sa 6:20 )AM:HO74WT, which golden b113-3 (Sh'mini
  // haftarah, Rosowsky) sings silent: the holam haser condition is what keeps speak-b113 byte for byte
  it('red: the holam haser condition. Golden b113-3 sings 2Sa 6:20 )AM:HO74WT silent (`JH AH M | H \'O`, marks 1377-1378); with the holam male allowed the rule would reach it', () => {
    const g = splitMarks(golden('b113-3-shmini-haf-ashk.txt')).marks.slice(1377, 1379);
    expect(g).toEqual(['[:index mark 1377][JH<10,>AH<326,220>M <0,220> ]', "[:index mark 1378][H <0,220>'O <245,220>-] "]);
    const words = tokenizeVerse(db.verse('2sa', 6, 20)!.text), ctx = { lastWordOfVerse: false, ...bookSylCtx('2sa') };
    const snd = (male: boolean) => words.map((x) => withRule(true, () => analyzeWord(x, ctx).chars.map((c) => c.sound).join('|'), male)).join(' ');
    expect(snd(true)).not.toBe(snd(false));
    expect(snd(false)).toBe(words.map((x) => withRule(false, () => analyzeWord(x, ctx).chars.map((c) => c.sound).join('|'))).join(' '));
    expect(SHEWA_PATACH_HE_HOLAM).toEqual({ on: true, male: false });
  });
  it('reach: every word of the data, R-SHEWA-PATACH-HE-HOLAM on vs off: the two )AM:HOT words with a holam haser alone (not 2Sa 6:20 )AM:HO74WT)', () => {
    const changed: string[] = [];
    for (const v of db.verses) {
      const words = tokenizeVerse(v.text);
      const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
      words.forEach((w, wi) => {
        const ctx = { lastWordOfVerse: wi === lastWord, ...bookSylCtx(v.book) };
        const snd = (on: boolean) => withRule(on, () => analyzeWord(w, ctx).chars.map((c) => c.sound).join('|'));
        if (snd(true) !== snd(false)) changed.push(`${v.book} ${v.chapter}:${v.verse}`);
      });
    }
    expect(changed).toEqual(['gen 20:17', 'neh 7:67']);
    expect(SHEWA_PATACH_HE_HOLAM).toEqual({ on: true, male: false });
  });
}, 600000);
