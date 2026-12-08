import { renderVerse, renderWord, renderTokens } from '../../src/core/notation/render';
import { tokenizeWord } from '../../src/core/notation/tokenize';

const nfc = (s: string) => s.normalize('NFC');
const rw = (w: string, o = {}) => renderTokens(w, tokenizeWord(w), o);

describe('plan Task 5 cases', () => {
  it('bara', () => expect(nfc(renderWord('B.FRF74)'))).toBe(nfc('בָּרָ֣א')));
  it('final mem + etnachta', () => expect(nfc(renderWord('):ELOHI92YM'))).toBe(nfc('אֱלֹהִ֑ים')));
  it('ha-aretz with silluq + sof pasuq after the word', () =>
    expect(nfc(renderWord('HF/)F75REC00'))).toBe(nfc('הָאָֽרֶץ׃')));
  it('final form before maqaf', () => expect(renderWord('K-L')).toBe('ך־ל'));
  it('prepositive dechi', () => expect(nfc(renderWord('13B'))).toBe(nfc('ב֭')));
  it('unrecognised input renders a visible marker', () => expect(renderWord('B%')).toContain('⟦%⟧'));
  it('25 is an invisible companion (resolved in Task 3), even with the dev toggle', () => {
    expect(renderWord('B25')).toBe('ב');
    expect(renderWord('B25', { showUnknown: true })).toBe('ב');
  });
});

describe('mark order', () => {
  it('shin dot, dagesh, vowel, accent — unnormalized output is in that order', () =>
    expect(renderWord('$.F74')).toBe('ש\u05C1\u05BC\u05B8\u05A3'));
  it('sin dot', () => expect(renderWord('&F')).toBe('ש\u05C2\u05B8'));
  it('unpointed shin # has no dot', () => expect(renderWord('#')).toBe('ש'));
  it('prepositive accent drawn after the letter\'s points', () =>
    expect(renderWord('13B.:')).toBe('ב\u05BC\u05B0\u05AD'));
  it('carry: the phantom yod\'s hiriq follows the lamed\'s own qamats and accent', () => {
    const w = renderWord('Y:RW.$FLF92_IM');
    expect(w.endsWith('ל\u05B8\u0591\u05B4ם')).toBe(true);
    // WLC writes lamed + patach + accent + hiriq (1ki); NFC makes the orders equal.
    expect(nfc(renderWord('Y:RW.$FLA74_IM'))).toBe(nfc('יְרוּשָׁלִַ֣ם'));
  });
  it('rafe', () => expect(renderWord('T.,')).toBe('ת\u05BC\u05BF'));
});

describe('accent rulings', () => {
  it('33 is U+05A8 (stress-position pashta)', () => expect(renderWord('M33LK03')).toBe('מ\u05A8לך\u0599'));
  it('25 draws nothing', () => expect(renderWord('B25')).toBe('ב'));
  // tt-woc telisha (b7 4-woc-*, reference msg 51002): both doubled telishas are drawn twice, black over the stressed letter
  // and a grey copy at the word edge: Gen 2:7 vayyitzer (24+04) the copy at the left (word-end) edge, Gen 1:30 ha'aretz
  // (14+44) at the right (word-start) edge.
  const accentOn = (h: string, g: string) => [...h].flatMap((c, i, a) => (c === g ? [a.slice(0, i).filter((x) => /[א-ת]/.test(x)).pop()] : []));
  it('Gen 2:7 וַיִּיצֶר: telisha qetana on the stressed yod and on the last letter; once (the resh) with doubledOnce', () => {
    const raw = 'WA/Y.I24YCER04';
    expect(accentOn(renderWord(raw), '֩')).toEqual(['י', 'ר']);
    expect(accentOn(renderWord(raw, { doubledOnce: true }), '֩')).toEqual(['ר']);
  });
  it('Gen 1:30 הָאָרֶץ: telisha gedola on the first letter and on the stressed aleph; once (the he) with doubledOnce', () => {
    const raw = '14HF/)F44REC';
    expect(accentOn(renderWord(raw), '֠')).toEqual(['ה', 'א']);
    expect(accentOn(renderWord(raw, { doubledOnce: true }), '֠')).toEqual(['ה']);
  });
  it('Gen 1:7 את־הרקיע: segol on the stressed ק and the last letter (default, as the original); once, on the ע, as WLC', () => {
    const raw = ')ET-HF75/RFQI31Y(A01';
    const marks = (h: string) => [...h].flatMap((c, i, a) => (c === '\u0592' ? [a.slice(0, i).filter((x) => /[א-ת]/.test(x)).pop()] : []));
    expect(marks(renderWord(raw))).toEqual(['ק', 'ע']);
    expect(marks(renderWord(raw, { doubledOnce: true }))).toEqual(['ע']);
    // WLC's word (OSHB Gen 1:7): את־הָֽרָקִיעַ֒ with the one segol on the ayin
    expect(nfc(renderWord(raw, { doubledOnce: true })).replace(/\u05BD/g, '')).toBe(nfc('אֶת־הָרָקִיעַ֒'));
  });
  // tt-woc (owner request): the doubled accents' stress copies are drawn by default, as the original; "Show doubled
  // accents once" (doubledOnce) keeps the WLC rendering, where they draw nothing.
  it.each([['31', '\u0592'], ['24', '\u05A9'], ['44', '\u05A0']])('%s draws its accent by default, nothing with doubledOnce', (c, g) => {
    expect(renderWord(`B${c}`)).toBe(`ב${g}`);
    expect(renderWord(`B${c}`, { doubledOnce: true })).toBe('ב');
    expect(renderWord(`B${c}`, { doubledOnce: false })).toBe(`ב${g}`);
  });
  it('82 is U+0598 in Psalms, invisible elsewhere', () => {
    expect(renderWord('B82', { book: 'psa' })).toBe('ב\u0598');
    expect(renderWord('B82', { book: '1ki' })).toBe('ב');
    expect(renderWord('B82')).toBe('ב');
  });
  it('puncta 52/53', () => expect(renderWord('B5253')).toBe('ב\u05C4\u05C5'));
  it('35 is meteg', () => expect(renderWord('$F35K:')).toBe('ש\u05C1\u05B8\u05BDך\u05B0'));
  it('paseq after the word, with a space', () => expect(renderWord('HF74L05')).toBe('ה\u05B8\u05A3ל \u05C0'));
  it('accents list keeps every code, invisible ones too', () =>
    expect(rw('25B13R02').accents).toEqual(['25', '13', '02']));
});

describe('final forms', () => {
  it('last letter of each sub-word, even before ] or ?', () => {
    expect(renderWord('MIN-HF/)FREC?')).toBe('מ\u05B4ן־ה\u05B8א\u05B8ר\u05B6ץ');
    expect(renderWord('N]6')).toBe('ן');
    expect(renderWord('M]N', { showUnknown: true })).toBe('ם⟦]N⟧');
  });
  it('a non-final letter stays medial', () => expect(renderWord('KM')).toBe('כם'));
});

describe('brackets', () => {
  it(']5 enlarges the nearest preceding consonant; marks after it stay on that letter', () => {
    const w = rw('X]574');
    expect(w.segments).toEqual([{ t: 'letter', text: 'ח\u05A3', size: 'large', runs: [{ text: 'ח' }, { text: '\u05A3', acc: '74' }] }]);
    const b = rw('B.:]5/R)$IYT');
    expect(b.segments[0]).toMatchObject({ t: 'letter', size: 'large' });
    expect(b.segments.filter((s) => s.size)).toHaveLength(1);
  });
  it(']6 shrinks', () => expect(rw(')]6')).toMatchObject({ segments: [{ size: 'small' }] }));
  it(']7 suspends the ayin (psa 80:14 w3), not the last letter', () => {
    const w = rw('MI/Y.F92(AR]7?');
    const susp = w.segments.filter((s) => s.suspended);
    expect(susp).toHaveLength(1);
    expect(susp[0].text.startsWith('ע')).toBe(true);
  });
  it('N]8 is the inverted nun', () => expect(renderWord('N]8')).toBe('\u05C6'));
  it('unknown-hidden ]3 ]N ]L only with the dev toggle', () => {
    for (const c of ['3', 'N', 'L']) {
      expect(renderWord(`B]${c}`)).toBe('ב');
      expect(renderWord(`B]${c}`, { showUnknown: true })).toBe(`ב⟦]${c}⟧`);
    }
  });
  it('editorial and hint codes are invisible', () => {
    for (const c of ['1', '2', '4', '9', 'q', 'a', 'y', 'm', '+', '-'])
      expect(renderWord(`B]${c}`, { showUnknown: true })).toBe('ב');
  });
});

describe('layout tokens', () => {
  it('a line break inside a maqaf compound is a sub-word segment', () => {
    const w = rw('K:L-?)A74B');
    expect(w.segments.map((s) => s.t)).toEqual(['letter', 'letter', 'maqaf', 'break', 'letter', 'letter']);
    expect(w.lineBreakAfter).toBe(false);
  });
  it('lineBreakAfter when the word ends with ?; sof pasuq goes before the break', () => {
    const w = rw('L/O75W00?');
    expect(w.lineBreakAfter).toBe(true);
    expect(w.segments.map((s) => s.t)).toEqual(['letter', 'letter', 'sofPasuq', 'break']);
  });
  it('P/S draw nothing', () => {
    expect(rw('P?')).toMatchObject({ hebrew: '', para: 'P', lineBreakAfter: true });
    expect(rw('S')).toMatchObject({ hebrew: '', para: 'S' });
  });
  it('= is a gap segment', () => expect(rw('=').segments).toEqual([{ t: 'gap', text: '\u2003' }]));
  it('/ ! @ and in-word = are not drawn', () => expect(renderWord('@W:/B]1!04=05')).toBe('ו\u05B0ב\u05A9 \u05C0'));
});

describe('ketiv/qere', () => {
  it('flags both forms; kq switches mid-word and persists across maqaf', () => {
    const w = rw('**LO75)-*(F&FH');
    expect(w.kq).toBe('qere');
    expect(w.segments.map((s) => s.kq)).toEqual(['qere', 'qere', 'qere', 'ketiv', 'ketiv', 'ketiv']);
    expect(rw('*(AL-HA/L.E73XEM').segments.every((s) => s.kq === 'ketiv')).toBe(true);
  });
  it('a sub-word after maqaf can start a ketiv', () => {
    const w = rw('T-*(');
    expect(w.segments.map((s) => s.kq)).toEqual([undefined, undefined, 'ketiv']);
  });
});

describe('renderVerse', () => {
  it('gen 1:1 equals WLC (large bet, sof pasuq, trailing line break)', () => {
    const v = renderVerse('B.:]5/R")$I73YT B.FRF74) ):ELOHI92YM )"71T HA/$.FMA73YIM W:/)"71T HF/)F75REC00? ');
    expect(nfc(v.map((w) => w.hebrew).join(' '))).toBe(nfc('בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים אֵ֥ת הַשָּׁמַ֖יִם וְאֵ֥ת הָאָֽרֶץ׃'));
    expect(v).toHaveLength(7);
    expect(v[0].segments[0].size).toBe('large');
    expect(v[6].lineBreakAfter).toBe(true);
    expect(v.slice(0, 6).some((w) => w.lineBreakAfter)).toBe(false);
  });
  it('passes the book through (82 in Psalms)', () =>
    expect(renderVerse('B82', { book: 'psa' })[0].hebrew).toBe('ב\u0598'));
});

describe('fixes found by the WLC check (Task 6)', () => {
  it('holam male: the holam moves onto a bare vav', () => {
    expect(renderWord('L/O74W')).toBe('ל֣וֹ');
    expect(nfc(renderWord('MAL:KW.T/O80W'))).toBe(nfc('מַלְכוּת֔וֹ'));
  });
  it('holam stays before a consonantal vav (vav with its own vowel)', () => {
    expect(renderWord('$OWE73H')).toBe('שֹׁוֶ֖ה');
    expect(renderWord('Y:HOWF91H').startsWith('יְהֹוָ')).toBe(true);
  });
  it('puncta come before the accent on the same letter', () =>
    expect(renderWord('H"8152')).toBe('הֵׄ֗'));
  it('telisha gedola / dechi are drawn after another accent on the same letter', () =>
    expect(renderWord('14ZE62H')).toBe('זֶ֞֠ה'));
  it('mugrash keeps its place before revia', () => expect(renderWord('11=N81W')).toBe('נ֝֗ו'));
});

describe('a blessing line\'s melody codes draw nothing; a V: code ends its word with ׃ (blessing-before.png)', () => {
  it('הַמְבֹרָךְ׃ for HAM.:BORFK:V:04, תּוֹרָתוֹ׃ for T.OWRFTOWV:24, no ׃ for HF(OWLFMVl15 or B.F]-R:]+KW.V01', () => {
    expect(nfc(renderWord('HAM.:BORFK:V:04'))).toBe(nfc('הַמְּבֹרָךְ׃'));
    expect(renderWord('T.OWRFTOWV:24').endsWith('׃')).toBe(true);
    expect(nfc(renderWord('HF(OWLFMVl15'))).toBe(nfc('הָעוֹלָם'));
    expect(renderWord('B.F]-R:]+KW.V01').endsWith('׃')).toBe(false);
    expect(rw('):ELOH"YV13NW.').segments.some((s) => s.t === 'unknown')).toBe(false);
  });
  it('b5 hy8-2 (door msg 50921): the Haftarah blessings\' `],` is a comma after the word ("יְהוָה,", "הָעוֹלָם,")', () => {
    expect(nfc(renderWord('Y:HOWFHVl03],'))).toBe(nfc('יְהֹוָה,'));
    expect(nfc(renderWord('HF(OWLFMVl06],?'))).toBe(nfc('הָעוֹלָם,'));
    expect(rw('Y:HOWFHVl03],').segments.at(-1)).toEqual({ t: 'comma', text: ',' });
  });
});
