// Data-coverage inventory (docs/DATA-COVERAGE.md): walks EVERY file under TT_DATA_DIR and enumerates what is in it, so
// each element / attribute / value / key can be checked against the code that reads it.
//   nice -n 19 npx tsx scripts/data-coverage.ts                 # summary table on stdout
//   nice -n 19 npx tsx scripts/data-coverage.ts --json out.json # full inventory (keep it under local/: it quotes values)
//   nice -n 19 npx tsx scripts/data-coverage.ts --group 'encodings/tropedef megillot.xml'   # one group, every item
//
// XML: every element path, every attribute per element path, and for enumerated-looking attributes (<= ENUM_CAP distinct
// values) every distinct value; each with an occurrence count and a file count. Element text is the pseudo-attribute
// "#text". %TOKEN% placeholders in any text (tropedef NOTE text, the tutorial pages and exercise lines) are the
// pseudo-attribute "%token%". JSON/JSONL: every key path ([] for array elements) and small-enum values. Anything else:
// kind (extension), count, total bytes.
//
// The tokenizer is a deliberate regex scanner, not a DOM parser: two tropedef files are fragments with no root element,
// and element-name case variants (<COMMENT> vs <Comment>) must stay distinct (getElementsByTagName is case-sensitive).
import fs from 'node:fs';
import path from 'node:path';

const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const ENUM_CAP = 50;
const DISTINCT_CAP = 5000; // cardinality tracking stops here ("5000+")

type Stat = { count: number; files: Set<string>; values: Map<string, number> | null; distinct: Set<string> | null; distinctOver: boolean };
const newStat = (): Stat => ({ count: 0, files: new Set(), values: new Map(), distinct: new Set(), distinctOver: false });

/** A group is one inventory table: one encodings file, or a whole directory of like files. */
class Group {
  items = new Map<string, Stat>();
  fileCount = 0;
  bytes = 0;
  kinds = new Map<string, { count: number; bytes: number }>();
  constructor(public name: string) {}
  hit(item: string, file: string, value?: string) {
    let s = this.items.get(item);
    if (!s) this.items.set(item, (s = newStat()));
    s.count++;
    s.files.add(file);
    if (value === undefined) { s.values = null; s.distinct = null; return; }
    if (s.distinct && !s.distinctOver) {
      s.distinct.add(value);
      if (s.distinct.size > DISTINCT_CAP) s.distinctOver = true;
    }
    if (s.values) {
      s.values.set(value, (s.values.get(value) ?? 0) + 1);
      if (s.values.size > ENUM_CAP) s.values = null;
    }
  }
  file(rel: string, bytes: number) {
    this.fileCount++;
    this.bytes += bytes;
    const ext = path.extname(rel).toLowerCase() || '(none)';
    const k = this.kinds.get(ext) ?? { count: 0, bytes: 0 };
    k.count++; k.bytes += bytes;
    this.kinds.set(ext, k);
  }
}

const groups = new Map<string, Group>();
const groupOf = (rel: string): Group => {
  const parts = rel.split('/');
  let name: string;
  if (parts[0] === 'encodings' || parts.length === 1) name = rel;
  else if (parts[0] === 'help' && /\.xml$/i.test(rel)) name = rel; // uhtoc.xml, uhindex.xml each their own table
  else name = parts[0] + '/**';
  let g = groups.get(name);
  if (!g) groups.set(name, (g = new Group(name)));
  return g;
};

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

function tokens(g: Group, prefix: string, text: string, rel: string) {
  for (const m of text.matchAll(/%([A-Z][A-Z0-9_]*)%/g)) g.hit(`${prefix} %token%`, rel, m[1]);
}

function scanXml(g: Group, text: string, rel: string) {
  const stack: string[] = [];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([A-Za-z_][\w.:\-]*)((?:\s+[^\s=\/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of text.matchAll(re)) {
    if (m[6] !== undefined || m[1] !== undefined) {
      const t = (m[6] !== undefined ? decode(m[6]) : m[1]).trim();
      if (t && stack.length) {
        const p = stack.join('/');
        g.hit(`<${p}> #text`, rel, t.length > 80 ? undefined : t);
        tokens(g, `<${p}> #text`, t, rel);
      }
      continue;
    }
    if (m[3] === undefined) continue;
    if (m[2] === '/') { stack.pop(); continue; }
    stack.push(m[3]);
    const p = stack.join('/');
    g.hit(`<${p}>`, rel);
    for (const a of m[4].matchAll(/([^\s=\/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      const v = decode(a[2] ?? a[3]);
      g.hit(`<${p}> @${a[1]}`, rel, v);
      tokens(g, `<${p}> @${a[1]}`, v, rel);
    }
    if (m[5] === '/') stack.pop();
  }
}

function walkJson(g: Group, v: unknown, p: string, rel: string) {
  if (Array.isArray(v)) { g.hit(p + '[]', rel); for (const x of v) walkJson(g, x, p + '[]', rel); return; }
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      const kp = p ? `${p}.${k}` : k;
      if (x && typeof x === 'object') walkJson(g, x, kp, rel);
      else g.hit(kp, rel, x === null ? 'null' : typeof x === 'string' ? x : JSON.stringify(x));
    }
  }
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(dataDir).sort();
for (const full of files) {
  const rel = path.relative(dataDir, full).split(path.sep).join('/');
  const g = groupOf(rel);
  const bytes = fs.statSync(full).size;
  g.file(rel, bytes);
  const ext = path.extname(rel).toLowerCase();
  if (ext === '.xml') scanXml(g, fs.readFileSync(full, 'utf8'), rel);
  else if (ext === '.json') walkJson(g, JSON.parse(fs.readFileSync(full, 'utf8')), '', rel);
  else if (ext === '.jsonl') {
    for (const line of fs.readFileSync(full, 'utf8').split('\n')) if (line.trim()) walkJson(g, JSON.parse(line), '', rel);
  } else if (ext === '.txt' || ext === '.htm' || ext === '.html') {
    tokens(g, `(${ext})`, fs.readFileSync(full, 'latin1'), rel);
  }
}

// ---- the UNUSED gate (--check): every item docs/DATA-COVERAGE.md calls UNUSED, proven three ways:
//  1. the corpus has it (count > 0 in the inventory above), so a zero below is not an empty corpus;
//  2. the code (src/ and tools/, comments stripped, tests excluded; `parsers` are the files that merely parse it into a
//     field) has no reader matching `reader`;
//  3. positive control: `control`, a sibling the same parser hands on and the app is known to read, IS found by the same
//     instrument (else the instrument is blind, not the item unused).
// Exit 1 on any failure. `--check-red` adds a deliberately wrong row (a USED item declared unused) to show the gate fails.
type Check = { id: string; corpus: Array<[group: string, item: string, value?: string]>; reader: RegExp; control: RegExp;
  parsers?: string[]; scope?: string[] };
const CHECKS: Check[] = [
  // LESSON_NOTES/NOTE: IGNORED-DELIBERATELY since 2026-12-05 (reference b25 5, b28 3: the original never shows a note; every
  // %NOTE_X% becomes nothing, core/tutor/page.ts). Its row proves nothing reads the parsed field. The pages' %NOTE_X% is
  // read (blanked), so it has no row.
  { id: 'tropedef LESSON_NOTES/NOTE (IGNORED-DELIBERATELY: parsed into Style.lessonNotes, never read; not shown, b25 5 / b28 3)', reader: /\blessonNotes\b/, control: /\.melodies\b/, parsers: ['src/core/melody/tropedef.ts'],
    corpus: [['encodings/tropedef.xml', '<TROPEDEFS/TROPEDEF/LESSON_NOTES/NOTE>'], ['encodings/tropedef megillot.xml', '<TROPEDEF/LESSON_NOTES/NOTE>'], ['encodings/tropedef Tehillim.xml', '<TROPEDEF/LESSON_NOTES/NOTE>']] },
  // CONTEXT SONG_OF_MOSES left this list on 2026-12-05: USED for TRUE (core/melody/passages.ts songOfMosesAttribs, reference
  // b25 1); the named Chabad/Binder values USED since 2026-12-05 too, from the original's fixed per-word table measured
  // by the reference b31 runtime probe (src/data/song-of-moses.json; docs/DATA-COVERAGE.md #2, R-SONG-VALUES resolved).
  // CONTEXT IN_JOURNEY left this list on 2026-12-05: USED, from the original's fixed per-word table measured by the reference
  // b35 runtime probe (src/data/journeys.json, core/melody/passages.ts journeysAttribs; R-JOURNEY-VALUES resolved).
  { id: 'tropedef TROPE @DISP (parsed into TropeDef.disp, never read)', reader: /\.disp\b/, control: /\.contexts\b/, parsers: ['src/core/melody/tropedef.ts'],
    corpus: [['encodings/tropedef.xml', '<TROPEDEFS/TROPEDEF/TROPE> @DISP'], ['encodings/tropedef Tehillim.xml', '<TROPEDEF/TROPE> @DISP']] },
  { id: 'tropedef NOTE @CONTINUE (parsed into Note.cont, never read)', reader: /[\w)\]?]\.cont\b/, control: /\.upbeat\b/, parsers: ['src/core/melody/tropedef.ts'],
    corpus: [['encodings/tropedef.xml', '<TROPEDEFS/TROPEDEF/TROPE/CONTEXT/NOTES/NOTE> @CONTINUE'], ['encodings/tropedef megillot.xml', '<TROPEDEF/TROPE/CONTEXT/NOTES/NOTE> @CONTINUE']] },
  // NOTE @EXTRA left this list on 2026-12-07: USED (core/melody/allocate.ts R-EXTRA, golden m519 Casablanca B'reisheet).
  // TROPEDEF @PREFER_FLATS left this list on 2026-12-05: USED (core/staff/model.ts staffSpelling).
  { id: 'tropedef TROPEDEF @ASSIMILATE_PITCH (in Style.flags, never read; every value False)', reader: /ASSIMILATE_PITCH/, control: /ASSIMILATE_RHYTHM/,
    corpus: [['encodings/tropedef.xml', '<TROPEDEFS/TROPEDEF> @ASSIMILATE_PITCH']] },
  // sedrot @TYPEAUX left this list on 2026-12-05: USED (core/melody/auxMelody.ts auxType, reference b25 3).
  { id: 'sedrot OPTION @DAY (Tehillim day; the calendar matches option NAMEs instead)', reader: /attr\('DAY'\)|attrs\.DAY\b|attrs\['DAY'\]/, control: /attr\('SPECIAL'\)/,
    corpus: [['encodings/sedrot.xml', '<READINGS/READING/OPTION> @DAY']] },
  { id: 'training OPTION @FORCEBOOK/FORCECHAPTER/FORCEVERSE (kept in Lesson.attrs, never read)', reader: /FORCE(BOOK|CHAPTER|VERSE)/, control: /\.lessonWindow\b/, parsers: ['src/core/tutor/training.ts'],
    corpus: [['encodings/training.xml', '<TRAININGS/TRAINING/OPTION> @FORCEBOOK']] },
  { id: 'training OPTION @CUSTOM="REFORM" (kept in Lesson.attrs, never read)', reader: /attrs\.CUSTOM|attrs\['CUSTOM'\]|'REFORM'|"REFORM"/, control: /\.lessonWindow\b/, parsers: ['src/core/tutor/training.ts'],
    corpus: [['encodings/training.xml', '<TRAININGS/TRAINING/OPTION> @CUSTOM']] },
  { id: 'tropenames3 context-variant Hebrew spellings (*_HEB_VALUE other than HEB_VALUE)', reader: /PESIK_HEB_VALUE|\}_HEB_VALUE|_HEB_VALUE['"`]/, control: /'HEB_VALUE'/,
    corpus: [['encodings/tropenames3.xml', '<TROPENAMES/TRADITION/CHR> @ON_ONE_WORD_BEFORE_PESIK_HEB_VALUE'], ['encodings/tropenames3.xml', '<TROPENAMES> @ON_ONE_WORD_BEFORE_PESIK_HEB_VALUE']] },
  { id: 'tropenames3 HEB_CHAR_VALUE (legacy-font bytes; evidence for tgbt.ts only)', reader: /HEB_CHAR_VALUE/, control: /'HEB_VALUE'/,
    corpus: [['encodings/tropenames3.xml', '<TROPENAMES/TRADITION/CHR> @HEB_CHAR_VALUE']] },
  { id: 'prayers Verse @Resp (parsed into PrayerVerse.resp, never read)', reader: /\.resp\b/, control: /\.cong\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Lyrics/Verse> @Resp']] },
  { id: 'prayers Verse @NewPar (parsed into PrayerVerse.newPar, never read)', reader: /\.newPar\b/, control: /\.chaz\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Lyrics/Verse> @NewPar']] },
  // prayers Verse @VerseStarts left this list on 2026-12-05: USED (src/ui/prayers/staff.ts, lyric capitals, reference b33 4).
  { id: 'prayers Verse @VerseEnds (parsed, never read)', reader: /\.verseEnds\b/, control: /\.chaz\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Lyrics/Verse> @VerseEnds']] },
  { id: 'prayers Verse @NOpt (parsed into PrayerVerse.nopt, never read)', reader: /\.nopt\b/, control: /\.chaz\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Lyrics/Verse> @NOpt']] },
  { id: 'prayers Elem @Upbeat (parsed into PrayerElem.upbeat, never read)', reader: /\.upbeat\b/, control: /\.eop\b/, parsers: ['src/core/prayers/parse.ts'], scope: ['src/core/prayers', 'src/ui/prayers'],
    corpus: [['prayers/**', '<Song/Music/Elem> @Upbeat', 'TRUE']] },
  { id: 'prayers Elem @Syl_Start/@Syl_End (parsed, never read; Lyr_Idx carries the same)', reader: /\.syl(Start|End)\b/, control: /\.eop\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Music/Elem> @Syl_Start']] },
  { id: 'prayers Elem @Key_Sig (parsed into PrayerElem.keySig, never read)', reader: /\.keySig\b/, control: /\.timeSig\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Music/Elem> @Key_Sig']] },
  { id: 'prayers Song @ShowScore/@AllowMusicPrinting/@AllowAudioRecording/@ShowTropes (in Prayer.attrs, never read)', reader: /ShowScore|AllowMusicPrinting|AllowAudioRecording|ShowTropes/, control: /\.justMelody\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song> @ShowScore'], ['prayers/**', '<Song> @ShowTropes']] },
  { id: 'prayers O1..O5, O7 option strings (only O6/NO6 digit 15 is applied)', reader: /opts\.N?O[1-57]\b|opts\[['"]N?O[1-57]/, control: /opts\.O6\b/,
    corpus: [['prayers/**', '<Song/Lyrics/Verse> @O4', '40000000000000'], ['prayers/**', '<Song/Lyrics/Verse> @O3', '6000000']] },
  { id: 'services.json Service_Siddur / _Shul / _Creator_ID / _Nusach / _Time / _Svc_Date (parsed into Service, never read)',
    reader: /\.(siddur|shul|creatorId)\b|(service|\bs|svc|sv)\??\.(nusach|time|date)\b/, control: /\.denomination\b/, parsers: ['src/core/prayers/catalog.ts'],
    corpus: [['services.json', '[].Service_Siddur'], ['services.json', '[].Service_Time'], ['services.json', '[].Service_Nusach']] },
  { id: 'services.json Default_Selection (parsed into ServiceItem.defaultSelection, never read; "?" throughout)', reader: /\.defaultSelection\b/, control: /\.display\b/, parsers: ['src/core/prayers/catalog.ts'],
    corpus: [['services.json', '[].selections[].Default_Selection']] },
  { id: 'prayers Song @Nusach (parsed into Prayer.nusach, never read; "Ashkenaz" throughout)', reader: /(prayer|shown|\bp|pr)\??\.nusach\b/, control: /\.hname\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song> @Nusach']] },
  { id: 'prayers Elem @Pivot (parsed, never read; FALSE throughout)', reader: /\.pivot\b/, control: /\.eop\b/, parsers: ['src/core/prayers/parse.ts'],
    corpus: [['prayers/**', '<Song/Music/Elem> @Pivot']] },
  { id: 'tropedef TROPE @IS (parsed into TropeDef.is, never read)', reader: /[\w)\]?]\.is\b/, control: /\.contexts\b/, parsers: ['src/core/melody/tropedef.ts'],
    corpus: [['encodings/tropedef Tehillim.xml', '<TROPEDEF/TROPE> @IS']] },
  { id: 'services.json Service_Selection_Prayer_Description (parsed into ServiceItem.description, never read)', reader: /item\??\.description|\bit\.description/, control: /\.display\b/, parsers: ['src/core/prayers/catalog.ts'],
    corpus: [['services.json', '[].selections[].Service_Selection_Prayer_Description']] },
  { id: 'prayers-index.jsonl (never loaded)', reader: /prayers-index/, control: /services\.json/,
    corpus: [['prayers-index.jsonl', 'name']] },
  { id: "readings.jsonl book 'cls' (no BOOK_CODES entry: unreachable)", reader: /['"]cls['"]|\bCLS\b/, control: /['"]psa['"]/, scope: ['src/core', 'src/ui'],
    corpus: [['readings.jsonl', 'book', 'cls']] },
];

function codeFiles(dirs: string[]): string[] {
  const out: string[] = [];
  const rec = (d: string) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) rec(f);
      else if (/\.(ts|tsx)$/.test(e.name)) out.push(f);
    }
  };
  dirs.forEach(rec);
  return out;
}
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function runChecks(red: boolean): boolean {
  const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const rows = red ? [...CHECKS, { id: 'RED DEMO: %HEB_CHARS_X% declared unused (it is used: core/tutor/page.ts)', reader: /HEB_CHARS_/, control: /HEB_CHARS_/,
    scope: ['src/core/tutor', 'src/ui/tutor'], corpus: [['tutorials/**', '(.htm) %token%']] } as Check] : CHECKS;
  const cache = new Map<string, string>();
  const text = (f: string) => cache.get(f) ?? (cache.set(f, stripComments(fs.readFileSync(f, 'utf8'))), cache.get(f)!);
  let ok = true;
  const corpusFiles = codeFiles(['src', 'tools'].map((d) => path.join(repo, d)));
  if (!corpusFiles.length) { console.log('FAIL: no code files found under src/ and tools/ (instrument blind)'); return false; }
  for (const c of rows) {
    let n = 0;
    for (const [gname, item, value] of c.corpus) {
      const s = groups.get(gname)?.items.get(item);
      if (!s) continue;
      n += value === undefined ? s.count : (s.values?.get(value) ?? 0);
    }
    const files = (c.scope ? codeFiles(c.scope.map((d) => path.join(repo, d))) : corpusFiles)
      .filter((f) => !/src\/(x86|win32|fonttest)\//.test(f));
    const rel = (f: string) => path.relative(repo, f);
    const readers = files.filter((f) => !(c.parsers ?? []).includes(rel(f)) && c.reader.test(text(f))).map(rel);
    const controls = files.filter((f) => !(c.parsers ?? []).includes(rel(f)) && c.control.test(text(f))).map(rel);
    const pass = n > 0 && readers.length === 0 && controls.length > 0;
    ok &&= pass;
    console.log(`${pass ? 'ok  ' : 'FAIL'}  corpus ${n}  readers ${readers.length}${readers.length ? ' (' + readers.join(', ') + ')' : ''}  control ${c.control} in ${controls.length} file(s)  ${c.id}`);
  }
  return ok;
}

// ---- output
const args = process.argv.slice(2);
if (args.includes('--check') || args.includes('--check-red')) {
  const ok = runChecks(args.includes('--check-red'));
  console.log(ok ? `\nall ${CHECKS.length} UNUSED items proven (corpus > 0, no reader, control found)` : '\nGATE FAILED');
  process.exit(ok ? 0 : 1);
}
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const only = args.includes('--group') ? args[args.indexOf('--group') + 1] : null;
const fmtVals = (s: Stat) => {
  if (!s.values) return s.distinct ? `${s.distinctOver ? DISTINCT_CAP + '+' : s.distinct.size} distinct` : '';
  return [...s.values].sort((a, b) => b[1] - a[1]).map(([v, n]) => `${JSON.stringify(v.length > 60 ? v.slice(0, 57) + '...' : v)}×${n}`).join(' ');
};
const summary = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
if (jsonOut) {
  const obj = summary.map((g) => ({
    group: g.name, files: g.fileCount, bytes: g.bytes, kinds: Object.fromEntries(g.kinds),
    items: [...g.items].map(([item, s]) => ({ item, count: s.count, files: s.files.size,
      values: s.values ? Object.fromEntries(s.values) : null,
      distinct: s.distinct ? (s.distinctOver ? `${DISTINCT_CAP}+` : s.distinct.size) : null })),
  }));
  fs.writeFileSync(jsonOut, JSON.stringify(obj, null, 1));
}
let total = 0;
for (const g of summary) {
  if (only && g.name !== only) continue;
  total += g.fileCount;
  console.log(`\n## ${g.name}: ${g.fileCount} files, ${g.bytes} bytes; ` + [...g.kinds].map(([k, v]) => `${k} ${v.count} (${v.bytes} B)`).join(', '));
  for (const [item, s] of g.items) console.log(`  ${item}\t${s.count}\t${s.files.size}f\t${fmtVals(s)}`);
}
console.log(`\n# ${only ? total : files.length} files walked under ${dataDir}`);
