// Which nuclei the accents stress. Pure. Works on HebChar[] once full vowels are known (a stressed
// nucleus is always a full vowel or shureq). Evidence: docs/M2-RESEARCH.md R-SYL (S rows).
import type { HebChar } from './vowelSound';
import { isMelodyCode } from '../melody/tropeNames';

/** Written on the word's last letter wherever the stress is (01 segolta, 02 zarqa, 03 pashta, 04 telisha qetana). */
export const POSTPOSITIVE = new Set(['01', '02', '03', '04']);
/** Written on the word's first letter (10 yetiv, 13 dehi, 14 telisha gedola). */
export const PREPOSITIVE = new Set(['10', '13', '14']);
/** R-PREPOS-SHARED-STRESS on/off (a test turns it off for its red). */
export const PREPOS_SHARED = { on: true };
/**
 * Stress companions of a pre/postpositive accent: invisible 24 25 31 44, the first sign of a double
 * pashta 33, and 82 (the zarqa-shaped sign, invisible outside Psalms) that precedes 02.
 */
export const COMPANION = new Set(['24', '25', '31', '33', '44', '82']);
/** Never set stress: sof pasuq, paseq, puncta, meteg/ga'ya. `75` is meteg except as the verse's silluq. */
export const NON_STRESS = new Set(['00', '05', '52', '53', '35', '95']);
/** Codes that mark a secondary (meteg-like) syllable. */
export const METEG = new Set(['35', '75', '95']);

export type StressCtx = { lastWordOfVerse: boolean; /** a word of Psalms (S4k) */ psalm?: boolean };
export type Trace = (rule: string) => void;

/**
 * A munach (74) before a zakef katon (80) on the same word is a secondary stress: it stands where a
 * meteg would (R-SYL S4). It sets no stress and counts as a meteg for vowel length.
 * S4b: so is a qadma (63) before any later stress-bearing accent on the word, across a maqaf too (golden m5-1
 * haftarah marks 656–657, Isa 54:14 W./MI63/M.:XIT.F80H]N; m5-2 Esther 1:4 W:/)E63T-Y:QF80R mark 205, 3:3
 * WA/Y.O63)M:R61W. mark 3433: the qadma's notes carry no `'`; docs/M5-HAFTARAH.md H5).
 */
export function isSecondary(chars: HebChar[], i: number, code: string, silluq = -1, psalm = false): boolean {
  // S4h (R-MUNACH-DECHI-WORD): and a munach before the companion (25) of the word's dechi (13): golden m506-book4 94:7
  // 13WA/Y.O74)M:R25W. `YY O | M AX | R 'U`, 98:6 13B.A/X:ACO74C:RO25WT, 106:28 13WA/Y.IC.F74M:D25W. (13 occurs in Psalms only)
  // S4j (R-MUNACH-MUNACH): and a munach before a later munach or etnachta (92) of its word (both in Psalms only): golden
  // ps-book1 18:16 MI/G.A(:ARF74T/:KF74 and m506-book4 104:7 `R AH | T AX<122>` (no `'`, the tav's shewa vocal), ps-book1
  // 22:27 D.O74R:$F92Y/W `DD O<326>`: every captured case.
  // S4l (R-MUNACH-MAPACH, reference b12): and a munach before a mehuppakh (70) of its word: golden b12-2b (Ch. 4 alone) Lam 4:9
  // $E74/H"70M `SH EH | EH` with no `'` (marks 422–423), the 70's H'EY stressed. The data's only 74 + 70 word.
  // S4q (R-MUNACH-SECONDARY, reference b65 1, tt-2vf2): the general form of S4/S4h/S4j/S4l: a munach before ANY later
  // stress-bearing accent of its word (a stress companion only as its dechi's 25) is secondary: golden b65-1-kitissa
  // Exo 32:31 )F74N.F81) `JH AH<245>- AH<163>- AH<326> | NN 'AH<978>` (marks 4303-4306: the munach's notes carry no `'`,
  // the revia's NN'AH stressed; ours stressed both, the one wrong mark of the 9,566). The later accents the data adds to
  // S4's 80/74/92/70/25: 81 (Exo 32:31, Gen 45:5 )AL-T."(F74C:B81W., Qoh 4:10 W:/)I74YL/O81W), 83 (Gen 50:17 )F74N.F83))
  // and 85 (cls ZF]-Q"74P-G.FD85OWL); only Exo 32:31 is captured.
  if (code === '74') return chars.some((c, j) => j > i && c.accents.some((a) => !NON_STRESS.has(a) && a !== '75'
    && (!COMPANION.has(a) || (a === '25' && chars.some((d) => d.accents.includes('13'))))));
  // S4c: and a mugrash (11, Psalms) written on the first letter before the word's revia (golden m5-3 Psalm 150:1
  // 11HA95L:L81W./HW.: `H AH` with no `'`, stress on LU; docs/M5-GATES.md P3)
  // S4o (R-ILLUY-SECONDARY, reference b48): and an illuy (64, Psalms only) before a later stress-bearing accent of its word
  // (golden ps-book2 42:6, 42:12, 43:5 MAH-T.I$:T.O64WX:AXI63Y05 `T O<326>` with no `'`, the azla's CH'IY stressed;
  // 45:5 WA/H:ADF64R/:KF63=05]3 `D AH | R AX<122>`: the qamats unstressed, so long, and the shewa after it vocal by W7).
  if (code === '63' || code === '11' || code === '64') return chars.some((c, j) => j > i && c.accents.some((a) => !NON_STRESS.has(a) && a !== '75'));
  // S4d (R-STRESS-PSALM-70/-82): a mehuppakh (70) or tzinnorit (82) before a later accent of the word that is neither
  // pre- nor postpositive is secondary (golden m461-psalm146: 146:3 $E70/)"73YN and 146:5 $E70/)"74L `SH EH` with no
  // `'`; 146:6 $F82MA70YIM, 146:8 P.O82Q"70XA, 146:9 $O82M"70R: the 82 syllable unstressed, the 70 one stressed).
  // Outside Psalms 82 before 02 (zarqa's companion) stays as it was.
  // S4n (R-MAHPAKH-PASHTA, reference b40): a mehuppakh (70) before its word's pashta (03, postpositive, its stress on the
  // syllable the syllabifier gives it) is secondary too: golden b40-1 Song 1:7 $E70/)FH:ABFH03 (marks 289–291) and b40-2
  // Qoh 1:7 $E70/HA/N.:XFLIYM03 (marks 255–257) sing `SH EH` with no `'`. 70 before a later accent outside Psalms is
  // only ever before a 03 (readings.jsonl: Jud 11:35, Qoh 1:7, 7:10, Song 1:7, 1:12, 3:4); in Psalms never.
  // S4p (R-OLEH-AFTER, reference b48): …but not before the oleh (60) of its sub-word, which is secondary after it (S4i below).
  if (code === '70') return chars.some((c, j) => j > i && c.accents.some((a) => !NON_STRESS.has(a) && a !== '75'
    && !(a === '60' && c.subword === chars[i].subword)
    && (a === '03' || (!POSTPOSITIVE.has(a) && !PREPOSITIVE.has(a) && !COMPANION.has(a)))));
  if (code === '82') return chars.some((c, j) => j > i && c.accents.some((a) => !NON_STRESS.has(a) && a !== '75'
    && !POSTPOSITIVE.has(a) && !PREPOSITIVE.has(a) && !COMPANION.has(a)));
  // S4e (R-STRESS-MERCHA): a mercha (71) before a tipcha (73) later in the same sub-word is secondary (golden
  // b2-1b-emor-levi, Lev 23:21 B.:/KFL-MOW$:BO71T"Y/KE73M, marks 4042–4043: `V O` with no `'`, the tipcha's KE stressed).
  // Four words in the data (also Eze 36:25, Jer 8:18, Song 6:5: UNVERIFIED). Widened by S4g below (any later accent).
  // S4f (R-OLEH-YORED): the oleh (60) of an oleh ve-yored is secondary; the yored (71) after it on the word carries the
  // stress (golden m506-book4 90:1 )I75Y$-HF/):ELO60HI71YM `L O | H 'IY`). 60 occurs in Psalms only.
  // S4i (R-GALGAL-OLEH): after a galgal (93) on its sub-word the oleh is secondary too, and the galgal keeps the stress
  // (golden ps-book1 4:7 YAR:)/"93NW.60 `R 'EY<326> … | N U<326>`, 8:3, 14:4, 18:44, 28:3, 37:7: every captured 93 + 60
  // word); a galgal before any later accent of its sub-word other than the oleh is secondary (32:5 )OWDI93Y(/:AKF83
  // `D IY`, 5:11 M.O(:ACO93WT"60Y/HE71M `T S O`: the yored stressed). 93 before a later accent is in Psalms only.
  // S4p (R-OLEH-AFTER, reference b48): after a mehuppakh (70) too: golden ps-book2 53:5 P.O70(:AL"60Y `P 'O<326>` … `L EY`,
  // the word of 14:4 K.FL-P.O93(:AL"60Y with a 70 for the 93. A 70 or 93 are the only accents before a 60 on its
  // sub-word in the data (11 words with 93, this one with 70).
  if (code === '60') return chars.some((c, j) => (j > i && c.accents.includes('71'))
    || (j < i && c.subword === chars[i].subword && (c.accents.includes('93') || c.accents.includes('70'))));
  if (code === '93') return chars.some((c, j) => j > i && c.subword === chars[i].subword
    && c.accents.some((a) => !NON_STRESS.has(a) && a !== '75' && a !== '60'));
  // S4g (R-STRESS-PSALM-71/73): a mercha (71) before any later accent of the word, the verse's silluq included, is
  // secondary (golden m506-book4 92:3 WE/):EM71W.NF]-T/:KF81 `M U`, 98:3 WE71/):E75MW.NFT/OW02 `V EH`, 104:3
  // HA71/M:]+QFRE71H `H AH`, 106:29 B.:/MA71(AL:L"Y/HE92M, 106:38 WA/Y.I71$:P.:K63W., 106:39 B.:/MA71(AL:L"Y/HE75M);
  // and so is a tarcha (73) before a munach (74; 72:4 WI73/YDAK."74), 93:2 M"73/(OWLF74M, 94:6, 104:23, 105:9: no `'`).
  // Not scoped: outside Psalms (data, readings.jsonl) 71 before a later accent other than 73 is in Nehemiah only (7:1,
  // 8:7), 71 before its word's silluq in Song 8:6 only, and 73 before 74 nowhere; none is in a capture.
  if (code === '71') return chars.some((c, j) => j > i && ((c.subword === chars[i].subword && c.accents.includes('73'))
    || j === silluq || c.accents.some((a) => !NON_STRESS.has(a) && a !== '75')));
  // S4k (R-TARCHA-SILLUQ): a tarcha before its word's silluq is secondary too (golden ps-book1 38:19 M"73/XA+.F)T/I75Y00
  // `M EY<652>`, ps-book3 81:13 B.:75/MOW(:ACO73WT"Y/HE75M00 `T S O<652>`: every captured case).
  // R-TIPCHA-SILLUQ (reference b74 2): in every book, so is a tipcha before its word's silluq: golden b74-2-acharei-kdoshim-pm
  // (Schubert) Lev 21:4 L:/H"73XAL./O75W00 `H EY<326,233>- EY<326,277>- EY<652,207>` (marks 158–160: no `'`, the
  // silluq's L'O stressed; ours stressed both). The data's other two such words, Num 15:21 L:/DORO73T"Y/KE75M00 and Hos
  // 11:6 MI75/M.O(:ACO73WT"Y/HE75M00, are not captured.
  // S4m (R-TIPCHA-ETNACHTA): a tipcha before any later stress-bearing accent of its word is secondary, an etnachta (92)
  // across a maqaf too (golden m5-6-ruth-default Ruth 1:10 WA/T.O)MA73R:NFH-L./F92H. marks 578–579 `M AH | AH R` with no
  // `'`, the 92's L'AH stressed). In the data (readings.jsonl) the later accent is a 74 (21 words, Psalms: S4k above) or
  // a 92 (Gen 8:18 WA/Y."73C")-NO92XA, Ruth 1:10, Num 28:26 B.:/$FBU(O73T"Y/KE92M, Jer 2:31 MA):P."73L:YF92H: Ruth
  // captured, the other three UNVERIFIED); nothing else.
  if (code === '73') return chars.some((c, j) => j > i && (j === silluq
    || c.accents.some((a) => !NON_STRESS.has(a) && a !== '75')));
  return false;
}

/** The letter index of the verse's silluq: the last 75 of a word that ends the verse (has 00). */
export function silluqIndex(chars: HebChar[], ctx: StressCtx): number {
  if (chars.some((c) => c.accents.some(isMelodyCode))) return -1; // a blessing word: its 35/95 is a stress companion
  if (!ctx.lastWordOfVerse && !chars.some((c) => c.accents.includes('00'))) return -1;
  // S3b (R-SILLUQ-95, reference b36): a 95 after the word's last 75 is the silluq and that 75 a meteg: golden b36-3 Ps 68:10
  // KO75WNAN:T./F95H.00 `CZ O<326> | N AH<326> N | T 'AH<652> HHHHAL` (marks 348–350; ours stressed KO). The data's
  // only other such word is Exo 4:31 WA/Y.I75$:T.AX:AW95W.00 (the stress on its last syllable too; not captured).
  // R-SILLUQ-METEG-AFTER (reference b65 1, tt-2vf2): a 35 after the last 75 is the silluq too, as a 95 is (the general form
  // of S3b): golden b65-1-kitissa Exo 32:17 B.A75/M.AX:ANE35H00 `B AH | MM AH | CH A1 | N 'EH<489,233>- 'EH<652,185>.]`
  // (marks 3471-3475; ours stressed BA and sang one mark fewer, the whole of Ki Tissa one short from there). The data's
  // only other such word is Deu 23:12 HA75/M.A35X:ANE35H00 (not captured).
  const lastWith = (a: string) => { for (let i = chars.length - 1; i >= 0; i--) if (chars[i].accents.includes(a)) return i; return -1; };
  const l75 = lastWith('75');
  if (l75 >= 0) return Math.max(l75, lastWith('95'), lastWith('35'));
  // R-SYL S3: a verse-final word with no 75 has its silluq written 95 or 35 (tt-z46: b2-1 Gen 41:9 HA/Y.O95WM00,
  // ps-book1 6:3 (:ACFM/F95Y00), when it has no accent of its own (R-SILLUQ-35-ALONE, silluqByMeteg).
  if (!silluqByMeteg(chars.flatMap((c) => c.accents))) return -1;
  for (let i = chars.length - 1; i >= 0; i--) if (chars[i].accents.some((a) => a === '95' || a === '35')) return i;
  return -1;
}

/**
 * R-SILLUQ-35-ALONE (reference b57): the S3 fallback (a verse-final word with no 75 has its silluq on its last 95/35) is only
 * for a word with no accent of its own. A tutor phrase's word ends its "verse" with no 00: the High Holiday tutor's
 * TELISHA_GEDOLA name 14T.:LIY$F35)-G:DOWLF44H, alone in its phrase, sings its telisha gedola and no silluq (golden
 * b57-t19-exercise marks 806–817: `SH AH<163>` unstressed, no SILLUQ notes; ours stressed $F as the silluq). In
 * readings.jsonl no verse-final word without a 75 has a 35/95 and another accent, so the reader is unchanged.
 */
export const silluqByMeteg = (codes: string[]): boolean =>
  !codes.some((a) => !NON_STRESS.has(a) && !COMPANION.has(a) && a !== '75' && !isMelodyCode(a));

const isNucleus = (c: HebChar) => c.kind === 'full' || c.kind === 'shureq';

/**
 * Letter index → accent code, for each stressed nucleus (one per stress-bearing accent; two accents
 * on one syllable count once).
 */
export function stressedLetters(chars: HebChar[], ctx: StressCtx, trace?: Trace): Map<number, string> {
  const out = new Map<number, string>();
  const silluq = silluqIndex(chars, ctx);
  const subs = new Map<number, number[]>();
  chars.forEach((c, i) => { if (!subs.has(c.subword)) subs.set(c.subword, []); subs.get(c.subword)!.push(i); });

  for (const idx of subs.values()) {
    const companions = idx.filter((i) => chars[i].accents.some((a) => COMPANION.has(a)));
    const hasPrePost = idx.some((i) => chars[i].accents.some((a) => POSTPOSITIVE.has(a) || PREPOSITIVE.has(a)));
    const addStress = (at: number, a: string) => {
      const n = nucleusOf(chars, idx, at, trace);
      if (n >= 0 && !out.has(n)) out.set(n, a);
    };
    for (const i of idx) {
      for (const a of chars[i].accents) {
        if (NON_STRESS.has(a) && !(i === silluq && METEG.has(a))) continue;
        if (COMPANION.has(a) && hasPrePost) continue; // a companion alone (Psalms 82) is an accent (R-SYL S2b, tt-z46: ps-book1 22:9 K.I82Y)
        if (i === silluq && METEG.has(a)) { trace?.('S1 accent letter (silluq)'); addStress(i, a); continue; }
        if (a === '75' && chars[i].lent) {
          // S3k (R-KETIV-STRESS): a 75 on a read prefix lent to the qere (K1) is a stress: golden b12-2a (Lam Ch. 2 alone)
          // 2:13 MF75H-*):A(IWD/"K: **):A(IYD/"62K: `M 'AH` (mark 847); ps-book3 77:1 (A75L-*Y:DIYTW.N `'AH<326>`, 92:16
          // W:75/LO)-*(OLFTFH `V 'AX` (the shewa under the 75 its own syllable's nucleus, as in S2c). Every captured case.
          trace?.('S3k meteg 75 on a lent read prefix (K1) is a stress');
          const n = chars[i].vowel === ':' ? i : nucleusOf(chars, idx, i, trace);
          if (n >= 0 && !out.has(n)) out.set(n, a);
          continue;
        }
        if (a === '75') { trace?.('S3 meteg 75 (not silluq) sets no stress'); continue; }
        if (isSecondary(chars, i, a, silluq, !!ctx.psalm)) { trace?.('S4 munach before zakef on one word is secondary'); continue; }
        let at = i;
        if (isMelodyCode(a)) {
          // B-S1 (golden m591-torah-blessing-before, T18A.TXT): a blessing melody code inside the word stresses its own
          // letter's syllable (`):ELOH"YV13NW.` H 'EY, `B.FV17XAR` B 'AH); on the word's last letter it is
          // postpositive: the stress is on the 35/95 letter if there is one (`ME95LEK:V14` M 'EH, `W:NF35TANV21` N 'AH),
          // else on the last vowel (`HAM.:BORFK:V:04` R 'AH). This is the `'` only: the code's notes go on its own
          // letter's syllable all the same (core/melody/units.ts wordUnits; W:NF35TANV21 sings V21's f on TAN).
          const meteg = idx.filter((j) => chars[j].accents.some((x) => x === '35' || x === '95'));
          if (i === idx[idx.length - 1]) at = meteg.length ? meteg[meteg.length - 1] : lastNucleus(chars, idx);
          trace?.('B-S1 blessing melody code');
          addStress(at, a);
          continue;
        }
        if (POSTPOSITIVE.has(a) || PREPOSITIVE.has(a)) {
          // S2e (R-PREPOS-MAQAF-COMPANION, reference b57): a prepositive accent with no companion in its own sub-word takes the
          // companion of a later sub-word of its maqaf compound: the sign is written on the compound's first letter. The
          // data's only case is the tutor's name of TELISHA_GEDOLA, 14T.:LIY$F35)-G:DOWLF44H (tropenames3.xml), sung on
          // its 44 (golden b57-t19-exercise marks 806–817: `T AX<61> | L IY<163> | SH AH<163> | G AX<61> | D O<163> |
          // L 'AH<326>` and the melisma; ours stressed LIY and sang the melisma there).
          // (only a sub-word with no pre/postpositive of its own: a companion is its own sub-word's accent's when it has one)
          const ownsPrePost = (sw: number) => (subs.get(sw) ?? []).some((j) => chars[j].accents.some((x) => POSTPOSITIVE.has(x) || PREPOSITIVE.has(x)));
          const later = !companions.length && PREPOSITIVE.has(a)
            ? chars.findIndex((c, j) => j > i && c.subword !== chars[i].subword && c.accents.some((x) => COMPANION.has(x)) && !ownsPrePost(c.subword)) : -1;
          if (later >= 0) {
            trace?.('S2e prepositive → a later sub-word\'s companion');
            const n = nucleusOf(chars, subs.get(chars[later].subword)!, later, trace);
            if (n >= 0 && !out.has(n)) out.set(n, a);
            continue;
          }
          if (companions.length) { at = companions[companions.length - 1]; trace?.(`S2 ${POSTPOSITIVE.has(a) ? 'post' : 'pre'}positive → companion`); }
          else if (POSTPOSITIVE.has(a)) { at = lastNucleus(chars, idx); trace?.('S2 postpositive, no companion → last vowel'); }
          else if (a === '13' && ((at = metegBefore(chars, silluq, i)) >= 0 || (at = metegOwn(chars, silluq, i)) >= 0)) {
            // S2c (R-DECHI-75): a dechi with no companion after a maqaf'd word with a 75 (ga'ya) has its stress there
            // (golden m506-book4 92:7 )I75Y$-13B.A(AR `JH 'IY<652> SH | B AH | AL AH R`, 104:9 G.:75BW.L-13&AM:T.F,
            // 104:2, 104:5, 104:20, 104:25, 105:2, 105:27; 94:15 K.I75Y-(AD-13CEDEQ). 23 words, all in Psalms.
            trace?.('S2c dechi, no companion → the 75 of an earlier maqaf word');
            // a shewa under the 75 (G.:75BW.L) is its own (vocal) syllable's nucleus: golden 104:9 `GG 'AX<245>`
            const n = chars[at].vowel === ':' ? at : nucleusOf(chars, subs.get(chars[at].subword)!, at, trace);
            if (n >= 0 && !out.has(n)) out.set(n, a);
            continue;
          } else if (a === '13' && chars[i].vowel === ':') {
            // R-DECHI-SHEWA-OWN (docs/EXCEPTIONS.md E8): a dechi with no companion on a letter with a shewa (no vowel of
            // its own to stress) leaves the word its last-vowel stress, not the next vowel's. Golden ps-book5 Ps 118:16
            // 13Y:HWFH `AL A1 | D O<326> | N 'AH<652>Y` (marks 4729-4731). The data's only such word (every other dechi
            // with no companion sits on a full vowel; 104:9 &AM:T.F is S2c's). The telisha gedola on the name (E7, Eze
            // 36:4 14Y:HWIH) is R-NAME-PREPOS-FIRST's: it is not a dechi.
            at = lastNucleus(chars, idx); trace?.('R-DECHI-SHEWA-OWN dechi on a shewa letter, no companion → last vowel');
          } else if (PREPOS_SHARED.on && PREPOSITIVE.has(a) && (at = idx.find((j) => j !== i && chars[j].accents.some((x) => !NON_STRESS.has(x)
            && !METEG.has(x) && !COMPANION.has(x) && !POSTPOSITIVE.has(x) && !PREPOSITIVE.has(x))) ?? -1) >= 0) {
            // R-PREPOS-SHARED-STRESS (reference b93 1): a prepositive with no companion on a sub-word that has a stressing
            // accent of its own stresses that accent's syllable, and both sing there (the other's notes first, R-UNIT
            // ORD). Golden b93-1 (Moroccan (Idelsohn)) Lev 10:4 14QIR:B62W.]3: `K IY<652,220>R` unstressed, then on
            // `V 'U` GERSHAYIM's `D F E D C# b` and TELISHA_GEDOLA's `g a b- a g a` (marks 1373-1386); ours stressed
            // QIR and sang the telisha's melisma there. The data's only other such word, Gen 5:29 14ZE62H, is one syllable.
            trace?.('R-PREPOS-SHARED-STRESS prepositive, no companion → the sub-word\'s own stressing accent');
          } else { at = i; trace?.('S2 prepositive, no companion → its own (first) letter'); }
        } else trace?.(COMPANION.has(a) ? 'S1 companion code with no pre/postpositive is an accent' : 'S1 accent letter');
        addStress(at, a);
      }
    }
  }
  return out;
}

/** The nucleus of the syllable that holds letter `at`. */
function nucleusOf(chars: HebChar[], idx: number[], at: number, trace?: Trace): number {
  const k = idx.indexOf(at);
  // A vowelless letter before a shureq is that syllable's onset (TO33HW.03 ← 03 on W., W:/HFY70W.).
  const next = chars[idx[k + 1]];
  if (!isNucleus(chars[at]) && chars[at].vowel === '' && next?.kind === 'shureq') {
    trace?.('S5 accent on a shureq onset stresses the shureq');
    return idx[k + 1];
  }
  for (let j = k; j >= 0; j--) if (isNucleus(chars[idx[j]])) return idx[j];
  for (let j = k + 1; j < idx.length; j++) if (isNucleus(chars[idx[j]])) return idx[j];
  return -1;
}

/**
 * S2d (R-DECHI-75-OWN, reference b48): with no 75 in an earlier sub-word, the 75 of the dechi's own sub-word (after its first
 * letter): golden ps-book2 44:27 13QW.MF75H]3 `K U<326,147> | M 'AH<652,174>` (ours stressed QU, the dechi's own letter).
 * The general form of S2c; the data's only dechi word with no companion and a 75 of its own.
 */
function metegOwn(chars: HebChar[], silluq: number, i: number): number {
  for (let j = chars.length - 1; j > i; j--) if (chars[j].subword === chars[i].subword && j !== silluq && chars[j].accents.includes('75')) return j;
  // R-DECHI-METEG-OWN (reference b63): with no 75 either, the last meteg (35/95) of its own sub-word: the Tehillim tutor's
  // name of DECHI, 13D.EXI35Y (tropenames3.xml), sings `DD EH<326> | CH 'IY<652>` (golden b63-th04-syrian marks 39–40,
  // 62–63, 91–92, 178–179; ours stressed DE, the dechi's own letter). In readings.jsonl every sub-word with a 13 and a
  // 35/95 also has a companion (25), which S2 takes first: the reader is unchanged.
  for (let j = chars.length - 1; j > i; j--)
    if (chars[j].subword === chars[i].subword && j !== silluq && chars[j].accents.some((a) => a === '35' || a === '95')) return j;
  return -1;
}

/** The last 75 (not the silluq) in an earlier sub-word than letter `i`'s, or -1. */
function metegBefore(chars: HebChar[], silluq: number, i: number): number {
  for (let j = i - 1; j >= 0; j--) if (chars[j].subword !== chars[i].subword && j !== silluq && chars[j].accents.includes('75')) return j;
  return -1;
}

function lastNucleus(chars: HebChar[], idx: number[]): number {
  const nuclei = idx.filter((i) => isNucleus(chars[i]));
  return nuclei.length ? nuclei[nuclei.length - 1] : idx[idx.length - 1];
}
