// THE ESTHER SPEAK-STRING GATE (M5.2). The original app's raw speak() string for Play on Megillat Esther with all ten
// chapter tabs ticked (one call over EST1:1-10:3, every chapter end inside it), default Esther style
// "Ashkenazic - Binder: No detours " (tropedef megillot.xml: PITCHBEND +4, KEY C Minor, ASSIMILATE_RHYTHM True),
// 207 header: tests/fixtures/golden/m5-2-esther-default.txt (12,520 marks).
// The call as modelled: the option's chapter tabs (tabParts) in order, one speak() call. Each tab ends its chapter
// (END_OF_CHAPTER), and none gets END_OF_ALIYAH: the golden's closing phrase (10:3) is the plain one (red (b)).
// RATCHET (by verse, so one extra mark does not shift every later verse): tests/fixtures/golden/m5-2-esther-known-diffs.json
// lists every verse whose marks differ. A new one fails, and so does a listed one that is fixed or changed. Regenerate
// deliberately with TT_UPDATE_RATCHET=1 and review the diff. Rules: docs/M5-HAFTARAH.md (E1–E8).
import fs from 'node:fs';
import path from 'node:path';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { chapterLength } from '../../src/core/catalog/chapters';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { speakReading, CAPTURE_207, type SpeakPart } from '../../src/core/speak/generate';
import { parseSpeak } from '../../src/core/speak/parse';
import { firstDiff, splitMarks, verseSegments } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const GOLDEN = readEvidence('m5-2-esther-default.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop()!;
const RATCHET = path.resolve(__dirname, '../fixtures/golden/m5-2-esther-known-diffs.json');

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillat Esther')!.options
  .find((o) => o.type === 'Esther')!;
const tabs = tabParts(option);
const style = chosenStyle(styles, styleType(option.type), undefined)!;
const call = (s: Style, o: { endOfAliyah?: boolean; endOfChapter?: boolean } = {}): ReturnType<typeof speakReading> => {
  const parts: SpeakPart[] = tabs.map((t, i) => ({
    rows: expandRange(t.range, db),
    endOfAliyah: o.endOfAliyah === true && i === tabs.length - 1,
    endOfChapter: (o.endOfChapter ?? true) && t.range.to.v === chapterLength(t.range.book, t.range.to.ch),
  }));
  return speakReading(parts, s, { ...CAPTURE_207, ...melodyOptsFor({}, option.type) });
};

type Known = { ref: string; marks: string; at: number; ours: string; golden: string; differing: number; reason?: string; hypothesis?: string };
const body = (g: string) => g.replace(/^\[:index mark \d+\]/, '');
/** Per verse: our events for the verse vs the golden verse segment, by position. */
function verseDiffs(sp: ReturnType<typeof speakReading>): Known[] {
  const ours = splitMarks(sp.text).marks, gold = splitMarks(GOLDEN).marks;
  const segs = verseSegments(parseSpeak(GOLDEN));
  const byVerse = new Map<string, number[]>();
  sp.events.forEach((e, i) => { const k = `${e.verse.chapter}:${e.verse.verse}`; byVerse.set(k, [...(byVerse.get(k) ?? []), i]); });
  const refs = [...byVerse.keys()];
  const out: Known[] = [];
  segs.forEach((s, k) => {
    const idx = byVerse.get(refs[k]) ?? [];
    const n = s.last - s.first + 1;
    let at = -1, differing = 0;
    for (let j = 0; j < Math.max(n, idx.length); j++) {
      const a = idx[j] !== undefined ? body(ours[idx[j]]) : '—', b = j < n ? body(gold[s.first + j]) : '—';
      if (a !== b) { differing++; if (at < 0) at = j; }
    }
    if (differing) out.push({ ref: `est ${refs[k]}`, marks: `golden ${s.first}–${s.last} (${n}), ours ${idx.length}`, at,
      ours: idx[at] !== undefined ? body(ours[idx[at]]) : '—', golden: at < n ? body(gold[s.first + at]) : '—', differing });
  });
  return out;
}
const key = (d: Known) => `${d.ref}|${d.marks}|${d.at}|${d.ours}|${d.golden}|${d.differing}`;

it('positive control: the golden parses to 12,520 marks in 167 verse segments; the call is 10 chapter tabs, 167 verses', () => {
  const marks = parseSpeak(GOLDEN);
  expect(marks).toHaveLength(12520);
  expect(verseSegments(marks)).toHaveLength(167);
  expect(tabs.map((t) => t.label)).toEqual(Array.from({ length: 10 }, (_, i) => `Ch. ${i + 1}`));
  expect(tabs.reduce((n, t) => n + expandRange(t.range, db).length, 0)).toBe(167);
  expect([style.name, style.type, style.pitchbend, style.flags.ASSIMILATE_RHYTHM]).toEqual(['Ashkenazic - Binder: No detours ', 'Esther', 4, 'True']);
});

describe('ratchet vs m5-2-esther-known-diffs.json (by verse)', () => {
  const sp = call(style);
  const got = verseDiffs(sp);
  if (process.env.TT_UPDATE_RATCHET) {
    const old = fs.existsSync(RATCHET) ? (JSON.parse(fs.readFileSync(RATCHET, 'utf8')) as { esther: Known[] }).esther : [];
    const keep = (d: Known) => { const o = old.find((x) => x.ref === d.ref); return o ? { ...d, reason: o.reason, hypothesis: o.hypothesis } : d; };
    fs.writeFileSync(RATCHET, JSON.stringify({ esther: got.map(keep) }, null, 2) + '\n');
  }
  const known = (JSON.parse(fs.readFileSync(RATCHET, 'utf8')) as { esther: Known[] }).esther;
  it('header equal; every known entry is documented', () => {
    expect(splitMarks(sp.text).head).toBe(splitMarks(GOLDEN).head);
    for (const d of known) expect(d.reason && /^R-/.test(d.hypothesis ?? ''), `${d.ref} needs reason + R-* hypothesis`).toBeTruthy();
  });
  it('the verses that differ are exactly the known list (new → fix or list; fixed/changed → update the list)', () => {
    const fresh = got.filter((d) => !known.some((k) => key(k) === key(d)));
    const fixed = known.filter((k) => !got.some((d) => key(k) === key(d)));
    const report = fresh.length ? firstDiff(sp.text, GOLDEN)!.report : '';
    expect(fresh.map(key), `NEW Esther mismatches:\n${report}`).toEqual([]);
    expect(fixed.map(key), 'FIXED or CHANGED: update m5-2-esther-known-diffs.json').toEqual([]);
  });
  it('progress: no verse differs (167 of 167; 6:13 fixed by A11, docs/M5-GATES.md; 9:27 by R-PASEQ-TK, door b65 2), the call byte for byte', () => {
    expect(got.length).toBe(0);
    expect(firstDiff(sp.text, GOLDEN)?.report ?? null).toBeNull();
  });
});

describe('the ratchet goes red (it can fail, at the expected verse)', () => {
  const firstNew = (sp: ReturnType<typeof speakReading>) => {
    const known = (JSON.parse(fs.readFileSync(RATCHET, 'utf8')) as { esther: Known[] }).esther;
    return verseDiffs(sp).find((d) => !known.some((k) => key(k) === key(d)));
  };
  it('red (a): no END_OF_CHAPTER → new diff at 1:22 (the TIPCHA chapter cadence, golden marks 1518–1527)', () => {
    const d = firstNew(call(style, { endOfChapter: false }));
    console.log('red (a):', d);
    expect(d?.ref).toBe('est 1:22');
  });
  it('red (b): END_OF_ALIYAH on the last tab → new diff at 10:3 (MERCHA before TIPCHA, golden mark 12499)', () => {
    const d = firstNew(call(style, { endOfAliyah: true }));
    console.log('red (b):', d);
    expect(d?.ref).toBe('est 10:3');
  });
  it('red (c): ASSIMILATE_RHYTHM off → a new diff in chapter 1', () => {
    const d = firstNew(call({ ...style, flags: { ...style.flags, ASSIMILATE_RHYTHM: 'False' } }));
    console.log('red (c):', d);
    expect(d?.ref).toMatch(/^est 1:/);
  });
});
