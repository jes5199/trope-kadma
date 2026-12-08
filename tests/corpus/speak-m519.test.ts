// THE m519 GATE (reference msg 50526, bead tt-cqx; tt-handoff/speak/m519-casablanca-rising-{on,off}.txt, SHA256SUMS lines
// 67-68; setting shots tt-handoff/shots/m519/set-m519-casablanca-rising-*.png). B'reisheet Shabbat, every tab ticked
// (Gen 1:1-6:8), Play from 1:1, "Sephardic - Moroccan - Casablanca", 207 config, default speed: the reference's capture for
// the "Put rising last note ..." box ticked and unticked. The two are the same bytes (the box changes nothing: tt-cqx).
// Taken for that question only, they were never gated as a STYLE capture: the first Casablanca string, the first of a
// Moroccan style. Byte for byte after two rules (docs/M5-GATES.md "m519"):
//   R-MONOSYLLABLE (context.ts): MONOSYLLABLE, unlike MONOSYLLABIC, is no condition: Casablanca's SILLUQ
//     MONOSYLLABLE="TRUE" context (d8 g8 e-3, no upbeats) sings every silluq (was: the DEFAULT, 112 verses red).
//   R-EXTRA (allocate.ts): an EXTRA="TRUE" note is not a main note for A2/A3; it follows them on the word's last
//     syllable (Casablanca ETNACHTA's 7-20; was: moved as a falling last note, 34 verses red).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style, type Context } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, melodyOptsFor } from '../../src/core/melody/styles';
import { CAPTURE_207 } from '../../src/core/speak/generate';
import { playCall, torahFlags } from '../../src/core/speak/playFrom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { readData, evidenceDir } from '../helpers/data';

const FILE = 'm519-casablanca-rising-on.txt';
// SHA256SUMS: m519-casablanca-rising-on.txt and -off.txt, the same hash (the box ticked or not: one string)
const SHA = 'fa39f4412d96c79cfddb8927faac2b20bee3980e998bd8162fdab0f9a5fc0db2';
const BYTES = 314295, MARKS = 8078;
const golden = fs.readFileSync(path.join(evidenceDir, FILE), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const tabs = tabParts(sedrot.find((r) => r.name === "B'reisheet")!.options[0]);
const CASABLANCA = styles.find((s) => s.type === 'Torah' && s.name === 'Sephardic - Moroccan - Casablanca')!;
const parts = tabs.map((t) => expandRange(t.range, db));
const ours = (style: Style = CASABLANCA) =>
  playCall(parts, null, style, melodyOptsFor(CAPTURE_207, 'Torah'), torahFlags(tabs.map((t) => t.key), style));
const mapContexts = (s: Style, f: (c: Context) => Context): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) =>
  [k, { ...t, contexts: t.contexts.map(f) }])) });

describe('GATE m519: B\'reisheet, every tab, Play from 1:1, Sephardic - Moroccan - Casablanca', () => {
  it('positive control: the door\'s bytes, 8,078 marks, the 207 header; the call is the one described', () => {
    expect([createHash('sha256').update(golden).digest('hex'), Buffer.byteLength(golden)]).toEqual([SHA, BYTES]);
    const m = splitMarks(golden);
    expect(m.marks.length).toBe(MARKS);
    expect(m.head.startsWith('[:phon arpa on] [:volume set 99] [:index start 250] [:lang he]')).toBe(true);
    expect(tabs.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
    expect(parts[0][0]).toMatchObject({ book: 'gen', chapter: 1, verse: 1 });
    expect(parts.at(-1)!.at(-1)).toMatchObject({ book: 'gen', chapter: 6, verse: 8 });
    expect(CASABLANCA.flags).toMatchObject({ TRUNCATE_EXTRA_UPBEATS: 'TRUE', ADJUST_HIGH_MILEIL_LAST_NOTE: 'TRUE' });
  });
  it('BYTE GATE: byte for byte', () => {
    const c = ours();
    expect(firstDiff(c.text, golden)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(c.text === golden).toBe(true);
    expect([c.first, c.last]).toEqual([0, MARKS - 1]);
  });
  // reds: each rule taken away fails, at the first word it decides
  it('red (R-MONOSYLLABLE): read as MONOSYLLABIC, the SILLUQ context matches no silluq: first difference Gen 1:1 ha\'arets, mark 19', () => {
    const s = mapContexts(CASABLANCA, (c) => ('MONOSYLLABLE' in c.attrs
      ? { ...c, attrs: Object.fromEntries(Object.entries(c.attrs).map(([k, v]) => [k === 'MONOSYLLABLE' ? 'MONOSYLLABIC' : k, v])) } : c));
    const d = firstDiff(ours(s).text, golden);
    expect(d?.mark).toBe(19);
  });
  it('red (R-EXTRA): the EXTRA note taken as a main note: first difference Gen 1:5 laylah (mileil; the milra 1:1 elohim sings alike either way), mark 167', () => {
    const s = mapContexts(CASABLANCA, (c) => ({ ...c, notes: c.notes.map((n) => ({ ...n, extra: null })) }));
    const d = firstDiff(ours(s).text, golden);
    expect(d?.mark).toBe(167);
  });
});
