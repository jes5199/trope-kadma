// M11 custom readings, the parts that need no corpus: the save file (the original's XML schema) round-trips the reference's
// own files byte for byte, the name list, the slot text, Play's parts. tests/corpus/m11-custom.test.ts has the lists
// that come from readings.jsonl and the import validation.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {
  CUSTOM_TYPES, customPlayParts, nameProblem, parseCustomXml, removeNamed, serializeCustomXml, slotText, sortedNames, upsert,
  type CustomReading,
} from '../../src/core/custom/custom';
import { CUSTOM_BACKUP_KEY, CUSTOM_KEY, loadCustom, saveCustom } from '../../src/ui/custom/customStore';

const fixture = (f: string) => fs.readFileSync(path.resolve(__dirname, '../fixtures/m11', f), 'utf8');
const FINAL = fixture('custom-sedrot-final.xml'); // regenerated with all four types (reference msg 50632)
const FINAL1 = fixture('custom-sedrot-final-50622.xml'); // the first version (reference msg 50622)
const FIRST = fixture('custom-sedrot-after-first-save.xml');

describe('the save file (custom-sedrot-final.xml, door msgs 50622, 50632)', () => {
  it('positive control: the fixtures are the door\'s files (sha256 of its SHA256SUMS)', () => {
    const sha = (s: string) => createHash('sha256').update(s).digest('hex');
    expect(sha(FINAL)).toBe('562f867ad309102261843735000681ddfac9b945e1b489c9bc3b4029bb5f756e');
    expect(sha(FINAL1)).toBe('f54d8f6885114c20a846711abc63de95b9964c4013d0d226d4ba5a99073bfa2b');
    expect(sha(FIRST)).toBe('6445c3b6bd8ab86ad6a361cf323d6b34cc00dbcdf5720244c147c45f8f2e4003');
  });

  it('parses into the five readings (every type), in file order, with their slots', () => {
    const { list, skipped } = parseCustomXml(FINAL);
    expect(skipped).toEqual([]);
    expect(list).toEqual([
      { name: 'Door Torah 1', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5', LEVI: 'GEN1:5-1:7' } },
      { name: 'Door Torah full', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5', LEVI: 'GEN1:5-1:7', SHLISHI: 'GEN1:8-1:10',
        REVII: 'EXO20:1-20:4', CHAMISHI: 'LEV19:1-19:2', SHISHI: 'NUM6:22-7:2', SHVII: 'DEU34:10-34:12', MAFTIR: 'GEN50:24-50:26' } },
      { name: 'Door Haftarah', type: 'haftarah', slots: { R1: 'ISA66:1-66:3', R2: 'HOS14:2-14:4' } },
      { name: 'Door Esther', type: 'megillah', slots: { R1: 'EST1:1-1:5' } },
      { name: 'Door HH', type: 'hh-torah', slots: { KOHEN: 'GEN21:1-21:4' } },
    ]);
    // the types' TYPE/WRAPPED as the original writes them
    expect([...FINAL.matchAll(/TYPE="(\w+)" WRAPPED="(\w+)"/g)].map((m) => `${m[1]}/${m[2]}`))
      .toEqual(['Torah/TRUE', 'Torah/TRUE', 'Haftarah/FALSE', 'Reading/FALSE', 'HiHoliday/TRUE']);
  });

  it('GATE: round-trips each of the door\'s files byte for byte', () => {
    expect(serializeCustomXml(parseCustomXml(FINAL).list)).toBe(FINAL);
    expect(serializeCustomXml(parseCustomXml(FINAL1).list)).toBe(FINAL1);
    expect(serializeCustomXml(parseCustomXml(FIRST).list)).toBe(FIRST);
  });

  it('red: the gate fails on a reordered list, on an empty slot written out, on a lower-case WRAPPED', () => {
    const list = parseCustomXml(FINAL).list;
    expect(serializeCustomXml([...list].reverse())).not.toBe(FINAL);
    expect(serializeCustomXml(list).replace('WRAPPED="TRUE"', 'WRAPPED="true"')).not.toBe(FINAL);
    const withEmpty = serializeCustomXml(list).replace(' LEVI="GEN1:5-1:7"/>', ' LEVI="GEN1:5-1:7" SHLISHI=""/>');
    expect(withEmpty).not.toBe(FINAL);
  });

  it('a saved name holding XML stays one name (escaped), and reads back the same', () => {
    const evil: CustomReading = { name: 'x"/><READING NAME="pwn" TYPE="Torah"/><!--&<\'', type: 'torah', slots: { KOHEN: 'GEN1:1-1:2' } };
    const xml = serializeCustomXml([evil]);
    expect(xml.match(/<READING /g)?.length).toBe(1);
    expect(parseCustomXml(xml).list).toEqual([evil]);
  });

  it('an empty list is <READINGS/>; unknown types and duplicate names are skipped, not fatal', () => {
    expect(serializeCustomXml([])).toBe('<?xml version="1.0" encoding="UTF-8"?><READINGS/>');
    const { list, skipped } = parseCustomXml('<READINGS><READING NAME="a" TYPE="Bogus"/><READING NAME="b" TYPE="Torah" KOHEN="GEN1:1-1:2" FOO="x"/><READING NAME="b" TYPE="Torah"/></READINGS>');
    expect(list).toEqual([{ name: 'b', type: 'torah', slots: { KOHEN: 'GEN1:1-1:2' } }]);
    expect(skipped).toEqual(['a', 'b']);
  });

  it('save: a new name goes last (file order), a saved name is replaced in place; delete; the list is sorted', () => {
    const list = parseCustomXml(FINAL).list;
    const added = upsert(list, { name: 'A first', type: 'megillah', slots: { R1: 'EST1:1-1:5' } });
    expect(added.map((r) => r.name)).toEqual(['Door Torah 1', 'Door Torah full', 'Door Haftarah', 'Door Esther', 'Door HH', 'A first']);
    const replaced = upsert(added, { name: 'Door Torah 1', type: 'torah', slots: { KOHEN: 'GEN2:1-2:3' } });
    expect(replaced[0].slots).toEqual({ KOHEN: 'GEN2:1-2:3' });
    expect(removeNamed(replaced, 'Door Haftarah').map((r) => r.name)).toEqual(['Door Torah 1', 'Door Torah full', 'Door Esther', 'Door HH', 'A first']);
    // every type mixed, plain byte order: "Reference HH" before "Reference Haftarah" (reference msg 50632)
    expect(sortedNames(list)).toEqual(['Door Esther', 'Door HH', 'Door Haftarah', 'Door Torah 1', 'Door Torah full']);
    expect(sortedNames([{ name: 'b', type: 'torah', slots: {} }, { name: 'B', type: 'torah', slots: {} }, { name: 'a', type: 'torah', slots: {} }])).toEqual(['B', 'a', 'b']);
  });

  it('localStorage holds the save file text; unreadable storage is an empty list', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(saveCustom(parseCustomXml(FINAL).list, st)).toBe(true);
    expect(m.get(CUSTOM_KEY)).toBe(FINAL);
    expect(loadCustom(st)).toEqual({ list: parseCustomXml(FINAL).list, problem: null, readOnly: false });
    expect(saveCustom([], { setItem: () => { throw new Error('full'); } })).toBe(false);
  });

  it('corrupt stored text survives a Save: it is backed up first (and saving is refused if it cannot be)', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const BAD = '<READINGS><READING NAME="Mine" TYPE="Torah" KOHEN="GEN1:1-1:5"/><oops';
    m.set(CUSTOM_KEY, BAD);
    const l = loadCustom(st);
    expect(l.list).toEqual([]);
    expect(l.readOnly).toBe(false);
    expect(l.problem).toContain(CUSTOM_BACKUP_KEY);
    expect(saveCustom([{ name: 'New', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5' } }], st)).toBe(true);
    expect(m.get(CUSTOM_KEY)).not.toBe(BAD);
    expect(m.get(CUSTOM_BACKUP_KEY)).toBe(BAD); // the old text survives
    // a second, different corrupt text does not overwrite the first backup
    m.set(CUSTOM_KEY, BAD + 'x');
    expect(loadCustom(st).problem).toContain(`${CUSTOM_BACKUP_KEY}.1`);
    expect(m.get(CUSTOM_BACKUP_KEY)).toBe(BAD);
    expect(m.get(`${CUSTOM_BACKUP_KEY}.1`)).toBe(BAD + 'x');
    // skipped readings count as not loaded whole too
    const m2 = new Map([[CUSTOM_KEY, '<READINGS><READING NAME="A" TYPE="Nope"/></READINGS>']]);
    const st2 = { getItem: (k: string) => m2.get(k) ?? null, setItem: (k: string, v: string) => void m2.set(k, v) };
    expect(loadCustom(st2).problem).toMatch(/1 saved custom reading could not be read \(A\)/);
    // storage that will not take the backup: read-only, nothing is lost
    const ro = { getItem: (k: string) => (k === CUSTOM_KEY ? BAD : null), setItem: () => { throw new Error('full'); } };
    expect(loadCustom(ro).readOnly).toBe(true);
  });

  it('names: only XML Chars (they must parse back)', () => {
    for (const bad of ['a\uFFFFb', 'a\uFFFEb', 'a\uD800b', 'a\uDC00b', 'a\u0001b']) expect(nameProblem(bad), JSON.stringify(bad)).not.toBeNull();
    for (const good of ['Door Torah 1', 'בראשית', 'a\u{1F600}b', 'a\uFFFDb']) expect(nameProblem(good), good).toBeNull();
    const xml = serializeCustomXml([{ name: 'a\u{1F600}b', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5' } }]);
    expect(parseCustomXml(xml).list[0].name).toBe('a\u{1F600}b');
  });
});

describe('the form', () => {
  it('the types, their slots and book lists (c01, c03-*, c05, c22, c27)', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    const [torah, haf, meg, hh] = CUSTOM_TYPES;
    expect(torah.slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(hh.slots).toEqual(torah.slots);
    expect(haf.slots.map((s) => s.label)).toEqual(['Reading 1', 'Reading 2', 'Reading 3', 'Reading 4', 'Reading 5', 'Reading 6']);
    expect(meg.slots.map((s) => s.key)).toEqual(['R1', 'R2']);
    expect(torah.books.map((x) => x.label)).toEqual(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']);
    expect(hh.books.map((x) => x.label)).toEqual(['Genesis', 'Numbers', 'Leviticus', 'Deuteronomy']);
    expect(haf.books.length).toBe(19);
    expect(haf.books.map((x) => x.label)).toEqual([...haf.books.map((x) => x.label)].sort());
    expect(meg.books.map((x) => x.label)).toEqual(['Esther', 'Lamentations (Eichah)', 'Koheles (Ecclesiastes)', 'Ruth', 'Song of Songs (Shir HaShirim)']);
  });

  it('the slot text after Set: GEN1:1-1:5, NUM6:22-7:2 (c09, c19)', () => {
    expect(slotText('GEN', 1, 1, 1, 5)).toBe('GEN1:1-1:5');
    expect(slotText('NUM', 6, 22, 7, 2)).toBe('NUM6:22-7:2');
    expect(slotText('1KI', 18, 1, 18, 39)).toBe('1KI18:1-18:39');
  });
});

describe('Play on a custom reading (golden m553c-custom-*; gated in tests/corpus/speak-m11-custom.test.ts)', () => {
  const tabs = ['KOHEN', 'LEVI', 'SHLISHI', 'MAFTIR'].map((key) => ({ key }));
  it('Rishon: every tab, Maftir included, from part 0', () => {
    expect(customPlayParts(tabs, 'KOHEN', {})).toEqual({ parts: tabs, from: 0 });
  });
  it('Maftir: the same parts, started at Maftir', () => {
    expect(customPlayParts(tabs, 'MAFTIR', {})).toEqual({ parts: tabs, from: 3 });
  });
  it('unticked tabs are left out; the shown tab always plays (UNVERIFIED R-CUSTOM-UNTICKED)', () => {
    expect(customPlayParts(tabs, 'LEVI', { LEVI: false, SHLISHI: false })).toEqual({ parts: [tabs[0], tabs[1], tabs[3]], from: 1 });
  });
});
