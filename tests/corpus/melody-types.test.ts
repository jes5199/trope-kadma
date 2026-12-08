// Corpus smoke (M5): every reading option of every sedrot.xml TYPE, chanted with its TYPE's default style
// (core/melody/styles.ts) and the flags Play passes (CHANT_OPTS + melodyOptsFor), yields events for every TAB the
// app plays: tabParts(o), the option's own parts (one tab per chapter for CHAPTER_TAB_TYPES) then its Maftir, each
// chanted with the option's TYPE, exactly as App.tsx does. Then every style OFFERED for each type ("What you hear")
// is smoke-tested on a sample. Nothing here is checked against an oracle: it proves every type and style plays, and
// pins the engine's diagnostics.
//
// RATCHET: tests/fixtures/golden/m5-type-diagnostics.json lists, per option TYPE, every diagnostic the engine
// reports (`<book> <chapter:verse> …` when it names a verse, else `<tab range>: <diag>`), and per TYPE and style the
// sample's diagnostics and throws. A new one fails; one that no longer occurs fails too (delete it).
// Regenerate deliberately with TT_UPDATE_RATCHET=1 and review the diff.
//
// Tabs are deduplicated: the same range, style and flags chant the same events, so a range shared by many options
// (the triennial cycles repeat the annual aliyot) is melodised once. Every option still has every tab checked.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER_TAB_TYPES, parseSedrot, tabParts, type Part, type SedrotOption } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType, stylesOfType } from '../../src/core/melody/styles';
import { CHANT_OPTS } from '../../src/ui/chant';
import { readData } from '../helpers/data';

const RATCHET = path.resolve(__dirname, '../fixtures/golden/m5-type-diagnostics.json');
// Parts whose range does not expand (a sedrot typo): gated by tests/corpus/catalog.test.ts, skipped here.
const BAD_RANGES = new Set((JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../data-rulings/known-data-issues.json'), 'utf8')) as
  { catalogRanges: { raw: string }[] }).catalogRanges.map((k) => k.raw));
// A tab's own range: a chapter tab keeps its R section's raw, so it is named by its chapter's range.
const tabRange = (o: SedrotOption, p: Part) => {
  const { book, from, to } = p.range;
  return CHAPTER_TAB_TYPES.has(o.type) ? `${book.toUpperCase()}${from.ch}:${from.v}-${to.ch}:${to.v}` : p.raw;
};
const TYPES = ['Torah', 'Maftir', 'Haftarah', 'HiHoliday', 'Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim'];

it('every tab of every reading option of every type yields events with its default style; every offered style plays a sample; diagnostics are pinned', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
  const catalog = parseSedrot(readData('encodings/sedrot.xml'));

  const options: Record<string, number> = {};
  const diag: Record<string, Set<string>> = {};
  const failed: string[] = [];
  const done = new Map<string, number>(); // part key → events (memo)
  let parts = 0;
  for (const r of catalog) for (const o of r.options) {
    if (!TYPES.includes(o.type)) { failed.push(`${r.name} / ${o.name}: unknown TYPE ${o.type}`); continue; }
    options[o.type] = (options[o.type] ?? 0) + 1;
    const d = defaultStyle(styles, styleType(o.type));
    if (!d) { failed.push(`${r.name} / ${o.name}: no style of TYPE ${styleType(o.type)}`); continue; }
    if (!o.parts.length) { failed.push(`${r.name} / ${o.name}: no parts`); continue; }
    let tabs: Part[];
    try { tabs = tabParts(o); } catch (e) { failed.push(`${r.name} / ${o.name}: tabParts: ${(e as Error).message}`); continue; }
    const opts = melodyOptsFor(CHANT_OPTS, o.type);
    for (const p of tabs) {
      if (BAD_RANGES.has(p.raw)) continue;
      const at = tabRange(o, p);
      const key = `${d.style.type}|${d.style.name}|${opts.tehillim ? 'T' : ''}|${at}`;
      let n = done.get(key);
      if (n === undefined) {
        parts++;
        const tr: MelodyTrace = { units: [], selections: [], diag: [] };
        try {
          const rows = expandRange(p.range, db);
          const ev = melodyFor(rows, d.style, opts, tr);
          if (!ev.every((e) => e.ms > 0 && (e.kind === 'rest' || e.hz > 0))) failed.push(`${at} (${o.type}): an event with no length or pitch`);
          n = ev.length;
        } catch (e) {
          failed.push(`${at} (${o.type}): ${(e as Error).message}`);
          n = -1;
        }
        done.set(key, n);
        // A diagnostic naming its verse is keyed by book + verse (overlapping tabs report it once); one that names
        // no verse (a rest length) is keyed by the tab's range.
        for (const x of tr.diag) {
          const v = /^(?:[a-z]+ )?(\d+:\d+ .*)$/.exec(x);
          (diag[o.type] ??= new Set()).add(v ? `${p.range.book} ${v[1]}` : `${at}: ${x}`);
        }
      }
      if (n === 0) failed.push(`${r.name} / ${o.name} / ${p.label}: no events`);
    }
  }
  const got = Object.fromEntries(TYPES.map((t) => [t, [...(diag[t] ?? [])].sort()]));
  console.log(`melody-types: ${parts} distinct tabs; options per type ${JSON.stringify(options)}; diagnostics per type ` +
    JSON.stringify(Object.fromEntries(TYPES.map((t) => [t, got[t].length]))));

  // Every style offered for each TYPE ("What you hear" lists stylesOfType), on a SAMPLE: the first tab (that expands)
  // of the TYPE's first option, 107 TYPE × style runs (Maftir repeats the 32 Torah styles). The whole corpus × every
  // style is not run here: it would multiply this test's cost by ~30. A throw is pinned like a diagnostic
  // ("THROWS: …"), as are a style giving no events and an event with no length or pitch.
  const styleDiag: Record<string, Record<string, string[]>> = {};
  const sampled: string[] = [];
  for (const t of TYPES) {
    const o = catalog.flatMap((r) => r.options).find((x) => x.type === t);
    const p = o && tabParts(o).find((x) => !BAD_RANGES.has(x.raw));
    if (!o || !p) { failed.push(`style smoke: no sample tab of TYPE ${t}`); continue; }
    sampled.push(`${t}: ${tabRange(o, p)}`);
    const rows = expandRange(p.range, db);
    const opts = melodyOptsFor(CHANT_OPTS, t);
    const of = stylesOfType(styles, styleType(t));
    if (!of.length) failed.push(`style smoke: no style of TYPE ${styleType(t)}`);
    for (const st of of) {
      const tr: MelodyTrace = { units: [], selections: [], diag: [] };
      const out: string[] = [];
      try {
        const ev = melodyFor(rows, st, opts, tr);
        if (!ev.length) out.push('NO EVENTS');
        if (!ev.every((e) => e.ms > 0 && (e.kind === 'rest' || e.hz > 0))) out.push('AN EVENT WITH NO LENGTH OR PITCH');
      } catch (e) {
        out.push(`THROWS: ${(e as Error).message}`);
      }
      out.push(...new Set(tr.diag));
      (styleDiag[t] ??= {})[st.name] = out.sort();
    }
  }
  console.log(`melody-types style smoke: ${Object.values(styleDiag).reduce((a, m) => a + Object.keys(m).length, 0)} type × style runs on ` +
    JSON.stringify(sampled));

  expect(failed).toEqual([]);
  for (const t of TYPES) expect(options[t], `options of TYPE ${t}`).toBeGreaterThan(0);

  if (process.env.TT_UPDATE_RATCHET) {
    fs.writeFileSync(RATCHET, JSON.stringify({
      about: 'M5 corpus smoke ratchet (tests/corpus/melody-types.test.ts): every melody-engine diagnostic per sedrot option TYPE, ' +
        'each option\'s tabs (tabParts, as the app plays them) chanted with its TYPE\'s default style; styles: every style ' +
        'offered per TYPE on a sample (the TYPE\'s first option\'s first tab), its diagnostics and throws. ' +
        'A new diagnostic fails, a vanished one fails (delete it). Regenerate with TT_UPDATE_RATCHET=1 and review the diff.',
      options, diag: got, sampled, styles: styleDiag,
    }, null, 1) + '\n');
  }
  const pinned = JSON.parse(fs.readFileSync(RATCHET, 'utf8')) as
    { options: Record<string, number>; diag: Record<string, string[]>; sampled?: string[]; styles?: Record<string, Record<string, string[]>> };
  expect(options, 'option counts per TYPE').toEqual(pinned.options);
  for (const t of TYPES) {
    const want = new Set(pinned.diag[t] ?? []);
    expect(got[t].filter((x) => !want.has(x)), `NEW diagnostics for ${t}`).toEqual([]);
    expect([...want].filter((x) => !got[t].includes(x)), `FIXED: delete these from m5-type-diagnostics.json#diag.${t}`).toEqual([]);
  }
  expect(sampled, 'style smoke sample tabs').toEqual(pinned.sampled);
  for (const t of TYPES) {
    const want = pinned.styles?.[t] ?? {};
    expect(Object.keys(styleDiag[t] ?? {}), `styles offered for ${t}`).toEqual(Object.keys(want));
    for (const [name, xs] of Object.entries(styleDiag[t] ?? {})) {
      const w = new Set(want[name] ?? []);
      expect(xs.filter((x) => !w.has(x)), `NEW diagnostics or throws for ${t} / ${name}`).toEqual([]);
      expect([...w].filter((x) => !xs.includes(x)), `FIXED: delete these from m5-type-diagnostics.json#styles.${t}.${name}`).toEqual([]);
    }
  }
}, 900_000); // every reading of every type: heavy; run single-worker at nice 19
