import { parseRange, expandRange, clampRange, BOOK_CODES } from '../../src/core/catalog/range';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { categoryFor } from '../../src/core/catalog/categories';
import { parseReadings } from '../../src/core/readings';
import { parseXml } from '../../src/core/xml';

describe('parseRange', () => {
  it('simple', () => expect(parseRange('GEN1:1-2:3')).toEqual({ book: 'gen', from: { ch: 1, v: 1 }, to: { ch: 2, v: 3 } }));
  it('repeated book', () => expect(parseRange('GEN50:18-GEN50:21')).toEqual({ book: 'gen', from: { ch: 50, v: 18 }, to: { ch: 50, v: 21 } }));
  it('inherited book', () => expect(parseRange('16:19-16:34', 'exo')).toMatchObject({ book: 'exo', from: { ch: 16, v: 19 } }));
  it('missing book with no inheritance throws', () => expect(() => parseRange('16:19-16:34')).toThrow());
  it('book codes map to readings.jsonl book ids', () => expect(parseRange('2KI4:1-4:37').book).toBe('2ki'));
  it('unmapped code throws', () => expect(() => parseRange('XYZ1:1-1:2')).toThrow(/XYZ/));
  it('garbage throws', () => expect(() => parseRange('hello', 'gen')).toThrow());
  it('every mapped code is lowercase of itself or numeric-prefixed', () => {
    for (const [k, v] of Object.entries(BOOK_CODES)) expect(v).toBe(k.toLowerCase());
  });
});

describe('expandRange', () => {
  const rows = [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2]].map(([c, v], i) => JSON.stringify({ idx: i, book: 'gen', chapter: c, verse: v, alt_idx: -1, alt_tag: '', length: 1, text: 'X', xlat: '' }));
  const db = parseReadings(rows.join('\n'));
  it('walks chapters', () => expect(expandRange(parseRange('GEN1:2-2:1'), db).map((r) => `${r.chapter}:${r.verse}`)).toEqual(['1:2', '1:3', '2:1']));
  it('a start past its chapter\'s last verse reads from the next chapter\'s first (tt-0h6, Vayishlach Chamishi GEN33:21)', () => {
    expect(expandRange(parseRange('GEN1:4-2:2'), db).map((r) => `${r.chapter}:${r.verse}`)).toEqual(['2:1', '2:2']);
    expect(clampRange(parseRange('GEN1:9-2:2'), db)).toEqual(parseRange('GEN2:1-2:2'));
    expect(clampRange(parseRange('GEN1:2-2:2'), db)).toEqual(parseRange('GEN1:2-2:2'));
  });
  it('missing start throws RangeError: inside its chapter, in a missing chapter, or with no next chapter', () => {
    const gap = parseReadings([[1, 1], [1, 3]].map(([c, v], i) => JSON.stringify({ idx: i, book: 'gen', chapter: c, verse: v, alt_idx: -1, alt_tag: '', length: 1, text: 'X', xlat: '' })).join('\n'));
    expect(() => expandRange(parseRange('GEN1:2-1:3'), gap)).toThrow(RangeError);
    expect(() => expandRange(parseRange('GEN3:1-3:2'), db)).toThrow(RangeError);
    expect(() => expandRange(parseRange('GEN2:3-2:3'), db)).toThrow(RangeError);
  });
  it('missing middle chapter throws RangeError', () => {
    const gap = parseReadings([[1, 1], [3, 1]].map(([c, v], i) => JSON.stringify({ idx: i, book: 'gen', chapter: c, verse: v, alt_idx: -1, alt_tag: '', length: 1, text: 'X', xlat: '' })).join('\n'));
    expect(() => expandRange(parseRange('GEN1:1-3:1'), gap)).toThrow(RangeError);
  });
  it('reversed range throws RangeError', () => {
    expect(() => expandRange(parseRange('GEN2:1-1:2'), db)).toThrow(RangeError);
    expect(() => expandRange(parseRange('GEN1:3-1:2'), db)).toThrow(RangeError);
  });
  it('missing end throws RangeError', () => expect(() => expandRange(parseRange('GEN1:1-2:9'), db)).toThrow(RangeError));
});

const xml = `<READINGS><READING NAME="B'reisheet">
 <OPTION TYPE="Torah" CYCLE="2TST" WRAPPED="False" NAME="Shabbat" KOHEN="GEN1:1-2:3" LEVI="2:4-2:19" xSPECIAL="1"/>
 <HAFTARAH TYPE="Haftarah" WRAPPED="FALSE" NAME="Most Ashkenazim" R1="2KI4:1-4:37" R2Note="x"/></READING></READINGS>`;

describe('parseSedrot', () => {
  it('keeps OPTION and HAFTARAH in order with verbatim attrs', () => {
    const [r] = parseSedrot(xml);
    expect(r.options.map((o) => o.element)).toEqual(['OPTION', 'HAFTARAH']);
    expect(r.options[0].cycle).toBe('2TST'); expect(r.options[0].wrapped).toBe(false);
    expect(r.options[0].attrs.xSPECIAL).toBe('1');
    expect(r.options[0].parts.map((p) => p.key)).toEqual(['KOHEN', 'LEVI']);
    expect(r.options[0].parts[1].range.book).toBe('gen');
    expect(r.options[1].attr('r2note')).toBe('x');
  });
  it('WRAPPED is case-insensitive', () => {
    const [r] = parseSedrot(`<READINGS><READING NAME="a"><OPTION TYPE="Torah" WRAPPED="TRUE" NAME="n" KOHEN="GEN1:1-1:2"/></READING></READINGS>`);
    expect(r.options[0].wrapped).toBe(true);
  });
  it('fixed part order, labels, and extra range attributes appended in document order', () => {
    const [r] = parseSedrot(`<READINGS><READING NAME="a"><OPTION TYPE="Maftir" NAME="n" STDMAFTIR="GEN11:29-11:32" MAFTIR="GEN8:12-8:14" LEVI="GEN1:3-1:4" KOHEN="GEN1:1-1:2"/></READING></READINGS>`);
    const p = r.options[0].parts;
    expect(p.map((x) => x.key)).toEqual(['KOHEN', 'LEVI', 'MAFTIR', 'STDMAFTIR']);
    expect(p.map((x) => x.label)).toEqual(['Rishon', 'Sheini', 'Maftir', 'STDMAFTIR']);
  });
  it('book-less: inherits from previous range attribute of the same element', () => {
    const [r] = parseSedrot(`<READINGS><READING NAME="a"><OPTION TYPE="Torah" NAME="n" KOHEN="EXO15:1-15:5" SHISHI="16:19-16:34"/></READING></READINGS>`);
    expect(r.options[0].parts[1].range.book).toBe('exo');
  });
  it('book-less with nothing to inherit from throws', () => {
    expect(() => parseSedrot(`<READINGS><READING NAME="a"><OPTION TYPE="Torah" NAME="n" REVII="30:5-30:7"/></READING></READINGS>`)).toThrow();
  });
  it('NAME text that mentions verses is not a part', () => {
    const [r] = parseSedrot(`<READINGS><READING NAME="a"><HAFTARAH TYPE="Haftarah" NAME="Ashkenazim (EZE22:1-16)" R1="EZE22:1-22:16"/></READING></READINGS>`);
    expect(r.options[0].parts.map((p) => p.key)).toEqual(['R1']);
  });
  it('categories', () => {
    const cat = (type: string, name = 'x') => categoryFor({ type, name });
    expect(cat('Torah')).toBe('Torah'); expect(cat('Maftir')).toBe('Torah');
    expect(cat('Haftarah')).toBe('Haftarah'); expect(cat('HiHoliday')).toBe('Holidays');
    expect(cat('Esther')).toBe('Megillot'); expect(cat('Eichah')).toBe('Megillot');
    expect(cat('Ruth-Koheles-ShirHashirim')).toBe('Megillot'); expect(cat('Tehillim')).toBe('Tehillim');
    expect(cat('Torah', 'Demo - B\'reisheet')).toBe('Demo');
    expect(() => cat('Bogus')).toThrow();
  });
  it('options carry their category', () => {
    const [r] = parseSedrot(xml);
    expect(r.options.map((o) => o.category)).toEqual(['Torah', 'Haftarah']);
  });
  it('parseXml throws on malformed XML', () => expect(() => parseXml('<a><b></a>')).toThrow());
});

describe('parseSedrot book inheritance', () => {
  it('inherits within the same element', () => {
    const [r] = parseSedrot(`<READINGS><READING NAME="x"><OPTION TYPE="Torah" NAME="a" KOHEN="EXO16:1-16:3" LEVI="16:4-16:9"/></READING></READINGS>`);
    expect(r.options[0].parts.map((p) => p.range.book)).toEqual(['exo', 'exo']);
  });
  it('does not inherit across options of a reading', () => {
    expect(() => parseSedrot(`<READINGS><READING NAME="x"><OPTION TYPE="Torah" NAME="a" KOHEN="EXO16:1-16:3"/><OPTION TYPE="Torah" NAME="b" KOHEN="16:4-16:9"/></READING></READINGS>`)).toThrow(/no book/);
  });
});
