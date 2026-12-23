// The shewa / syllable-boundary rules from the Syrian Tehillim captures (ps-book1, ps-book2): R-SHEWA-OPEN (34:10),
// R-SHEWA-MUGRASH (39:5) and R-SHEWA-ARTICLE widened to the prepositions that hold the article (59:1). The evidence is
// every bare shewa of every captured verse (scripts/shewa-study.ts: the rule that reads it and its written context).
// docs/OBSERVED.md "Shewa and the syllable boundary in the Syrian Psalms"; docs/EXCEPTIONS.md E11-E13.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseReadings } from '../../src/core/readings';
import { tokenizeVerse, tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx, syllablesOf, syllabifyWord, type Analysis } from '../../src/core/syllables/syllabify';
import { syllablePhonemes } from '../../src/core/speak/generate';
import { splitMarks } from '../../src/core/speak/golden';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const markOf = (f: string, n: number) => splitMarks(golden(f)).marks.find((m) => m.startsWith(`[:index mark ${n}]`));
const PS = { lastWordOfVerse: false, psalm: true as const };
const vowels = (w: string, ctx: Parameters<typeof syllabifyWord>[1] = { lastWordOfVerse: false }) =>
  syllabifyWord(tokenizeWord(w), ctx).map((s) => s.vowel);
/** the word's syllables as `onset vowel coda` phoneme groups (the marks' content without timings) */
const marks = (w: string, ctx: Parameters<typeof syllabifyWord>[1] = PS) => {
  const a = analyzeWord(tokenizeWord(w), ctx);
  return syllablesOf(a).map((s) => {
    const p = syllablePhonemes(a.chars, s.letters, 'sound');
    return [...p.onset, s.vowel, ...p.coda].map((x) => x.trim()).filter(Boolean).join(' ');
  });
};

describe('positive control: the goldens sing these words so', () => {
  it.each([
    ['ps-book1.txt', 14300, '[:index mark 14300][Y <0,147>AX<122,147> ]'], // 34:10 Y:R74)W. `Y AX | R JH 'U`
    ['ps-book1.txt', 14301, "[:index mark 14301][R JH<10,>'U <326,174> ]"],
    ['ps-book1.txt', 17662, '[:index mark 17662][JH<10,>EY<326,174>D <0,174> ]'], // 39:5 )"11D:(]+F81H `JH EY D | 'O`
    ['ps-book1.txt', 17663, "[:index mark 17663]['O <652,165>-]"],
    ['ps-book2.txt', 7839, '[:index mark 7839][L <0,147>AH<326,147> ]'], // 59:1 LA/M:NAC."74XA `L AH | M AX | N AH`
    ['ps-book2.txt', 7840, '[:index mark 7840][M <0,147>AX<82,147> ]'],
    ['ps-book2.txt', 7841, '[:index mark 7841][N <0,147>AH<326,147> ]'],
  ])('%s mark %i', (f, n, body) => expect(markOf(f, n)?.trim()).toBe(body));
  it('no AX mark of any golden has a sounded coda (R-SHEWA-OPEN\'s evidence), over a non-empty corpus; the one coda is Gen 45:14\'s quiescent alef (qa3-1, b98-1, b170-3, b188-2, b200-16, b209-5) and tsavar\'s in b94-3 and b206-15', () => {
    const files = fs.readdirSync(evidenceDir).filter((f) => f.endsWith('.txt'));
    let ax = 0;
    const coda: string[] = [];
    for (const f of files) for (const m of golden(f).matchAll(/AX<\d+(?:,\d+)?>([^\]]*)\]/g)) { ax++; if (m[1].trim() && m[1].trim() !== '-') coda.push(`${f} ${m[1].trim()}`); }
    expect(files.length).toBeGreaterThan(400);
    expect(ax).toBeGreaterThan(40000);
    // Gen 45:14 (AL-CAW.:)R"71Y `VV AX JH | R 'EY` (qa3-1 mark 11), and the same quiescent alef of tsavar in b94-3 (the
    // B'shalach haftarah, mark 2880 `VV AX<82,247>JH<10,>`, gated byte for byte in speak-b94; this scan lists it since b94),
    // and Gen 45:14 again in b98-1 (Vayigash "Shabbat", Idelsohn, mark 1410 `VV AX<82,220>JH<10,>`, gated in speak-b98)
    // and in b170-3 (Vayigash 27-Dec-2025 "Shabbat Triennial year 1", Common Melody, mark 1660 `VV AX<82,138>JH<10,>`, gated in
    // speak-b170; this scan lists it since b170) and in b188-2 (Vayigash 27-Dec-2025 "Shabbat", Common Melody, mark 1663
    // `VV AX<82,138>JH<10,>`, gated in speak-b188; this scan lists it since b188) and in b200-16 (Vayigash 27-Dec-2025 "Shabbat
    // Triennial year 1", Binder, mark 1593 `VV AX<82,174>JH<10,>`, gated in speak-b200; this scan lists it since b200), and tsavar
    // again in b206-15 (the B'shalach haftarah "Haftarah: Ashkenazim", Binder, mark 3188 `VV<0,147>AX<82,147>JH<10,>`, gated in
    // speak-b205-206; this scan lists it since b206), and Gen 45:14 again in b209-5 (Vayigash 27-Dec-2025 "Shabbat", Binder, mark 1596
    // `VV<0,174>AX<82,174>JH<10,>`, gated in speak-b209; this scan lists it since b209)
    expect(coda).toEqual(['b170-3-vayigash-triennial-1-cm.txt JH<10,>', 'b188-2-vayigash-cm.txt JH<10,>', 'b200-16-vayigash-triennial-1-binder.txt JH<10,>', 'b206-15-bshalach-haftarah-ashkenazim-binder.txt JH<10,>', 'b209-5-vayigash-shabbat-binder.txt JH<10,>', 'b94-3-bshalach-haf-ashk.txt JH<10,>', 'b98-1-vayigash-moroccan.txt JH<10,>',
      'qa3-1-gen45_14.txt JH<10,>']);
  });
});

describe('R-SHEWA-OPEN (syllabify.ts lettered): a vocal shewa\'s syllable is open', () => {
  it('34:10 Y:R74)W. `Y AX | R JH U` (golden ps-book1 14300-14301): the resh opens the shureq\'s syllable', () => {
    expect(marks('Y:R74)W.')).toEqual(['Y AX', 'R JH<10,> U']);
  });
  it('restated by door qa3: a quiescent alef right after the shewa stays in its syllable, Gen 45:14 CAW.:)R"71Y `VV AX JH | R EY` (golden qa3-1 marks 11-12)', () => {
    expect(marks('CAW.:)R"71Y', { lastWordOfVerse: false })).toEqual(['T S AH', 'VV AX JH<10,>', 'R EY']);
  });
  it('controls: a shureq\'s onset after a vocal shewa (1Sa 15:6 R:D61W.), a vocal shewa before a full vowel (59:1) unchanged', () => {
    expect(marks('R:D61W.', { lastWordOfVerse: false })).toEqual(['R AX', 'D U']);
    expect(marks('LA/M:]-NAC."71XA')).toEqual(['L AH M', 'N AH', 'TTSS EY', 'AH CH']);
  });
});

describe('R-SHEWA-MUGRASH (syllabify.ts W6m): a shewa right after the letter whose vowel carries the mugrash (11) is silent', () => {
  it('39:5 )"11D:(]+F81H `JH EY D | \'O` (golden ps-book1 17662-17663)', () => {
    expect(vowels(')"11D:(]+F81H', PS)).toEqual(['EY', 'O']);
    expect(marks(')"11D:(]+F81H')).toEqual(['JH<10,> EY D', 'O']);
  });
  it('controls: the mugrash on another letter (119:125 W:11/)"D:(F81H, captured, vocal), a mater between (8:2 HO11WD:/KF81, captured, vocal), a meteg (Gen 42:34 W:/)"75D:(F81H, captured, vocal)', () => {
    expect(vowels('W:11/)"D:(F81H', PS)).toEqual(['AX', 'EY', 'AX', 'AH']);
    expect(vowels('HO11WD:/KF81', PS)).toEqual(['O', 'AX', 'AH']);
    expect(vowels('W:/)"75D:(F81H')).toEqual(['AX', 'EY', 'AX', 'AH']);
  });
  it('the hint still decides first (81:13 Y"11L:]+K81W. vocal)', () => {
    expect(vowels('Y"11L:]+K81W.', PS)).toEqual(['EY', 'AX', 'U']);
  });
});

describe('R-SHEWA-ARTICLE (syllabify.ts W9) widened: the prepositions that hold the article (L B K + patach) as the article itself', () => {
  it('59:1 LA/M:NAC."74XA `L AH | M AX | N AH` (golden ps-book2 7839-7841)', () => {
    expect(vowels('LA/M:NAC."74XA', PS)).toEqual(['AH', 'AX', 'AH', 'EY', 'AH']);
  });
  it('controls: nothing doubled after (69:21 W:11/LA/M:NAX:AMI81YM; Jer 9:16 LA/M:QOWN:NO73WT, captured; Mal 3:5 W./BA/M:NF74):API80YM, captured), the hint (LA/M:]-NAC."71XA, 54 words)', () => {
    expect(vowels('W:11/LA/M:NAX:AMI81YM', PS)).toEqual(['AX', 'AH', 'AH', 'A1', 'IY']);
    expect(vowels('LA/M:QOWN:NO73WT')).toEqual(['AH', 'O', 'AX', 'O']); // the mem silent; N:N by W8
    expect(vowels('W./BA/M:NF74):API80YM')).toEqual(['U', 'AH', 'AH', 'A1', 'IY']);
    expect(vowels('LA/M:]-NAC."71XA', PS)).toEqual(['AH', 'AH', 'EY', 'AH']);
  });
});

// The reach of the rules over the whole data (every book). A rule that starts to decide a word anywhere else
// (uncaptured, so unverified) turns this red.
describe('reach over the whole data', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const hits = new Map<string, string[]>();
  const add = (k: string, v: string) => hits.set(k, [...(hits.get(k) ?? []), v]);
  const seen = new Set<string>();
  for (const v of db.verses) {
    if (!(v.alt_idx === -1 || v.alt_idx === undefined)) continue;
    const id = `${v.book} ${v.chapter}:${v.verse}`;
    if (seen.has(id)) continue; seen.add(id);
    const words = tokenizeVerse(v.text);
    const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
    words.forEach((w, wi) => {
      const a: Analysis = analyzeWord(w, { lastWordOfVerse: wi === lastWord, ...bookSylCtx(v.book) }, {
        trace: (r) => {
          if (r.startsWith('W6m') && /\(("|O|F)/.test(r) && !/qatan/.test(r)) add('W6m', id); // where W7 would have read it vocal (a long vowel)
          if (r.startsWith('W9') && !/W9 article/.test(r)) add('W9p', id);
        },
      });
      // R-SHEWA-OPEN: no vocal-shewa syllable has a sounded coda; the words whose shewa keeps a quiescent alef
      for (const s of syllablesOf(a)) {
        if (s.kind !== 'shewa') continue;
        const inS = a.chars.filter((c) => c.tok >= s.letters[0] && c.tok <= s.letters[1]);
        const tail = inS.slice(inS.findIndex((c) => c.kind === 'shewa') + 1);
        if (tail.length) add(tail.every((c) => c.ch === ')' && !c.kind) ? 'alef coda' : 'coda', id);
      }
    });
  }
  it('the positive control: the data is there', () => expect(seen.size).toBeGreaterThan(10000));
  it('no vocal shewa closes its syllable on a sounded letter anywhere (was 34:10, 1Sa 12:24)', () => {
    expect(hits.get('coda') ?? []).toEqual([]);
  });
  it('a quiescent alef closes it in two words: Gen 45:14 (captured, qa3-1) and Jud 5:30, the same word', () => {
    expect(hits.get('alef coda')).toEqual(['gen 45:14', 'jud 5:30']);
  });
  it('R-SHEWA-MUGRASH changes 39:5 alone (after a short vowel W7 already read the shewa silent)', () => expect(hits.get('W6m')).toEqual(['psa 39:5']));
  it('the widened R-SHEWA-ARTICLE decides 59:1 alone', () => expect(hits.get('W9p')).toEqual(['psa 59:1']));
});
