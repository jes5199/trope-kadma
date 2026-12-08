// THE b53 GATE (reference batch 53 item 4, 2026-12-08: tt-handoff/shots/b53/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b53-4-*). TT6 6.0.422, a fresh launch for each capture. Through the app's play path
// (playSpan → readerChant, DEFAULT_PREFS). "Sephardic - Syrian", Tehillim by Chapter > Chapter 65:
//   base   toolbar Play from 65:1 w1 (the whole chapter): marks 0–410
//   probe  the same with a runtime PROBE tropedef: "tropedef Tehillim.xml" with ONE change, KADMA CONTEXT
//          BEFORE="PESIK"'s last NOTE PITCH "e" → "c" (duration 4 kept). Built here from the real file; its sha is the reference's.
//   verse  Play to end of Verse from 65:9 w1 WA/Y.I70YR:)63W.05 (status "M'HUPACH with AZLA LEGARMEH"), base and probe:
//          marks 214–246
// Results: docs/OBSERVED.md "b53".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const options = sedrot.flatMap((r) => r.options);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const PS65: SedrotOption = options.find((o) => o.type === 'Tehillim' && o.name === 'Tehillim Chapter 65')!;
const SYRIAN = 'Sephardic - Syrian';
const TEH = 'tropedef Tehillim.xml';

/** the reference's probe file: the real tropedef with KADMA BEFORE="PESIK"'s last note e → c */
const KADMA_PESIK = /(<TROPE NAME="KADMA"[\s\S]*?<CONTEXT BEFORE="PESIK">[\s\S]*?<NOTE PITCH=")e(" DURATION="4"\/>)/;
const probeText = () => {
  const t = readData(`encodings/${TEH}`);
  if (!KADMA_PESIK.test(t)) throw new Error('KADMA BEFORE=PESIK e4 not found');
  return t.replace(KADMA_PESIK, '$1c$2');
};
const PROBE_SHA = 'e6dd34dad9d8665491f5581b235c9b52fa4a4aaa31c132c0ecb1be064a5c2656';
const baseStyle = (): Style => chosenStyle(styles, styleType(PS65.type), SYRIAN)!;
const probeStyle = (): Style => parseTropedefs(probeText(), TEH).find((s) => s.name === SYRIAN)!;

type Case = { f: string; probe: boolean; req: PlayRequest; at: string; bytes: number; first: number; last: number; sha: string };
const PLAY: PlayRequest = { kind: 'play' }, VERSE: PlayRequest = { kind: 'mode', mode: 'verse' };
const CB: Case = { f: 'b53-4-syrian-ps65-base-play.txt', probe: false, req: PLAY, at: '0.0', bytes: 16111, first: 0, last: 410,
  sha: '28ac69edea4b16ff6e5ecfce76d25bccf861e29bbb4170cf1e9db35f7c1a2975' };
const CP: Case = { ...CB, f: 'b53-4-syrian-ps65-PROBE-play.txt', probe: true, sha: 'dedc45fe10f4d280d748300d476d3fcdf26a984e0b3b475d174df5cf1ffe1019' };
const VB: Case = { f: 'b53-4-syrian-ps65_9-base-verse-from-w1.txt', probe: false, req: VERSE, at: '8.0', bytes: 1431, first: 214, last: 246,
  sha: 'e11ff89d8bbe4a5e4c9d4c6907032e7d239f10287699039788a6a0ca5ac98e64' };
const VP: Case = { ...VB, f: 'b53-4-syrian-ps65_9-PROBE-verse-from-w1.txt', probe: true, sha: '684532bf6a7c5cd4ea0f085457ca0365cd83ea829cb0eeb9e3885c96a6f62bd8' };
const CASES = [CB, CP, VB, VP];

const tab = () => {
  const t = tabParts(PS65).find((x) => x.key === 'R1')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (c: Case, style: Style = c.probe ? probeStyle() : baseStyle()) => {
  const w = tab();
  const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
  const r = readerChant(db, PS65, 'R1', {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b53 4: the four captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last})`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
    });
  }
  it('positive control: the probe tropedef built here is the door\'s file byte for byte, and changes only KADMA BEFORE=PESIK (^d8 d3 e4 → ^d8 d3 c4)', () => {
    expect(sha(probeText())).toBe(PROBE_SHA);
    expect(sha(readData(`encodings/${TEH}`))).not.toBe(PROBE_SHA);
    const notes = (x: Style) => x.tropes.get('KADMA')!.contexts.find((y) => y.attrs.BEFORE === 'PESIK')!.notes.map((n) => `${n.upbeat ? '^' : ''}${n.pitch}${n.duration}`);
    expect([notes(baseStyle()), notes(probeStyle())]).toEqual([['^d8', 'd3', 'e4'], ['^d8', 'd3', 'c4']]);
  });
  it('positive control: base → probe changes only marks 137, 218, 380, each 165 → 131', () => {
    const b = marksOf(golden(CB.f)), p = marksOf(golden(CP.f));
    expect(p.length).toBe(b.length);
    const d = b.map((m, i) => (m === p[i] ? null : markNo(m))).filter((x) => x !== null);
    expect(d).toEqual([137, 218, 380]);
    for (const n of d as number[]) expect(p[n]).toBe(b[n].replace(/,165>/g, ',131>'));
  });
  it('mark numbering: the whole-chapter Play is marks 0–410 (411 marks); the b53 prediction\'s 409/378–379 were in the rule-ON numbering, one mark short from 65:9 on', () => {
    const b = byMark(golden(CB.f));
    // the 65:14 control is the KADMA BEFORE=PESIK pair 379 (d3 on the stress) + 380 (e4 again on the stress): the
    // prediction's 378–379 is the same pair, shifted by the one mark (218) the rule-ON prediction removed at 65:9
    expect([b.get(379), b.get(380)]).toEqual(["[:index mark 379][R <0,147>'IY<978,147>-] ", "[:index mark 380]['IY<652,165>M <0,165> ]"]);
    expect([b.get(136), b.get(137)]).toEqual(["[:index mark 136][AL<0,147>'O <978,147>-] ", "[:index mark 137]['O <652,165>T <0,165> ]"]);
  });
  it('R-MAHPAKH-SHEWA-STRESS is the PASHTA\'s: Ps 65:9 w1 WA/Y.I70YR:)63W.05 (KADMA after its mahpakh) sings the falling c as its own mark (218), as the controls do; ours the same', () => {
    const W = [214, 215, 216, 217, 218, 219];
    for (const c of [CP, VP]) {
      const g = byMark(golden(c.f)), o = byMark(run(c));
      expect(W.map((m) => g.get(m))).toEqual(['[:index mark 214][V <0,147>AH<326,147> ]', '[:index mark 215][YY<0,147>IY<326,147> ]',
        '[:index mark 216][R <0,147>AX<122,147> ]', "[:index mark 217][JH<10,>'U <978,147>-] ", "[:index mark 218]['U <652,131> ]", '[:index mark 219][JH<163,>-]']);
      expect(W.map((m) => o.get(m))).toEqual(W.map((m) => g.get(m)));
    }
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.f.replace(/^b53-4-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
}, 120000);
