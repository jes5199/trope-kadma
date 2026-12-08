// Shared by tests/corpus/melody-golden.test.ts and scripts/align-golden.ts: run the melody engine on
// B'reisheet (first option "Shabbat", every part, Common Melody Torah) and compare it mark by mark with the
// golden DECtalk string. Missing inputs THROW (tests fail, not skip).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpeak, type Mark } from '../../src/core/speak/parse';
import { verseSegments } from '../../src/core/speak/golden';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { melodyFor, type MelodyEvent, type MelodyTrace, type MelodyOpts } from '../../src/core/melody/events';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
export const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
export const evidenceDir = process.env.TT_EVIDENCE_DIR ?? path.join(root, 'tests/fixtures/golden');
const must = (p: string) => {
  if (!fs.existsSync(p)) throw new Error(`input missing (FAIL, not skip): ${p}`);
  return fs.readFileSync(p, 'utf8');
};

export type GoldenVerse = { k: number; ref: string; row: ReadingRow; marks: Mark[]; firstMark: number; part: string; endOfPart: boolean };
export type Corpus = { verses: GoldenVerse[]; style: Style; rows: ReadingRow[] };

let cache: Map<string, Corpus> = new Map();
export function loadCorpus(file = 'dectalk-speak-breisheet-rishon-207.txt'): Corpus {
  const hit = cache.get(file);
  if (hit) return hit;
  const text = must(path.join(evidenceDir, file)).split('\n').filter((l) => l.trim()).pop()!;
  const segs = verseSegments(parseSpeak(text));
  const db = parseReadings(must(path.join(dataDir, 'readings.jsonl')));
  const rows = [1, 2, 3, 4, 5, 6].flatMap((c) => db.chapterVerses('gen', c)).filter((r) => r.chapter < 6 || r.verse <= 8);
  if (rows.length !== 146 || segs.length !== 150) throw new Error(`corpus shape: ${rows.length} verses, ${segs.length} segments`);
  const sedrot = parseSedrot(must(path.join(dataDir, 'encodings/sedrot.xml')));
  const opt = sedrot.find((r) => r.name === "B'reisheet")!.options[0];
  if (opt.name !== 'Shabbat') throw new Error(`B'reisheet first option is ${opt.name}`);
  const partOf = (r: ReadingRow) => opt.parts.find((p) => {
    const a = p.range.from, b = p.range.to;
    const x = r.chapter * 1000 + r.verse;
    return x >= a.ch * 1000 + a.v && x <= b.ch * 1000 + b.v;
  })!;
  const styles = parseTropedefs(must(path.join(dataDir, 'encodings/tropedef.xml')), 'tropedef.xml');
  const style = styles[0];
  if (style.name !== 'Ashkenazic - Common Melody' || style.type !== 'Torah') throw new Error(`style 0 is ${style.name}/${style.type}`);
  const verses = rows.map((row, k) => {
    const p = partOf(row);
    return { k, ref: `${row.chapter}:${row.verse}`, row, marks: segs[k].marks, firstMark: segs[k].first, part: p.key,
      endOfPart: p.range.to.ch === row.chapter && p.range.to.v === row.verse };
  });
  const c = { verses, style, rows };
  cache.set(file, c);
  return c;
}

export type VerseRun = { v: GoldenVerse; events: MelodyEvent[]; trace: MelodyTrace };
export type PartRun = { part: string; verses: GoldenVerse[]; events: MelodyEvent[]; trace: MelodyTrace };
/** Run each part of the option as one call (END_OF_ALIYAH at the part's end), as the app plays an aliyah. */
export function runParts(c: Corpus, opts: Omit<MelodyOpts, 'endOfAliyah'>): PartRun[] {
  const parts = [...new Set(c.verses.map((v) => v.part))];
  return parts.map((part) => {
    const verses = c.verses.filter((v) => v.part === part);
    if (!verses[verses.length - 1].endOfPart) throw new Error(`part ${part} does not end inside Gen 1:1–6:8`);
    const trace: MelodyTrace = { units: [], selections: [], diag: [] };
    const events = melodyFor(verses.map((v) => v.row), c.style, { ...opts, endOfAliyah: true }, trace);
    return { part, verses, events, trace };
  });
}
/** The part runs split per verse (events carry their verse). */
export function runEngine(c: Corpus, opts: Omit<MelodyOpts, 'endOfAliyah'>): VerseRun[] {
  const out: VerseRun[] = [];
  for (const p of runParts(c, opts)) {
    for (const v of p.verses) {
      const same = (r: { chapter: number; verse: number }) => r.chapter === v.row.chapter && r.verse === v.row.verse;
      out.push({ v, events: p.events.filter((e) => same(e.verse)), trace: {
        units: p.trace.units.filter((u) => same(u.verse)), selections: [],
        diag: p.trace.diag.filter((d) => d.includes(` ${v.ref} `) || d.startsWith(`${v.ref} `)) } });
    }
  }
  return out;
}

export type MarkDiff = { mark: number; verse: string; field: string; ours: string; golden: string; at: string };
export function fmtEvent(e: MelodyEvent | undefined): string {
  if (!e) return '—';
  if (e.kind === 'rest') return `rest ${e.ms}`;
  return `${e.pitch}/${e.hz} ${e.letter}/${e.ms}${e.continues ? '-' : ''}`;
}
export function fmtMark(m: Mark | undefined): string {
  if (!m) return '—';
  if (m.kind === 'rest') return `rest ${m.ms}`;
  return `${m.hz} ${m.ms}${m.continues ? '-' : ''}`;
}
/** Every mark where kind, hz, ms or syllable membership (continues) differ. */
export function compareVerse(r: VerseRun): MarkDiff[] {
  const out: MarkDiff[] = [];
  const n = Math.max(r.events.length, r.v.marks.length);
  for (let i = 0; i < n; i++) {
    const e = r.events[i], m = r.v.marks[i];
    const at = e ? (e.kind === 'note' ? `w${e.word}.${e.syl} ${e.trope}#${e.context} ${e.rule}` : `rest after w${e.afterWord}`) : '';
    const d = (field: string) => out.push({ mark: r.v.firstMark + i, verse: r.v.ref, field, ours: fmtEvent(e), golden: fmtMark(m), at });
    if (!e || !m || e.kind !== m.kind) { d('kind'); continue; }
    if (e.ms !== m.ms) d('ms');
    if (e.kind === 'note' && m.kind === 'note') {
      if (e.hz !== m.hz) d('hz');
      if (e.continues !== m.continues) d('continues');
    }
  }
  return out;
}

/** All mismatching marks of a verse range, and a printable table from the first divergence on. */
export function gateReport(runs: VerseRun[], rows = 14): { diffs: MarkDiff[]; firstMark: number | null; table: string } {
  const diffs = runs.flatMap(compareVerse);
  if (!diffs.length) return { diffs, firstMark: null, table: '' };
  const first = diffs[0];
  const r = runs.find((x) => x.v.ref === first.verse)!;
  const i0 = first.mark - r.v.firstMark;
  const raw = r.v.row.text.split(' ').filter(Boolean);
  const lines = [`first divergence: mark ${first.mark} (Gen ${first.verse}, ${first.field}); ${new Set(diffs.map((d) => d.mark)).size} marks differ`,
    'mark | ours | golden | word/syl | unit/context'];
  for (let i = i0; i < Math.min(i0 + rows, Math.max(r.events.length, r.v.marks.length)); i++) {
    const e = r.events[i], m = r.v.marks[i];
    const ws = e ? (e.kind === 'note' ? `w${e.word} ${raw[e.word]} .${e.syl}` : `after w${e.afterWord}`) : '';
    const uc = e && e.kind === 'note' ? `${e.trope}#${e.context} ${e.rule}` : '';
    lines.push(`${r.v.firstMark + i} | ${fmtEvent(e)} | ${fmtMark(m)} | ${ws} | ${uc}`);
  }
  return { diffs, firstMark: first.mark, table: lines.join('\n') };
}
