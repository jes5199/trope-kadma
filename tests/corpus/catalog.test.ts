import fs from 'node:fs'; import path from 'node:path';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { clampRange, expandRange, looksLikeRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { readData } from '../helpers/data';

const xml = readData('encodings/sedrot.xml');
const db = parseReadings(readData('readings.jsonl'));
const readings = parseSedrot(xml);
const options = readings.flatMap((r) => r.options);
const issuesPath = path.resolve(__dirname, '../../data-rulings/known-data-issues.json');
const known: { catalogRanges: Array<{ raw: string }>; clampedRanges: Array<{ raw: string; reads: string }> } = JSON.parse(fs.readFileSync(issuesPath, 'utf8'));

it('counts match the raw XML', () => {
  expect(readings).toHaveLength(95);
  expect((xml.match(/<OPTION\b/g) ?? []).length).toBe(1295);
  expect((xml.match(/<HAFTARAH\b/g) ?? []).length).toBe(107);
  expect(options).toHaveLength(1295 + 107);
  expect(options.filter((o) => o.element === 'HAFTARAH')).toHaveLength(107);
});
it('every option has at least one part', () => {
  expect(options.filter((o) => o.parts.length === 0).map((o) => o.name)).toEqual([]);
});
it('every range-shaped attribute of every OPTION/HAFTARAH became a part (and nothing else did)', () => {
  const missing: string[] = [];
  let shaped = 0;
  for (const o of options) {
    const want = Object.entries(o.attrs).filter(([, v]) => looksLikeRange(v));
    shaped += want.length;
    for (const [k, v] of want) {
      if (!o.parts.some((p) => p.key === k.toUpperCase() && p.raw === v)) missing.push(`${o.name}: ${k}=${v}`);
    }
    if (o.parts.length !== want.length) missing.push(`${o.name}: ${o.parts.length} parts for ${want.length} range attrs`);
  }
  expect(shaped).toBeGreaterThan(4000);
  expect(missing).toEqual([]);
});
it('CYCLE and WRAPPED values are as observed', () => {
  expect(options.some((o) => o.cycle === '2TST')).toBe(true);
  expect(new Set(options.map((o) => o.attr('wrapped')))).toEqual(new Set(['False', 'FALSE', 'TRUE']));
});
it('every part expands; failures equal known-data-issues#catalogRanges', () => {
  const failures: string[] = [];
  for (const o of options) for (const p of o.parts) {
    try {
      const vs = expandRange(p.range, db);
      if (vs.length === 0) failures.push(p.raw);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      failures.push(p.raw);
    }
  }
  expect([...new Set(failures)].sort()).toEqual(known.catalogRanges.map((k) => k.raw).sort());
});
it('ends past a chapter: every one is in known-data-issues#clampedRanges, read as listed (tt-0h6)', () => {
  const fmt = (r: { book: string; from: { ch: number; v: number }; to: { ch: number; v: number } }) =>
    `${r.book.toUpperCase()}${r.from.ch}:${r.from.v}-${r.to.ch}:${r.to.v}`;
  const seen = new Map<string, string>();
  let n = 0;
  for (const o of options) for (const p0 of o.parts) for (const p of [p0, p0.again].filter((x) => !!x)) {
    n++;
    const { book, from, to } = p!.range;
    if (db.verse(book, from.ch, from.v) && db.verse(book, to.ch, to.v)) continue;
    seen.set(p!.raw, fmt(clampRange(p!.range, db)));
  }
  expect(n).toBeGreaterThan(4000);
  expect(Object.fromEntries(seen)).toEqual(Object.fromEntries(known.clampedRanges.map((k) => [k.raw, k.reads])));
});

describe('Maftir tabs across all of sedrot.xml', () => {
  const torah = readings.flatMap((r) => r.options.filter((o) => o.type === 'Torah'));
  const maftirs = options.filter((o) => o.type === 'Maftir');
  it('every TYPE="Maftir" option has a MAFTIR part (125 also carry STDMAFTIR, the annual maftir, unused here)', () => {
    expect(maftirs.length).toBe(327);
    expect(maftirs.filter((o) => !o.parts.some((p) => p.key === 'MAFTIR')).map((o) => o.name)).toEqual([]);
    expect(maftirs.filter((o) => o.parts.some((p) => p.key === 'STDMAFTIR'))).toHaveLength(125);
    expect(maftirs.filter((o) => o.parts.some((p) => p.key !== 'MAFTIR' && p.key !== 'STDMAFTIR'))).toEqual([]);
  });
  it('counts: Torah options that get a Maftir tab, have their own, or have none', () => {
    const got = torah.filter((o) => o.maftir).length;
    const own = torah.filter((o) => o.parts.some((p) => p.key === 'MAFTIR')).length;
    expect(torah.length).toBe(587);
    // 10 of the 308 are holiday options (CYCLE 5) taking their reading's CYCLE 0 Maftir (bead tt-kmn); before that, 298.
    // R-MAFTIR-CYCLE4 (reference b65 6, tt-hq3y) took it from 3 (311 → 308): Sh'mini Atzeret "Shabbat - Diaspora" and "Israel
    // (Simchat Torah)", Rosh Hashanah "Standard Melody (Reform Svc 2-B'reisheet)": no Maftir before them, a CYCLE 4 after.
    // R-MAFTIR-SPECIAL-DAY (reference b152 1, tt-w0e0) gave the Rosh Hashanah one back (SPECIAL="Day 1"; 308 → 309).
    expect({ got, own, none: torah.length - got - own }).toEqual({ got: 309, own: 67, none: 211 });
    expect(torah.filter((o) => o.maftir && o.cycle === '5').length).toBe(11);
    const withC0 = new Set(readings.filter((r) => r.options.some((m) => m.type === 'Maftir' && m.cycle === '0')).flatMap((r) => r.options));
    expect(torah.filter((o) => withC0.has(o) && !o.maftir && o.cycle === '5' && !o.parts.some((p) => p.key === 'MAFTIR')).map((o) => o.name).sort())
      .toEqual(['Israel (Simchat Torah)', 'Shabbat - Diaspora']);
    // the attached part is the Maftir option's, from the same reading and cycle (a holiday CYCLE 5 option: CYCLE 0)
    for (const r of readings) for (const o of r.options) if (o.maftir) {
      const m = r.options[o.maftir.from];
      const want = o.cycle === '5' ? '0' : o.cycle;
      expect(m.type).toBe('Maftir');
      expect(m.cycle).toBe(want);
      expect(r.options.findIndex((x) => x.type === 'Maftir' && x.cycle === want)).toBe(o.maftir.from);
    }
    // HiHoliday options take it the same way (Shabbat Rosh Hashanah Day 1-Holiday Melody: observed)
    const hi = readings.flatMap((r) => r.options.filter((o) => o.type === 'HiHoliday'));
    expect(hi.filter((o) => o.maftir).map((o) => `${o.name}: ${o.maftir!.part.raw}`)).toEqual([
      'Rosh Hashanah Day 1-Holiday Melody: NUM29:1-29:6',
      'Shabbat Rosh Hashanah Day 1-Holiday Melody: NUM29:1-29:6',
      "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet): NUM29:1-29:6",
      'Rosh Hashanah Day 2-Holiday Melody: NUM29:1-29:6',
    ]);
  });
  it('how often several Maftir options share a cycle in one reading (first in document order wins)', () => {
    const shared: string[] = [];
    for (const r of readings) {
      const by = new Map<string, string[]>();
      for (const o of r.options) if (o.type === 'Maftir' && o.cycle !== null) by.set(o.cycle, [...(by.get(o.cycle) ?? []), o.name]);
      for (const [c, names] of by) if (names.length > 1) shared.push(`${r.name} cycle ${c}: ${names.join(' | ')}`);
    }
    expect(shared).toEqual([
      "T'tzaveh cycle 0: Standard | Shushan Purim (in Jerusalem, etc.)",
      'Ki Tissa cycle 0: Standard | Shushan Purim (in Jerusalem, etc.)',
      'Tzav cycle 0: Standard | Shushan Purim (in Jerusalem, etc.)',
      'Nitzavim cycle 0: Standard - Breuer, Stone, Mishor, Ktav | Standard - Hertz, Etz Chaim, Soncino',
    ]);
  });
  it('every Maftir tab expands to verses (none crash); failures only where known-data-issues says', () => {
    const bad: string[] = [];
    let n = 0;
    for (const o of torah) if (o.maftir) {
      try { n += expandRange(o.maftir.part.range, db).length; } catch (e) {
        if (!(e instanceof RangeError)) throw e;
        if (!known.catalogRanges.some((k) => k.raw === o.maftir!.part.raw)) bad.push(o.maftir.part.raw);
      }
    }
    expect(n).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  });
});
