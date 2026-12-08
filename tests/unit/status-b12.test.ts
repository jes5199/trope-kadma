// Reference batch 12 (tt-handoff/shots/b12/README.txt 3–5, the status-bar crops 3-*.png, 5-*.png, 2a/2b-status.png,
// underlines 4a/4b), baseline prefs: each reading's DEFAULT melody style.
//  - Bracketed notes / underlines: the reading's chosen style's own MELODY entries, and no other style's. Esther's
//    default ("Ashkenazic - Binder: No detours ") has no EICHAH / INVITATIONAL / TIP entry, so Est 1:7 w4–6, 2:4 w11–14
//    and 8:11 w11–12 (TIP in "Ashkenazic - Chabad" only) show none; Torah's ("Ashkenazic - Common Melody") has GEN1 TIPs
//    but no NUM10 entry (the Journeys/Festive TIPs are Weisberg's, Binder's …), so Num 10:15–16 shows none, Gen 1:5 does.
//    Eichah's (Spiro) Theme A/B/C ATTRIBs cover every verse of Ch. 3: all noted and underlined.
//  - "X with Y": a word with two accents names both (StatusBar statusTrope).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { loadTropeNames, traditionOf } from '../../src/core/tropes/names';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, stylesOfType } from '../../src/core/melody/styles';
import { melodyTips } from '../../src/core/melody/passages';
import { verseTropes } from '../../src/ui/layout';
import { statusTrope } from '../../src/ui/StatusBar';
import { wordInfo, type TipFn } from '../../src/ui/wordInfo';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const def = (type: string) => chosenStyle(styles, type, undefined)!;
const TYPE: Record<string, string> = { est: 'Esther', num: 'Torah', gen: 'Torah', lam: 'Eichah', psa: 'Tehillim' };

/** The status line of word `wi` (0-based, the verse's rendered words) under `style` (default: the book's default) */
function status(book: string, ch: number, vs: number, wi: number, style: Style = def(TYPE[book]), tips: TipFn | null = melodyTips(style)) {
  const words = renderVerse(db.verse(book, ch, vs)!.text, { book });
  const v = { chapter: ch, verse: vs, words, tropes: verseTropes(words, book === 'psa') };
  const w = wordInfo(book, [v], 0, wi, tips)!;
  return `(${w.ref})  Trope: ${statusTrope(w, traditionOf(names, style.encoding), names)}`;
}
const words = (book: string, ch: number, vs: number) => renderVerse(db.verse(book, ch, vs)!.text, { book }).filter((w) => !w.para);
const letters = (s: string) => s.replace(/[^א-ת]/g, '');
const at = (book: string, ch: number, vs: number, heb: string) => renderVerse(db.verse(book, ch, vs)!.text, { book }).findIndex((w) => letters(w.hebrew) === letters(heb));

describe('the default styles (positive control on the data)', () => {
  it('Esther, Torah, Eichah, Tehillim defaults and their entries', () => {
    expect([def('Esther').name, def('Torah').name, def('Eichah').name, def('Tehillim').name])
      .toEqual(['Ashkenazic - Binder: No detours ', 'Ashkenazic - Common Melody', 'Ashkenazic - Spiro', 'Sephardic - Syrian']);
    expect(def('Esther').melodies.map((m) => `${m.type} ${m.loc}`)).toEqual(['MELODY EST11:1', 'MELODY EST11:2']);
    expect(def('Torah').melodies.some((m) => /^NUM/.test(m.loc))).toBe(false);
    // the entries the reference's words are in exist, in other styles
    expect(stylesOfType(styles, 'Esther').filter((s) => s.melodies.some((m) => m.loc === 'EST8:11')).map((s) => s.name)).toEqual(['Ashkenazic - Chabad']);
    expect(stylesOfType(styles, 'Esther').filter((s) => s.melodies.some((m) => m.loc === 'EST1:7')).map((s) => s.name)).toEqual(['Ashkenazic - Jacobson', 'Ashkenazic - Spiro']);
    expect(stylesOfType(styles, 'Torah').filter((s) => s.melodies.some((m) => m.loc === 'NUM10:15')).length).toBe(12);
  });
});

describe('no bracketed note (README b12 3): the words, the default style', () => {
  it('Est 1:7 words 4–6 (the Eichah-melody words): TIPCHA / MUNACH / ETNACHTA', () => {
    const i = at('est', 1, 7, 'וְכֵלִים');
    expect([i, i + 1, i + 2].map((w) => status('est', 1, 7, w))).toEqual(['TIPCHA', 'MUNACH', 'ETNACHTA'].map((n) => `(EST 1:7)  Trope: ${n}`));
  });
  it('Est 2:4 words 11–14 (invitational): MERCHA / TIPCHA / MERCHA / SOF PASUK', () => {
    const n = words('est', 2, 4).length;
    expect(n).toBe(14);
    expect([10, 11, 12, 13].map((w) => status('est', 2, 4, w))).toEqual(['MERCHA', 'TIPCHA', 'MERCHA', 'SOF PASUK'].map((x) => `(EST 2:4)  Trope: ${x}`));
  });
  it('Est 8:11 words 11–12 (Chabad\'s TIP): KADMA / AZLA', () => {
    const i = at('est', 8, 11, 'וְלַהֲרֹג');
    expect(i).toBe(10);
    expect([i, i + 1].map((w) => status('est', 8, 11, w))).toEqual(['(EST 8:11)  Trope: KADMA', '(EST 8:11)  Trope: AZLA']);
  });
  it('Num 10:15 every word, 10:16 word 1', () => {
    expect(words('num', 10, 15).map((_, w) => status('num', 10, 15, w)))
      .toEqual(['KADMA with ZAKEF KATON', 'TIPCHA', 'MUNACH', 'ETNACHTA', 'TIPCHA', 'SILLUQ'].map((x) => `(NUM 10:15)  Trope: ${x}`));
    expect(status('num', 10, 16, 0)).toBe('(NUM 10:16)  Trope: KADMA with ZAKEF KATON');
  });
  it('red: with every style of the TYPE pooled, Est 8:11 and Num 10:15 would carry notes (the gate tells the rule apart)', () => {
    const pooled = (type: string): TipFn => {
      const fs = stylesOfType(styles, type).map(melodyTips).filter((f): f is TipFn => !!f);
      return (v, w) => fs.map((f) => f(v, w)).find((x) => x) ?? null;
    };
    expect(status('est', 8, 11, 10, def('Esther'), pooled('Esther'))).toMatch(/\[First say/);
    expect(status('num', 10, 15, 1, def('Torah'), pooled('Torah'))).toMatch(/\[Chanted with/);
  });
});

describe('bracketed notes that do show', () => {
  it('Gen 1:5 vay\'hi-erev (Common Melody\'s GEN1:5 TIP, b8)', () => {
    expect(status('gen', 1, 5, at('gen', 1, 5, 'ויהי־ערב'))).toBe("(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  MERCHA");
  });
  it('Lam 3:66 word 1 (b12 1-tabs-and-status-lam3-66.png): the Theme C note and MAPACH', () => {
    expect(status('lam', 3, 66, 0)).toBe('(LAM 3:66)  Trope: [Use Theme C melody for this word.]  MAPACH');
  });
  it('Lam 3:1 word 1 (4a): Theme A, MAPACH', () => {
    expect(status('lam', 3, 1, 0)).toBe('(LAM 3:1)  Trope: [Use Theme A melody for this word.]  MAPACH');
  });
  it('every word of every verse of Eichah Ch. 3 is in a theme passage (4a: all underlined), and no word of Ch. 2 or 4', () => {
    const tips = melodyTips(def('Eichah'))!;
    for (let v = 1; v <= 66; v++) words('lam', 3, v).forEach((_, w) => expect(tips({ book: 'lam', chapter: 3, verse: v }, w), `3:${v} w${w}`).toMatch(/^Use Theme [ABC] melody/));
    for (const [c, n] of [[2, 22], [4, 22]]) for (let v = 1; v <= n; v++) words('lam', c, v).forEach((_, w) => expect(tips({ book: 'lam', chapter: c, verse: v }, w)).toBeNull());
  });
  it('Lam 2:1 and 4:1 first words (2a/2b-status.png): KETANA, PASHTA', () => {
    expect([status('lam', 2, 1, 0), status('lam', 4, 1, 0)]).toEqual(['(LAM 2:1)  Trope: KETANA', '(LAM 4:1)  Trope: PASHTA']);
  });
});

describe('"X with Y" (README b12 5; b11; b9)', () => {
  it('Ps 22:26 and 31:19 word 1 (71 + 81, no 11; the next unit an oleh): MERCHA with REVIA KATAN', () => {
    expect([status('psa', 22, 26, 0), status('psa', 31, 19, 0)]).toEqual(['(PSA 22:26)  Trope: MERCHA with REVIA KATAN', '(PSA 31:19)  Trope: MERCHA with REVIA KATAN']);
  });
  it('Ps 40:9 word 4 and 36:6 word 4 (11 + 71 + 81): MERCHA with REVIA MUGRASH', () => {
    const i = at('psa', 40, 9, 'וְתוֹרָתְךָ'), j = at('psa', 36, 6, 'אֱמוּנָתְךָ');
    expect([status('psa', 40, 9, i), status('psa', 36, 6, j)]).toEqual(['(PSA 40:9)  Trope: MERCHA with REVIA MUGRASH', '(PSA 36:6)  Trope: MERCHA with REVIA MUGRASH']);
  });
  it('b9: Ps 22:26 word 2 (60 + 71, an oleh ve-yored on one word): OLEH-VEYORED', () => {
    expect(status('psa', 22, 26, 1)).toBe('(PSA 22:26)  Trope: OLEH-VEYORED');
  });
  it('every word of the data with both 71 and 81 is in Psalms (22) and reads "X with Y"', () => {
    const hits: string[] = [];
    for (const r of db.rows) {
      if (!r.text.trim()) continue;
      let ws; try { ws = renderVerse(r.text, { book: r.book }); } catch { continue; }
      ws.forEach((w, i) => { if (!w.para && w.accents.includes('71') && w.accents.includes('81')) hits.push(`${r.book} ${r.chapter}:${r.verse} ${i}`); });
    }
    expect(hits.length).toBe(22);
    for (const h of hits) {
      const [b, cv, i] = h.split(' ');
      const [c, v] = cv.split(':').map(Number);
      expect(b).toBe('psa');
      // b53 5d: 119:61 w4 11T.O71WRF]-T/:KF81 (11 and 71 on one letter, R-MUGRASH-LETTER) is "MUNACH with REVIA GADOL"
      expect(status(b, c, v, Number(i)), h).toMatch(h === 'psa 119:61 4' ? /Trope: MUNACH with REVIA GADOL$/ : /Trope: MERCHA with REVIA (KATAN|MUGRASH)$/);
    }
  }, 60_000);
  it('a word with one accent is named as before (Gen 1:5 לילה ETNACHTA); Ps 32:8 )A&:K.I75YL/:KF6305 (b9: "MUNACH")', () => {
    expect(status('gen', 1, 5, at('gen', 1, 5, 'לילה'))).toBe('(GEN 1:5)  Trope: ETNACHTA');
    expect(status('psa', 32, 8, at('psa', 32, 8, 'אשכילך'))).toBe('(PSA 32:8)  Trope: MUNACH');
  });
  it('red: without the parts (the old naming) Num 10:15 w1 is ZAKEF KATON and Ps 40:9 w4 REVIA GADOL', () => {
    const plain = (book: string, ch: number, vs: number, wi: number) => {
      const ws = renderVerse(db.verse(book, ch, vs)!.text, { book });
      const v = { chapter: ch, verse: vs, words: ws, tropes: verseTropes(ws, book === 'psa').map((t) => t && { name: t.name, beforePesik: t.beforePesik }) };
      return statusTrope(wordInfo(book, [v], 0, wi)!, traditionOf(names, def(TYPE[book]).encoding), names);
    };
    expect([plain('num', 10, 15, 0), plain('psa', 40, 9, at('psa', 40, 9, 'וְתוֹרָתְךָ'))]).toEqual(['ZAKEF KATON', 'REVIA GADOL']);
  });
});
