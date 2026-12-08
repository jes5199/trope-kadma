// Task 7: trope units, groups and flags (corpus-backed: Genesis text + Common Melody trope names).
import { prepareVerses, tropeUnits, type TropeUnit } from '../../src/core/melody/units';
import { commonMelody, gen } from '../helpers/melody';

const units = (rows: Array<[number, number]>, endOfAliyah = false): TropeUnit[] => {
  const vs = prepareVerses(rows.map(([c, v]) => gen(c, v)));
  return tropeUnits(vs, { styleTropes: new Set(commonMelody().tropes.keys()), endOfAliyahVerse: endOfAliyah ? vs.length - 1 : undefined });
};
const raw = (u: TropeUnit) => gen(u.verse.chapter, u.verse.verse).text.split(' ').filter(Boolean)[u.word];

it('Gen 1:1: seven units, one per word, tropedef names', () => {
  const us = units([[1, 1]]);
  expect(us.map((u) => u.name)).toEqual(['TIPCHA', 'MUNACH', 'ETNACHTA', 'MERCHA', 'TIPCHA', 'MERCHA', 'SILLUQ']);
  expect(us.map((u) => u.word)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(us.map((u) => u.groupHead)).toEqual(['TIPCHA', 'ETNACHTA', 'ETNACHTA', 'TIPCHA', 'TIPCHA', 'SILLUQ', 'SILLUQ']);
  expect(us.map((u) => u.disjunctive)).toEqual([true, false, true, false, true, false, true]);
  // the last two words are the silluq group
  expect(us[5].group).toBe(us[6].group);
  expect(us[4].group).not.toBe(us[5].group);
});
it('Gen 1:1 stress syllables and owned ranges', () => {
  const us = units([[1, 1]]);
  expect(us[0]).toMatchObject({ stressSyl: 2, syllables: [0, 2] }); // B.:]5/R")$I73YT = AX EY IY'
  expect(us[4]).toMatchObject({ stressSyl: 2, syllables: [0, 3] }); // HA/$.FMA73YIM: mileil, owns the post-tonic
});
it('1:2 TO33HW.03: DOUBLE_PASHTA on TO, then PASHTA on HU (same word)', () => {
  const us = units([[1, 2]]).filter((u) => raw(u) === 'TO33HW.03');
  expect(us.map((u) => [u.name, u.stressSyl, u.syllables, u.onOneWord])).toEqual([
    ['DOUBLE_PASHTA', 0, [0, 0], true], ['PASHTA', 1, [1, 1], true]]);
  expect(us[0].disjunctive).toBe(false);
});
it('1:3 WA75/Y:HIY-)O75WR00: one SILLUQ unit (the meteg 75 is not a unit, S3)', () => {
  const us = units([[1, 3]]).filter((u) => raw(u) === 'WA75/Y:HIY-)O75WR00');
  expect(us.map((u) => [u.name, u.stressSyl, u.syllables])).toEqual([['SILLUQ', 2, [0, 2]]]);
});
it('1:5 ):ELOHI70YM05: MAPACH, beforePesik, disjunctive (rest), not a group head', () => {
  const us = units([[1, 5]]);
  const i = us.findIndex((u) => raw(u) === '):ELOHI70YM05');
  expect(us[i]).toMatchObject({ name: 'MAPACH', beforePesik: true, disjunctive: true, groupHead: 'PASHTA' });
});
it('legarmeh: 74+05 in a REVIA group is MUNACH_LEGARMEH (1:29), in a PAZER group MUNACH (1:21)', () => {
  const a = units([[1, 29]]).find((u) => raw(u) === ')ET-K.FL-("74&EB05')!;
  expect([a.name, a.groupHead, a.beforePesik]).toEqual(['MUNACH_LEGARMEH', 'REVIA', true]);
  const b = units([[1, 21]]).find((u) => raw(u) === 'HA95/XAY.F74H05')!;
  expect([b.name, b.groupHead]).toEqual(['MUNACH', 'PAZER']);
});
it('61: AZLA on the last syllable, GERESH otherwise (lesson note AZLA_AND_GERESH)', () => {
  expect(units([[1, 26]]).find((u) => raw(u) === 'HA/Y.F61M')!.name).toBe('AZLA');
  expect(units([[1, 9]]).find((u) => raw(u) === 'HA/M.A61YIM')!.name).toBe('GERESH');
});
it('munach before zakef on one word: two units, munach on its own syllable (S4)', () => {
  const us = units([[1, 14]]).filter((u) => raw(u) === 'W./L:/MO74W(:ADI80YM');
  expect(us.map((u) => [u.name, u.stressSyl, u.syllables])).toEqual([['MUNACH', 1, [0, 1]], ['ZAKEF_KATON', 3, [2, 3]]]);
});
it('5:29 14ZE62H: gershayim is sung before the prepositive telisha gedola on the same syllable', () => {
  const us = units([[5, 29]]).filter((u) => raw(u) === '14ZE62H]3');
  expect(us.map((u) => u.name)).toEqual(['GERSHAYIM', 'TELISHA_GEDOLA']);
});
it('(UNVERIFIED R-CTX EOA) Gen 2:3 as the part end: END_OF_ALIYAH exactly on the closing tipcha + silluq clauses', () => {
  const us = units([[2, 3]], true);
  expect(us.filter((u) => u.flags.endOfAliyah).map(raw)).toEqual(['):A$ER-B.FRF71)', '):ELOHI73YM', 'LA75/(:A&O75WT00']);
  expect(units([[2, 3]]).some((u) => u.flags.endOfAliyah)).toBe(false);
});
it('41:9 HA/Y.O95WM00: a verse-final word with no 75 takes its 95 as the SILLUQ unit (S3; golden m506 Ps 95:9, 148:12)', () => {
  const us = units([[41, 9]]);
  expect(raw(us[us.length - 1])).toBe('HA/Y.O95WM00');
  expect(us[us.length - 1]).toMatchObject({ name: 'SILLUQ', word: 8, stressSyl: 1, disjunctive: true });
});
