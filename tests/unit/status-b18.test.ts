// Reference batches 18 and 26 (tt-handoff/shots/b18/README.txt, b26/README.txt; the *-status.png crops and screen halves):
// the status bar of a selected word, and which words are underlined (Esther, item 3 and b26: status-esther-b18.test.ts).
//  1. two-accent words under Common Melody (ASHKENAZ-COMMON NAMES); 2. Psalms (the default Tehillim style);
//  4. Weisberg Num 10:15; 5. Lev 21:5 w1 (a read prefix: "Trope:" with nothing after it; its play: speak-b18.test.ts).
import { status, db, rendered, real, named, underlined, nWords, upTo } from '../helpers/status';
import { renderVerse } from '../../src/core/notation/render';
import { boxHead, verseTropes } from '../../src/ui/layout';
import { wordInfo } from '../../src/ui/wordInfo';
import { tabWords } from '../../src/ui/readerPlay';

describe('b18 1: two accents under Common Melody', () => {
  it('MUNACH with ZAKEF KATON: Gen 1:14 w14, Gen 2:7 w6', () => {
    expect(status('gen', 1, 14, 14)).toBe('(GEN 1:14)  Trope: MUNACH with ZAKEF KATON');
    expect(status('gen', 2, 7, 6)).toBe('(GEN 2:7)  Trope: MUNACH with ZAKEF KATON');
  });
  it('KADMA with ZAKEF KATON: Gen 7:8 w3 and w7 (maqaf), Gen 12:7 w5 (one word)', () => {
    expect([status('gen', 7, 8, 3), status('gen', 7, 8, 7)]).toEqual(['(GEN 7:8)  Trope: KADMA with ZAKEF KATON', '(GEN 7:8)  Trope: KADMA with ZAKEF KATON']);
    expect(status('gen', 12, 7, 5)).toBe('(GEN 12:7)  Trope: KADMA with ZAKEF KATON');
  });
  it('KADMA with AZLA: Gen 43:23 w5', () => {
    expect(status('gen', 43, 23, 5)).toBe('(GEN 43:23)  Trope: KADMA with AZLA');
  });
  it('a double pashta is one accent: Gen 1:2 w3 תֹהוּ PASHTA', () => {
    expect(status('gen', 1, 2, 3)).toBe('(GEN 1:2)  Trope: PASHTA');
  });
});

describe('b18 2: Psalms', () => {
  it('Ps 1:1 w13 לֵצִים: REVIA MUGRASH', () => {
    expect(status('psa', 1, 1, 13)).toBe('(PSA 1:1)  Trope: REVIA MUGRASH');
  });
  it('Ps 18:51 w8 וּלְזַרְעוֹ (a lone revia before the silluq word): REVIA', () => {
    expect(status('psa', 18, 51, 8)).toBe('(PSA 18:51)  Trope: REVIA');
  });
});

describe('b18 2c: Ps 31:19 שִׂפְתֵי שָׁקֶר, a two-word oleh ve-yored, is ONE box', () => {
  const row = db.verse('psa', 31, 19)!;
  const ws = rendered('psa', 31, 19), tr = verseTropes(ws, true), ix = real('psa', 31, 19);
  const info = (n: number) => wordInfo('psa', [{ chapter: 31, verse: 19, words: ws, tropes: tr }], 0, ix[n - 1])!;
  it('the words (positive control): w2 carries the oleh (60), w3 the yored (71)', () => {
    expect([ws[ix[1]].accents, ws[ix[2]].accents]).toEqual([['60'], ['71']]);
  });
  it('w3 selects the box: the key of w2, status OLEH-VEYORED', () => {
    expect(info(3).key).toBe(info(2).key);
    expect(info(3).key).toBe(`0.${ix[1]}`);
    expect(status('psa', 31, 19, 3)).toBe('(PSA 31:19)  Trope: OLEH-VEYORED');
    expect(status('psa', 31, 19, 2)).toBe('(PSA 31:19)  Trope: OLEH-VEYORED');
  });
  it('w3 is no stop of its own: stepping on from the box selects הַדֹּבְרוֹת, TARCHA', () => {
    const { order } = tabWords([row], 1, 'psa');
    expect(order).toContain(`0.${ix[1]}`);
    expect(order).not.toContain(`0.${ix[2]}`);
    expect(order[order.indexOf(`0.${ix[1]}`) + 1]).toBe(`0.${ix[3]}`);
    expect(status('psa', 31, 19, 4)).toBe('(PSA 31:19)  Trope: TARCHA');
  });
  // 33 pairs until b60; R-BOX-OLEH-ALONE (reference b60: Ps 44:4's galgal-and-oleh word and its yored are two stops) leaves 21
  it('the rule: 21 such pairs in Psalms, every one on adjacent words; none outside Psalms (boxHead needs tehillim)', () => {
    let n = 0;
    for (const r of db.rows) {
      if (r.book !== 'psa' || !r.text.trim()) continue;
      let w; try { w = renderVerse(r.text, { book: 'psa' }); } catch { continue; }
      const t = verseTropes(w, true);
      t.forEach((_, i) => { if (boxHead(t, i, true) !== i) n++; });
    }
    expect(n).toBe(21);
    expect(boxHead(tr, ix[2], false)).toBe(ix[2]);
  }, 60_000);
});

describe('b18 4: Weisberg Num 10:15', () => {
  const W = named('Torah', 'Ashkenazic - Weisberg');
  it('w1 the Journeys note and KADMA with KATON; the verse underlined', () => {
    expect(status('num', 10, 15, 1, W)).toBe("(NUM 10:15)  Trope: [Chanted with 'Journeys' melody.]  KADMA with KATON");
    expect(underlined('num', 10, 15, W)).toEqual(upTo(1, nWords('num', 10, 15)));
  });
});

describe('b18 5: Lev 21:5 w1 לֹא־ (a read prefix)', () => {
  it('"Trope:" with nothing after it', () => {
    expect(status('lev', 21, 5, 1)).toBe('(LEV 21:5)  Trope: ');
  });
});
