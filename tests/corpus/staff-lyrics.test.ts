// M3 gate 3, lyric golden: the original's printed staff lyrics for Gen 1:1–2:3 (Common Melody, as Play chants it),
// tests/fixtures/golden/staff-lyrics-gen1_1-2_3.txt, transcribed twice independently from the reference's 23 page images
// (docs/OBSERVED.md batch 2; the two copies were identical). One line per verse: `C:V tokens`.
// Token format: a syllable as printed, `*x*` = bold (the stressed syllable), `_` = a melisma extender under a
// continuation note, ` | ` between printed words (a printed word is a run of syllables joined by " - "; maqaf-joined
// Hebrew words are one token in readings.jsonl, so they print as one run).
// RATCHET: tests/fixtures/golden/staff-lyrics-known-diffs.json lists the verses we know differ, with the reason.
// A verse that differs and is not listed fails; a listed verse that no longer differs (or differs differently) fails.
import fs from 'node:fs'; import path from 'node:path';
import { melodyFor } from '../../src/core/melody/events';
import { staffItems, type StaffItem } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { commonMelody, gen } from '../helpers/melody';

// The same options as ui/chant.ts CHANT_OPTS (one aliyah, voice config 207); written out to keep core tests off ui/.
const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true };
const GOLDEN = path.resolve(__dirname, '../fixtures/golden/staff-lyrics-gen1_1-2_3.txt');
const KNOWN = path.resolve(__dirname, '../fixtures/golden/staff-lyrics-known-diffs.json');

type Known = { ref: string; ours: string; golden: string; reason: string };

/** Staff items → one printed line per row, in the golden's token format. */
export function printLyrics(items: StaffItem[], nRows: number): string[] {
  const words: string[][][] = Array.from({ length: nRows }, () => []);
  let last = '';
  for (const it of items) {
    if (it.kind !== 'note') continue;
    const key = `${it.verse}|${it.word}`;
    const ws = words[it.verse];
    if (key !== last) { ws.push([]); last = key; }
    const tok = it.lyric ? (it.lyric.bold ? `*${it.lyric.text}*` : it.lyric.text) : '_';
    ws[ws.length - 1].push(tok);
  }
  return words.map((ws) => ws.map((w) => w.join(' ')).join(' | '));
}

const golden = new Map(fs.readFileSync(GOLDEN, 'utf8').split('\n').filter((l) => l.trim()).map((l) => {
  const m = /^(\d+:\d+) (.*)$/.exec(l);
  if (!m) throw new Error(`golden line: ${l}`);
  return [m[1], m[2]] as const;
}));
const rows = [...Array.from({ length: 31 }, (_, i) => gen(1, i + 1)), gen(2, 1), gen(2, 2), gen(2, 3)];
const refs = rows.map((r) => `${r.chapter}:${r.verse}`);
const ours = new Map(printLyrics(staffItems(melodyFor(rows, commonMelody(), OPTS), rows, translitLyrics(rows)), rows.length)
  .map((line, i) => [refs[i], line] as const));

/** A compact per-verse diff: the differing words side by side (or both lines when the word counts differ). */
function show(ref: string, o: string, g: string): string {
  const ow = o.split(' | '), gw = g.split(' | ');
  if (ow.length !== gw.length) return `${ref}: ${ow.length} words vs golden ${gw.length}\n  ours   ${o}\n  golden ${g}`;
  const d = ow.flatMap((w, i) => (w === gw[i] ? [] : [`  w${i}: ours "${w}"  golden "${gw[i]}"`]));
  return `${ref}:\n${d.join('\n')}`;
}

it('positive control: 34 verses on both sides, 1:1 starts with B\'', () => {
  expect(golden.size).toBe(34);
  expect([...golden.keys()]).toEqual(refs);
  expect(ours.get('1:1')!.startsWith("B' rei *shit*")).toBe(true);
});

it('Gen 1:1–2:3 staff lyrics = the original (ratchet: staff-lyrics-known-diffs.json)', () => {
  const known = (JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { diffs: Known[] }).diffs;
  const knownBy = new Map(known.map((k) => [k.ref, k]));
  const unexpected: string[] = [], stale: string[] = [];
  let matching = 0;
  for (const ref of refs) {
    const o = ours.get(ref)!, g = golden.get(ref)!;
    const k = knownBy.get(ref);
    if (o === g) { matching++; if (k) stale.push(`${ref}: FIXED, delete it from staff-lyrics-known-diffs.json`); continue; }
    if (!k) unexpected.push(show(ref, o, g));
    else if (k.ours !== o || k.golden !== g) stale.push(`${ref}: CHANGED (listed diff no longer this one)\n${show(ref, o, g)}`);
  }
  console.log(`staff lyrics: ${matching}/${refs.length} verses match the golden, ${known.length} known diffs`);
  expect(unexpected.join('\n'), 'NEW lyric differences').toBe('');
  expect(stale.join('\n'), 'stale entries in staff-lyrics-known-diffs.json').toBe('');
  expect(known.every((k) => k.reason.trim().length > 0)).toBe(true);
});

it('maqaf: et-ha-or / ki-tov (1:4) are one word each, syllables hyphenated, no word gap inside', () => {
  const r = [gen(1, 4)];
  const items = staffItems(melodyFor(r, commonMelody(), OPTS), r, translitLyrics(r));
  const run = (w: number) => items.filter((i) => i.kind === 'note' && i.word === w && i.lyric).map((i) => i.kind === 'note' && i.lyric!.hyphenAfter);
  expect(run(2)).toEqual([true, true, false]); // et - ha - or
  expect(run(3)).toEqual([true, false]); // ki - tov
});
