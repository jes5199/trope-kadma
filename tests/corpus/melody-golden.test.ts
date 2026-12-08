// THE GOLDEN GATE (plan Task 10, Revision 1). The melody engine on B'reisheet (option "Shabbat", each part as one
// call, END_OF_ALIYAH at its end), Ashkenazic - Common Melody / Torah, bpm 46, against the golden DECtalk string,
// mark by mark: kind; notes hz, ms and syllable membership (`continues`); rests ms.
// HARD GATE: Gen 1:1–2:3, all 1,832 marks (1,589 notes, 243 rests), no allowlist, in both captured configs.
// RATCHET: Gen 2:4–6:8 against tests/fixtures/golden/m2-known-diffs.json#melody (a new diff fails, a fixed one must be deleted).
import fs from 'node:fs'; import path from 'node:path';
import { loadCorpus, runEngine, runParts, gateReport, type Corpus, type MarkDiff } from '../../scripts/lib/melody-golden';

const GATE = 34; // verses 1:1–2:3
const c207 = loadCorpus('dectalk-speak-breisheet-rishon-207.txt');
const c147 = loadCorpus('dectalk-speak-breisheet-rishon.txt');
const run207 = runEngine(c207, { voiceAdj: 0, bpm: 46 });
const gate = (runs: ReturnType<typeof runEngine>) => gateReport(runs.slice(0, GATE));

it('positive control: 146 verses; 1:1–2:3 = 1,832 marks (1,589 notes, 243 rests); 1:1–6:8 = 7,644', () => {
  expect(run207.length).toBe(146);
  const marks = run207.slice(0, GATE).flatMap((r) => r.v.marks);
  expect([marks.length, marks.filter((m) => m.kind === 'note').length, marks.filter((m) => m.kind === 'rest').length]).toEqual([1832, 1589, 243]);
  expect(run207.reduce((a, r) => a + r.v.marks.length, 0)).toBe(7644);
  expect(run207.slice(0, GATE).reduce((a, r) => a + r.events.length, 0)).toBeGreaterThan(0);
});

it('HARD GATE (207 config, voiceAdj 0): Gen 1:1–2:3, every one of 1,832 marks equal', () => {
  const g = gate(run207);
  expect(g.diffs.length, g.table).toBe(0);
});
it('HARD GATE (147 config, voiceAdj −6): Gen 1:1–2:3, every one of 1,832 marks equal', () => {
  const g = gate(runEngine(c147, { voiceAdj: -6, bpm: 46 }));
  expect(g.diffs.length, g.table).toBe(0);
});

describe('ratchet vs m2-known-diffs.json#melody (Gen 2:4–6:8)', () => {
  type Known = MarkDiff & { ref: string; reason?: string; hypothesis?: string };
  const known = (JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/golden/m2-known-diffs.json'), 'utf8')) as { melody: Known[] }).melody;
  it('every known entry is documented', () => {
    for (const d of known) expect(d.reason && /^R-/.test(d.hypothesis ?? ''), `${d.ref} mark ${d.mark} needs reason + R-* hypothesis`).toBeTruthy();
  });
  it('Gen 2:4–6:8: mismatching marks equal the known list', () => {
    const got = gateReport(run207.slice(GATE));
    const key = (d: { mark: number; field: string; ours: string; golden: string }) => `${d.mark}|${d.field}|${d.ours}|${d.golden}`;
    const fresh = got.diffs.filter((d) => !known.some((k) => key(k) === key(d)));
    const fixed = known.filter((k) => !got.diffs.some((d) => key(k) === key(d)));
    expect(fresh.map(key), `NEW melody mismatches (fix them, or list them with a reason + R-* hypothesis):\n${got.table}`).toEqual([]);
    expect(fixed.map(key), 'FIXED: delete these entries from m2-known-diffs.json#melody').toEqual([]);
  });
  it('the ratchet is currently empty: all 5,812 marks of 2:4–6:8 equal too (both configs)', () => {
    expect(gateReport(run207.slice(GATE)).diffs.length).toBe(0);
    expect(gateReport(runEngine(c147, { voiceAdj: -6, bpm: 46 }).slice(GATE)).diffs.length).toBe(0);
  });
});

describe('the gate goes red (it can fail, at the expected mark)', () => {
  it('red (a): TIPCHA DEFAULT notes swapped in memory → FAIL at mark 2', () => {
    const style = structuredClone(c207.style);
    const tip = style.tropes.get('TIPCHA')!.contexts.find((x) => x.attrs.DEFAULT === 'TRUE')!;
    [tip.notes[1], tip.notes[2]] = [tip.notes[2], tip.notes[1]];
    const bad: Corpus = { ...c207, style };
    const g = gate(runEngine(bad, { voiceAdj: 0, bpm: 46 }));
    expect(g.firstMark).toBe(2);
  });
  it('red (b): bpm 47 → FAIL at mark 0', () => {
    const g = gate(runEngine(c207, { voiceAdj: 0, bpm: 47 }));
    expect(g.firstMark).toBe(0);
    expect(g.table).toMatch(/^first divergence: mark 0 /);
  });
  it('red (c): the wrong voice adjustment (147 string, voiceAdj 0) → FAIL at mark 0 on hz', () => {
    const g = gate(runEngine(c147, { voiceAdj: 0, bpm: 46 }));
    expect(g.firstMark).toBe(0);
    expect(g.diffs[0].field).toBe('hz');
  });
});

it('no engine diagnostics anywhere in Gen 1:1–6:8 (no unknown duration, missing trope, fallback, unfilled syllable)', () =>
  expect(runParts(c207, { voiceAdj: 0, bpm: 46 }).flatMap((p) => p.trace.diag)).toEqual([]));

it('(UNVERIFIED R-CTX) multi-context collisions in 1:1–6:8: exactly the three known MUNACH sites, where document order and most-attributes agree', () => {
  const sites: string[] = [];
  for (const p of runParts(c207, { voiceAdj: 0, bpm: 46 })) p.trace.units.forEach((u, i) => {
    const s = p.trace.selections[i];
    if (s && s.matched.length > 1) {
      const def = c207.style.tropes.get(s.trope)!;
      const n = (j: number) => Object.keys(def.contexts[j].attrs).length;
      const most = [...s.matched].sort((a, b) => n(b) - n(a) || a - b)[0];
      sites.push(`${u.verse.chapter}:${u.verse.verse} w${u.word} ${u.name} ${s.matched.join(',')} ${most === s.matched[0] ? 'same' : 'DIFFERS'}`);
    }
  });
  expect(sites).toEqual(['3:3 w2 MUNACH 2,3 same', '3:17 w3 MUNACH 2,3 same', '6:4 w3 MUNACH 2,3 same']);
});
