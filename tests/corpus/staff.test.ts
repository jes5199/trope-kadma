// M3 gate 2: Gen 1:1–2:3, Common Melody, as Play chants it → staff items. Counts, order, and the Gen 1:1 literal.
import { melodyFor } from '../../src/core/melody/events';
import { staffItems, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { CLEF_WIDTH, layoutSystems } from '../../src/core/staff/layout';
import { drawSystem, headX } from '../../src/ui/staffGeometry';
import { commonMelody, gen } from '../helpers/melody';
import { arial } from '../helpers/arial';
import { eventMarks } from '../../src/ui/chant';

// The same options as ui/chant.ts CHANT_OPTS (one aliyah, voice config 207); written out to keep core tests off ui/.
const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true };
const rows = [...Array.from({ length: 31 }, (_, i) => gen(1, i + 1)), gen(2, 1), gen(2, 2), gen(2, 3)];
const events = melodyFor(rows, commonMelody(), OPTS);
const items = staffItems(events, rows, translitLyrics(rows));

it('Gen 1:1–2:3: one staff item per event, notes ↔ notes and rests ↔ rests, in order (non-zero counts)', () => {
  const notes = events.filter((e) => e.kind === 'note').length, rests = events.length - notes;
  expect(rows).toHaveLength(34);
  expect(notes).toBeGreaterThan(1000);
  expect(rests).toBeGreaterThan(100);
  expect(items.filter((i) => i.kind === 'note')).toHaveLength(notes);
  expect(items.filter((i) => i.kind === 'rest')).toHaveLength(rests);
  expect(items.map((i) => `${i.kind}${i.ev}`)).toEqual(events.map((e, i) => `${e.kind}${i}`));
  // every syllable start has a lyric, every continuation an extender
  for (const it of items) if (it.kind === 'note') expect(it.lyric === null).toBe(it.extender);
});

it('every staff item names the same (verse, word) as the player\'s mark map (ui/chant.ts eventMarks)', () => {
  // The staff box and the Hebrew pane's sung word must agree on every index mark. A rest names afterWord, as
  // eventMarks does.
  const marks = eventMarks(events, rows);
  expect(marks.size).toBe(items.length);
  expect(items.length).toBeGreaterThan(1000);
  const bad: string[] = [];
  items.forEach((it, i) => {
    const m = marks.get(i);
    const w = it.kind === 'note' ? it.word : it.afterWord;
    if (!m || m.verse !== it.verse || m.word !== w) bad.push(`item ${i}: staff ${it.verse}.${w}, mark ${m ? `${m.verse}.${m.word}` : 'none'}`);
  });
  expect(bad).toEqual([]);
});

it('Gen 1:1 staff = the original\'s screenshot reading (step, glyph, slur, lyric, bold, hyphen)', () => {
  const v1 = items.filter((i) => i.verse === 0);
  const show = v1.map((i) => {
    if (i.kind === 'rest') return `rest ${i.glyph.base}${i.glyph.dots ? '.' : ''}`;
    const n = i as StaffNote;
    const l = n.lyric ? ` ${n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text}${n.lyric.hyphenAfter ? ' -' : ''}` : ' __';
    return `${n.step}${n.acc ?? ''} ${n.glyph.base}${n.glyph.dots ? '.' : ''}${n.slurToNext ? ' (' : ''}${l}`;
  });
  // steps: c=0 e=2 f=3 g=4 a=5; caps = bold (the stressed syllable)
  expect(show).toEqual([
    "4 t. B' -", '4 e rei -', '5 e ( SHIT', '4 q __', 'rest e',
    '4 e ba -', '3 e RA',
    '0 e e -', '0 e lo -', '4 e. HIM', 'rest q',
    '4 e ( EIT', '2 e __',
    '4 e ha -', '4 e sha -', '5 e MA -', '4 q yim', 'rest e',
    "0 t. v' -", '4 e ( EIT', '2 e __',
    '4 e ha -', '5 e. A -', '3 e. retz', 'rest q.',
  ]);
});

it('layout of the whole range: every item placed once, systems filled item by item (a word may run on)', () => {
  const measure = (t: string, bold: boolean) => t.length * (bold ? 8 : 7);
  const systems = layoutSystems(items, rows, 900, measure);
  expect(systems.length).toBeGreaterThan(10);
  expect(systems.flatMap((s) => s.items.map((p) => p.item))).toEqual(items);
  expect(systems.flatMap((s) => s.verseLabels.map((l) => l.label))).toEqual(rows.map((r) => `${r.chapter}:${r.verse}`));
  let inWord = 0;
  const key = (i: (typeof items)[number]) => `${i.verse}.${i.kind === 'note' ? i.word : i.afterWord}`;
  for (let k = 1; k < systems.length; k++) {
    // greedy: the next system's first item (with its bar / label) would not have fitted
    const prev = systems[k - 1], first = systems[k].items[0];
    const lead = (systems[k].verseLabels[0]?.x === CLEF_WIDTH ? first.x - CLEF_WIDTH : 0);
    expect(prev.width + lead + first.width, `break ${k}`).toBeGreaterThan(900);
    if (key(prev.items.at(-1)!.item) === key(first.item)) inWord++;
  }
  expect(inWord).toBeGreaterThan(0);
  for (const s of systems) expect(s.width).toBeLessThanOrEqual(900);
});


// m3a's lyric centres on its first system (syllables and extenders in order; x in the screenshot, the staff from 15)
const M3A_SYS1 = [129, 162.5, 201, 242.5, 313, 345, 379, 410.5, 448, 521.5, 559.5, 600, 637, 676.5, 715, 786.5, 820.5, 858.5, 899,
  927.5, 966, 1106.5, 1141, 1169.5, 1203.5, 1236.5, 1269.5, 1302.5, 1340, 1415, 1444.5, 1480, 1520.5];

it('Gen 1:1–1:4 at the original\'s width (Arial 14 lyrics) breaks where m3a does and spaces as it does', () => {
  // m3a-breisheet-gen1_1-3-staff.png: the staff lines run x 15–1577 (1562 px, clef included)
  const systems = layoutSystems(items, rows, 1562, arial);
  const show = (p: (typeof systems)[number]['items'][number]) => p.item.kind === 'rest' ? 'rest'
    : (p.item as StaffNote).lyric ? (p.item as StaffNote).lyric!.text : '__';
  // "to -" / "hu" (inside the word tohu), "1:3 Va -" / "yo" (inside va-yo-mer)
  expect(systems.slice(0, 2).map((s) => show(s.items.at(-1)!))).toEqual(['to', 'Va']);
  expect(systems.slice(1, 3).map((s) => show(s.items[0]))).toEqual(['hu', 'yo']);
  // m3a ends system 3 at "ki - tov" and starts system 4 with the rest after it; ours keeps that rest on system 3
  // (system 3 is ~35px narrower than m3a's, docs/OBSERVED.md tt-3k0)
  expect(show(systems[2].items.at(-2)!)).toBe('tov');
  // every lyric of the first system within 8px of m3a's
  const xs = systems[0].items.filter((p) => p.item.kind === 'note').map((p) => headX(p) + 15);
  expect(xs).toHaveLength(M3A_SYS1.length);
  expect(Math.max(...xs.map((x, i) => Math.abs(x - M3A_SYS1[i])))).toBeLessThan(8);
});

it('systems are ragged, not stretched (b8 9): staff lines the full width, notes stop where they end; the last system short', () => {
  // shots/b8/9-scan: Rishon's right-most notehead/lyric per system lands anywhere from x=1529 to 1569 on a staff ending
  // at ~1575; 9-staff-last-system-gen6_8.png: the reading's last system has a note, a rest and the double bar at the left
  const W = 1562;
  const systems = layoutSystems(items, rows, W, arial);
  expect(systems.length).toBeGreaterThan(10);
  const ends = systems.map((s) => s.width);
  for (const s of systems.slice(0, -1)) {
    const d = drawSystem(s, { measure: arial, width: W });
    expect(d.staffLines.every((l) => l.x1 === 0 && l.x2 === W)).toBe(true);
    expect(s.width).toBeLessThanOrEqual(W);
  }
  expect(new Set(ends.slice(0, -1).map(Math.round)).size).toBeGreaterThan(3); // ragged: the ends differ
  expect(ends.at(-1)!).toBeLessThan(W - 40); // the last system stops where its items end (Gen 2:3 here)
  const last = drawSystem(systems.at(-1)!, { measure: arial, width: W });
  expect(last.staffLines[0].x2).toBe(W);
});
