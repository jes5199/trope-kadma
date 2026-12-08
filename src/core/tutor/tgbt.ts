// The legacy 8-bit trope font "TGBTfT" (and its sibling "TGBTrope", 4A/4B) → Unicode Hebrew. Pure. R-TUTOR-TGBT, bead tt-9uu.
//
// Sixteen tutorial pages (6B 6C 4D 0a 10a 8A 4A 1A 3A 2A 12A 6F 6E 3D 4B 4a1) set example words in this font. Its text is
// stored in VISUAL order (left to right as drawn, so the word's last letter comes first), one byte per glyph:
//   - E0–FA are the cp1255 consonants א … ת; C0–CD are cp1255's points (C0 sheva … CD meteg), CE maqaf, CF sof pasuq;
//   - the rest are the font's own: letters with a dagesh as one glyph, וֹ and שׁ/שׂ as one glyph, a "large" (sounded)
//     sheva and a "large" qamats, and the trope symbols;
//   - in visual order a mark comes just BEFORE (left of) its letter, so read right to left it FOLLOWS it, as in Unicode.
//
// Evidence, per code, in TGBT below (`why`):
//   [names]  data/encodings/tropenames3.xml: every trope name has HEB_VALUE (Kinnor) and HEB_CHAR_VALUE (these bytes, hex,
//            visual order). E.g. ETNACHTA ")ET:NAX:T.F92)" = E0 B2 C8 9C C0 E7 C7 F0 C0 FA C6 E0, read backwards
//            alef segol tav sheva nun patah het sheva 9C qamats B2 alef: 9C = תּ, B2 = etnachta. Aligning the 97 distinct
//            pairs gives most trope codes; 43 pairs decode to exactly the Kinnor rendering (tests/unit/tgbt.test.ts), the
//            rest differ by the data's own slips (a missing dagesh or meteg, ט for ת). In the notes below, bytes are
//            quoted in reading order (the XML's, reversed).
//   [page]   the tutorial text itself names the glyph: 6B "the sh'va (F) … large / sounded (F) … small / silent (À)",
//            "the large version (E) and the small (È)" of qamats, "a maqaf (Î)"; 2A "the black box is a place-holder"
//            for ^; 4A "the Trope G^ … PASHTA"; 8A "a KADMA, for example: וַיִּקְרָ֨א" (¬); 8A "a pair of
//            TELISHA_KETANAs" (´); 12A "TELISHA_GEDOLA is repeated" (³); 3D "The SILLUQ symbol: Í^".
//   [shot]   shots/tutor/torah-1-etnachta-lesson.png (page 2A): ²^ is an empty box with the red etnachta under it; °ë is
//            a kaf with the green mercha under it.
//   [read]   the decoded word is in readings.jsonl with the same points (tests/unit/tgbt.test.ts checks every word):
//            6B תְה֑וֹם (Gen 1:2), אַל־תִּשְׁלְחוּ־ב֑וֹ (Gen 37:22), 4D וּלְמ֣וֹעֲדִ֔ים (Gen 1:14), 6C וַאֲבָֽרְכֶ֑ךָּ (Gen 26:3: so
//            D6 = ךָּ), 8A וַיִּ֩יצֶר֩ (Gen 2:7), 0a עַ֖ד אֵל֣וֹן מוֹרֶ֑ה (Gen 12:6) …
// Codes in neither source are left out, and so are 86 (tropenames3 uses it for both וּ, סִלּוּק, and וֹ, יוֹמוֹ) and 48
// (only as stray filler in two names): decodeTgbt draws them as ◌ and reports them (`unknown`). docs/OBSERVED.md
// R-TUTOR-TGBT lists what is still unverified.

export type TgbtKind = 'letter' | 'mark' | 'spacing' | 'box';
export type TgbtCode = { u: string; kind: TgbtKind; why: string };

const L = (u: string, why: string): TgbtCode => ({ u, kind: 'letter', why });
const M = (u: string, why: string): TgbtCode => ({ u, kind: 'mark', why });
const S = (u: string, why: string): TgbtCode => ({ u, kind: 'spacing', why });

const DAG = '\u05BC';
const table: [number, TgbtCode][] = [
  // cp1255 points
  [0xC0, M('\u05B0', 'sheva (small, silent): cp1255; 6B "small / silent (À)"')],
  [0xC1, M('\u05B1', 'hataf segol: cp1255 (no page uses it)')],
  [0xC2, M('\u05B2', 'hataf patah: cp1255; [names] MAARICH מַאֲרִ֥יךְ; [read] 6C וַאֲבָֽרְכֶ֑ךָּ')],
  [0xC3, M('\u05B3', 'hataf qamats: cp1255 (no page uses it)')],
  [0xC4, M('\u05B4', 'hiriq: cp1255')],
  [0xC5, M('\u05B5', 'tsere: cp1255')],
  [0xC6, M('\u05B6', 'segol: cp1255')],
  [0xC7, M('\u05B7', 'patah: cp1255')],
  [0xC8, M('\u05B8', 'qamats (small): cp1255; 6B "the small (È)"')],
  [0xC9, M('\u05B9', 'holam: cp1255; [names] QF+O81N קָטֹ֗ן')],
  [0xCB, M('\u05BB', 'qubuts: cp1255; [names] M:HUP.F70K: מְהֻפָּ֤ךְ')],
  [0xCD, M('\u05BD', 'meteg / silluq: cp1255; 3D "The SILLUQ symbol: Í^"; [names] SIL.W.75Q00')],
  [0xCE, S('\u05BE', 'maqaf: cp1255; 6B "a maqaf (Î)"')],
  [0xCF, S('\u05C3', 'sof pasuq: [names] SIL.W.75Q00 סִלּוּק׃ ends …F7 CF; [read] 3A תַּֽעֲשֶֽׂה׃')],
  [0xFF, S(' \u05C0', 'paseq: [names] P.FS"Q05 פָּסֵק ׀ = 96 C8 F1 C5 F7 FF')],
  [0x42, S(' \u05C0', 'paseq (B): [names] all three B are where Kinnor has 05, e.g. MUN.AX-L:GAR:M"74YH05 = …E9 E4 42')],
  // the font's own letters
  [0xD0, L('\u05E9\u05C1', 'shin: [names] $AL:$E65LET שַׁלְשֶׁ֓לֶת; [read] 6B אַל־תִּשְׁלְחוּ־ב֑וֹ')],
  [0xD1, L('\u05E9\u05C2', 'sin: [read] 6B מִבְּשָׂרִ֑י, בְּכָל־בָּשָׂ֑ר')],
  [0xD4, L('\u05DA\u05B0', 'final kaf with sheva: [names] HOWL"74K: הוֹלֵ֣ךְ, MA):ARI71YK: מַאֲרִ֥יךְ')],
  [0xD6, L('\u05DA\u05BC\u05B8', 'final kaf, dagesh, qamats: [read] 6C וַאֲבָֽרְכֶ֑ךָּ = Gen 26:3 WA/):ABF35R:K/E92K.F')],
  [0xD7, L('\u05D5\u05B9', 'holam male וֹ: [names] HOWL הוֹ, QF+O80N; [read] 6B תְה֑וֹם, 0a אֵל֣וֹן')],
  [0x62, L('\u05D1' + DAG, 'bet+dagesh (b): [read] 6B מִבְּשָׂרִ֑י, בְּכָל־בָּשָׂ֑ר')],
  [0x63, L('\u05D2' + DAG, 'gimel+dagesh (c): [names] G.ALG.A93L גַּלגַּ֪ל, G.:DOWLF')],
  [0x64, L('\u05D3' + DAG, 'dalet+dagesh (d): [names] 13D.EXI35Y דֶּ֭חִֽי = 64 C6 E7 C4 CD E9 B1')],
  [0x65, L('\u05D4' + DAG, 'he+mappiq (e): [read] 6B לְמִינָ֑הּ (Gen 1:11)')],
  [0x66, L('\u05D5' + DAG, 'shuruk וּ (f): [names] (IL.64W.Y עִלּ֬וּי; [read] 6B תִּשְׁלְחוּ, 4D וּלְמ֣וֹעֲדִ֔ים')],
  [0x6A, L('\u05D9' + DAG, 'yod+dagesh (j): [read] 8A וַיִּקְרָ֨א, וַיִּ֩יצֶר֩')],
  [0x6D, L('\u05DC' + DAG, 'lamed+dagesh (m): [names] (IL.64W.Y עִלּ֬וּי')],
  [0x6E, L('\u05DE' + DAG, 'mem+dagesh (n): [read] 8A מִמִּצְרַ֨יִם, 6C הַמַּ֑יִם, 0a הַמִּקְרָא')],
  [0x71, L('\u05E0' + DAG, 'nun+dagesh (q): [names] CIN.OWR02 צִנּוֹר֮, Q:+AN.F קְטַנָּה')],
  [0x75, L('\u05E4' + DAG, 'pe+dagesh (u): [read] 6E הִֽתְפַּתְּחִי (Isa 52:2)')],
  [0x7B, L('\u05EA' + DAG, 'tav+dagesh ({): [names] T.:BI91YR; [read] 6B אַל־תִּשְׁלְחוּ־ב֑וֹ')],
  [0x82, L('\u05D1' + DAG, 'bet+dagesh (cp1252 ‚): [names] B.EN בֶּן')],
  [0x83, L('\u05D2' + DAG, 'gimel+dagesh (cp1252 ƒ): [names] G.FD85OWL גָּד֕וֹל')],
  [0x96, L('\u05E4' + DAG, 'pe+dagesh (cp1252 –): [names] P.A$:+F)03 פַּשְׁטָא֙, +IP.:]-XF73) טִפְּחָ֖א')],
  [0x9C, L('\u05EA' + DAG, 'tav+dagesh (cp1252 œ): [names] )ET:NAX:T.F92) אֶתְנַחְתָּ֑א')],
  [0x5E, { u: '', kind: 'box', why: 'place-holder box (^): 2A "the black box is a place-holder"; [shot] torah-1-etnachta-lesson.png' }],
  // the font's own points
  [0x46, M('\u05B0', 'sheva, large / sounded (F): 6B "large / sounded (F)"; Unicode has one sheva')],
  [0x45, M('\u05C7', 'qamats, large (E): 6B "the large version (E)", in בְּכָל־בָּשָׂ֑ר "b\'-chol": qamats qatan')],
  // the font's trope symbols
  [0xB2, M('\u0591', 'etnachta: [names] ETNACHTA …B2…; [shot] 2A ²^ (red, under the box); [read] 6B, 0a')],
  [0xBF, M('\u0592', 'segol: [names] SEG.OWL01 = …D7 BF EC; [read] 10a אֶת־הָרָקִ֒יעַ֒ (Gen 1:7)')],
  [0xB6, M('\u0593', 'shalshelet: [names] $AL:$E65LET')],
  [0xBD, M('\u0594', 'zaqef qatan: [names] QF+O80N = …D7 BD EF; [read] 4D וּלְמ֣וֹעֲדִ֔ים')],
  [0xB9, M('\u0595', 'zaqef gadol: [names] G.FD85OWL = 83 C8 E3 D7 B9 EC (the name draws it on the וֹ)')],
  [0xB1, M('\u0596', 'tipcha: [names] +IP.:]-XF73) = …C8 B1 E0; [read] 0a עַ֖ד')],
  [0xAB, M('\u0597', 'revia: [names] R:BI81Y(A')],
  [0x47, M('\u0599', 'pashta (G; U+05A8 when not on the word\'s last letter, as Kinnor 33): [names] P.A$:+F)03 = …E0 20 47; 4A "the Trope G^ … PASHTA"; [read] 4B הַמַּ֨יִם֙, 8A מִמִּצְרַ֨יִם֙')],
  [0xA7, M('\u059A', 'yetiv: [names] 10Y:TIYB')],
  [0xB8, M('\u059B', 'tevir: [names] T.:BI91YR (that pair spells the name with ט)')],
  [0x7D, M('\u059C', 'geresh (}): [names] )AZ:LF61) = …C8 7D E0, G"R"61$')],
  [0x43, M('\u059C', 'geresh (C, left-hand copy): [names] G"61R"$ = E2 C5 43 F8 C5 D0')],
  [0xAE, M('\u059E', 'gershayim: [names] G."R:]-$AYI62YM')],
  [0xAA, M('\u059F', 'qarney para: [names] QAR:N"Y-PFRF84H')],
  [0xB3, M('\u05A0', 'telisha gedola: [names] 14T.AL:$A44) = B3 7B … B3 E0; 12A "TELISHA_GEDOLA is repeated"')],
  [0xA9, M('\u05A1', 'pazer: [names] P.FZ"83R')],
  [0xAF, M('\u05A3', 'munach: [names] MUN.A74X, ZF]-Q"74P = …C5 AF F3; [read] 0a אֵל֣וֹן')],
  [0x41, M('\u05A3', 'munach (A): [names] MUN.AX-L:GAR:M"74YH05 = …EE 41 C5 E9 E4 42')],
  [0xB5, M('\u05A4', 'mahapakh: [names] M:HUP.F70K:')],
  [0xB0, M('\u05A5', 'mercha: [names] M"R:]-KF71) = …C8 B0 E0; [shot] 2A °ë, the green curve under the kaf')],
  [0xBA, M('\u05A6', 'mercha kefula: [names] M"72Y')],
  [0xBB, M('\u05A7', 'darga: [names] D.AR:G.F94) (that pair has no dageshes)')],
  [0xAC, M('\u05A8', 'qadma: [names] QAD:MF63) = …C8 AC E0; 8A "a KADMA, for example: וַיִּקְרָ֨א"')],
  [0xB4, M('\u05A9', 'telisha qetana: [names] Q:+AN.FH04 = …E4 20 B4; [read] 8A וַיִּ֩יצֶר֩ (Gen 2:7)')],
  [0xBC, M('\u05AA', 'yerah ben yomo: [names] G.ALG.A93L')],
  [0xDD, M('\u05AB', 'ole: [names] (OWLEH-W:YO60WR"71D')],
  [0xDE, M('\u05AC', 'iluy: [names] (IL.64W.Y')],
  [0xBE, M('\u05AE', 'zarqa: [names] ZAR:QF)02 = …C8 E0 BE; 10a "ZARKA" example')],
];
for (let b = 0xE0; b <= 0xFA; b++) table.push([b, L(String.fromCharCode(0x05D0 + b - 0xE0), 'consonant: cp1255')]);

/** byte → its Unicode. Codes not here are unknown. */
export const TGBT: ReadonlyMap<number, TgbtCode> = new Map(table);

// The pages were saved through windows-1252: a byte 80–9F reaches us as the cp1252 character (0x9C as œ).
const CP1252_HIGH = '\u20AC\u0081\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u008D\u017D\u008F\u0090\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u009D\u017E\u0178';
/** A character of a TGBTfT run → the font's byte, or -1. */
export function tgbtByte(ch: string): number {
  const c = ch.charCodeAt(0);
  if (ch.length !== 1) return -1;
  if (c < 0x80 || (c >= 0xA0 && c <= 0xFF)) return c;
  const i = CP1252_HIGH.indexOf(ch);
  return i >= 0 ? 0x80 + i : c <= 0x9F ? c : -1;
}

/** One glyph of a run, in visual order, tagged with where it came from (the caller's source run, for its colour). */
export type TgbtIn = { ch: string; src: number };
/** A piece of output text from one source run. `unknown` pieces are ◌ for a code not in TGBT. */
export type TgbtOut = { text: string; src: number; unknown?: true };
export type TgbtDecoded = {
  /** visual-order neutrals before the Hebrew (spaces, punctuation of the LTR sentence): draw left to right */
  before: TgbtOut[];
  /** the Hebrew, in logical order: draw right to left */
  heb: TgbtOut[];
  after: TgbtOut[];
  /** the unknown bytes, once each */
  unknown: number[];
  /** `heb` again, one entry per letter (base, then its marks) or spacing character, unmerged: a part whose src differs
   *  from its cluster's first part is a mark coloured apart from its letter (sanitize.ts then draws ink layers) */
  clusters: TgbtOut[][];
};

// Spaces and the sentence's own punctuation, outside the word (12A "…accented syllable: הָ֠עֶ֠בֶד." keeps the
// period at the right, after the Hebrew, as in a left-to-right sentence).
const NEUTRAL = /^[\s .,:;!?()"']$/;

type Part = { text: string; src: number; rank: number; unknown?: true };
type Tok = { t: 'cluster'; parts: Part[]; g?: Part } | { t: 'space' | 'spacing'; part: Part } | { t: 'orphan'; part: Part; code: number };

// Order of marks in a letter, as notation/render.ts: shin/sin dot, dagesh, vowels, meteg, then accents.
function rank(u: string): number {
  const c = u.charCodeAt(0);
  if (c === 0x05C1 || c === 0x05C2) return 1;
  if (c === 0x05BC) return 2;
  if ((c >= 0x05B0 && c <= 0x05BB) || c === 0x05C7) return 3;
  if (c === 0x05BD) return 4;
  return 5;
}
const PASHTA = '\u0599', QADMA = '\u05A8', CIRCLE = '\u25CC', BOX = '\u25A1';

export function decodeTgbt(input: TgbtIn[]): TgbtDecoded {
  const unknown = new Set<number>();
  let a = 0, z = input.length;
  while (a < z && NEUTRAL.test(input[a].ch)) a++;
  while (z > a && NEUTRAL.test(input[z - 1].ch)) z--;
  const piece = (i: TgbtIn): TgbtOut => ({ text: i.ch, src: i.src });
  const before = input.slice(0, a).map(piece), after = input.slice(z).map(piece);

  // Right to left: the word's first letter first.
  const toks: Tok[] = [];
  for (const i of input.slice(a, z).reverse()) {
    const b = tgbtByte(i.ch);
    const code = TGBT.get(b);
    const last = toks[toks.length - 1];
    if (/^\s$/.test(i.ch)) { toks.push({ t: 'space', part: { text: i.ch === '\u00A0' ? ' ' : i.ch, src: i.src, rank: 0 } }); continue; }
    if (!code) {
      // A spacing character of the sentence (the 6B syllable hyphens l'-mi-nah) or a code we cannot read.
      if (i.ch === '-') { toks.push({ t: 'spacing', part: { text: i.ch, src: i.src, rank: 0 } }); continue; }
      if (b >= 0) unknown.add(b);
      toks.push({ t: 'cluster', parts: [{ text: CIRCLE, src: i.src, rank: 0, unknown: true }] });
      continue;
    }
    if (code.kind === 'mark') {
      const p: Part = { text: code.u, src: i.src, rank: rank(code.u) };
      if (last?.t === 'cluster') { last.parts.push(p); if (b === 0x47) last.g = p; } else toks.push({ t: 'orphan', part: p, code: b });
      continue;
    }
    if (code.kind === 'spacing') { toks.push({ t: 'spacing', part: { text: code.u, src: i.src, rank: 0 } }); continue; }
    const u = code.kind === 'box' ? BOX : code.u;
    toks.push({ t: 'cluster', parts: [...u].map((ch, k) => ({ text: ch, src: i.src, rank: k === 0 ? 0 : rank(ch) })) });
  }

  // A mark with no letter before it: the prepositive telisha gedola (12A) goes on the next letter; the postpositive
  // pashta / telisha qetana that the page set apart with a space (8A "G מִמִּצְרַ֨יִם", 4B) on the letter before.
  for (let k = 0; k < toks.length; k++) {
    const o = toks[k];
    if (o.t !== 'orphan') continue;
    let n = k + 1;
    while (toks[n]?.t === 'orphan') n++;
    const next = toks[n];
    if (next?.t === 'cluster') {
      const run = toks.splice(k, n - k) as Extract<Tok, { t: 'orphan' }>[];
      next.parts.splice(1, 0, ...run.map((r) => r.part));
      for (const r of run) if (r.code === 0x47) next.g = r.part;
      k--;
      continue;
    }
    let p = k - 1;
    while (toks[p]?.t === 'space') p--;
    const prev = toks[p];
    if (prev?.t === 'cluster') {
      prev.parts.push(o.part);
      if (o.code === 0x47) prev.g = o.part;
      toks.splice(p + 1, k - p);
      k = p;
      continue;
    }
    toks[k] = { t: 'cluster', parts: [{ text: CIRCLE, src: o.part.src, rank: 0 }, o.part] };
  }

  const heb: TgbtOut[] = [];
  const clusters: TgbtOut[][] = [];
  const emit = (p: Part) => {
    clusters[clusters.length - 1].push(p.unknown ? { text: p.text, src: p.src, unknown: true } : { text: p.text, src: p.src });
    const lastOut = heb[heb.length - 1];
    if (lastOut && lastOut.src === p.src && !lastOut.unknown && !p.unknown) lastOut.text += p.text;
    else heb.push(p.unknown ? { text: p.text, src: p.src, unknown: true } : { text: p.text, src: p.src });
  };
  toks.forEach((t, k) => {
    clusters.push([]);
    if (t.t !== 'cluster') { emit((t as { part: Part }).part); return; }
    // A pashta that is not on the word's last letter is the first of a double pashta: drawn as Kinnor 33 is (U+05A8).
    if (t.g && toks[k + 1]?.t === 'cluster') t.g.text = QADMA;
    else if (t.g) t.g.text = PASHTA;
    const [base, ...marks] = t.parts;
    emit(base);
    marks.map((m, i) => ({ m, i })).sort((x, y) => x.m.rank - y.m.rank || x.i - y.i).forEach(({ m }) => emit(m));
  });
  return { before, heb, after, unknown: [...unknown].sort((x, y) => x - y), clusters };
}

/** A whole run as one string (Hebrew in logical order, neutrals kept at the edges), for tests and plain text. */
export function decodeTgbtText(visual: string): string {
  const d = decodeTgbt([...visual].map((ch) => ({ ch, src: 0 })));
  return [...d.before, ...d.heb, ...d.after].map((o) => o.text).join('');
}
