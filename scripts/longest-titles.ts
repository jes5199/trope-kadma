// The longest reader titles in the whole catalogue (jes: titles shown in full): every entry the Readings picker offers
// (By book, and By calendar under every filter over a few years, both locales, alternatives included), opened as the
// reader opens it (src/mobile/reading.ts openRef), longest title first. Usage: npx tsx scripts/longest-titles.ts [N]
import { parseSedrot } from '../src/core/catalog/sedrot';
import { parseReadings } from '../src/core/readings';
import { absFromIso } from '../src/core/calendar/hebrew';
import { FILTERS } from '../src/core/calendar/picker';
import { bookSections, calendarSections, type PickEntry } from '../src/mobile/readingsList';
import { openRef } from '../src/mobile/reading';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
import fs from 'node:fs';
import path from 'node:path';

const readData = (rel: string) => fs.readFileSync(path.join(process.env.TT_DATA_DIR ?? '$TT_DATA_DIR', rel), 'utf8');

setDomParser(new DOMParser());
const n = Number(process.argv[2] ?? 10);
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const db = parseReadings(readData('readings.jsonl'));
const entries: PickEntry[] = bookSections(catalog).flatMap((s) => s.entries);
for (const year of ['2026', '2027', '2028', '2029']) for (const locale of ['diaspora', 'israel'] as const) for (const f of FILTERS) {
  for (const s of calendarSections(catalog, absFromIso(`${year}-01-01`), locale, f)) for (const e of s.entries) entries.push(e, ...(e.alts ?? []));
}
const titles = new Map<string, string>();
for (const e of entries) {
  if (titles.has(e.id)) continue;
  const o = openRef(e.ref, catalog, db);
  if (!('error' in o)) titles.set(e.id, o.title);
}
console.log(`${entries.length} picker entries, ${titles.size} distinct openable readings`);
for (const [id, t] of [...titles].sort((a, b) => b[1].length - a[1].length).slice(0, n)) console.log(`${t.length}\t${t}\t${id}`);
