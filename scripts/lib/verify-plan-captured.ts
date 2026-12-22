// verify-plan's "already captured" rule (tt-2lup). A reference capture whose diff is on OUR side (a known diff: pinned in
// m5-gates-known-diffs.json, an it.fails byte gate, a manifest entry with status 'known-diff') leaves its reading
// unverified, and the greedy used to pick it again every batch (b71, b72, b73: Tehillim 77, 141, 106, 125, 137 in
// Syrian). A new capture of such a reading gains nothing: the original's output for those verses is already on file,
// and it differs from ours. The reading becomes Verified when WE fix the diff.
//
// The source of truth is the validation index's own overlay (scripts/validation-index.ts steps 1-3: a golden declared
// for a style is laid over our call for a reading by mark number, header equal, >= MIN_RUN identical marks; its
// `credited` list names each overlay). Laid over the same call again here, a verse occurrence whose every mark number is
// in the golden is COVERED: the original's marks for exactly our content (`verse\thash`, the planner's pair) are known.
// Covered and identical: recorded (the index's rec). Covered and different, with the same text (the verse's consonants
// over those marks equal: the same words sung differently): a KNOWN-DIFF pair. A verse whose text differs at its mark
// numbers is not covered at all: the two calls have drifted apart (another arrangement past some point, e.g. the plain
// Tazria laid over our Rosh Chodesh form), so the golden says nothing about it. Pure, apart from parseGroup.
import { parseGroup } from '../../src/core/speak/parse';
import { ANNUAL, initialRow, pickerRows, rangeAround, rowOptions, stepYear, type CycleChoice, type PickerFilter, type PickerRow } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import type { SedrotReading } from '../../src/core/catalog/sedrot';
import { encodeReadingId } from '../../src/mobile/profile';

/** a speak() string: the header before the first mark, and each mark's phoneme group by number (validation-index's) */
export type SpeakCall = { head: string; seg: Map<number, string> };

/** The calls of a golden file (lines with index marks, not comments), parsed as validation-index.ts parses them. */
export function parseGoldenCalls(text: string): SpeakCall[] {
  return text.split('\n').filter((l) => !l.startsWith('#') && l.includes('[:index mark')).map((l) => {
    const seg = new Map<number, string>();
    let head: string | null = null;
    for (const m of l.matchAll(/\[:index mark (\d+)\]\s*\[([^\]]*)\]/g)) {
      head ??= l.slice(0, m.index).trim();
      seg.set(Number(m[1]), m[2]);
    }
    return { head: head ?? '', seg };
  });
}

/** A mark's consonants (its phonemes less the sung vowels): the same whatever the melody (validation-index's rule). */
export function consonants(n: number, body: string): string {
  try {
    const g = parseGroup(n, body);
    if (g.kind === 'rest') return '';
    return g.phons.filter((p) => p.ph && !(p.ms > 0 && p.hz !== null)).map((p) => p.ph).join(' ');
  } catch { return body; }
}

/**
 * One golden call laid over our call (validation-index step 3: same header, at least minRun identical marks at their
 * own numbers, or nothing). Each verse occurrence whose every mark number is in the golden is covered: `same` when every
 * mark is identical; `differs` when not, but its text (consonants over its marks, joined) is the same; neither when the
 * text differs (out of step). Pairs are `verse\thash(our marks' content)`, the planner's pairs.
 */
export function overlay(g: SpeakCall, ours: SpeakCall, occ: readonly { id: string; marks: readonly number[] }[], minRun: number,
  hash: (s: string) => string, skeleton: (n: number, body: string) => string = consonants): { same: string[]; differs: string[] } {
  const out = { same: [] as string[], differs: [] as string[] };
  if (g.head !== ours.head) return out;
  let n = 0;
  for (const [k, body] of g.seg) if (ours.seg.get(k) === body) n++;
  if (n < minRun) return out;
  for (const oc of occ) {
    if (!oc.marks.length || !oc.marks.every((k) => g.seg.has(k))) continue;
    const pair = `${oc.id}\t${hash(oc.marks.map((k) => ours.seg.get(k)).join('\n'))}`;
    if (oc.marks.every((k) => g.seg.get(k) === ours.seg.get(k))) { out.same.push(pair); continue; }
    const text = (seg: Map<number, string>) => oc.marks.map((k) => skeleton(k, seg.get(k)!)).filter(Boolean).join(' ');
    // tt-7n9n: a verse whose sof pasuq ('.') falls on another mark number in the golden is out of step too, though its
    // consonants agree: a call one mark short before it (a vowel-only note, a rest) shifts every mark, and the shift
    // hides in the consonants (b66-4x Num 29:34 in Gaster, b41 Deu 1:11 in Chabad and Jacobson).
    const ends = (seg: Map<number, string>) => oc.marks.map((k) => (/\.\s*$/.test(seg.get(k)!) ? 1 : 0)).join('');
    if (STEP_RULE.on && ends(g.seg) !== ends(ours.seg)) continue;
    if (text(g.seg) === text(ours.seg)) out.differs.push(pair);
  }
  return out;
}

/** overlay's verse-end step rule (tt-7n9n); its red test turns it off. */
export const STEP_RULE = { on: true };
/** coverageOf's position rule (tt-titt); its red test turns it off. */
export const POSITION_RULE = { on: true };

/**
 * Per style key: the pairs some golden covers (same or differs), and the known-diff pairs (covered, never the same).
 *
 * A golden that is laid over SEVERAL readings sings each verse once, in the position of the reading it was captured
 * from. Where our call sings a verse differently in another reading because of its position there (the verse ends an
 * aliyah or the reading: END_OF_ALIYAH, a weekday Rishon's last verse; Ki Tissa Weekday 30:13 and 30:21, D'varim Weekday
 * 1:3, 1:7, 1:11), the golden says nothing about that other position (tt-titt). So a `differs` pair from golden g
 * whose verse g also covers `same` in some reading of that style (g sings exactly our call of that verse there) is NOT
 * covered and NOT a known diff: the reading it belongs to needs its own capture. An overlay without `golden` (the
 * fixtures before the rule) is its own golden.
 */
export type Coverage = { covered: Map<string, Set<string>>; knownDiff: Map<string, Set<string>> };
export function coverageOf(overlays: Iterable<{ sk: string; golden?: string; same: readonly string[]; differs: readonly string[] }>,
  opts: { position?: boolean } = {}): Coverage {
  const position = opts.position ?? POSITION_RULE.on;
  const covered = new Map<string, Set<string>>(), same = new Map<string, Set<string>>(), differs = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, sk: string, p: string) => { const s = m.get(sk) ?? new Set<string>(); s.add(p); m.set(sk, s); };
  const verseOf = (p: string) => p.slice(0, p.indexOf('\t'));
  const list = [...overlays];
  const sameVerses = new Set<string>(); // `${golden}\u0001${sk}\u0001${verse}`
  list.forEach((o, i) => { for (const p of o.same) sameVerses.add(`${o.golden ?? `#${i}`}\u0001${o.sk}\u0001${verseOf(p)}`); });
  list.forEach((o, i) => {
    for (const p of o.same) { add(covered, o.sk, p); add(same, o.sk, p); }
    for (const p of o.differs) {
      if (position && sameVerses.has(`${o.golden ?? `#${i}`}\u0001${o.sk}\u0001${verseOf(p)}`)) continue; // another position
      add(covered, o.sk, p); add(differs, o.sk, p);
    }
  });
  const knownDiff = new Map<string, Set<string>>();
  for (const [sk, ps] of differs) for (const p of ps) if (!same.get(sk)?.has(p)) add(knownDiff, sk, p);
  return { covered, knownDiff };
}

/** A capture in style sk whose every pair is already covered by a golden: the reference has played it; a new one gains nothing. */
export const capturedWhole = (cov: Coverage, sk: string, pairs: Iterable<string>): boolean => {
  const c = cov.covered.get(sk);
  let any = false;
  for (const p of pairs) { if (!c?.has(p)) return false; any = true; }
  return any;
};

/** The known-diff pairs among a reading's missing pairs in sk: no capture can supply them, only our fix. */
export const blockedOn = (cov: Coverage, sk: string, missing: Iterable<string>): string[] => {
  const kd = cov.knownDiff.get(sk);
  return kd ? [...missing].filter((p) => kd.has(p)) : [];
};

/** A (reading, style) left unverified by known diffs: the known-diff verses, and what else it still misses. */
export type Blocked = { reading: string; sk: string; kdVerses: string[]; otherMissing: number; rowsMissing: number };
/** One row of the fix queue: a known-diff verse in a style, and the readings its fix would unlock. */
export type FixRow = { sk: string; verse: string; unlocks: string[]; sole: string[]; needs: string[] };

/**
 * The fix queue: per (style, known-diff verse), `needs` = the blocked (reading, style) pairs that need it; `unlocks` =
 * of those, the ones nothing else blocks (no other missing pair, every row checked), so fixing every known-diff verse
 * they list makes them Verified; `sole` = of those, the ones this verse alone blocks. Ranked by unlocks, then sole.
 */
export function fixQueue(blocked: readonly Blocked[]): FixRow[] {
  const rows = new Map<string, FixRow>();
  for (const b of blocked) {
    const free = b.otherMissing === 0 && b.rowsMissing === 0;
    for (const v of b.kdVerses) {
      const k = `${b.sk}\u0001${v}`;
      const r = rows.get(k) ?? { sk: b.sk, verse: v, unlocks: [], sole: [], needs: [] };
      r.needs.push(b.reading);
      if (free) r.unlocks.push(b.reading);
      if (free && b.kdVerses.length === 1) r.sole.push(b.reading);
      rows.set(k, r);
    }
  }
  return [...rows.values()].sort((a, b) => b.unlocks.length - a.unlocks.length || b.sole.length - a.sole.length
    || b.needs.length - a.needs.length || (a.sk + a.verse < b.sk + b.verse ? -1 : 1));
}

/**
 * The planner's choice in miniature (the RED/GREEN tests' fixture): the candidates that may be proposed, best first by
 * readings newly verified per minute. A candidate captured whole is never proposed; a reading blocked on a known diff
 * counts for no candidate. `missing`: reading → its missing pairs in the candidate's style.
 */
export function proposable<C extends { key: string; sk: string; pairs: ReadonlySet<string>; min: number }>(cands: readonly C[],
  missing: ReadonlyMap<string, { sk: string; pairs: readonly string[] }>, cov: Coverage): { cand: C; gain: string[] }[] {
  const out: { cand: C; gain: string[] }[] = [];
  for (const c of cands) {
    if (capturedWhole(cov, c.sk, c.pairs)) continue;
    const gain = [...missing].filter(([, m]) => m.sk === c.sk && m.pairs.length && !blockedOn(cov, m.sk, m.pairs).length
      && m.pairs.every((p) => c.pairs.has(p))).map(([id]) => id);
    if (gain.length) out.push({ cand: c, gain });
  }
  return out.sort((a, b) => b.gain.length / b.cand.min - a.gain.length / a.cand.min);
}

/**
 * Reading categories the activated original offers in no list (reference b80 item 4, shots/b80/README.txt; OBSERVED.md "Demo
 * readings", b53): the Demo readings. A capture of one is a Custom reading of its range (b80 4: "Demo - B'reisheet
 * Haftarah" as a custom Haftarah, Reading 1 = ISA42:5-42:7), and its verses are credited by whatever capture covers
 * them, so the planner never proposes the reading itself.
 */
export const NOT_OFFERED: ReadonlySet<string> = new Set(['Demo']);

/** The candidates a reference can open from a list: every one whose category the original offers. */
export const offeredCands = <C extends { cat: string }>(cands: readonly C[]): C[] => cands.filter((c) => !NOT_OFFERED.has(c.cat));

/**
 * The span the planner searches for a picker row (pickerPath in verify-plan.ts): Diaspora and Israel, the default range
 * around today and one and two years either side, the All / Megillot / Tehillim filters, the annual cycle and the three
 * triennial years. Then, for a reading no row of that near span offers, the FAR offsets (tt-last3): the original's ±year
 * buttons step on without a limit (M7: +3 and +9 observed, b17: −3), and some plain haftarot fall on a plain Shabbat
 * only years away: Tzav "Haftarah" (JER7:21-8:3) on 19-Mar-2022 (−4), Pinchas "Before 17th of Tammuz" in Israel on
 * 16-Jul-2022 (−4), Vayakhel "Sephardim and Chabad" (1KI7:13-7:26) on 3-Mar-2035 (+8). Searched by distance, nearest
 * first, Diaspora before Israel at each; the near span keeps its own order, so no reading it offers changes its path.
 * Out to ±FAR_MAX: our model's lists stop growing by about −30..+60 (OBSERVED tt-6xb), the last new reading at ±27.
 */
export const SEARCH_LOCALES: readonly Locale[] = ['diaspora', 'israel'];
export const SEARCH_OFFSETS: readonly number[] = [0, 1, -1, 2, -2];
export const FAR_MAX = 30;
/** offeredPaths' far search (tt-last3); its red test turns it off. */
export const FAR = { on: true };
export const FAR_OFFSETS: readonly number[] = Array.from({ length: FAR_MAX - 2 }, (_, i) => [i + 3, -(i + 3)]).flat();

/** The picker's range after `off` presses of ±year from today's default range (pickerRange's walk), every offset of
 *  `offs` in one walk per direction. */
function rangesByOffset(today: number, locale: Locale, offs: readonly number[]): Map<number, { from: number; to: number }> {
  const out = new Map<number, { from: number; to: number }>();
  for (const dir of [1, -1]) {
    const max = Math.max(0, ...offs.filter((o) => Math.sign(o) === dir || o === 0).map(Math.abs));
    let centre = today, select = today;
    for (let k = 0; k <= max; k++) {
      if (k) {
        const r = rangeAround(centre);
        const rows = pickerRows(r.from, r.to, locale, 'all');
        ({ centre, select } = stepYear(centre, rows[initialRow(rows, select)], dir, locale));
      }
      out.set(dir * k, rangeAround(centre));
    }
  }
  return out;
}
export const SEARCH_FILTERS: readonly PickerFilter[] = ['all', 'megillot', 'tehillim'];
export const SEARCH_CYCLES: readonly CycleChoice[] = [ANNUAL, { cycle: 1, annualMaftir: false }, { cycle: 2, annualMaftir: false }, { cycle: 3, annualMaftir: false }];

/** Where a reference finds a catalogue reading: the first row in the searchable span (in SEARCH_* order) whose list offers it. */
export type OfferedPath = { locale: Locale; off: number; filter: PickerFilter; cycle: CycleChoice['cycle']; row: string; dates: string; list: string; line: string };

/**
 * Every catalogue reading some picker row in the searchable span offers, by reading id (profile.ts encodeReadingId, the
 * validation index's ids): a plain line opens `reading~optionIdx`, a line with a date-specific Maftir (Shabbat Shekalim,
 * HaChodesh …) `reading~optionIdx~m<maftirIdx>`; a line with the annual Maftir is not a catalogue reading. Each id keeps
 * the first row that offers it. Reference b81 item 3: plain Vayakhel+P'kudei "Shabbat" (Maftir EXO40:34-38) is in no row, as
 * combined V+P falls on Shabbat Parah or HaChodesh and the row offers those (14-Mar-2026: "Shabbat HaChodesh", "Shabbat
 * afternoon (Vayikra)", "Weekday"); tt-7zw8: the Rosh Chodesh (ThreeTorahs) Tazria likewise.
 */
export function offeredPaths(sedrot: readonly SedrotReading[], today: number, { far = FAR.on }: { far?: boolean } = {}): Map<string, OfferedPath> {
  const out = new Map<string, OfferedPath>();
  const byName = new Map(sedrot.map((r) => [r.name, r]));
  const seen = new Set<string>();
  const ranges = new Map(SEARCH_LOCALES.map((l) => [l, rangesByOffset(today, l, [...SEARCH_OFFSETS, ...(far ? FAR_OFFSETS : [])])]));
  const span = [...SEARCH_LOCALES.flatMap((locale) => SEARCH_OFFSETS.map((off) => ({ locale, off }))),
    ...(far ? FAR_OFFSETS.flatMap((off) => SEARCH_LOCALES.map((locale) => ({ locale, off }))) : [])];
  for (const { locale, off } of span) {
    const rg = ranges.get(locale)!.get(off)!;
    for (const filter of SEARCH_FILTERS) for (const row of pickerRows(rg.from, rg.to, locale, filter) as PickerRow[]) {
      const k = `${locale}\t${row.key}\t${row.reading}\t${row.dates}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const rd = byName.get(row.reading);
      if (!rd) continue;
      for (const cyc of SEARCH_CYCLES) {
        let ro;
        try { ro = rowOptions(row, rd, locale, cyc); } catch { continue; }
        for (const g of ro.groups) for (const it of g.items) {
          if (it.annualMaftir) continue;
          const m = it.maftir ? rd.options.indexOf(it.maftir) : -1;
          if (it.maftir && m < 0) continue;
          const id = encodeReadingId({ kind: 'catalog', reading: rd.name, optionIdx: it.optionIdx, ...(m >= 0 && { maftirIdx: m }) });
          if (!out.has(id)) out.set(id, { locale, off, filter, cycle: cyc.cycle, row: row.label, dates: row.dates, list: g.title, line: it.label });
        }
      }
    }
  }
  return out;
}

/** The candidates a reference can open from a row: a custom range always (the Custom reading dialog), a catalogue reading
 *  only when some row in the searchable span offers it (`offered`: reading ids, from offeredPaths). */
export const reachableCands = <C extends { kind: string; reading?: { id: string } }>(cands: readonly C[], offered: { has(id: string): boolean }): C[] =>
  cands.filter((c) => c.kind !== 'reading' || (!!c.reading && offered.has(c.reading.id)));

/**
 * Readings already requested from the reference, not yet gated (tt-qj5p). A batch is appended to the request file (the
 * tt-handoff requests doc) as "# Batch NN (date), ..." or "# Batch qaN ...", and gated later: its goldens land as
 * tests/fixtures/golden/bNN-* (qaN-*) with a manifest entry. Between the two the batch is IN FLIGHT, and planning the
 * next batch must not propose its items again. The reference's header labels are set by hand (the planner's b83 went out as
 * "# Batch 82"), so the items are matched by their text, never by a batch number: each planner item reads
 * `N. <label>, melody "<style>" ...` (the label as the planner writes it: nameOf, or a custom range's label), and a
 * candidate is pending when its own label and style name are those. The header label only decides gated or not.
 */
export type PendingItem = { batch: string; label: string; melody: string; made?: true;
  /** a catalogue item's tab list as the planner writes it ("(8 tabs: NUM20:22-21:3, ...), every tab ticked"), when the
   *  item gives one (tt-vuv1): a label is not one reading. Chukkat has three "Shabbat Triennial year 2" options (cycles
   *  2SSS, 2TST, 2SST: NUM20:1-21:10, NUM21:11-22:1, NUM20:22-22:1); b202 6 made the 2SST one, and its label alone also
   *  dropped the other two (and b198 2's year 3, NUM19:1-20:21, dropped the 3SSS NUM21:11-22:1 one) as made. */ tabs?: string };

/** the goldens' file prefix of a reference batch label: "82" -> "b82", "54b" -> "b54b", "qa11" -> "qa11" */
export const goldenPrefix = (label: string): string => (/^\d/.test(label) ? `b${label}` : label);

/**
 * The items of every batch in the request text whose label is not gated, in file order. With `made` (tt-h9u2), also
 * every item of a GATED batch that the reference made: `made(label, n)` says item n has its golden (bNN-n-*) in the
 * test-matrix manifest. Those come flagged `made: true`. A capture made is never proposed again, whatever its gate's
 * verdict: byte-exact (the coverage rule drops it as well), with a pinned known diff (b106 item 3, the Tazria haftarah in
 * Common Melody, re-proposed as b112 item 1), or one where the original plays less than ours (b111 item 1, Yom Kippur
 * 2028 Reform-Holiday in Binder Hi Holiday (Mod): the original reaches tabs 1-3 of 7, re-proposed in b116, b117, b118).
 * The coverage rule cannot see those two: a verse the golden lacks (tabs 4-7) or holds in another text is not covered,
 * so the reading looked uncaptured. An item of a gated batch with no golden (the reference could not make it) is not listed.
 */
export function pendingItems(text: string, gated: (label: string) => boolean, made?: (label: string, n: number) => boolean): PendingItem[] {
  const out: PendingItem[] = [];
  let batch: string | null = null, isGated = false;
  for (const line of text.split('\n')) {
    const h = /^# Batch (\w+)/.exec(line);
    if (h) { batch = h[1]; isGated = gated(h[1]); continue; }
    if (/^# /.test(line)) { batch = null; continue; }
    const m = batch && /^(\d+)\.\s+(.+?), melody "([^"]+)"/.exec(line);
    if (!m) continue;
    const t = /\(\d+ tabs?: (.+?)\), every tab ticked/.exec(line), tabs = t ? { tabs: t[1] } : {};
    if (!isGated) out.push({ batch: batch!, label: m[2], melody: m[3], ...tabs });
    else if (made?.(batch!, Number(m[1]))) out.push({ batch: batch!, label: m[2], melody: m[3], made: true, ...tabs });
  }
  return out;
}

/** made(label, n) for pendingItems: item n of batch `label` has a golden file (bNN-n-*) that the manifest text names. */
export const madeIn = (goldens: readonly string[], manifest: string) => (label: string, n: number): boolean => {
  const p = `${goldenPrefix(label)}-${n}-`;
  return goldens.some((f) => f.startsWith(p)) && manifest.includes(`'${p}`);
};

/** a candidate's match key: its label and its style's name (sk = "type|style"), and with `tabs` its tab list too */
export const pendingKey = (label: string, melody: string, tabs?: string): string => `${label}\t${melody}${tabs ? `\t${tabs}` : ''}`;
export const candPendingKey = (c: { label: string; sk: string }): string => pendingKey(c.label, c.sk.slice(c.sk.indexOf('|') + 1));
/** an item's key: with its tab list when it gives one (tt-vuv1), else its (label, melody) as before */
export const itemKey = (p: Pick<PendingItem, 'label' | 'melody' | 'tabs'>): string => pendingKey(p.label, p.melody, p.tabs);
/** the keys an item may name a candidate by: (label, melody), and (label, melody, tabs) for a reading with tabs */
export const candPendingKeys = (c: { label: string; sk: string; tabs?: string }): string[] =>
  c.tabs ? [candPendingKey(c), pendingKey(c.label, c.sk.slice(c.sk.indexOf('|') + 1), c.tabs)] : [candPendingKey(c)];
/** is the candidate a listed item (keys: itemKey of each)? An item with tabs names only the reading with those tabs. */
export const listedIn = (keys: { has(k: string): boolean }, c: { label: string; sk: string; tabs?: string }): boolean =>
  candPendingKeys(c).some((k) => keys.has(k));

/** An item's tab list names a reading only while some option of its label still has those tabs (tt-vuv1). The catalogue's
 *  tabs can change after an item is written (b152 1, Rosh Hashanah Reform Svc 2-B'reisheet: 5 tabs then, 6 now with the
 *  NUM29:1-6 Maftir): such an item falls back to its label, as before, so a made capture is never proposed again for it
 *  (tt-h9u2). `tabsOfLabel`: the tab lists of the catalogue options the label names. Returns the items, and the stale ones. */
export function anchorTabs(items: readonly PendingItem[], tabsOfLabel: (label: string) => readonly string[]): { items: PendingItem[]; stale: PendingItem[] } {
  const stale: PendingItem[] = [];
  const out = items.map((p) => {
    if (!p.tabs || tabsOfLabel(p.label).includes(p.tabs)) return p;
    stale.push(p);
    const { tabs: _t, ...rest } = p;
    return rest;
  });
  return { items: out, stale };
}

/** The candidates not already requested: every one no listed item (in flight or made) names: its (label, style name),
 *  and its tab list where the item gives one (tt-vuv1). */
export function notPending<C extends { label: string; sk: string; tabs?: string }>(cands: readonly C[], pending: readonly PendingItem[]): C[] {
  const keys = new Set(pending.map(itemKey));
  return cands.filter((c) => !listedIn(keys, c));
}

/**
 * A pending capture counts as made (byte-exact, as the greedy assumes of its own batches): the pairs it records leave
 * every reading's missing pairs in its style, and a reading left missing nothing is no longer missing. Without this the
 * plan proposes a neighbour that sings the same verses (b82 item 2 unlocked T'tzaveh / Weekday; the next plan picked
 * T'tzaveh / Weekday itself). `missing`: reading → its missing pairs in a style, as proposable takes it.
 */
export function creditPending<M extends { sk: string; pairs: readonly string[] }>(missing: ReadonlyMap<string, M>,
  made: readonly { sk: string; pairs: ReadonlySet<string> }[]): Map<string, M> {
  const out = new Map<string, M>();
  for (const [id, m] of missing) {
    const left = m.pairs.filter((p) => !made.some((c) => c.sk === m.sk && c.pairs.has(p)));
    if (left.length) out.set(id, { ...m, pairs: left });
  }
  return out;
}

/**
 * A custom range candidate (b64 Custom reading). Its request label is what the reference's file holds, so a pending range is
 * found again by parsing the label back: Torah "Custom EXO33:19-33:19" (chapter:verse), Haftarah "Custom Haftarah EZE
 * ch. 46" or "ch. 45-46" (whole chapters: the last verse is the chapter's own, `lastVerse(code, ch)`).
 */
export type RangeSpec = { code: string; from: { ch: number; v: number }; to: { ch: number; v: number }; type: 'torah' | 'haftarah' };
export const rangeLabel = (r: RangeSpec): string => r.type === 'haftarah'
  ? `Custom Haftarah ${r.code} ch. ${r.from.ch}${r.to.ch !== r.from.ch ? `-${r.to.ch}` : ''}`
  : `Custom ${r.code}${r.from.ch}:${r.from.v}-${r.to.ch}:${r.to.v}`;
/** a label in the planner's own custom-range shape (a hand-written item, "Custom range Gen 43:29 (one verse)", is not) */
export const isRangeLabel = (label: string): boolean => /^Custom (Haftarah [A-Z0-9]+ ch\. \d+(-\d+)?|[A-Z0-9]+?\d+:\d+-\d+:\d+)$/.test(label);
export function parseRangeLabel(label: string, lastVerse: (code: string, ch: number) => number | undefined): RangeSpec | null {
  let m = /^Custom Haftarah ([A-Z0-9]+) ch\. (\d+)(?:-(\d+))?$/.exec(label);
  if (m) {
    const from = +m[2], to = m[3] ? +m[3] : from, v = lastVerse(m[1], to);
    return v ? { code: m[1], from: { ch: from, v: 1 }, to: { ch: to, v }, type: 'haftarah' } : null;
  }
  m = /^Custom ([A-Z0-9]+?)(\d+):(\d+)-(\d+):(\d+)$/.exec(label);
  return m ? { code: m[1], from: { ch: +m[2], v: +m[3] }, to: { ch: +m[4], v: +m[5] }, type: 'torah' } : null;
}

/** tt-fy5f: pending custom ranges are credited too (off: the old planner, the RED tests' switch) */
export const PENDING_RANGES = { on: true };
/**
 * The pending captures to count as made (tt-qj5p) before the greedy starts: every candidate a pending item names, AND
 * every pending custom range, built from its label (`buildRange`: the range's candidate in that melody, or null). The
 * range candidates are not in `cands` yet (the planner builds them around the missing verses, after this), so before
 * tt-fy5f a pending range matched nothing and was never credited: the plan's start (b129 "from 339", the gate measured
 * 352; b131 "from 402", b130 said 409) fell short of the batch before's end, and with the range's own window dropped
 * as pending, the next one around the same uncredited verses was proposed instead, one verse wider (EXO33:19 ->
 * EXO33:18-19, DEU32:3 -> DEU32:2-3, NUM29:25-26 -> NUM29:24-26). Only items in the planner's range shape (isRangeLabel)
 * are built; `unbuilt`: those that built nothing (the planner fails on them).
 */
export function pendingCredit<C extends { label: string; sk: string; tabs?: string }>(cands: readonly C[], pending: readonly PendingItem[],
  buildRange: (label: string, melody: string) => C | null): { credit: C[]; unbuilt: PendingItem[] } {
  const keys = new Set(pending.map(itemKey));
  const credit = cands.filter((c) => listedIn(keys, c));
  const unbuilt: PendingItem[] = [];
  if (PENDING_RANGES.on) {
    const have = new Set(credit.map(candPendingKey));
    for (const p of pending) {
      if (!isRangeLabel(p.label) || have.has(pendingKey(p.label, p.melody))) continue;
      const c = buildRange(p.label, p.melody);
      if (c && candPendingKey(c) === pendingKey(p.label, p.melody)) { credit.push(c); have.add(candPendingKey(c)); } else unbuilt.push(p);
    }
  }
  return { credit, unbuilt };
}
