// The reference's own summaries of a base-vs-PROBE pair (batches 34, 35, 39), rebuilt from the two speak strings so a test can
// hold the reference's file to the gated bytes. Both formats number the span's verses from 0 (v0 = the tab's first verse); a
// verse ends at its sof pasuq note (`.]`), and the rest after it opens the next verse.
//   verse runs (b34 *-verse-runs.txt, b39 *-verse-runs*.txt): per verse with a change, the pitched marks run-length
//     coded: `466x17` = 17 marks the probe sang at 466, `-x40` = 40 unchanged; rests are left out.
//   per-verse syllables (b35 per-verse-syllables.txt): per verse with a change, every mark: a rest `|`, a changed
//     syllable UPPERCASE<pitch>, an unchanged one lowercase (its phonemes with durations, pitches, stress and
//     punctuation taken out); then `pitchsets {(466,): n, …} verses N` (changed marks per probe pitch set, in order of
//     first appearance, and the span's verse count).
import { splitMarks } from '../../src/core/speak/golden';

type M = { body: string; hz: number[]; probeHz: number[]; changed: boolean; rest: boolean };
const hz = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));

/** the pair's marks, by verse */
export function probeVerses(base: string, probe: string): M[][] {
  const b = splitMarks(base).marks, p = splitMarks(probe).marks;
  if (b.length !== p.length) throw new Error(`base ${b.length} marks, probe ${p.length}`);
  const out: M[][] = [[]];
  b.forEach((bm, i) => {
    const body = p[i].replace(/^\[:index mark \d+\]/, '').trim();
    const x = hz(bm), y = hz(p[i]);
    out[out.length - 1].push({ body, hz: x, probeHz: y, changed: x.join() !== y.join(), rest: /^\[JH<\d+,>-\]$/.test(body) });
    if (/\.\]/.test(body)) out.push([]);
  });
  if (!out[out.length - 1].length) out.pop();
  return out;
}

const set = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);

export function verseRuns(base: string, probe: string): string[] {
  return probeVerses(base, probe).flatMap((v, n) => {
    if (!v.some((m) => m.changed)) return [];
    const runs: [string, number][] = [];
    for (const m of v) {
      if (!m.hz.length) continue;
      const t = m.changed ? set(m.probeHz).join('/') : '-';
      const last = runs[runs.length - 1];
      if (last && last[0] === t) last[1]++; else runs.push([t, 1]);
    }
    return [`v${n} ${runs.map(([t, k]) => `${t}x${k}`).join(' ')}`];
  });
}

/** b42 *-changed-marks.txt: per verse with a change, its label (`label(n)`, verse n from 0), its mark range, and the
 *  changed marks as runs of consecutive mark numbers (rests included in the range, never changed), then the probe pitches
 *  of the changed marks: `14:29  marks 2121..2174  changed 11: 2163-2167 2169-2174  probe pitch 466`. */
export function changedMarks(base: string, probe: string, label: (n: number) => string): string[] {
  const first = Number(/\[:index mark (\d+)\]/.exec(base)![1]);
  let at = first;
  return probeVerses(base, probe).flatMap((v, n) => {
    const from = at; at += v.length;
    const ch = v.flatMap((m, i) => (m.changed ? [from + i] : []));
    if (!ch.length) return [];
    const runs: Array<[number, number]> = [];
    for (const m of ch) { const r = runs[runs.length - 1]; if (r && r[1] === m - 1) r[1] = m; else runs.push([m, m]); }
    const ps = set(v.filter((m) => m.changed).flatMap((m) => m.probeHz));
    return [`${label(n).padEnd(5)}  marks ${from}..${at - 1}  changed ${String(ch.length).padStart(2)}: ${runs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(' ')}  probe pitch ${ps.join('/')}`];
  });
}

export function perVerseSyllables(base: string, probe: string): string[] {
  const vs = probeVerses(base, probe);
  const counts = new Map<string, number>();
  const lines = vs.flatMap((v, n) => {
    if (!v.some((m) => m.changed)) return [];
    const toks = v.map((m) => {
      if (m.rest) return '|';
      const syl = m.body.split(']')[0].replace(/<[^>]*>|[ '\-.[\]]/g, '');
      if (!m.changed) return syl.toLowerCase();
      const ps = set(m.probeHz), k = `(${ps.join(', ')}${ps.length === 1 ? ',' : ''})`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
      return syl.toUpperCase() + ps.map((p) => `<${p}>`).join('');
    });
    return [`v${n}  ${toks.join(' ')}`];
  });
  return [...lines, `pitchsets {${[...counts].map(([k, c]) => `${k}: ${c}`).join(', ')}} verses ${vs.length}`];
}
