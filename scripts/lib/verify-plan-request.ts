// verify-plan's reference request: which batch it writes (tt-orvg). Phase 1 (readings Verified in SOME melody) first; once
// phase 1 proposes nothing (every reading Verified), phase 2's (Common Melody coverage) first batch, so the reference keeps
// working; once phase 2 proposes nothing too, phase 3's (one named melody, Binder by default: tt-nqnm). All empty: no
// request (null), never an undefined batch.
import { resolveBatch } from './verify-plan-names';

/** a batch's reference-time target, minutes: ~60-90, the same for both phases */
export const BATCH_MIN = 60, BATCH_MAX = 90;

export type Batch<P> = { name: string; picks: P[]; min: number };
export type BatchBounds = { min: number; max: number };

/** --batch-min N / --batch-max N (reference minutes) override BATCH_MIN / BATCH_MAX, for bigger reference batches. Both positive,
 *  min <= max; else it throws (the script exits non-zero with the message). */
export function parseBatchBounds(argv: string[]): BatchBounds {
  const flag = (name: string, dflt: number) => {
    const i = argv.indexOf(name);
    if (i < 0) return dflt;
    const raw = argv[i + 1], v = Number(raw);
    if (raw === undefined || raw.trim() === '' || !Number.isFinite(v) || v <= 0) throw new Error(`${name}: a positive number of door minutes, not ${raw ?? '(missing)'}`);
    return v;
  };
  const min = flag('--batch-min', BATCH_MIN), max = flag('--batch-max', BATCH_MAX);
  if (min > max) throw new Error(`--batch-min ${min} > --batch-max ${max}: the minimum must not exceed the maximum`);
  return { min, max };
}

/** the greedy order cut into batches of bounds.min..bounds.max reference minutes (default BATCH_MIN..BATCH_MAX; a pick never
 *  split), named b{first}, b{first+1} … */
export function batchPicks<P>(picks: P[], minOf: (p: P) => number, first: number, bounds: BatchBounds = { min: BATCH_MIN, max: BATCH_MAX }): Batch<P>[] {
  const out: Batch<P>[] = [];
  for (const p of picks) {
    const b = out[out.length - 1], m = minOf(p);
    if (b && b.min + m <= bounds.max || (b && b.min < bounds.min)) { b.picks.push(p); b.min += m; }
    else out.push({ name: `b${first + out.length}`, picks: [p], min: m });
  }
  return out;
}

export type RequestChoice<A, B, C = B> = { phase: 1; K: number; batch: Batch<A> } | { phase: 2; K: number; batch: Batch<B> } | { phase: 3; K: number; batch: Batch<C> } | null;

/** the batch --request writes: a phase-1 batch while phase 1 has any (--request bNN / --request-batch K pick among them);
 *  else phase 2's (the same selectors, its batches labelled from `first` too); else phase 3's (tt-nqnm: the same again);
 *  else null */
export function requestBatch<A, B, C = B>(phase1: Batch<A>[], phase2: Batch<B>[], sel: { label?: string; index?: string }, first: number, phase3: Batch<C>[] = []): RequestChoice<A, B, C> {
  if (phase1.length) { const K = resolveBatch(sel, first, phase1.length); return { phase: 1, K, batch: phase1[K] }; }
  if (phase2.length) { const K = resolveBatch(sel, first, phase2.length); return { phase: 2, K, batch: phase2[K] }; }
  if (phase3.length) { const K = resolveBatch(sel, first, phase3.length); return { phase: 3, K, batch: phase3[K] }; }
  return null;
}

// ── phase 3 (tt-nqnm; jes: "binder, yes"): full coverage in one named melody, Binder by default, once phase 2 (Common
// Melody) proposes nothing. The same greedy, batch bounds and exclusions as phase 2, over that melody's style keys.

/** phase 3's default melody: the style NAME of tropedef.xml, as the original's melody menu lists it (the reference has set
 *  it by this name in earlier batches, Torah and Haftarah alike) */
export const PHASE3_STYLE_DEFAULT = 'Ashkenazic - Binder';

/** --phase3-style NAME (default PHASE3_STYLE_DEFAULT); a flag with no value throws */
export function parsePhase3Style(argv: string[]): string {
  const i = argv.indexOf('--phase3-style');
  if (i < 0) return PHASE3_STYLE_DEFAULT;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith('--') || v.trim() === '') throw new Error(`--phase3-style: a melody style name (e.g. "${PHASE3_STYLE_DEFAULT}"), not ${v ?? '(missing)'}`);
  return v;
}

/** the style keys `${type}|${name}` of phase 3's melody: each reading type in `readingTypes` with a style of exactly
 *  that name (as phase 2 takes every type that has Common Melody). None: it throws, naming the nearest names. */
export function phaseStyleKeys(name: string, styles: readonly { type: string; name: string }[], readingTypes: readonly string[]): string[] {
  const sks = [...new Set(readingTypes)].filter((T) => styles.some((s) => s.type === T && s.name === name)).map((T) => `${T}|${name}`).sort();
  if (!sks.length) {
    const word = name.toLowerCase().replace(/^ashkenazic - /, '').split(/[\s:/-]+/).find((w) => w.length > 2) ?? '';
    const near = [...new Set(styles.filter((s) => readingTypes.includes(s.type) && word && s.name.toLowerCase().includes(word)).map((s) => `"${s.name}"`))];
    throw new Error(`--phase3-style "${name}": no reading type has a melody style of that name${near.length ? ` (did you mean ${near.slice(0, 8).join(', ')}?)` : ''}`);
  }
  return sks;
}

/** a melody's short name in the request's prose: "Ashkenazic - Binder" -> "Binder", "… - Common Melody" -> "Common Melody" */
export const melodyShort = (name: string) => name.replace(/^Ashkenazic - /, '').trim();

export type IntroArgs = {
  phase: 1 | 2 | 3; K: number; n: number; min: number; matrix: number; total: number; N0: number; nToday: number;
  /** phase 1: the info page's count before/after the batch, and by capture */
  nBefore?: number; nAfter?: number; cBefore?: number; cAfter?: number;
  /** phases 2 and 3: the melody's count before/after, of its total */
  before?: number; after?: number; of?: number;
  /** phase 3: its melody's style name, and where phase 2 ended (Common Melody count, of its total) */
  melody?: string; cm?: number; cmOf?: number;
  /** the reference-time model (default the flat one: FLAT_DEFAULT) */
  cost?: CostModel;
};

/** the request's heading line */
export function requestHeading(batch: number, date: string, phase: 1 | 2 | 3, melody?: string): string {
  const what = phase === 1 ? 'readings unlocked per door-hour'
    : phase === 2 ? 'readings Verified in Common Melody per door-hour (plan phase 2)'
      : `readings Verified in ${melodyShort(melody!)} per door-hour (plan phase 3)`;
  return `# Batch ${batch} (${date}), verification captures: ${what}`;
}

// ── the reference-time model (tt-syqu). Reference b196: the original's speak string is complete ~6 s after Play, and the reference no
// longer waits for the playback; from b196 item 3 on every item took ~10.5 min wall clock (launch, picker, melody, shots,
// capture) whatever the reading's length. So a capture costs a flat CAPTURE_MIN_DEFAULT (--capture-min N), a custom
// range that plus RANGE_DIALOG_MIN for the Custom reading dialog (the old model's 5 vs 4 min). --realtime-playback keeps
// the old model (4 min a capture + real-time playback, ranges 5 min; --playback X scales the playback), for timed runs,
// which do wait for the whole Play.

/** reference minutes a speak capture takes, playback not waited for (reference b196: ~10.5 min an item) */
export const CAPTURE_MIN_DEFAULT = 10.5;
/** a custom range's extra reference minutes: the Custom reading dialog (the old model's 5 - 4 min) */
export const RANGE_DIALOG_MIN = 1;
/** the old model (--realtime-playback): overhead minutes besides playback, a range's overhead, playback x audio time */
export const REALTIME_OVERHEAD_MIN = 4, REALTIME_RANGE_OVERHEAD_MIN = 5;

export type CostModel =
  | { kind: 'flat'; capture: number; dialog: number }
  | { kind: 'realtime'; overhead: number; rangeOverhead: number; playback: number };

export const FLAT_DEFAULT: CostModel = { kind: 'flat', capture: CAPTURE_MIN_DEFAULT, dialog: RANGE_DIALOG_MIN };
export const REALTIME_DEFAULT: CostModel = { kind: 'realtime', overhead: REALTIME_OVERHEAD_MIN, rangeOverhead: REALTIME_RANGE_OVERHEAD_MIN, playback: 1 };

/** --capture-min N (flat, default CAPTURE_MIN_DEFAULT) | --realtime-playback [--playback X]. A bad value, --capture-min
 *  with --realtime-playback, or --playback without it throws (the script exits 2 with the message). */
export function parseCostModel(argv: string[]): CostModel {
  const num = (name: string) => {
    const i = argv.indexOf(name);
    if (i < 0) return undefined;
    const raw = argv[i + 1], v = Number(raw);
    if (raw === undefined || raw.trim() === '' || !Number.isFinite(v) || v < 0 || (name === '--capture-min' && v === 0)) throw new Error(`${name}: a ${name === '--capture-min' ? 'positive number of door minutes' : 'number >= 0'}, not ${raw ?? '(missing)'}`);
    return v;
  };
  const capture = num('--capture-min'), playback = num('--playback');
  if (argv.includes('--realtime-playback')) {
    if (capture !== undefined) throw new Error('--capture-min and --realtime-playback: choose one door-time model');
    return { ...REALTIME_DEFAULT, playback: playback ?? 1 } as CostModel;
  }
  if (playback !== undefined) throw new Error('--playback scales the real-time model: give it with --realtime-playback');
  return { kind: 'flat', capture: capture ?? CAPTURE_MIN_DEFAULT, dialog: RANGE_DIALOG_MIN };
}

/** a capture's reference minutes: flat, or (realtime) overhead + playback x its audio seconds */
export function captureMinutes(m: CostModel, audioSec: number, range = false): number {
  if (m.kind === 'flat') return m.capture + (range ? m.dialog : 0);
  return (range ? m.rangeOverhead : m.overhead) + m.playback * audioSec / 60;
}

/** a number of minutes as the request writes it: whole, or one decimal (10.5) */
const minStr = (x: number) => (Number.isInteger(x) ? `${x}` : x.toFixed(1));
/** an item's reference minutes in the request, "(~N min)": the old model rounds to whole minutes (byte-identical), the flat
 *  one keeps its decimal (10.5, a range 11.5) */
export const itemMinutes = (m: CostModel, min: number) => (m.kind === 'realtime' ? min.toFixed(0) : minStr(Math.round(min * 10) / 10));

/** the cost model in the plan's prose (the calibration line) */
export function costModelText(m: CostModel): string {
  return m.kind === 'flat'
    ? `door minutes = ${minStr(m.capture)} min a capture, playback not waited for (door b196); custom ranges +${minStr(m.dialog)} min for the dialog; --realtime-playback for the old model`
    : `door minutes = ${m.overhead} min overhead + ${m.playback} x the call's audio time; ranges ${m.rangeOverhead} min overhead`;
}

const DOOR_TIME = (min: number, m: CostModel) => m.kind === 'realtime'
  ? `Door time ~${min.toFixed(0)} min (our estimate: 4 min a capture + real-time playback; custom ranges 5 min).`
  : `Door time ~${min.toFixed(0)} min (our estimate: ~${minStr(m.capture)} min a capture, playback not waited for; custom ranges ~${minStr(m.capture + m.dialog)} min).`;
const PLUS_MATRIX = (m: number) => `plus ${m} matrix speech cell${m === 1 ? '' : 's'} (listed below), if the original matches our call; a difference is a finding (tell us where: the first differing mark).`;
const PHASE1_DONE = (a: IntroArgs) => `${a.N0 === a.total ? 'every catalogue reading is Verified in some melody' : 'phase 1 proposes no capture (the readings left wait on our fix)'} (${a.N0} of ${a.total}${a.N0 !== a.nToday ? `, counting the batch in flight as byte-exact: today ${a.nToday}` : ''})`;
const NTH = (K: number) => (K ? `Batch ${K + 1}` : 'The first batch');
const AFTER_BEFORE = (K: number) => (K ? ` (after the batch${K > 1 ? 'es' : ''} before it)` : '');

/** the request's first paragraph (phase 1, 2 or 3) */
export function requestIntro(a: IntroArgs): string {
  if (a.phase === 1)
    return `HIGH priority. ${NTH(a.K)} of the greedy plan in docs/verify-plan.md (scripts/verify-plan.ts): each capture is a reading played WHOLE in one melody, so that its every verse is recorded and every other catalogue reading that sings those verses the same way is Verified too. Together these ${a.n} captures should take the info page's count from ${a.nBefore}${AFTER_BEFORE(a.K)} to ${a.nAfter} of ${a.total} readings (by capture ${a.cBefore} -> ${a.cAfter})${!a.K && a.N0 !== a.nToday ? ` (counting the batch in flight as byte-exact: today ${a.nToday})` : ''}, if the original matches our call; a difference is a finding (tell us where: the first differing mark). ${DOOR_TIME(a.min, a.cost ?? FLAT_DEFAULT)}`;
  if (a.phase === 2)
    return `HIGH priority. ${NTH(a.K)} of phase 2 of the plan in docs/verify-plan.md (scripts/verify-plan.ts). Phase 1 is done: ${PHASE1_DONE(a)}. Phase 2 is full coverage, Common Melody first: each capture is a reading played WHOLE in Common Melody, so that every other catalogue reading that sings those verses the same way is Verified in Common Melody too. Together these ${a.n} captures should raise readings Verified in Common Melody from ${a.before}${AFTER_BEFORE(a.K)} to ${a.after} of ${a.of}, ${PLUS_MATRIX(a.matrix)} ${DOOR_TIME(a.min, a.cost ?? FLAT_DEFAULT)}`;
  const m = melodyShort(a.melody!);
  return `HIGH priority. ${NTH(a.K)} of phase 3 of the plan in docs/verify-plan.md (scripts/verify-plan.ts). Phases 1 and 2 are done: ${PHASE1_DONE(a)}, and phase 2 (Common Melody) proposes no capture (${a.cm} of ${a.cmOf} readings Verified in Common Melody, counting the batches in flight as byte-exact; the rest wait on our fix or on a picker row). Phase 3 is full coverage in ${m}: each capture is a reading played WHOLE in the melody "${a.melody}" (set for the item's reading type, Torah or Haftarah), so that every other catalogue reading that sings those verses the same way is Verified in ${m} too. Together these ${a.n} captures should raise readings Verified in ${m} from ${a.before}${AFTER_BEFORE(a.K)} to ${a.after} of ${a.of}, ${PLUS_MATRIX(a.matrix)} ${DOOR_TIME(a.min, a.cost ?? FLAT_DEFAULT)}`;
}

/** the request's last line, after "Matrix: …. " */
export function requestValidation(a: IntroArgs): string {
  if (a.phase === 1) return `N ${a.nBefore} -> ${a.nAfter} of ${a.total}`;
  if (a.phase === 2) return `readings Verified in Common Melody ${a.before} -> ${a.after} of ${a.of} (N stays ${a.N0} of ${a.total})`;
  return `readings Verified in ${melodyShort(a.melody!)} ${a.before} -> ${a.after} of ${a.of} (N stays ${a.N0} of ${a.total}, Common Melody ${a.cm} of ${a.cmOf})`;
}
