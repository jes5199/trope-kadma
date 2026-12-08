// Task 9: note → syllable allocation (A1–A6) and rests (R1). Every expectation is a golden word (Gen 1).
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord } from '../../src/core/syllables/syllabify';
import { allocate, upbeatDur, posttonicDur, lastNoteMoves, type SylNote } from '../../src/core/melody/allocate';
import { durationToken, dur2ms } from '../../src/core/melody/duration';
import { restAfter } from '../../src/core/melody/rests';
import type { Note } from '../../src/core/melody/tropedef';
import { commonMelody } from '../helpers/melody';

const notes = (trope: string, attrs: Record<string, string>): Note[] => {
  const c = commonMelody().tropes.get(trope)!.contexts.find((x) => JSON.stringify(x.attrs) === JSON.stringify(attrs));
  if (!c) throw new Error(`${trope} ${JSON.stringify(attrs)}`);
  return c.notes;
};
const D = { DEFAULT: 'TRUE' };
const tipcha = notes('TIPCHA', D), silluq = notes('SILLUQ', D), zakef = notes('ZAKEF_KATON', D);
const munachBeforeEtnachta = notes('MUNACH', { BEFORE: 'ETNACHTA' }), munachBeforeZakef = notes('MUNACH', { BEFORE: 'ZAKEF_KATON' });
/** one unit owning the whole word */
const al = (ns: Note[], w: string, stress: number, last = false) => {
  const syllables = syllabifyWord(tokenizeWord(w), { lastWordOfVerse: last });
  return allocate(ns, { syllables, owned: [0, syllables.length - 1], stressSyl: stress, last: true });
};
const lettersOf = (a: SylNote[][]) => a.map((s) => s.map((n) => `${n.pitch}:${n.letter}`));

it('converter 02268066 reproduces D1 for the plain codes', () =>
  expect(['3', '4', '5', '6', '8', '10', '11', '12', '16', '32'].map((c) => durationToken(Number(c))))
    .toEqual(['q.', 'q', 'q', 'e.', 'e', 'e', 'e', 's.', 's', 't']));
it('tipcha milra: both main notes on the stressed syllable; shewa upbeat t.', () =>
  expect(lettersOf(al(tipcha, 'B.:]5/R")$I73YT', 2))).toEqual([['g:t.'], ['g:e'], ['a:e', 'g:q']]));
it('A2 tipcha mileil: the falling last note moves to the post-tonic syllable', () =>
  expect(lettersOf(al(tipcha, 'HA/$.FMA73YIM', 2))).toEqual([['g:e'], ['g:e'], ['a:e'], ['g:q']]));
it('A2 post-tonic duration ×5/4: silluq f5 → 6 → e. (H-D2 now a formula)', () =>
  expect(lettersOf(al(silluq, 'HF/)F75REC00', 1, true))).toEqual([['g:e'], ['a:e.'], ['f:e.']]));
it('silluq milra: 5 stays q on the stressed syllable', () =>
  expect(lettersOf(al(silluq, 'WA75/Y:HIY-)O75WR00', 2, true))).toEqual([['g:e'], ['g:e'], ['a:e.', 'f:q']]));
it('A3 single main note is copied to the post-tonic syllable: munach before etnachta on QF74RF)', () =>
  expect(lettersOf(al(munachBeforeEtnachta, 'QF74RF)', 0))).toEqual([['f:e'], ['f:e']]));
it('A3 a RISING ending is kept and copied: TEVIR on WF/RE91ME& (1:24)', () =>
  expect(lettersOf(al(notes('TEVIR', D), 'WF/RE91ME&', 1))).toEqual([['c:e'], ['f:s.', 'g:t', 'f:t', 'e:s.', 'f:s.', 'g:e'], ['g:e']]));
it('A3 rising MAPACH g10 copy on MI/T.A70XAT (1:9): 10×5/4 → 12 → s.', () =>
  expect(lettersOf(al(notes('MAPACH', D), 'MI/T.A70XAT', 1))).toEqual([['d:e'], ['g:s', 'd:s', 'g:e'], ['g:s.']]));
it('A6 furtive patach is a post-tonic syllable: W:/R74W.XA (1:2) munach before zakef', () =>
  expect(lettersOf(al(munachBeforeZakef, 'W:/R74W.XA', 1))).toEqual([['g:t.'], ['f:e', 'g:e', 'a:e'], ['a:s.']]));
it('A4 shewa upbeat at k=3 is t (82 ms) while full vowels stay e: W:/T"75RF)E73H (1:9)', () => {
  const a = al(tipcha, 'W:/T"75RF)E73H', 3);
  expect(lettersOf(a)).toEqual([['g:t'], ['g:e'], ['g:e'], ['a:e', 'g:q']]);
  expect(dur2ms(a[0][0].letter, 46)).toBe(82);
});
it('A5 many upbeats shorten: zakef on MI/K.FL-M:LA)K:T./O80W (2:3, k=4)', () =>
  expect(lettersOf(al(zakef, 'MI/K.FL-M:LA)K:T./O80W', 4)).slice(0, 4)).toEqual([['a:s.'], ['a:s.'], ['a:t'], ['a:s.']]));
it('A1 no pre-tonic syllable → the upbeat is dropped (אֵת)', () =>
  expect(lettersOf(al(notes('MERCHA', D), ')"71T', 0))).toEqual([['g:e', 'e:e']]));
it('upbeat compression table: Round(d·(shewa?3:1)·(1+(k−1)/5)) → letter', () => {
  expect([1, 2, 3, 4, 5].map((k) => durationToken(upbeatDur('8', k, false)))).toEqual(['e', 'e', 'e', 's.', 's.']);
  expect([1, 2, 3, 4, 5].map((k) => durationToken(upbeatDur('8', k, true)))).toEqual(['t.', 't.', 't', 't', 't']);
  expect([1, 2].map((k) => durationToken(upbeatDur('6', k, true)))).toEqual(['s', 's']); // MUNACH_LEGARMEH g6 on W:/KO74L05
});
it('post-tonic factor 5/4 (golden bounds [1.25, 1.29))', () =>
  expect(['4', '5', '6', '8', '10', '12', '16'].map((c) => durationToken(posttonicDur(c)))).toEqual(['q', 'e.', 'e', 'e', 's.', 's.', 's']));
it('(UNVERIFIED R-ALLOC A2=) a repeated last pitch counts as falling', () =>
  expect(lastNoteMoves([{ pitch: 'g', duration: '8' }, { pitch: 'g', duration: '8' }] as Note[])).toBe(true));
it('R1 rests', () => {
  const r = (name: string, disjunctive = true, beforePesik = false) => restAfter({ name, disjunctive, beforePesik });
  expect(['SILLUQ', 'ETNACHTA', 'ZAKEF_KATON', 'TIPCHA', 'PASHTA', 'GERESH', 'AZLA', 'TELISHA_GEDOLA'].map((n) => dur2ms(r(n)!, 46)))
    .toEqual([978, 652, 489, 326, 245, 163, 163, 163]);
  expect(r('MUNACH', false)).toBeNull();
  expect(r('MAPACH', false, true)).toBe('e');
  const d: string[] = [];
  expect(restAfter({ name: 'SHALSHELET', disjunctive: true, beforePesik: false }, d)).toBe('e');
  expect(d.join()).toMatch(/R-REST/);
});

// docs/M5-GATES.md A7b/A8/A9 (goldens m16-b Gen 50:26, m16-c Deut 34:12, m5-4 Yerushalmi)
const silluqEob = notes('SILLUQ', { END_OF_BOOK: 'TRUE' }); // ^c8 ^C6 ^C8 ^C8 C8 D12 C12 g8
const eobWord = () => syllabifyWord(tokenizeWord('B.:/MIC:RF75YIM00'), { lastWordOfVerse: true });
it('A7b u > k: the LAST pre-tonic syllable takes the extra upbeats (B.:/MIC:RF75YIM: B\' c | MITS C C C)', () =>
  expect(lettersOf(al(silluqEob, 'B.:/MIC:RF75YIM00', 2, true))).toEqual([['c:t.'], ['C:e.', 'C:e', 'C:e'], ['C:e', 'D:s.', 'C:s.'], ['g:e']]));
it('A8 TRUNCATE_EXTRA_UPBEATS: u > k keeps only the last k upbeats, one per syllable', () =>
  expect(lettersOf(allocate(silluqEob, { syllables: eobWord(), owned: [0, 3], stressSyl: 2, last: true, truncate: true })).slice(0, 2))
    .toEqual([['C:t.'], ['C:e']]));
it('A9 ADJUST_HIGH_MILEIL_LAST_NOTE false: a rising last note moves (TEVIR on WF/RE91ME&)', () =>
  expect(lettersOf(allocate(notes('TEVIR', D), { syllables: syllabifyWord(tokenizeWord('WF/RE91ME&'), { lastWordOfVerse: false }), owned: [0, 2], stressSyl: 1, last: true, noRisingCopy: true })))
    .toEqual([['c:e'], ['f:s.', 'g:t', 'f:t', 'e:s.', 'f:s.'], ['g:e']]));

// R-FILL-UPBEAT (tt-d7y, b40 3a-sos-1_1-rosowsky-staff.png): Rosowsky/JTS MUNACH BEFORE=ZAKEF_KATON is `f#8 a16 a-16 a8`
// with no upbeat; its pre-tonic syllables sing the next pitch timed as an upbeat (× 3 on a vocal shewa, compressed by k).
const noUpbeat = (['f#:8', 'a:16', 'a-:16', 'a:8'] as const).map((s) => ({ pitch: s.split(':')[0], duration: s.split(':')[1], upbeat: false })) as Note[];
it('R-FILL-UPBEAT: Song 1:2 MI/N.:$IYQO74WT mi e · n\' t (k = 3) · shi e', () =>
  expect(lettersOf(al(noUpbeat, 'MI/N.:$IYQO74WT', 3)).slice(0, 3)).toEqual([['f#:e'], ['f#:t'], ['f#:e']]));
it('R-FILL-UPBEAT: Song 1:3 $:MFNE74Y/KF sh\' t. (k = 2) · ma e', () =>
  expect(lettersOf(al(noUpbeat, '$:MFNE74Y/KF', 2)).slice(0, 2)).toEqual([['f#:t.'], ['f#:e']]));

// reference b44 (tests/corpus/speak-b44.test.ts): a unit past the word's stress (the 03 of a mileil 33 … 03 word)
const mkNotes = (xs: string[]) => xs.map((s) => { const [p, d, u] = s.split(':'); return { pitch: p, duration: d, upbeat: u === 'u' }; }) as Note[];
const pastStress = (ns: Note[], w: string, owned: [number, number], s: number, pastStress = true) =>
  allocate(ns, { syllables: syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }), owned, stressSyl: s, last: true, pastStress });
it('R-PASHTA-PAST-STRESS: Gaster PASHTA AFTER=DOUBLE_PASHTA on Y"33CER03\'s CER sings D C a, the falling g6 not at all (b44-2a 7440–7443)', () => {
  const ns = mkNotes(['a:9:u', 'D:9', 'C:9', 'a:9', 'g:6']);
  expect(lettersOf(pastStress(ns, 'Y"33CER03', [1, 1], 1)).at(-1)).toEqual(['D:e', 'C:e', 'a:e']);
  expect(lettersOf(pastStress(ns, 'Y"33CER03', [1, 1], 1, false)).at(-1)).toEqual(['D:e', 'C:e', 'a:e', 'g:e.']);
});
it('R-FILL-PAST-STRESS: the chataf between a DOUBLE_PASHTA and its PASHTA sings the next note as a k = 0 upbeat (b44-4 4686, b24-4 4853)', () => {
  // HF/)O33H:EL/FH03: HA 'O HE LAH; the PASHTA owns HE (pre-tonic to it) and LAH
  expect(lettersOf(pastStress(mkNotes(['C:6']), 'HF/)O33H:EL/FH03', [2, 3], 3)).slice(2)).toEqual([['C:q'], ['C:e.']]);
  expect(lettersOf(pastStress(mkNotes(['a:8']), 'HF/)O33H:EL/FH03', [2, 3], 3)).slice(2)).toEqual([['a:e.'], ['a:e']]);
});
