// Oracle helpers over parsed golden marks: syllables, verse segments, counts. Pure.
import type { Mark, NoteMark } from './parse';

export type Syllable = { marks: NoteMark[]; first: number; last: number; vowel: string; stressed: boolean };
export type Segment = { first: number; last: number; marks: Mark[] };
export type Counts = { marks: number; notes: number; rests: number; syllables: number; stressedStarts: number };

/** A syllable is a maximal run of note marks joined by a trailing '-' (melisma). */
export function syllables(marks: Mark[]): Syllable[] {
  const out: Syllable[] = [];
  let cur: NoteMark[] | null = null;
  for (const m of marks) {
    if (m.kind === 'rest') {
      if (cur) throw new Error(`mark ${cur[cur.length - 1].n}: melisma '-' runs into rest mark ${m.n}`);
      continue;
    }
    if (cur) {
      const head = cur[0];
      if (m.vowel !== head.vowel || m.stressed !== head.stressed)
        throw new Error(`mark ${m.n}: melisma continuation ${m.stressed ? "'" : ''}${m.vowel} does not repeat ` +
          `${head.stressed ? "'" : ''}${head.vowel} of mark ${head.n}`);
      cur.push(m);
    } else cur = [m];
    if (!m.continues) {
      out.push({ marks: cur, first: cur[0].n, last: m.n, vowel: cur[0].vowel, stressed: cur[0].stressed });
      cur = null;
    }
  }
  if (cur) throw new Error(`mark ${cur[cur.length - 1].n}: melisma '-' at end of input`);
  return out;
}

/** Verse segments: each ends with a '.' note followed by its rest (the rest is included). */
export function verseSegments(marks: Mark[]): Segment[] {
  const out: Segment[] = [];
  let start = 0;
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    if (m.kind !== 'note' || !m.period) continue;
    const r = marks[i + 1];
    if (!r || r.kind !== 'rest') throw new Error(`mark ${m.n}: sof pasuq note not followed by a rest`);
    out.push({ first: marks[start].n, last: r.n, marks: marks.slice(start, i + 2) });
    start = i + 2;
  }
  if (start < marks.length) throw new Error(`mark ${marks[start].n}: marks after the last sof pasuq`);
  return out;
}

/** Marks with first <= n <= last (marks are numbered 0..N-1 in order, so this is a slice). */
export const markRange = (marks: Mark[], first: number, last: number): Mark[] => marks.slice(first, last + 1);

export function counts(marks: Mark[]): Counts {
  const syl = syllables(marks);
  const notes = marks.filter((m) => m.kind === 'note').length;
  return { marks: marks.length, notes, rests: marks.length - notes, syllables: syl.length,
    stressedStarts: syl.filter((s) => s.stressed).length };
}

/** A speak() string split at its index marks: `head` before mark 0, `marks[N]` = `[:index mark N]…` up to mark N+1. */
export function splitMarks(text: string): { head: string; marks: string[] } {
  const pos: number[] = [];
  const re = /\[:index mark \d+\]/g;
  for (let m = re.exec(text); m; m = re.exec(text)) pos.push(m.index);
  return { head: text.slice(0, pos[0] ?? text.length), marks: pos.map((p, i) => text.slice(p, pos[i + 1] ?? text.length)) };
}

/**
 * The first difference between two speak() strings, by mark, with `context` marks either side (ours vs golden).
 * null when they are byte-identical.
 */
export function firstDiff(ours: string, golden: string, context = 3): { mark: number | 'header'; report: string } | null {
  if (ours === golden) return null;
  const a = splitMarks(ours), b = splitMarks(golden);
  if (a.head !== b.head) return { mark: 'header', report: `header differs\n  ours   ${JSON.stringify(a.head)}\n  golden ${JSON.stringify(b.head)}` };
  const n = Math.max(a.marks.length, b.marks.length);
  let k = 0;
  while (k < n && a.marks[k] === b.marks[k]) k++;
  const lines = [`first differing mark: ${k} (ours ${a.marks.length} marks, golden ${b.marks.length})`];
  for (let i = Math.max(0, k - context); i <= Math.min(n - 1, k + context); i++) {
    const same = a.marks[i] === b.marks[i];
    lines.push(`${same ? ' ' : '≠'} ${i}`);
    lines.push(`    ours   ${JSON.stringify(a.marks[i] ?? '—')}`);
    if (!same) lines.push(`    golden ${JSON.stringify(b.marks[i] ?? '—')}`);
  }
  return { mark: k, report: lines.join('\n') };
}
