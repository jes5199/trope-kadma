// scripts/lib/verify-plan-request.ts: the reference request comes from phase 2 once phase 1 is done (tt-orvg), and from
// phase 3 (one named melody, Binder by default) once phase 2 is done too (tt-nqnm).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BATCH_MAX, BATCH_MIN, batchPicks, parseBatchBounds, requestBatch, parsePhase3Style, phaseStyleKeys, melodyShort, requestHeading,
  requestIntro, requestValidation, PHASE3_STYLE_DEFAULT } from '../../scripts/lib/verify-plan-request';
import * as VPR from '../../scripts/lib/verify-plan-request';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES } from '../../src/core/melody/styles';

type P = { id: string; min: number };
const picks = (n: number, min: number, tag: string): P[] => Array.from({ length: n }, (_, i) => ({ id: `${tag}${i}`, min }));
const minOf = (p: P) => p.min;

describe('batches of 60-90 door minutes', () => {
  it('cuts the greedy order at BATCH_MAX, never leaves a batch under BATCH_MIN unless it is the last', () => {
    const b = batchPicks(picks(10, 20, 'x'), minOf, 128); // 200 min: 80 + 80 + 40
    expect(b.map((x) => [x.name, x.picks.length, x.min])).toEqual([['b128', 4, 80], ['b129', 4, 80], ['b130', 2, 40]]);
    expect(b.slice(0, -1).every((x) => x.min >= BATCH_MIN && x.min <= BATCH_MAX)).toBe(true);
  });
  it('an empty plan has no batch', () => expect(batchPicks([], minOf, 128)).toEqual([]));
  it('bigger bounds (--batch-min 120 --batch-max 180) make bigger batches', () => {
    const b = batchPicks(picks(10, 20, 'x'), minOf, 128, { min: 120, max: 180 }); // 200 min: 180 + 20
    expect(b.map((x) => [x.name, x.picks.length, x.min])).toEqual([['b128', 9, 180], ['b129', 1, 20]]);
  });
});

describe('--batch-min / --batch-max', () => {
  it('defaults to BATCH_MIN..BATCH_MAX', () => expect(parseBatchBounds(['--first-batch', '7'])).toEqual({ min: BATCH_MIN, max: BATCH_MAX }));
  it('overrides either bound', () => {
    expect(parseBatchBounds(['--batch-min', '120', '--batch-max', '180'])).toEqual({ min: 120, max: 180 });
    expect(parseBatchBounds(['--batch-max', '150'])).toEqual({ min: BATCH_MIN, max: 150 });
    expect(parseBatchBounds(['--batch-min', '75'])).toEqual({ min: 75, max: BATCH_MAX });
  });
  it('red: rejects a non-positive, non-numeric or missing value, and min > max', () => {
    expect(() => parseBatchBounds(['--batch-min', '0'])).toThrow(/--batch-min/);
    expect(() => parseBatchBounds(['--batch-max', '-5'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-max', 'lots'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-max'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-min', '100'])).toThrow(/--batch-min 100 > --batch-max 90/);
    expect(() => parseBatchBounds(['--batch-min', '200', '--batch-max', '150'])).toThrow(/>/);
  });
});

describe('the request batch', () => {
  const p1 = batchPicks(picks(6, 20, 'one'), minOf, 128);
  const p2 = batchPicks(picks(9, 25, 'two'), minOf, 128);
  it('phase 1 while it has a batch (the old behaviour)', () => {
    const r = requestBatch(p1, p2, {}, 128);
    expect(r?.phase).toBe(1);
    expect(r?.batch.picks[0].id).toBe('one0');
    expect(requestBatch(p1, p2, { label: 'b129' }, 128)?.batch.picks[0].id).toBe('one4');
  });
  it('red: phase 1 empty (every reading Verified): the request is phase 2\'s first batch, not undefined', () => {
    const r = requestBatch<P, P>([], p2, {}, 128);
    expect(r).not.toBeNull();
    expect(r!.phase).toBe(2);
    expect(r!.K).toBe(0);
    expect(r!.batch.name).toBe('b128');
    expect(r!.batch.picks.map((p) => p.id)).toEqual(['two0', 'two1', 'two2']); // 75 min (a 4th would be 100)
    expect(requestBatch<P, P>([], p2, { label: 'b129' }, 128)!.batch.picks[0].id).toBe('two3');
  });
  it('both phases empty: no request (null), never an undefined batch', () => {
    expect(requestBatch<P, P>([], [], {}, 128)).toBeNull();
  });
});

describe('phase 3: the request once phases 1 and 2 propose none (tt-nqnm)', () => {
  const p2 = batchPicks(picks(9, 25, 'two'), minOf, 196);
  const p3 = batchPicks(picks(5, 40, 'three'), minOf, 196, { min: 150, max: 180 });
  it('red: phases 1 and 2 empty, phase 3 has batches: the request is phase 3\'s first batch, not null', () => {
    const r = requestBatch<P, P, P>([], [], {}, 196, p3);
    expect(r).not.toBeNull();
    expect(r!.phase).toBe(3);
    expect(r!.K).toBe(0);
    expect(r!.batch.name).toBe('b196');
    expect(r!.batch.picks.map((p) => p.id)).toEqual(['three0', 'three1', 'three2', 'three3']); // 160 min (a 5th: 200)
    expect(requestBatch<P, P, P>([], [], { label: 'b197' }, 196, p3)!.batch.picks[0].id).toBe('three4');
  });
  it('phase 3 is not proposed while phase 2 still has captures (nor while phase 1 has)', () => {
    expect(requestBatch<P, P, P>([], p2, {}, 196, p3)!.phase).toBe(2);
    expect(requestBatch<P, P, P>([], p2, {}, 196, p3)!.batch.picks[0].id).toBe('two0');
    expect(requestBatch<P, P, P>(batchPicks(picks(2, 20, 'one'), minOf, 196), p2, {}, 196, p3)!.phase).toBe(1);
  });
  it('every phase empty: still null', () => expect(requestBatch<P, P, P>([], [], {}, 196, [])).toBeNull());
});

describe('the request text', () => {
  // byte for byte as the request file has them: b126 (phase 1, a batch in flight) and b195 (phase 2), as written by the
  // planner before phase 3 existed ($TT_HANDOFF/requests/js-verification-batch-6.md)
  // (tt-syqu) the old reference-time model, under its flag --realtime-playback
  const OLD = () => VPR.parseCostModel(['--realtime-playback']);
  it('phase 1 stays byte-identical (b126) under --realtime-playback', () => {
    const a = { phase: 1 as const, K: 0, n: 6, min: 71, matrix: 1, total: 1075, N0: 1072, nToday: 1071, nBefore: 1072, nAfter: 1072, cBefore: 630, cAfter: 632, cost: OLD() };
    expect(requestHeading(126, '2026-12-13', 1)).toBe('# Batch 126 (2026-12-13), verification captures: readings unlocked per door-hour');
    expect(requestIntro(a)).toBe('HIGH priority. The first batch of the greedy plan in docs/verify-plan.md (scripts/verify-plan.ts): each capture is a reading played WHOLE in one melody, so that its every verse is recorded and every other catalogue reading that sings those verses the same way is Verified too. Together these 6 captures should take the info page\'s count from 1072 to 1072 of 1075 readings (by capture 630 -> 632) (counting the batch in flight as byte-exact: today 1071), if the original matches our call; a difference is a finding (tell us where: the first differing mark). Door time ~71 min (our estimate: 4 min a capture + real-time playback; custom ranges 5 min).');
    expect(requestValidation(a)).toBe('N 1072 -> 1072 of 1075');
  });
  it('phase 2 stays byte-identical (b195) under --realtime-playback', () => {
    const a = { phase: 2 as const, K: 0, n: 3, min: 211, matrix: 0, total: 1075, N0: 1075, nToday: 1075, before: 839, after: 842, of: 846, cost: OLD() };
    expect(requestHeading(195, '2026-12-19', 2, PHASE3_STYLE_DEFAULT)).toBe('# Batch 195 (2026-12-19), verification captures: readings Verified in Common Melody per door-hour (plan phase 2)');
    expect(requestIntro(a)).toBe('HIGH priority. The first batch of phase 2 of the plan in docs/verify-plan.md (scripts/verify-plan.ts). Phase 1 is done: every catalogue reading is Verified in some melody (1075 of 1075). Phase 2 is full coverage, Common Melody first: each capture is a reading played WHOLE in Common Melody, so that every other catalogue reading that sings those verses the same way is Verified in Common Melody too. Together these 3 captures should raise readings Verified in Common Melody from 839 to 842 of 846, plus 0 matrix speech cells (listed below), if the original matches our call; a difference is a finding (tell us where: the first differing mark). Door time ~211 min (our estimate: 4 min a capture + real-time playback; custom ranges 5 min).');
    expect(`Validation: ${requestValidation(a)} if every capture is byte-exact.`).toBe('Validation: readings Verified in Common Melody 839 -> 842 of 846 (N stays 1075 of 1075) if every capture is byte-exact.');
  });
  it('phase 3 names the melody exactly as the menu lists it, and counts in it', () => {
    const a = { phase: 3 as const, K: 0, n: 4, min: 165, matrix: 1, total: 1075, N0: 1075, nToday: 1075, before: 300, after: 340, of: 846, melody: 'Ashkenazic - Binder', cm: 842, cmOf: 846 };
    expect(requestHeading(196, '2026-12-19', 3, 'Ashkenazic - Binder')).toBe('# Batch 196 (2026-12-19), verification captures: readings Verified in Binder per door-hour (plan phase 3)');
    const t = requestIntro(a);
    expect(t).toMatch(/^HIGH priority\. The first batch of phase 3 of the plan/);
    expect(t).toContain('played WHOLE in the melody "Ashkenazic - Binder"');
    expect(t).toContain('842 of 846 readings Verified in Common Melody');
    expect(t).toContain('raise readings Verified in Binder from 300 to 340 of 846, plus 1 matrix speech cell (listed below)');
    expect(t).toContain('Door time ~165 min');
    expect(requestValidation(a)).toBe('readings Verified in Binder 300 -> 340 of 846 (N stays 1075 of 1075, Common Melody 842 of 846)');
    expect(requestIntro({ ...a, K: 2, before: 360 })).toContain('Batch 3 of phase 3');
    expect(requestIntro({ ...a, K: 2, before: 360 })).toContain('from 360 (after the batches before it) to 340');
    expect(melodyShort('Ashkenazic - Common Melody')).toBe('Common Melody');
  });
});

describe('the door-time model (tt-syqu): flat ~10.5 min a capture, playback not waited for (door b196)', () => {
  const b195 = { phase: 2 as const, K: 0, n: 3, min: 31.5, matrix: 0, total: 1075, N0: 1075, nToday: 1075, before: 839, after: 842, of: 846 };
  it('red on the old model: the default is flat, 10.5 min a capture whatever the audio, a range +1 min for the dialog', () => {
    const m = VPR.parseCostModel([]);
    expect(m).toEqual({ kind: 'flat', capture: 10.5, dialog: 1 });
    // a 3.7-min Isaiah and a 3-hour Torah portion cost the same (the old model: 7.7 and 184 min)
    expect(VPR.captureMinutes(m, 3.7 * 60)).toBe(10.5);
    expect(VPR.captureMinutes(m, 180 * 60)).toBe(10.5);
    expect(VPR.captureMinutes(m, 60, true)).toBe(11.5);
    expect(VPR.captureMinutes(VPR.parseCostModel(['--capture-min', '12']), 999)).toBe(12);
    // the greedy's readings per reference minute is then readings per capture: 3 readings in a long capture beat 2 in a short
    const per = (n: number, sec: number) => n / VPR.captureMinutes(m, sec);
    expect(per(3, 180 * 60)).toBeGreaterThan(per(2, 60));
  });
  it('red on the old model: the request says the flat estimate, and an item its decimal', () => {
    expect(requestIntro(b195)).toBe('HIGH priority. The first batch of phase 2 of the plan in docs/verify-plan.md (scripts/verify-plan.ts). Phase 1 is done: every catalogue reading is Verified in some melody (1075 of 1075). Phase 2 is full coverage, Common Melody first: each capture is a reading played WHOLE in Common Melody, so that every other catalogue reading that sings those verses the same way is Verified in Common Melody too. Together these 3 captures should raise readings Verified in Common Melody from 839 to 842 of 846, plus 0 matrix speech cells (listed below), if the original matches our call; a difference is a finding (tell us where: the first differing mark). Door time ~32 min (our estimate: ~10.5 min a capture, playback not waited for; custom ranges ~11.5 min).');
    expect(requestIntro({ ...b195, cost: VPR.parseCostModel(['--capture-min', '9']) })).toContain('Door time ~32 min (our estimate: ~9 min a capture, playback not waited for; custom ranges ~10 min).');
    const m = VPR.parseCostModel([]);
    expect(VPR.itemMinutes(m, 10.5)).toBe('10.5');
    expect(VPR.itemMinutes(m, 11.5)).toBe('11.5');
    expect(VPR.itemMinutes(VPR.parseCostModel(['--capture-min', '10']), 10)).toBe('10');
  });
  it('--realtime-playback keeps the old model exactly: 4 min + real-time playback, ranges 5, --playback scales it', () => {
    const m = VPR.parseCostModel(['--realtime-playback']);
    expect(VPR.captureMinutes(m, 3.7 * 60)).toBeCloseTo(7.7, 10);
    expect(VPR.captureMinutes(m, 60, true)).toBe(6);
    expect(VPR.captureMinutes(VPR.parseCostModel(['--realtime-playback', '--playback', '0.5']), 120)).toBe(5);
    expect(VPR.itemMinutes(m, 7.7)).toBe('8');
    expect(VPR.costModelText(m)).toBe("door minutes = 4 min overhead + 1 x the call's audio time; ranges 5 min overhead");
  });
  it('red: a bad --capture-min, both models, or --playback without --realtime-playback throws', () => {
    for (const v of [['--capture-min', '0'], ['--capture-min', '-3'], ['--capture-min', 'lots'], ['--capture-min'], ['--capture-min', '']])
      expect(() => VPR.parseCostModel(v)).toThrow(/--capture-min/);
    expect(() => VPR.parseCostModel(['--capture-min', '10', '--realtime-playback'])).toThrow(/choose one/);
    expect(() => VPR.parseCostModel(['--playback', '0.12'])).toThrow(/--realtime-playback/);
    expect(() => VPR.parseCostModel(['--realtime-playback', '--playback', 'x'])).toThrow(/--playback/);
  });
});

describe('--phase3-style', () => {
  const DATA = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
  const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(fs.readFileSync(path.join(DATA, 'encodings', f), 'utf8'), f));
  const types = [...new Set(styles.map((s) => s.type))].filter((T) => !/Blessing$/.test(T));
  it('defaults to "Ashkenazic - Binder": Torah and Haftarah (the HiHoliday Binder styles are other names)', () => {
    expect(styles.length).toBeGreaterThan(40); // the corpus is there (a zero would prove nothing)
    expect(parsePhase3Style([])).toBe('Ashkenazic - Binder');
    expect(phaseStyleKeys(parsePhase3Style([]), styles, types)).toEqual(['Haftarah|Ashkenazic - Binder', 'Torah|Ashkenazic - Binder']);
    expect(phaseStyleKeys('Ashkenazic - Common Melody', styles, types)).toEqual(['Haftarah|Ashkenazic - Common Melody', 'Torah|Ashkenazic - Common Melody']);
    expect(phaseStyleKeys('Ashkenazic - Binder Hi Holiday (Mod)', styles, types)).toEqual(['HiHoliday|Ashkenazic - Binder Hi Holiday (Mod)']);
  });
  it('red: an unknown or missing name throws (a near name is offered)', () => {
    expect(() => phaseStyleKeys('Ashkenazic - Bindr', styles, types)).toThrow(/no reading type has a melody style of that name/);
    expect(() => phaseStyleKeys('binder', styles, types)).toThrow(/did you mean .*"Ashkenazic - Binder"/);
    expect(() => parsePhase3Style(['--phase3-style'])).toThrow(/--phase3-style/);
    expect(() => parsePhase3Style(['--phase3-style', '--out', 'x'])).toThrow(/--phase3-style/);
  });
  it('the script exits 2 on an unknown style, before building anything or writing a file (0 on a known one)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vp3-'));
    try {
      const out = path.join(dir, 'plan.md'), req = path.join(dir, 'req.md');
      // the bad run names a missing request file too: a planner without the check fails fast on it (exit 1), never
      // starting the index build; with the check, the style is refused first (exit 2)
      const run = (style: string, pending: string[]) => spawnSync('npx', ['tsx', 'scripts/verify-plan.ts', ...pending, '--phase3-style', style, '--out', out, '--request', req],
        { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8', timeout: 60_000, env: { ...process.env, TT_VERIFY_PLAN_FLAGS_ONLY: '1' } });
      const bad = run('Ashkenazic - No Such Melody', ['--pending', path.join(dir, 'no-such-request-file.md')]);
      expect(bad.stderr).toMatch(/--phase3-style "Ashkenazic - No Such Melody": no reading type/);
      expect(bad.status).toBe(2);
      expect(fs.existsSync(out) || fs.existsSync(req)).toBe(false);
      // the gate stays green on a known name (and on the default)
      const good = run('Ashkenazic - Binder', ['--no-pending']);
      expect(good.stdout).toContain('phase 3 melody "Ashkenazic - Binder"');
      expect(good.stdout).toContain('door minutes = 10.5 min a capture, playback not waited for');
      expect(good.status).toBe(0);
      // tt-syqu: a bad --capture-min (or both models) exits 2 the same way, before anything is built or written; the
      // good ones (a value, the old model) pass
      for (const flags of [['--capture-min', '0'], ['--capture-min', 'soon'], ['--capture-min', '10', '--realtime-playback'], ['--playback', '0.1']]) {
        const r = run('Ashkenazic - Binder', ['--pending', path.join(dir, 'no-such-request-file.md'), ...flags]);
        expect(r.stderr, flags.join(' ')).toMatch(/verify-plan: --(capture-min|playback)/);
        expect(r.status, flags.join(' ')).toBe(2);
      }
      expect(fs.existsSync(out) || fs.existsSync(req)).toBe(false);
      const old = run('Ashkenazic - Binder', ['--no-pending', '--realtime-playback']);
      expect(old.stdout).toContain("door minutes = 4 min overhead + 1 x the call's audio time");
      expect(old.status).toBe(0);
      const flat = run('Ashkenazic - Binder', ['--no-pending', '--capture-min', '12']);
      expect(flat.stdout).toContain('door minutes = 12 min a capture');
      expect(flat.status).toBe(0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }, 300_000);
});
