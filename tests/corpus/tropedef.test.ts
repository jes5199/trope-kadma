import { execFileSync } from 'node:child_process';
import { parseTropedefs, type Context, type Style } from '../../src/core/melody/tropedef';
import { readData } from '../helpers/data';

const main = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml');
const meg = parseTropedefs(readData('encodings/tropedef megillot.xml'), 'tropedef megillot.xml');
const teh = parseTropedefs(readData('encodings/tropedef Tehillim.xml'), 'tropedef Tehillim.xml');

type Ctx = { predicate: Record<string, string>; notes: Array<Record<string, string>>; subcontexts?: Ctx[] };
type TableStyle = { index: number; NAME: string; TYPE: string; ENCODING: string; KEY: string; PITCHBEND: string;
  AUDIOPITCHBEND?: string; attributes: Record<string, string>; melodies: Array<Record<string, string>>;
  tropes: Array<{ NAME: string; DISP: string | null; IS: string | null; attributes: Record<string, string>; contexts: Ctx[] }> };

// Cross-check table: the sibling's feasibility branch (read via git, never written). FAILS when unavailable.
const sibling = process.env.TT_SIBLING_DIR ?? '$TT_SIBLING_DIR';
function loadTable(): { counts: Record<string, number>; styles: TableStyle[] } {
  let raw: string;
  try {
    raw = execFileSync('git', ['-C', sibling, 'show', 'feasibility:data/tropedef-table.json'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  } catch (e) {
    throw new Error(`sibling cross-check table unavailable (tests FAIL, not skip): ${String(e)}`);
  }
  return JSON.parse(raw);
}
const table = loadTable();

const flat = (cs: Context[]): number => {
  const walk = (c: Context[]): number => c.reduce((n, x) => n + 1 + walk(x.subcontexts), 0);
  return walk(cs);
};
const countContexts = (ss: Style[]) => ss.reduce((n, s) => n + [...s.tropes.values()].reduce((m, t) => m + flat(t.contexts), 0), 0);
const countTropes = (ss: Style[]) => ss.reduce((n, s) => n + s.tropes.size, 0);

// TROPE-TO-VOICE §2 union of CONTEXT attribute names. A new name fails the test, so it cannot be silently ignored.
const CONTEXT_ATTRS = new Set(['DEFAULT', 'AFTER', 'BEFORE', 'AFTER_AFTER', 'BEFORE_BEFORE', 'TROPE_GROUP', 'TROPEGROUP', 'ON_ONE_WORD',
  'MONOSYLLABIC', 'MONOSYLLABLE', 'MILEIL', 'END_OF_ALIYAH', 'END_OF_BOOK', 'END_OF_CHAPTER', 'SONG_OF_MOSES', 'IN_CREATION_DAY',
  'IN_JOURNEY', 'ATTRIB', 'DISP', 'IS', 'is']);
export function unknownContextAttrs(ss: Style[], allowed: Set<string>): string[] {
  const bad = new Set<string>();
  const walk = (cs: Context[]) => {
    for (const c of cs) {
      for (const k of Object.keys(c.attrs)) if (!allowed.has(k)) bad.add(k);
      walk(c.subcontexts);
    }
  };
  for (const s of ss) for (const t of s.tropes.values()) walk(t.contexts);
  return [...bad].sort();
}

it('sanity: corpus was non-empty', () => {
  expect(main.length).toBeGreaterThan(0);
  expect(table.styles.length).toBeGreaterThan(0);
});

it('tropedef.xml counts (TROPE-TO-VOICE §2) and sibling table counts agree', () => {
  expect(main).toHaveLength(67);
  expect(countTropes(main)).toBe(2301);
  expect(countContexts(main)).toBe(4674);
  expect(table.counts).toMatchObject({ styles: 67, tropes: 2301, contexts_total: 4674, musical_notes: 16602 });
  const notes = main.reduce((n, s) => n + [...s.tropes.values()].reduce((m, t) => m + countNotes(t.contexts), 0), 0);
  expect(notes).toBe(16602);
});
function countNotes(cs: Context[]): number {
  return cs.reduce((n, c) => n + c.notes.length + countNotes(c.subcontexts), 0);
}

it('megillot -> 11 styles; Tehillim -> 1', () => {
  expect(meg).toHaveLength(11);
  expect(teh).toHaveLength(1);
});

it('first style is Ashkenazic - Common Melody / Torah, F MAJOR, AUDIOPITCHBEND 1; TIPCHA DEFAULT = g8^ a8 g4', () => {
  const s = main[0];
  expect([s.name, s.type, s.key, s.audiopitchbend, s.pitchbend]).toEqual(['Ashkenazic - Common Melody', 'Torah', 'F MAJOR', 1, 0]);
  const d = s.tropes.get('TIPCHA')!.contexts.find((c) => c.attrs.DEFAULT === 'TRUE')!;
  expect(d.notes.map((n) => `${n.pitch}${n.duration}${n.upbeat ? '^' : ''}`)).toEqual(['g8^', 'a8', 'g4']);
});

it('every CONTEXT attribute name is in the §2 union', () => {
  expect(unknownContextAttrs([...main, ...meg, ...teh], CONTEXT_ATTRS)).toEqual([]);
});
it('red check: dropping MILEIL from the allowed list makes the gate fail (the gate can go red)', () => {
  const smaller = new Set(CONTEXT_ATTRS);
  smaller.delete('MILEIL');
  expect(unknownContextAttrs(main, smaller)).toEqual(['MILEIL']);
});

it('matches the sibling table style by style, trope by trope, context by context, note by note', () => {
  expect(table.styles).toHaveLength(main.length);
  const issues: string[] = [];
  const cmpCtx = (where: string, m: Context[], theirs: Ctx[]) => {
    if (m.length !== theirs.length) { issues.push(`${where}: ${m.length} contexts vs ${theirs.length}`); return; }
    m.forEach((c, i) => {
      if (JSON.stringify(c.attrs) !== JSON.stringify(theirs[i].predicate)) issues.push(`${where}[${i}] attrs`);
      if (JSON.stringify(c.notes.map((n) => n.raw)) !== JSON.stringify(theirs[i].notes)) issues.push(`${where}[${i}] notes`);
      cmpCtx(`${where}[${i}].sub`, c.subcontexts, theirs[i].subcontexts ?? []);
    });
  };
  main.forEach((s, i) => {
    const t = table.styles[i];
    if (s.name !== t.NAME || s.type !== t.TYPE || s.key !== t.KEY || s.encoding !== t.ENCODING) issues.push(`style ${i} header`);
    if (JSON.stringify(s.attrs) !== JSON.stringify(t.attributes)) issues.push(`style ${i} attrs`);
    if (s.melodies.length !== t.melodies.length) issues.push(`style ${i} melodies`);
    const names = [...s.tropes.keys()];
    if (JSON.stringify(names) !== JSON.stringify([...new Set(t.tropes.map((x) => x.NAME))])) issues.push(`style ${i} trope names/order`);
    for (const tt of t.tropes) {
      const mine = s.tropes.get(tt.NAME);
      if (!mine) { issues.push(`style ${i} missing ${tt.NAME}`); continue; }
      if (tt.DISP !== (mine.disp ?? null) || tt.IS !== (mine.is ?? null)) issues.push(`style ${i} ${tt.NAME} disp/is`);
    }
    // contexts compared per trope occurrence in table order (duplicate names are concatenated by our Map)
    const byName = new Map<string, Ctx[]>();
    for (const tt of t.tropes) byName.set(tt.NAME, [...(byName.get(tt.NAME) ?? []), ...tt.contexts]);
    for (const [n, cs] of byName) cmpCtx(`style ${i} ${n}`, s.tropes.get(n)!.contexts, cs);
  });
  expect(issues).toEqual([]);
});
