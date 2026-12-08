// Hard cases for the M6 font test. Two kinds of content:
// - `u`: a literal Unicode string (synthetic stress cases; codepoints written out as escapes).
// - `k`: Kinnor source words, drawn through OUR renderer (core/notation/render.ts) and laid out the
//   way ReadingView lays them out, so the page tests what the app shows.
// - `verses`: whole verses from /content/readings.jsonl, through the same renderer and layout.
// Original-app crops (public/fonttest/orig-*.png) are images from the reference's screenshots.

export type Item = { u: string; note?: string } | { k: string; book?: string; note?: string };
export type VerseRef = { book: string; chapter: number; verses: number[] };

export type Case = {
  id: string;
  section: number;
  label: string;
  /** What a correct rendering looks like (for the human read). */
  expect?: string;
  items?: Item[];
  verses?: VerseRef;
  /** Original-app crop(s) shown above the row. */
  orig?: { src: string; caption: string }[];
  /** Special DOM: a mark wrapped in its own coloured span (the M6 colouring mechanism, G2). */
  splitMark?: { before: string; mark: string; after: string; breakRun?: boolean };
  control?: 'fallback' | 'detached' | 'same';
};

const A = {
  etnahta: '\u0591', segolta: '\u0592', zaqef: '\u0594', tipcha: '\u0596', revia: '\u0597', pashta: '\u0599',
  yetiv: '\u059A', gereshMuqdam: '\u059D', qarney: '\u059F', telishaG: '\u05A0', pazer: '\u05A1', munach: '\u05A3',
  merkha: '\u05A5', qadma: '\u05A8', telishaQ: '\u05A9', ole: '\u05AB', iluy: '\u05AC', zarqa: '\u05AE',
  meteg: '\u05BD', puncAbove: '\u05C4', puncBelow: '\u05C5', invNun: '\u05C6',
};
const V = { sheva: '\u05B0', hiriq: '\u05B4', tsere: '\u05B5', segol: '\u05B6', patah: '\u05B7', qamats: '\u05B8', holam: '\u05B9', qubuts: '\u05BB', dagesh: '\u05BC', shin: '\u05C1', sin: '\u05C2' };
/** Gen 1:2 תֹהוּ as our renderer draws it, without the final pashta (render.ts order: vowel, then accent). */
const TOHU = '\u05EA' + V.holam + A.qadma + '\u05D4\u05D5' + V.dagesh;
/** אֲשֶׁ before its accent: a wide letter, so a detached (unpositioned) below-mark lands visibly off-centre. */
const ASHER_PRE = 'א' + '\u05B2' + 'ש' + V.shin + V.segol;

export const CASES: Case[] = [
  // 0: controls for the programmatic checks (each must go red, and only there).
  { id: 'c-fallback', section: 0, control: 'fallback', label: 'Control: a Thai letter in Hebrew text', expect: 'The fallback check MUST flag the Thai cluster (no candidate has Thai): proves the detector can go red.', items: [{ u: '\u05E9\u05B8\u05C1\u05DC\u05D5\u05B9\u05DD \u0E01 \u05E9\u05B8\u05C1\u05DC\u05D5\u05B9\u05DD' }] },
  { id: 'c-plain', section: 0, control: 'same', label: 'Span reference: אֲשֶׁ֣ר as one plain text node (munach mid-word, centred under ש)', expect: 'Reference for 3g and the two span controls below.', items: [{ u: ASHER_PRE + A.munach + 'ר' }] },
  { id: 'c-same', section: 0, control: 'same', label: 'Control: c-plain again (known-good)', expect: 'The span pixel-diff (scripts/fonttest-diff.py) MUST find this equal to c-plain: it does not fire on correct state.', items: [{ u: ASHER_PRE + A.munach + 'ר' }] },
  { id: 'c-detached', section: 0, control: 'detached', label: 'Control: the munach in an inline-block span (forces a separate shaping run)', expect: 'The span pixel-diff MUST find this different from c-plain: it can go red.', splitMark: { before: ASHER_PRE, mark: A.munach, after: 'ר', breakRun: true } },
  { id: 'c-grey', section: 0, control: 'same', label: 'Control: the whole of c-plain in the grey span', expect: 'The colour count (fonttest-diff.py) MUST see grey here: whole-word colour works in every engine.', splitMark: { before: '', mark: ASHER_PRE + A.munach + 'ר', after: '' } },

  // 1: stacked marks
  { id: '1a', section: 1, label: 'Vowel + meteg + accent below, one letter', expect: 'qamats, meteg and tipcha all below ה, side by side, none overlapping.', items: [{ u: '\u05D4' + V.qamats + A.meteg + A.tipcha + '\u05D0\u05B8\u05E8\u05B6\u05E5' }, { u: '\u05D1\u05BC' + V.patah + A.meteg + A.merkha + '\u05D9\u05B4\u05DD' }] },
  { id: '1b', section: 1, label: 'Holam with an accent above', expect: 'holam dot top-left; zaqef/revia above, not touching it.', items: [{ u: '\u05DE' + V.holam + A.zaqef + '\u05E9\u05B6\u05C1\u05D4' }, { u: '\u05DC' + A.revia + '\u05D5' + V.holam }, { u: '\u05D8' + A.zaqef + '\u05D5' + V.holam + '\u05D1' }] },
  { id: '1c', section: 1, label: 'Shin/sin dot + holam + accent', expect: 'sin dot and holam both top-left but distinct (or merged per font design); accent clear of both.', items: [{ u: '\u05E9' + V.shin + V.holam + A.revia + '\u05DE\u05B5\u05E8' }, { u: '\u05E9' + V.sin + V.holam + A.zaqef + '\u05E0\u05B5\u05D0' }, { u: '\u05E2\u05B9\u05E9' + V.sin + V.segol + A.pashta + '\u05D4' }] },
  { id: '1d', section: 1, label: 'Dagesh + vowel + two accents', expect: 'dagesh inside the letter; qamats + munach below side by side; zaqef above.', items: [{ u: '\u05E9' + V.shin + V.dagesh + V.qamats + A.munach + A.zaqef + '\u05DE\u05B7\u05D9\u05B4\u05DD' }, { u: '\u05D1' + V.dagesh + V.patah + A.etnahta + A.revia + '\u05D9\u05B4\u05EA' }] },

  // 2: prepositive / postpositive
  { id: '2a', section: 2, label: 'Qadma (U+05A8, on the stress) vs pashta (U+0599, postpositive: last letter, top-left)', expect: 'qadma over ש (mid-word); pashta at the LEFT edge of the last letter ר.', items: [{ u: '\u05D0\u05B2\u05E9\u05C1\u05B6' + A.qadma + '\u05E8' }, { u: '\u05D0\u05B2\u05E9\u05C1\u05B6\u05E8' + A.pashta }, { k: 'WA/Y:KAS.U33/HW.03', book: '1ki', note: '1Ki 1:1' }] },
  { id: '2b', section: 2, label: 'Yetiv (U+059A, prepositive: first letter, bottom-right)', expect: 'yetiv below and to the RIGHT of the first letter, before its vowel.', items: [{ u: '\u05E8\u05B6' + A.yetiv + '\u05DB\u05B6\u05D1' }, { k: '10REKEB', book: '1ki', note: '1Ki 1:5' }] },
  { id: '2c', section: 2, label: 'Telisha gedolah (U+05A0, prepositive, top-right) and qetanah (U+05A9, postpositive, top-left)', expect: 'gedolah at the RIGHT edge of the first letter; qetanah at the LEFT edge of the last letter.', items: [{ u: '\u05D4\u05B7' + A.telishaG + '\u05DB\u05BC\u05B9\u05D4\u05B5\u05DF' }, { u: '\u05E0\u05B8\u05EA\u05B8\u05DF' + A.telishaQ }, { k: '14HA/K.OH"44N', book: '1ki', note: '1Ki 1:8' }, { k: 'WA/Y.IQ:RF)04', book: '1ki', note: '1Ki 1:25' }] },
  { id: '2d', section: 2, label: 'Segolta (U+0592, postpositive)', expect: 'three dots above the LEFT edge of the last letter.', items: [{ u: '\u05DC\u05B8\u05E8\u05B9\u05D1' + A.segolta }, { k: 'LF/ROB01', book: '1ki', note: '1Ki 1:19' }] },
  { id: '2e', section: 2, label: 'Zarqa / tsinnor (U+05AE, postpositive)', expect: 'the S-shaped mark above the LEFT edge of the last letter.', items: [{ u: '\u05D5\u05B0\u05E6\u05B9\u05D0\u05DF' + A.zarqa }, { k: 'W.95/M:RIY)-W:/CO)N02', book: '1ki', note: '1Ki 1:19' }] },

  // 3: our renderer's special shapes
  { id: '3a', section: 3, label: 'Doubled pashta, Gen 1:2 תֹהוּ (qadma-shaped copy on the stress + pashta on the last letter)', expect: 'one mark over ת (stress), one at the top-left of the last ו. The original greys the second (G2).', items: [{ k: 'TO33HW.03', book: 'gen', note: 'Gen 1:2 w3' }] },
  { id: '3b', section: 3, label: 'Meteg next to a vowel', expect: 'meteg a short vertical stroke beside (not on top of) the vowel.', items: [{ k: 'W:/$F35K:BF74H', book: '1ki', note: '1Ki 1:2' }, { k: 'YF35L:DF73H', book: '1ki', note: '1Ki 1:6' }, { k: 'WA75/Y:HIY-)O75WR00', book: 'gen', note: 'Gen 1:3' }] },
  { id: '3c', section: 3, label: 'Maqaf runs', expect: 'maqaf a raised short bar; marks on both sides unaffected.', items: [{ k: ')ET-HF/)O73WR', book: 'gen', note: 'Gen 1:4' }, { k: 'W:/LO75)-(:ACFB/O63W', book: '1ki', note: '1Ki 1:6' }, { k: 'W:/)ET-K.FL-):A$ER-L/O80W', note: 'corpus word with three maqafs' }] },
  { id: '3d', section: 3, label: 'Ketiv/qere, Deut 33:2 (as ReadingView draws it)', expect: 'qere אֵ֥שׁ דָּ֖ת in green; ketiv אשדת small (the original: red, on the line, before it). Our current CSS raises it (G3).', verses: { book: 'deu', chapter: 33, verses: [2] }, orig: [{ src: '/fonttest/orig-deu33_1-2.png', caption: 'Original, Deut 33:1–2 (m16-c-simchat-torah-open.png)' }] },
  { id: '3e', section: 3, label: 'Ketiv/qere, Lam 5:21 (as ReadingView draws it)', expect: 'qere וְנָשׁ֖וּבָה green, ketiv ונשוב small before it.', verses: { book: 'lam', chapter: 5, verses: [21] }, orig: [{ src: '/fonttest/orig-lam5_17-22.png', caption: 'Original, Lam 5:17–22 (m5-6-eichah-end-text.png)' }] },
  { id: '3f', section: 3, label: 'G2 probe: the pashta copy in its own grey <span> (the M6 colouring mechanism)', expect: 'identical position to 3a, mark grey. A dotted circle or a mark drawn after the word = the browser does not shape across the span.', splitMark: { before: TOHU, mark: A.pashta, after: '' } },
  { id: '3g', section: 3, label: 'Span probe: a mid-word munach in its own grey <span> (M6 trope colours on one mark)', expect: 'identical to c-plain except the colour; a mark shifted left of ש = not shaped across the span.', splitMark: { before: ASHER_PRE, mark: A.munach, after: 'ר' } },

  // 4: corpus verses through our renderer
  ...[1, 2, 3, 4, 5].map((v): Case => ({ id: `4-gen1_${v}`, section: 4, label: `Gen 1:${v}`, verses: { book: 'gen', chapter: 1, verses: [v] },
    ...(v === 1 && { orig: [{ src: '/fonttest/orig-gen1_1-5.png', caption: 'Original, Gen 1:1–1:5 (m3-click-hebrew-word-vayomer-1_3.png)' }, { src: '/fonttest/orig-gen1_1-2-large.png', caption: 'Original, Gen 1:1–1:2 (m3b-telisha-gen1_12.png)' }] }) })),
  { id: '4-deu33_1', section: 4, label: 'Deut 33:1', verses: { book: 'deu', chapter: 33, verses: [1] } },
  { id: '4-lam5_22', section: 4, label: 'Lam 5:22', verses: { book: 'lam', chapter: 5, verses: [22] } },
  ...[1, 2, 3, 4, 5, 6].map((v): Case => ({ id: `4-psa150_${v}`, section: 4, label: `Ps 150:${v}`, verses: { book: 'psa', chapter: 150, verses: [v] },
    ...(v === 1 && { orig: [{ src: '/fonttest/orig-psa150_1-2.png', caption: 'Original, Ps 150:1–2 (m3c-psalm150-staff.png)' }, { src: '/fonttest/orig-psa150_5-6.png', caption: 'Original, Ps 150:5–6 (m461-psalm150-end.png)' }] }) })),
  { id: '4-psa1_1', section: 4, label: 'Ps 1:1 (oleh veyored on רְשָׁעִים: ole U+05AB + merkha U+05A5 on one word; Ps 150 has none)', verses: { book: 'psa', chapter: 1, verses: [1] } },

  // 5: rare marks
  { id: '5a', section: 5, label: 'Iluy U+05AC', items: [{ u: '\u05D9\u05B4\u05EA\u05BC\u05B5' + A.iluy + '\u05DF' }, { k: 'YIT."64N', book: 'psa', note: 'Ps 1:3' }] },
  { id: '5b', section: 5, label: 'Qarney parah U+059F', items: [{ u: '\u05E4\u05B8\u05E8\u05B8' + A.qarney + '\u05D4' }, { k: 'QAR:N"Y-PFRF84H', book: 'cls', note: 'corpus (cls 4:40)' }] },
  { id: '5c', section: 5, label: 'Pazer U+05A1', items: [{ u: '\u05DB\u05BC\u05B4' + A.pazer + '\u05D9' }, { k: 'K.I83Y', book: '1ki', note: '1Ki 1:30' }] },
  { id: '5d', section: 5, label: 'Geresh muqdam U+059D (Psalms)', items: [{ u: '\u05DC\u05B5' + A.gereshMuqdam + '\u05E6\u05B4\u05D9\u05DD' }, { k: '11L"CI81YM', book: 'psa', note: 'Ps 1:1' }] },
  { id: '5e', section: 5, label: 'Puncta extraordinaria U+05C4 (above) / U+05C5 (below)', items: [{ k: 'L/F7052N52W.52]4', book: 'deu', note: 'Deut 29:28' }, { k: 'L5253W.5253L"815253)5253]4', book: 'psa', note: 'Ps 27:13' }] },
  { id: '5f', section: 5, label: 'Inverted nun U+05C6', items: [{ u: A.invNun }, { k: 'N]8', book: 'num', note: 'Num 10:35' }] },
  { id: '5g', section: 5, label: 'Enlarged / small / suspended letters (our .big/.small/.susp spans)', expect: 'big ב with its points scaled with it, the cluster unbroken.', items: [{ k: 'B.:]5/R")$I73YT', book: 'gen', note: 'Gen 1:1 (enlarged)' }, { k: 'T.E92$IY]6?', book: 'deu', note: 'Deut 32:18 (small yod)' }, { k: 'MI/Y.F92(AR]7', book: 'psa', note: 'Ps 80:14 (suspended)' }] },
];

export const SECTIONS: Record<number, string> = {
  0: 'Controls (the programmatic checks must go red here)',
  1: '1. Stacked marks',
  2: '2. Prepositive and postpositive accents',
  3: '3. Doubled pashta, meteg, maqaf, qere/ketiv, the G2 span probe',
  4: '4. Corpus verses through our renderer (originals above)',
  5: '5. Rare marks',
};
