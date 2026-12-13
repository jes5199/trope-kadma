// The qamats gadol/qatan rules from the Syrian Tehillim captures (ps-book1/2/5, b71-1): R-QAMATS-SHEWA-U (141:6; every
// book since reference qa1 item 1, Isa 29:18 in Common Melody: speak-qa1.test.ts),
// R-QAMATS-ALEF-MAQAF (51:12) and R-QAMATS-CHATEF-MAQAF (55:19, 55:22). Every verse of Psalms is captured (ps-book1..5,
// m506-book4), so the evidence is the whole book; scripts/qamats-study.ts lists every qamats of every captured verse with
// the rule that reads it. Ps 16:5 M:NFT- is read by R-QAMATS-NUN-MAQAF (tt-6xne; was a pinned known diff: the same shape
// under other letters, 89:48 Z:KFR-, 145:8 G:DFL-, reads qatan, so the rule is the letter's, docs/EXCEPTIONS.md E1).
// docs/OBSERVED.md "qamats in the Syrian Psalms".
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseReadings } from '../../src/core/readings';
import { tokenizeVerse, tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx, syllabifyWord, QAMATS_NUN_MAQAF } from '../../src/core/syllables/syllabify';
import { splitMarks } from '../../src/core/speak/golden';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const markOf = (f: string, n: number) => splitMarks(golden(f)).marks.find((m) => m.startsWith(`[:index mark ${n}]`));
const PS = { lastWordOfVerse: false, psalm: true as const };
const vowels = (w: string, ctx: Parameters<typeof syllabifyWord>[1] = { lastWordOfVerse: false }) =>
  syllabifyWord(tokenizeWord(w), ctx).map((s) => s.vowel);

describe('positive control: the goldens read these qamats so', () => {
  it.each([
    ['ps-book5.txt', 14984, '[:index mark 14984][SH<0,147>AH<326,147> ]'], // 141:6 W:/$FM:(71W. `SH AH | M AX | 'U`
    ['ps-book2.txt', 4878, '[:index mark 4878][R <0,174>O <326,174>JH<10,> ]'], // 51:12 B.:RF)- `R O`
    ['ps-book2.txt', 6468, '[:index mark 6468][R <0,174>AH<326,174>V <0,174> ]'], // 55:19 MI/Q.:ARFB- `R AH V`
    ['ps-book2.txt', 6571, '[:index mark 6571][R <0,165>AH<326,165>V <0,165> ]'], // 55:22 W.95/Q:ARFB- `R AH V`
    ['ps-book1.txt', 5095, '[:index mark 5095][N <0,147>AH<326,147>T <0,147> ]'], // 16:5 M:NFT- `N AH T` (Q1n)
    ['b71-1-ps141.txt', 206, '[:index mark 206][SH<0,147>AH<326,147> ]'], // 141:6 in Tehillim Chapter 141 (Syrian)
    ['b66-6-ttzaveh-zachor-seph.txt', 811, '[:index mark 811][JH<10,>O <326,165> ]'], // 1Sa 15:14 B.:/)FZ:NF92Y `JH O`
    ['qa1-1-isa29_18.txt', 1, '[:index mark 1][SH<0,220>AH<326,220> ]'], // Isa 29:18 W:/$FM:(94W. `SH AH` (Common Melody)
  ])('%s mark %i', (f, n, body) => expect(markOf(f, n)?.trim()).toBe(body));
});

describe('R-QAMATS-SHEWA-U (syllabify.ts Q1u): the qamats before R-QAMATS-SHEWA\'s vocal shewa is gadol when the word ends in the shureq after the shewa\'d letter', () => {
  it('141:6 W:/$FM:(71W. `V AX | SH AH | M AX | \'U` (golden ps-book5 14983-14986, b71-1 206)', () => {
    expect(vowels('W:/$FM:(71W.', PS)).toEqual(['AX', 'AH', 'AX', 'U']);
  });
  it('every book: Isa 29:18 W:/$FM:(94W. `SH AH` (golden qa1-1 mark 1, Haftarah, Common Melody)', () => {
    expect(vowels('W:/$FM:(94W.')).toEqual(['AX', 'AH', 'AX', 'U']);
  });
  it('control: no -u ending, qatan (1Sa 15:14 B.:/)FZ:NF92Y `JH O | ZZ AX`, golden b66-6 811: N and its own qamats follow the shewa\'d zayin)', () => {
    expect(vowels('B.:/)FZ:NF92Y')).toEqual(['AX', 'O', 'AX', 'AH']);
  });
  it('control: the shureq must end the word: before a maqaf (1Ki 8:50 P.F$:(W.-B/F92K:, golden qa2-1 marks 28-30 `P O`) Q1q keeps it qatan', () => {
    expect(vowels('P.F$:(W.-B/F92K:')[0]).toBe('O');
  });
});

describe('R-QAMATS-ALEF-MAQAF (syllabify.ts Q2m): in Psalms a quiescent alef closing a sub-word before a maqaf after a vocal shewa does not make the qamats gadol', () => {
  it('51:12 B.:RF)-L/I74Y `B AX | R O` (golden ps-book2 4878)', () => {
    expect(vowels('B.:RF)-L/I74Y', PS)).toEqual(['AX', 'O', 'IY']);
  });
  it('controls: after a silent shewa (50:1 WA/Y.IQ:RF)-)F92REC), outside Psalms (2Ki 4:15 Q:RF)-L/F92H.: golden b53-5b 856) it stays gadol (Q2)', () => {
    expect(vowels('WA/Y.IQ:RF)-)F92REC', PS)).toEqual(['AH', 'IY', 'AH', 'AH', 'EH']);
    expect(vowels('Q:RF)-L/F92H.')).toEqual(['AX', 'AH', 'AH']);
  });
});

describe('R-QAMATS-CHATEF-MAQAF (syllabify.ts Q1c): a qamats after a chatef patach under a non-guttural, closed by a bare letter before a maqaf, is gadol', () => {
  it('55:19 MI/Q.:ARFB-L/I92Y and 55:22 W.95/Q:ARFB-LI60B./O71W `R AH V` (golden ps-book2 6468, 6571)', () => {
    expect(vowels('MI/Q.:ARFB-L/I92Y', PS)).toEqual(['IY', 'AX', 'AH', 'IY']);
    expect(vowels('W.95/Q:ARFB-LI60B./O71W', PS)).toEqual(['U', 'AX', 'AH', 'IY', 'O']);
  });
  it('controls: a plain shewa before (25:7 Z:KFR-, 89:48 Z:KFR-):ANI71Y) and a closing final kaf with its shewa (74:5 B.I75/S:ABFK:-) stay qatan', () => {
    expect(vowels('Z:KFR-):ANI71Y', PS)).toEqual(['AX', 'O', 'A1', 'IY']);
    expect(vowels('B.I75/S:ABFK:-("1181C', PS)[2]).toBe('O');
  });
});

describe('R-QAMATS-NUN-MAQAF (syllabify.ts Q1n, tt-6xne): a qamats under a nun, closed by a bare letter before a maqaf, is gadol', () => {
  it('RED (rule off): 16:5 M:NFT-XEL:Q/I71Y reads qatan `N O T` by Q1 (golden `N AH T`)', () => {
    QAMATS_NUN_MAQAF.on = false;
    try { expect(vowels('M:NFT-XEL:Q/I71Y', PS)).toEqual(['AX', 'O', 'EH', 'IY']); } finally { QAMATS_NUN_MAQAF.on = true; }
  });
  it('GREEN: 16:5 M:NFT-XEL:Q/I71Y `M AX | N AH T` (golden ps-book1 5095)', () => {
    expect(vowels('M:NFT-XEL:Q/I71Y', PS)).toEqual(['AX', 'AH', 'EH', 'IY']);
  });
  it('controls: the same shape under other letters stays qatan (89:48 Z:KFR-, 145:8 W./G:DFL-, 37:37 $:MFR-; 1Sa 11:1 K.:RFT-, golden qa1-2)', () => {
    expect(vowels('Z:KFR-):ANI71Y', PS)[1]).toBe('O');
    expect(vowels('W./G:DFL-XF75SED', PS)[1]).toBe('O');
    expect(vowels('$:MFR-T.F13M', PS)[1]).toBe('O');
    expect(vowels('K.:RFT-L/F71NW.')[1]).toBe('O');
  });
});

// The reach of the four rules over the whole data (every book): exactly the verses they were written for. A rule that
// starts to decide a word anywhere else (uncaptured, so unverified) turns this red.
describe('reach over the whole data', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const hits = new Map<string, string[]>();
  for (const v of db.verses) {
    const words = tokenizeVerse(v.text);
    const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
    words.forEach((w, wi) => analyzeWord(w, { lastWordOfVerse: wi === lastWord, ...bookSylCtx(v.book) }, {
      trace: (r) => { const id = r.split(' ')[0]; if (['Q1u', 'Q2m', 'Q1c', 'Q1n'].includes(id)) hits.set(id, [...(hits.get(id) ?? []), `${v.book} ${v.chapter}:${v.verse}`]); },
    }));
  }
  // Q1u: 64 words, 63 outside Psalms (58 written forms; captured: 141:6 and Isa 29:18 only)
  const Q1U = '1sa 2:12;1sa 2:20;2ki 4:40;2ki 23:11;amo 2:4;amo 3:10;amo 3:12;amo 3:14;amo 3:15;amo 9:5;eze 3:25;eze 20:21;eze 22:26;eze 22:29;eze 22:29;eze 28:22;eze 28:23;eze 38:8;eze 39:17;eze 39:17;eze 39:23;eze 39:28;eze 44:10;eze 44:12;eze 44:12;hos 11:2;hos 11:2;hos 11:3;isa 9:2;isa 9:8;isa 29:18;isa 29:19;isa 29:24;isa 41:21;isa 52:15;isa 56:11;isa 61:5;isa 63:18;jer 2:31;jer 4:5;jer 4:28;jer 8:7;jer 8:12;jer 16:10;jer 16:11;jer 16:18;jer 17:21;jer 31:23;jer 31:36;jer 46:6;jer 46:12;jer 46:12;jos 6:8;jos 6:8;jos 6:13;jos 6:16;jos 6:24;jos 6:24;mic 6:12;neh 7:61;neh 7:69;neh 7:71;psa 141:6;zec 4:10'.split(';');
  it('Q1u: 64 words (141:6 and 63 outside Psalms); Q2m: 51:12 only; Q1c: 55:19 and 55:22 only; Q1n: 16:5 only', () => {
    expect(Object.fromEntries([...hits].sort())).toEqual({ Q1c: ['psa 55:19', 'psa 55:22'], Q1n: ['psa 16:5'], Q1u: Q1U, Q2m: ['psa 51:12'] });
    expect([Q1U.length, Q1U.filter((x) => !x.startsWith('psa')).length]).toEqual([64, 63]);
  });
});
