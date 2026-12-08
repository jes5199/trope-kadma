// Task 8: context predicates and precedence (Common Melody from the real file; synthetic styles for precedence).
import { selectContext, attrHolds, type UnitView } from '../../src/core/melody/context';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { commonMelody } from '../helpers/melody';

const ctxOf = (name: string, u: Omit<UnitView, 'name'> = {}) => {
  const s = selectContext(commonMelody(), { name, ...u });
  if (!s) throw new Error(`no trope ${name}`);
  return { attrs: s.context.attrs, notes: s.context.notes, matched: s.matched, diag: s.diag, trope: s.trope };
};

it('C1 DEFAULT is a fallback: MERCHA (DEFAULT listed first) before PASHTA plays BEFORE=PASHTA', () =>
  expect(ctxOf('MERCHA', { next: 'PASHTA' }).attrs).toEqual({ BEFORE: 'PASHTA' }));
it('C2 conjunction: END_OF_ALIYAH+BEFORE=SILLUQ needs both', () => {
  expect(ctxOf('MERCHA', { next: 'SILLUQ' }).attrs).toEqual({ DEFAULT: 'TRUE' });
  expect(ctxOf('MERCHA', { next: 'TIPCHA', endOfAliyah: true }).attrs).toEqual({ END_OF_ALIYAH: 'TRUE', BEFORE: 'TIPCHA' });
});
it('C4 AFTER on the same word: PASHTA after DOUBLE_PASHTA', () =>
  expect(ctxOf('PASHTA', { prev: 'DOUBLE_PASHTA' }).notes.map((n) => n.pitch)).toEqual(['a']));
it('TEVIR after DARGA', () => expect(ctxOf('TEVIR', { prev: 'DARGA' }).attrs).toEqual({ AFTER: 'DARGA' }));
it('GERESH after KADMA; AZLA has only a DEFAULT', () => {
  expect(ctxOf('GERESH', { prev: 'KADMA' }).notes.map((n) => n.pitch)).toEqual(['a', 'a', 'D', 'C']);
  expect(ctxOf('GERESH', { prev: 'ETNACHTA' }).notes.map((n) => n.pitch)).toEqual(['a', 'C', 'a', 'D', 'C']);
  expect(ctxOf('AZLA', { prev: 'KADMA' }).notes.map((n) => n.pitch)).toEqual(['a', 'D', 'C']);
});
it('TROPE_GROUP: MUNACH in a PAZER group; MUNACH_LEGARMEH in a REVIA group', () => {
  expect(ctxOf('MUNACH', { next: 'MUNACH', groupHead: 'PAZER' }).attrs).toEqual({ TROPE_GROUP: 'PAZER' });
  expect(ctxOf('MUNACH', { next: 'MUNACH', groupHead: 'ZAKEF_KATON' }).attrs).toEqual({ TROPE_GROUP: 'ZAKEF_KATON', BEFORE: 'MUNACH' });
  expect(ctxOf('MUNACH_LEGARMEH', { next: 'MUNACH', groupHead: 'REVIA' }).attrs).toEqual({ TROPE_GROUP: 'REVIA' });
});
it('IN_CREATION_DAY is off without an attrib, on with one', () => {
  expect(ctxOf('TIPCHA', {}).attrs).toEqual({ DEFAULT: 'TRUE' });
  expect(ctxOf('TIPCHA', { attribs: ['IN_CREATION_DAY'] }).attrs).toEqual({ IN_CREATION_DAY: 'TRUE' });
});
it('golden collision (3:3 ):A$E74R): MUNACH BEFORE=SEGOL and AFTER=ZARKA both match; the first in document order wins', () => {
  const c = ctxOf('MUNACH', { prev: 'ZARKA', next: 'SEGOL', groupHead: 'SEGOL' });
  expect(c.attrs).toEqual({ BEFORE: 'SEGOL' });
  expect(c.matched.length).toBe(2);
});
it('MAPACH + paseq: no MAPACH_LEGARMEH in Common Melody → MAPACH, with a diagnostic', () => {
  const c = ctxOf('MAPACH_LEGARMEH');
  expect(c.trope).toBe('MAPACH');
  expect(c.diag.join()).toMatch(/no MAPACH_LEGARMEH/);
});
it('a missing trope is null (the engine reports it), never silence', () =>
  expect(selectContext(commonMelody(), { name: 'OLEH' })).toBeNull());

const SYN = `<TROPEDEFS><TROPEDEF NAME="S" TYPE="Torah"><TROPE NAME="X">
  <CONTEXT BEFORE="Y"><NOTES><NOTE PITCH="c" DURATION="8"/></NOTES></CONTEXT>
  <CONTEXT DEFAULT="TRUE"><NOTES><NOTE PITCH="d" DURATION="8"/></NOTES></CONTEXT>
  <CONTEXT TROPE_GROUP="Z" BEFORE="Y"><NOTES><NOTE PITCH="e" DURATION="8"/></NOTES></CONTEXT>
  <CONTEXT BEFORE="xY"><NOTES><NOTE PITCH="f" DURATION="8"/></NOTES></CONTEXT>
  <CONTEXT DEFAULT="TRUE"><NOTES><NOTE PITCH="g" DURATION="8"/></NOTES></CONTEXT>
  <CONTEXT WEIRD="1"><NOTES><NOTE PITCH="a" DURATION="8"/></NOTES></CONTEXT>
</TROPE></TROPEDEF></TROPEDEFS>`;
const syn = parseTropedefs(SYN, 'syn.xml')[0];
const pick = (u: Omit<UnitView, 'name'>) => selectContext(syn, { name: 'X', ...u })!;
it('(UNVERIFIED R-CTX) document order wins over "most attributes" (sibling trace 022218fb)', () => {
  const s = pick({ next: 'Y', groupHead: 'Z' });
  expect(s.context.notes[0].pitch).toBe('c');
  expect(s.matched).toEqual([0, 2]);
});
it('no non-DEFAULT match → the LAST DEFAULT (the selector overwrites its fallback index)', () =>
  expect(pick({ next: 'Q' }).context.notes[0].pitch).toBe('g'));
it('(UNVERIFIED) an x-prefixed value never matches', () => expect(attrHolds('BEFORE', 'xY', { name: 'X', next: 'xY' })).toBe(false));
it('an unknown attribute never matches and is reported', () => {
  const s = pick({ next: 'Q' });
  expect(s.diag.join()).toMatch(/unknown context attribute WEIRD=1/);
});
