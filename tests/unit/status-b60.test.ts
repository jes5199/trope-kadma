// Reference b60 item 3 (tt-handoff/shots/b60/README.txt, SHA256SUMS verified): Tehillim by Chapter, Sephardic - Syrian (the
// default Tehillim style, psN-style.png), fresh launch per chapter, w1 selected, then the Left key pressed K times: every
// step's status bar is tehillim/steps/psN-stepK-status.png (160 shots: Ps 3 steps 0-30, 44 0-45, 79 0-15, 90 0-50,
// 131 0-15), read off the shots by eye (black-on-grey text, one line each). Then the targets, colours on, a fresh session
// stepped to each: tehillim/3-LABEL-status.png (3:3 SHALSHELET KETANAH, 44:3, 44:4, 79:1, 79:2, 90:4 PAZER, 131:1
// SHALSHELET GEDOLAH).
//
// The stepping walks our tab's word order (tabWords: a two-word oleh ve-yored box is one stop). Three differences were
// found and are general rules now:
//   R-LEGARMEH-NAMED-ONLY (core/tropes/names.ts): 44:1 w1 LA/M:]-NAC."64XA05 "ILLUY": an accent with no pesik variant
//     in the tradition keeps its plain name before a paseq (was the generic "ILLUY LEGARMEH").
//   R-BOX-OLEH-ALONE (ui/layout.ts boxHead) and R-OLEH-YORED-NAME (names.ts): 44:4 w7 LO)-HOW$I93Y(F60H (galgal and
//     oleh on one word) and w8 L./F71MOW are two stops, "GALGAL" then "OLEH-VEYORED" (steps 27, 28), not one box
//     "GALGAL with OLEH".
//   R-NAME-BEFORE-BEFORE-ALONE (names.ts): a REVIA alone on its word, a MUNACH, the SILLUQ: "REVIA" (44:4 w12 step 32,
//     90:1 w8 step 7), the TAAMEI_EMET BEFORE_BEFORE_SILLUQ variant (Ps 119:61's two-accent word stays REVIA GADOL).
import { db, status, real } from '../helpers/status';
import { tabWords } from '../../src/ui/readerPlay';

const SHOTS = '$TT_HANDOFF/shots/b60/tehillim';

/** the reference's steps: [verse, trope name] from step 0 (w1) on */
const STEPS: Record<number, Array<[number, string]>> = {
  3: [[1, 'MERCHA'], [1, 'ATNACH'], [1, 'REVIA MUGRASH'], [1, "M'HUPACH LEGARMEH"], [1, 'ILLUY'], [1, 'SILLUQ'],
    [2, 'DECHI'], [2, 'MUNACH'], [2, 'ATNACH'], [2, 'REVIA MUGRASH'], [2, 'MERCHA'], [2, 'SILLUQ'],
    [3, 'TZINNOR'], [3, 'GALGAL'], [3, 'OLEH-VEYORED'], [3, "M'HUPACH"], [3, 'SHALSHELET KETANAH'], [3, 'ILLUY'], [3, 'ILLUY'], [3, 'SILLUQ'],
    [4, 'MUNACH'], [4, 'DECHI'], [4, 'MUNACH'], [4, 'ATNACH'], [4, 'REVIA MUGRASH'], [4, 'MERCHA'], [4, 'SILLUQ'],
    [5, 'DECHI'], [5, 'MUNACH'], [5, 'ATNACH'], [5, 'AZLA']],
  44: [[1, 'ILLUY'], [1, 'ILLUY'], [1, 'SILLUQ'],
    [2, "M'HUPACH LEGARMEH"], [2, 'ILLUY'], [2, 'REVIA GADOL'], [2, 'MERCHA'], [2, 'ATNACH'], [2, 'MERCHA'], [2, 'MERCHA'], [2, 'REVIA MUGRASH'], [2, 'MUNACH'], [2, 'SILLUQ'],
    [3, "M'HUPACH LEGARMEH"], [3, 'PAZER'], [3, 'MUNACH'], [3, 'DECHI'], [3, 'ATNACH'], [3, 'MERCHA'], [3, 'REVIA MUGRASH'], [3, 'SILLUQ'],
    [4, "M'HUPACH"], [4, 'GALGAL'], [4, 'PAZER'], [4, 'MERCHA'], [4, 'REVIA GADOL'], [4, 'TZINNOR'], [4, 'GALGAL'], [4, 'OLEH-VEYORED'], [4, 'MUNACH'],
    [4, 'DECHI'], [4, 'MERCHA'], [4, 'REVIA'], [4, 'MUNACH'], [4, 'SILLUQ'],
    [5, 'MUNACH'], [5, 'MUNACH'], [5, 'ATNACH'], [5, 'REVIA MUGRASH'], [5, 'MERCHA'], [5, 'SILLUQ'],
    [6, 'DECHI'], [6, 'MUNACH'], [6, 'ATNACH'], [6, 'REVIA MUGRASH'], [6, 'MERCHA']],
  79: [[1, 'REVIA KATAN'], [1, 'OLEH-VEYORED'], [1, 'PAZER'], [1, "M'HUPACH"], [1, 'AZLA LEGARMEH'], [1, 'REVIA GADOL'], [1, 'DECHI'], [1, 'MUNACH'],
    [1, 'ATNACH'], [1, 'TARCHA'], [1, 'MUNACH'], [1, 'SILLUQ'],
    [2, 'PAZER'], [2, 'ILLUY'], [2, 'REVIA GADOL'], [2, 'DECHI']],
  90: [[1, 'TZINNOR'], [1, 'GALGAL'], [1, 'OLEH-VEYORED'], [1, 'REVIA GADOL'], [1, 'MUNACH'], [1, 'DECHI'], [1, 'MERCHA'], [1, 'REVIA'], [1, 'MUNACH'], [1, 'SILLUQ'],
    [2, "M'HUPACH LEGARMEH"], [2, "TZINNORIT with M'HUPACH"], [2, 'REVIA GADOL'], [2, 'MUNACH'], [2, 'MUNACH'], [2, 'ATNACH'], [2, 'MERCHA'], [2, 'REVIA MUGRASH'],
    [2, 'MERCHA'], [2, 'SILLUQ'],
    [3, 'MUNACH'], [3, 'DECHI'], [3, 'ATNACH'], [3, 'REVIA MUGRASH'], [3, 'MUNACH'], [3, 'SILLUQ'],
    [4, "M'HUPACH"], [4, 'GALGAL'], [4, 'PAZER'], [4, 'REVIA GADOL'], [4, 'MUNACH'], [4, 'DECHI'], [4, 'MUNACH'], [4, 'ATNACH'], [4, 'MERCHA'], [4, 'SILLUQ'],
    [5, 'DECHI'], [5, 'MUNACH'], [5, 'ATNACH'], [5, 'REVIA MUGRASH'], [5, 'MERCHA'], [5, 'SILLUQ'],
    [6, 'DECHI'], [6, 'MUNACH'], [6, 'ATNACH'], [6, 'REVIA MUGRASH'], [6, 'MERCHA'], [6, 'SILLUQ'],
    [7, 'MERCHA'], [7, 'ATNACH'], [7, 'MERCHA']],
  131: [[1, 'MERCHA'], [1, 'REVIA KATAN'], [1, 'OLEH-VEYORED'], [1, "M'HUPACH LEGARMEH"], [1, 'MUNACH'], [1, 'DECHI'], [1, 'MUNACH'], [1, 'ATNACH'],
    [1, 'SHALSHELET GEDOLAH'], [1, 'TARCHA'], [1, 'MUNACH'], [1, 'SILLUQ'],
    [2, "M'HUPACH"], [2, 'AZLA LEGARMEH'], [2, 'REVIA KATAN'], [2, 'OLEH-VEYORED']],
};
/** the target words (3-LABEL-status.png): [label, chapter, step] */
const TARGETS: Array<[string, number, number, string]> = [
  ['ps3_3-shalshelet', 3, 16, '(PSA 3:3)  Trope: SHALSHELET KETANAH'],
  ['ps44_3-pazer', 44, 14, '(PSA 44:3)  Trope: PAZER'],
  ['ps44_4-pazer', 44, 23, '(PSA 44:4)  Trope: PAZER'],
  ['ps79_1-pazer', 79, 2, '(PSA 79:1)  Trope: PAZER'],
  ['ps79_2-pazer', 79, 12, '(PSA 79:2)  Trope: PAZER'],
  ['ps90_4-pazer', 90, 28, '(PSA 90:4)  Trope: PAZER'],
  ['ps131_1-shalshelet', 131, 8, '(PSA 131:1)  Trope: SHALSHELET GEDOLAH'],
];

/** our status bar for the first `n` stops of a chapter, stepping word by word from w1 (the tab's word order) */
function ourSteps(ch: number, n: number): string[] {
  const rows = [];
  for (let v = 1; db.verse('psa', ch, v); v++) rows.push(db.verse('psa', ch, v)!);
  const { order } = tabWords(rows, rows.length, 'psa');
  return order.slice(0, n).map((key) => {
    const [vi, wi] = key.split('.').map(Number);
    return status('psa', ch, vi + 1, real('psa', ch, vi + 1).indexOf(wi) + 1);
  });
}

describe('b60 3: the status bar stepping Left from w1 through each chapter\'s opening (Sephardic - Syrian)', () => {
  it.each(Object.keys(STEPS).map(Number))('Ps %i: every step as tehillim/steps/psN-stepK-status.png', (ch) => {
    const want = STEPS[ch].map(([v, name]) => `(PSA ${ch}:${v})  Trope: ${name}`);
    expect(ourSteps(ch, want.length)).toEqual(want);
  });
  it.each(TARGETS)('target %s: 3-%s-status.png', (label, ch, step, want) => {
    expect(require('fs').existsSync(`${SHOTS}/3-${label}-status.png`)).toBe(true);
    expect(ourSteps(ch, step + 1)[step]).toBe(want);
  });
  it('positive control: 160 step shots on disk, as many as the table; a wrong word is a different name', () => {
    const fs = require('fs');
    expect(fs.readdirSync(`${SHOTS}/steps`).filter((f: string) => /^ps\d+-step\d+-status\.png$/.test(f)).length).toBe(160);
    expect(Object.values(STEPS).reduce((a, s) => a + s.length, 0)).toBe(160);
    expect(ourSteps(44, 2)[1]).not.toBe(`(PSA 44:1)  Trope: ${STEPS[44][0][1]} LEGARMEH`);
    expect(ourSteps(3, 17)[16]).not.toBe(ourSteps(3, 18)[17]);
  });
});
