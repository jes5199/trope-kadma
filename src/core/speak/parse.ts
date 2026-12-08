// DECtalk speak() string → Mark[]. Pure. The input is the original app's own speak() call (the
// golden oracle; sibling docs/evidence/dectalk-speak-breisheet-rishon{,-207}.txt). Grammar, as
// measured over the whole B'reisheet capture (docs/M2-GOLDEN.md):
//   body   = { cmd | group } ; cmd = "[:" … "]" ; group = "[" phon* term "]"
//   phon   = ["'"] NAME [ ws* "<" ms "," [hz] ">" ]   NAME = [A-Z][A-Z0-9]? (bare names have no <…>)
//   term   = "-" (melisma: next mark is the same syllable) | "." (sof pasuq) | ws*
// Each `[:index mark N]` owns exactly the one group after it. Groups before mark 0 (`[jh-]`) are
// preamble. After the last mark's group only untimed groups (`[JH]`) may follow.
// A group that is exactly `JH<d,>-` is a rest of d ms.

export type Phon = { ph: string; ms: number; hz: number | null; stressed: boolean };
export type NoteMark = {
  n: number; kind: 'note'; phons: Phon[]; vowel: string; ms: number; hz: number; stressed: boolean;
  /** group ends '-': the next mark is the same syllable */ continues: boolean;
  /** group ends '.': sof pasuq */ period: boolean;
};
export type RestMark = { n: number; kind: 'rest'; ms: number };
export type Mark = NoteMark | RestMark;

// NAME may be empty before a timing (golden m461 Psalm 146:1 mark 6 `[<0,147>'<326,147><0,147> ]`: a note with no
// phonemes at all; R-PSALM-EMPTY-SYL in docs/M5-GATES.md)
const PHON = /'?([A-Z][A-Z0-9]?)?(?:\s*<(\d+),(\d*)>)?/y;
const REST = /^JH<(\d+),>-$/;

export function parseGroup(n: number, body: string): Mark {
  const rest = REST.exec(body);
  if (rest) return { n, kind: 'rest', ms: Number(rest[1]) };
  let s = body.replace(/\s+$/, '');
  let continues = false, period = false;
  if (s.endsWith('-')) { continues = true; s = s.slice(0, -1); }
  else if (s.endsWith('.')) { period = true; s = s.slice(0, -1); }
  const phons: Phon[] = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === ' ') { i++; continue; }
    PHON.lastIndex = i;
    const m = PHON.exec(s);
    if (!m || !m[0]) throw new Error(`mark ${n}: cannot parse phoneme group at "${s.slice(i)}" in [${body}]`);
    phons.push({
      ph: m[1] ?? '', ms: m[2] === undefined ? 0 : Number(m[2]),
      hz: m[3] === undefined || m[3] === '' ? null : Number(m[3]), stressed: m[0].startsWith("'"),
    });
    i = PHON.lastIndex;
  }
  const voiced = phons.filter((p) => p.ms > 0 && p.hz !== null);
  if (voiced.length !== 1)
    throw new Error(`mark ${n}: expected exactly one pitched phoneme with ms > 0, found ${voiced.length} in [${body}]`);
  const v = voiced[0];
  return { n, kind: 'note', phons, vowel: v.ph, ms: v.ms, hz: v.hz as number, stressed: v.stressed, continues, period };
}

export function parseSpeak(text: string): Mark[] {
  const marks: Mark[] = [];
  let pending: number | null = null; // mark number still waiting for its group
  let afterLast: string[] = []; // groups seen after the current mark already got its group
  const re = /\[([^\]]*)\]|([^[\s]+)/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[2] !== undefined) throw new Error(`text outside brackets: "${m[2].slice(0, 40)}"`);
    const body = m[1];
    if (body.startsWith(':')) {
      const im = /^:index mark (\d+)$/.exec(body);
      if (!im) {
        if (pending !== null) throw new Error(`mark ${pending}: command [${body}] before its phoneme group`);
        if (marks.length > 0) throw new Error(`mark ${marks.length - 1}: command [${body}] between marks`);
        continue; // header command
      }
      const k = Number(im[1]);
      if (pending !== null) throw new Error(`mark ${pending} has no phoneme group (next is mark ${k})`);
      if (afterLast.length) throw new Error(`mark ${marks.length - 1} has more than one group: [${afterLast[0]}]`);
      if (k !== marks.length) throw new Error(`mark ${k} out of sequence (expected mark ${marks.length})`);
      pending = k;
    } else if (pending !== null) {
      marks.push(parseGroup(pending, body));
      pending = null;
    } else if (marks.length > 0) {
      afterLast.push(body);
    } // else: preamble group before mark 0, e.g. [jh-]
  }
  if (pending !== null) throw new Error(`mark ${pending} has no phoneme group (end of string)`);
  const timed = afterLast.find((g) => g.includes('<'));
  if (timed !== undefined) throw new Error(`mark ${marks.length - 1}: timed group after the last mark: [${timed}]`);
  return marks;
}
