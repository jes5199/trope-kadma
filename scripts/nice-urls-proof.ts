// Nice URLs (docs/NICE-URLS.md; owner request, approved 2026-12-08): the proof that the app's codec (src/mobile/niceUrl.ts,
// on the committed table src/mobile/generated/nice-slugs.json) is a bijection on everything the reader can open, and that
// every old address maps to the same route. Seconds: scripts/precheck.sh runs it on every push.
//
//   nice -n 19 npx tsx scripts/nice-urls-proof.ts            # the checks; exits 1 on any failure
//   nice -n 19 npx tsx scripts/nice-urls-proof.ts --write    # regenerate the table from the catalogue first
//   nice -n 19 npx tsx scripts/nice-urls-proof.ts --table F  # also every catalogue id -> nice path, as TSV, to F
//
// What it proves (each a red/green gate: a failure prints and the exit code is 1):
// 0. The committed table is the builder's output on the catalogue as it is now (else: stale, regenerate with --write).
// 1. Catalogue ids. U = every id the reader opens: every non-Maftir option of every reading, plain, with its annual
//    Maftir (~a) and with each date-specific Maftir (~m<k>) it can take. Every id has one nice path, no two share one;
//    for every tab of every id (×tab): nice URL -> route -> nice URL is identical, and the old URL
//    (/read/<id>?at=<KEY>) -> its canonical address is that nice URL with the same route. The picker's lines are in U.
// 2. Legacy-only ids (a Maftir option alone, Mikeitz~1): each old URL maps to the Torah option with that Maftir.
// 3. Ranges: every whole chapter, chapter span and single verse of every book, plus seeded random ranges: both ways,
//    and the old GEN.1.1-2.3 form maps to the same range.
// 4. Melodies: per TYPE the short slugs are unique, and the short and the old slug both read back.
// 5. Settings: every value of every field, and random mixes: nice query -> profile -> nice query is identical, the old
//    `v=1&…` query maps to the same profile, and an all-default profile is written bare.
// 6. Negative controls: a clashing slug table, a dropped option, an unknown option, a backwards range, a chapter past
//    the book and a misspelt reading must each be caught.
import fs from 'node:fs';
import { isMaftirOption, annualMaftirPart, tabParts } from '../src/core/catalog/sedrot';
import { BOOK_CODES } from '../src/core/catalog/range';
import { stylesOfType } from '../src/core/melody/styles';
import { pickerRows, rowOptions, openTarget, type PickerFilter } from '../src/core/calendar/picker';
import { absFromIso } from '../src/core/calendar/hebrew';
import { DEFAULT_PROFILE, canonicalProfile, encodeReadingId, routeUrl as legacyRouteUrl, slugify, type CatalogRef, type LinkProfile, type RangeRef, type ReadingRef } from '../src/mobile/profile';
import { openRef } from '../src/mobile/reading';
import { bookSections } from '../src/mobile/readingsList';
import { makeCodec, niceCodec, niceSlug, type NiceCodec, type NiceTable } from '../src/mobile/niceUrl';
import { ACCENTS, GM_PROGRAMS } from '../src/ui/hear';
import { VOICE_NAMES } from '../src/core/speak/hearOpts';
import { SPEED_POSITIONS } from '../src/core/speak/speed';
import { TABLE_PATH, buildNiceTable, catalog, db, isSpecialMaftir, melodySlug, styles, tableJson } from './lib/nice-urls-codec';

let failures = 0;
const fail = (msg: string) => { failures++; if (failures <= 40) console.log(`FAIL ${msg}`); };
const key = (r: ReadingRef) => encodeReadingId(r);
const T0 = Date.now();

// ---- 0. the committed table is current
const built = buildNiceTable();
const json = tableJson(built.table);
if (process.argv.includes('--write')) { fs.writeFileSync(TABLE_PATH, json); console.log(`wrote ${TABLE_PATH.pathname} (${json.length} bytes)`); }
else if (fs.readFileSync(TABLE_PATH, 'utf8') !== json) fail('src/mobile/generated/nice-slugs.json is stale: regenerate with npx tsx scripts/nice-urls-proof.ts --write');
for (const c of built.clashes) fail(`option slug clash broken only by -2/-3: ${c}`);
const C: NiceCodec = process.argv.includes('--write') ? makeCodec(JSON.parse(json) as NiceTable) : niceCodec;

/** resolve an address: its route and canonical address (a search fallback is a failure here) */
const res = (codec: NiceCodec, url: string) => {
  const u = new URL(url, 'https://x');
  const r = codec.resolve(u.pathname, u.search, u.hash);
  return 'search' in r ? null : r;
};
const sameRoute = (a: { reading: ReadingRef | null; at: string | null; profile: LinkProfile | null }, b: typeof a) =>
  JSON.stringify([a.reading && key(a.reading), a.at, a.profile && canonicalProfile(a.profile)]) === JSON.stringify([b.reading && key(b.reading), b.at, b.profile && canonicalProfile(b.profile)]);

// ---- 1. catalogue ids
const U = new Map<string, CatalogRef>();
const MAFTIR_TAKERS = new Set(['Torah', 'HiHoliday']); // store.ts SPECIAL_MAFTIR_TAKERS
for (const reading of catalog) {
  const specials = reading.options.flatMap((m, k) => (isSpecialMaftir(m) ? [k] : []));
  reading.options.forEach((o, i) => {
    if (isMaftirOption(o)) return;
    const cands: CatalogRef[] = [{ kind: 'catalog', reading: reading.name, optionIdx: i }];
    if (annualMaftirPart(reading, o)) cands.push({ kind: 'catalog', reading: reading.name, optionIdx: i, annualMaftir: true });
    if (MAFTIR_TAKERS.has(o.type)) for (const k of specials) cands.push({ kind: 'catalog', reading: reading.name, optionIdx: i, maftirIdx: k });
    for (const c of cands) U.set(key(c), c);
  });
}
/** The catalogue gate on a codec: every id has a path, no two share one, each parses back (as canonical) to its id. */
function checkCatalogue(codec: NiceCodec): string[] {
  const out: string[] = [];
  const seen = new Map<string, string>();
  for (const [id, ref] of U) {
    const p = codec.nicePath(ref);
    if (!p) { out.push(`no nice path for ${id}`); continue; }
    if (seen.has(p)) out.push(`collision: ${p} <- ${seen.get(p)} and ${id}`);
    seen.set(p, id);
    const back = codec.parseNicePath(p);
    if (!back || back.alias || key(back.ref) !== id) out.push(`round trip ${id} -> ${p} -> ${back ? key(back.ref) : 'null'}`);
  }
  return out;
}
checkCatalogue(C).forEach(fail);
let nTabs = 0, nOpened = 0;
const tabForms = new Set<string>();
for (const [id, ref] of U) {
  const o = openRef(ref, catalog, db);
  // ids that openRef refuses today (Shushan Purim Maftirs on T'tzaveh, Ki Tissa, Tzav): their plain URL round-trips
  const tabs = 'error' in o ? [] : o.tabs;
  if (!('error' in o)) nOpened++;
  const info = C.tabInfo(ref);
  if (!info) { fail(`no tab info for ${id}`); continue; }
  if (tabs.length && info.first !== tabs[0].key) fail(`first tab of ${id}: table ${info.first}, opened ${tabs[0].key}`);
  const slugs = new Set<string>();
  for (const t of [null, ...tabs]) {
    nTabs++;
    const at = t && t.key !== info.first ? t.key : null;
    if (t) {
      const s = C.tabSlug(t.key, info);
      if (s !== niceSlug(t.label)) fail(`tab ${id} ${t.key}: slug ${s}, label ${t.label}`);
      if (s && slugs.has(s)) fail(`tab slugs clash in ${id}: ${s}`);
      if (s) { slugs.add(s); tabForms.add(`${t.key.replace(/\.\d+$/, '.n')}=${s.replace(/^ch-\d+$/, 'ch-N')}`); }
    }
    const nice = C.routeUrl({ reading: ref, at: t?.key ?? null, profile: null });
    const r = res(C, nice);
    if (!r || r.canonical !== null || !sameRoute(r.route, { reading: ref, at, profile: null })) { fail(`nice ${id}${t ? ` at ${t.key}` : ''}: ${nice} -> ${r ? `${r.route.reading && key(r.route.reading)} at ${r.route.at}, canonical ${r.canonical}` : 'search'}`); continue; }
    const old = legacyRouteUrl({ reading: ref, at: t?.key ?? null, profile: null });
    const o2 = res(C, old);
    if (!o2 || o2.canonical !== nice || !sameRoute(o2.route, r.route)) fail(`old ${old} -> ${o2 ? o2.canonical : 'search'}, want ${nice}`);
  }
}
// an old one-segment id of every reading (any option) never reads as another reading's slug
for (const r of catalog) {
  const o = res(C, legacyRouteUrl({ reading: { kind: 'catalog', reading: r.name, optionIdx: 0 }, at: null, profile: null }));
  if (o?.route.reading?.kind !== 'catalog' || o.route.reading.reading !== r.name) fail(`old /read/${r.name} -> ${o ? o.route.reading && key(o.route.reading) : 'search'}`);
}
// the picker's lines are all in U
const reach = new Set<string>();
const filters: PickerFilter[] = ['all', 'holidays', 'megillot', 'tehillim'];
const byName = new Map(catalog.map((r) => [r.name, r]));
for (let y = 2019; y <= 2050; y++) {
  const from = absFromIso(`${y}-01-01`), to = absFromIso(`${y}-12-31`);
  for (const locale of ['diaspora', 'israel'] as const) for (const f of filters) {
    for (const row of pickerRows(from, to, locale, f)) {
      const reading = byName.get(row.reading);
      if (!reading) continue;
      for (const cycle of [0, 1, 2, 3] as const) for (const annualMaftir of [false, true]) {
        const opts = rowOptions(row, reading, locale, { cycle, annualMaftir } as Parameters<typeof rowOptions>[3]);
        for (const item of opts.groups.flatMap((g) => g.items)) {
          const t = openTarget(reading, item);
          if (!t) continue;
          reach.add(key({ kind: 'catalog', reading: t.reading, optionIdx: t.optionIdx, ...(t.maftirIdx !== undefined && { maftirIdx: t.maftirIdx }), ...(t.annualMaftir && { annualMaftir: true as const }) }));
        }
      }
    }
  }
}
for (const s of bookSections(catalog)) for (const e of s.entries) reach.add(e.id);
for (const id of reach) if (!U.has(id)) fail(`picker line ${id} not in U`);

// ---- 2. legacy-only ids (a Maftir option alone)
let legacy = 0;
const legacyKept: string[] = [];
for (const reading of catalog) reading.options.forEach((o, i) => {
  if (!isMaftirOption(o)) return;
  legacy++;
  const ref: CatalogRef = { kind: 'catalog', reading: reading.name, optionIdx: i };
  const old = legacyRouteUrl({ reading: ref, at: null, profile: null });
  const r = res(C, old);
  if (!r) { fail(`legacy ${old} -> search`); return; }
  if (r.canonical === null) { legacyKept.push(key(ref)); return; }
  const to = r.route.reading!;
  if (!U.has(key(to))) fail(`legacy ${key(ref)} -> ${key(to)} not in U`);
  const back = res(C, r.canonical);
  if (!back || back.canonical !== null || !sameRoute(back.route, r.route)) fail(`legacy ${key(ref)} -> ${r.canonical} does not read back`);
});

// ---- 3. ranges
let nRanges = 0;
const checkRange = (r: RangeRef) => {
  nRanges++;
  const p = C.nicePath(r);
  const back = p && C.parseNicePath(p);
  if (!p || !back || back.alias || key(back.ref) !== key(r)) { fail(`range ${key(r)} -> ${p} -> ${back ? key(back.ref) : 'null'}`); return; }
  const o = res(C, legacyRouteUrl({ reading: r, at: null, profile: null }));
  if (!o || o.canonical !== p || key(o.route.reading!) !== key(r)) fail(`old range ${key(r)} -> ${o?.canonical}, want ${p}`);
};
let seed = 22023;
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
for (const code of Object.keys(BOOK_CODES)) {
  const id = BOOK_CODES[code];
  const chs = db.chapters(id);
  const last = (c: number) => db.lastVerse(id, c)!;
  for (const c of chs) {
    const vs = db.chapterVerses(id, c).map((x) => x.verse);
    for (const v of vs) checkRange({ kind: 'range', code, from: { ch: c, v }, to: { ch: c, v } });
    for (const c2 of chs) if (c2 >= c) checkRange({ kind: 'range', code, from: { ch: c, v: Math.min(...vs) }, to: { ch: c2, v: last(c2) } });
  }
  for (let k = 0; k < 300 && chs.length; k++) {
    const c1 = chs[rnd(chs.length)], c2 = chs[rnd(chs.length)];
    const [a, b] = c1 <= c2 ? [c1, c2] : [c2, c1];
    const va = 1 + rnd(last(a)), vb = 1 + rnd(last(b));
    if (a === b && vb < va) continue;
    checkRange({ kind: 'range', code, from: { ch: a, v: va }, to: { ch: b, v: vb } });
  }
}
// a non-shortest range form is an alias, rewritten
{
  const r = res(C, '/read/genesis/1:1-1:31');
  if (r?.canonical !== '/read/genesis/1') fail(`/read/genesis/1:1-1:31 -> ${r?.canonical}, want /read/genesis/1`);
}

// ---- 4. melodies
for (const type of [...new Set(styles.map((s) => s.type))]) {
  const of = stylesOfType(styles, type);
  const ms = of.map(melodySlug);
  if (new Set(ms).size !== ms.length) fail(`melody slugs clash in ${type}: ${ms.join(',')}`);
}
const torah: CatalogRef = { kind: 'catalog', reading: 'Mikeitz', optionIdx: 0 };
const typeRefs = new Map<string, ReadingRef>();
for (const ref of U.values()) { const t = C.melodyType(ref); if (t && !typeRefs.has(t)) typeRefs.set(t, ref); }
for (const [type, ref] of typeRefs) {
  for (const s of stylesOfType(styles, type)) {
    for (const m of [melodySlug(s), slugify(s.name)]) {
      const p = C.parseNiceQuery(new URLSearchParams(`melody=${m}`), ref);
      if (p?.style !== slugify(s.name)) fail(`melody ${type}/${s.name}: melody=${m} -> ${p?.style}`);
    }
  }
}

// ---- 5. settings
let nSettings = 0;
const VALUES: { [K in keyof LinkProfile]-?: LinkProfile[K][] } = {
  style: [null, ...stylesOfType(styles, 'Torah').map((s) => slugify(s.name))], speed: [...Array(SPEED_POSITIONS).keys()],
  tabs: [null, ['KOHEN'], ['SHISHI', 'MAFTIR']], colors: [true, false], size: ['s', 'm', 'l', 'xl'], voice: ['', ...VOICE_NAMES],
  accent: ['', ...ACCENTS], pitch: [...Array(25).keys()].map((i) => i - 12), sing: [true, false], shorten: [true, false],
  vol: [0, 1, 2, 3, 4, 5, 6], instr: [true, false], midi: [...GM_PROGRAMS.keys()], ivol: [0, 1, 2, 3, 4, 5, 6],
  palette: ['v5', 'five', 'ten'], pausal: [true, false], theme: ['system', 'light', 'dark'], layout: ['text', 'staff', 'both'], enStaff: [true, false], enText: [true, false], view: [undefined],
};
const torahDefault = C.table.melodies.Torah.d;
/** the profile a link carries: the style at its TYPE's default is the same as none; the view is not in /read links */
const carried = (p: LinkProfile): LinkProfile => { const c = canonicalProfile(p); return { ...c, style: c.style === torahDefault ? null : c.style, view: undefined }; };
const isDefault = (p: LinkProfile) => JSON.stringify(carried(p)) === JSON.stringify(carried(DEFAULT_PROFILE));
const checkSettings = (p: LinkProfile, at: string | null) => {
  nSettings++;
  const nice = C.routeUrl({ reading: torah, at, profile: p });
  const r = res(C, nice);
  if (!r || r.canonical !== null) { fail(`settings ${nice} not canonical: ${r?.canonical}`); return; }
  if (isDefault(p) ? r.route.profile !== null || nice.includes('?') : JSON.stringify(r.route.profile && carried(r.route.profile)) !== JSON.stringify(carried(p))) fail(`settings ${JSON.stringify(p)} -> ${nice} -> ${JSON.stringify(r.route.profile)}`);
  const old = res(C, legacyRouteUrl({ reading: torah, at, profile: p }));
  if (!old || old.canonical !== nice) fail(`old settings ${legacyRouteUrl({ reading: torah, at, profile: p })} -> ${old?.canonical}, want ${nice}`);
};
for (const k of Object.keys(VALUES) as (keyof LinkProfile)[]) for (const v of VALUES[k]) checkSettings({ ...DEFAULT_PROFILE, [k]: v }, null);
for (let n = 0; n < 3000; n++) {
  const p = { ...DEFAULT_PROFILE } as Record<string, unknown>;
  for (const k of Object.keys(VALUES) as (keyof LinkProfile)[]) if (rnd(3) === 0) p[k] = VALUES[k][rnd(VALUES[k].length)];
  checkSettings(p as LinkProfile, ['LEVI', 'SHISHI', 'MAFTIR', null][rnd(4)]);
}

// ---- 6. negative controls: the gates above must go red on bad input
const controls: Array<[string, boolean]> = [];
{
  // two options given one slug (Mikeitz option 2 written as option 4's): the catalogue gate must report it
  const s4 = built.table.readings.find((r) => r.n === 'Mikeitz')!.o.find((o) => o.i === 4)!.s;
  const clash = makeCodec(buildNiceTable((r, i, s) => (r === 'Mikeitz' && i === 2 ? s4 : s)).table);
  const red1 = checkCatalogue(clash);
  controls.push([`slug clash -> ${red1.length} problem(s), e.g. ${red1[0]}`, red1.some((m) => m.startsWith('collision'))]);
  // an option with no slug (dropped from the table): the gate must report it
  const t2 = JSON.parse(json) as NiceTable;
  const purim = t2.readings.find((r) => r.n === 'Purim')!;
  purim.o = purim.o.filter((o) => o.i !== 1);
  const red2 = checkCatalogue(makeCodec(t2));
  controls.push([`dropped slug -> ${red2.length} problem(s), e.g. ${red2[0]}`, red2.some((m) => m.includes('Purim~1'))]);
  controls.push(['unknown option slug -> null', C.parseNicePath('/read/mikeitz/no-such-option') === null]);
  controls.push(['backwards range -> null', C.parseRangeSeg('GEN', '3:5-2:1') === null]);
  controls.push(['chapter past the book -> null', C.parseNicePath('/read/genesis/51') === null]);
  const s = C.resolve('/read/bereshit', '', '');
  controls.push(['another spelling -> the Readings search', 'search' in s && s.search === '/readings?q=bereshit']);
}
for (const [what, red] of controls) if (!red) fail(`negative control did not go red: ${what}`);

// ============================================================================ report ====================
console.log(`table: ${built.table.readings.length} readings, ${json.length} bytes`);
console.log(`catalogue ids (U) ${U.size} (opened ${nOpened}); id x tab round trips (nice and old): ${nTabs}; tab slug forms: ${[...tabForms].sort().join(' ')}`);
console.log(`picker lines (2019-2050 x 2 locales x 4 filters x 8 cycle choices, + By book): ${reach.size} ids, all in U: ${[...reach].every((id) => U.has(id))}`);
console.log(`legacy-only ids (Maftir option alone): ${legacy}; mapped: ${legacy - legacyKept.length}; kept in the old form: ${legacyKept.join(', ') || 'none'}`);
console.log(`ranges checked: ${nRanges}; settings checked: ${nSettings}`);
console.log(`negative controls: ${controls.map(([w, r]) => `${r ? 'RED as expected' : 'NOT RED'}: ${w}`).join('; ')}`);
const table = process.argv.indexOf('--table');
if (table > 0) {
  const rows = [...U].map(([id, ref]) => `${id}\t${C.nicePath(ref)}`);
  fs.writeFileSync(process.argv[table + 1], `${rows.join('\n')}\n`);
  console.log(`table: ${rows.length} rows -> ${process.argv[table + 1]}`);
}
console.log(`${failures ? `FAILED: ${failures}` : 'OK: bijective'} (${((Date.now() - T0) / 1000).toFixed(1)}s)`);
process.exit(failures ? 1 : 0);
