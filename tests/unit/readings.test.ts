import { parseReadings, classifyRow } from '../../src/core/readings';
const line = (o: object) => JSON.stringify({ idx: 1, book: 'gen', chapter: 1, verse: 1, alt_idx: -1, alt_tag: '', length: 3, text: 'abc', xlat: 'x', ...o });
it('classifies verse/empty/blank/repeat', () => {
  expect(classifyRow({ text: 'B.:R"' } as any)).toEqual({ kind: 'verse' });
  expect(classifyRow({ text: '' } as any)).toEqual({ kind: 'empty' });
  expect(classifyRow({ text: '  ' } as any)).toEqual({ kind: 'blank' });
  expect(classifyRow({ text: '~y4' } as any)).toEqual({ kind: 'repeat', verse: 4 });
  // R-PPP-ROW (tt-qmqe): the data's placeholder marker as a text (Isa 66:25 "PPP ") is no verse; a P inside a word is
  expect(classifyRow({ text: 'PPP ' } as any)).toEqual({ kind: 'marker' });
  expect(classifyRow({ text: 'P' } as any)).toEqual({ kind: 'marker' });
  expect(classifyRow({ text: 'PPP W:/' } as any)).toEqual({ kind: 'verse' });
  expect(classifyRow({ text: 'P.FR' } as any)).toEqual({ kind: 'verse' });
});
it('indexes verses by book/chapter/verse, keeping placeholders separate', () => {
  const db = parseReadings([line({}), line({ idx: 2, verse: 2, text: '~y1', length: 0 })].join('\n') + '\n');
  expect(db.verse('gen', 1, 1)?.text).toBe('abc');
  expect(db.verse('gen', 1, 2)).toBeUndefined();
  expect(db.placeholders).toHaveLength(1);
  expect(db.lastVerse('gen', 1)).toBe(1);
});
it('throws on malformed JSON lines with line number', () => {
  expect(() => parseReadings('{bad\n')).toThrow(/line 1/);
});
it('throws on duplicate real verses; placeholder never overwrites a real verse', () => {
  expect(() => parseReadings([line({}), line({ idx: 2 })].join('\n'))).toThrow(/duplicate/i);
  const db = parseReadings([line({}), line({ idx: 2, text: '', length: 0 })].join('\n'));
  expect(db.verse('gen', 1, 1)?.text).toBe('abc');
  expect(db.placeholders).toHaveLength(1);
});
