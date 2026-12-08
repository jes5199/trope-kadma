import { tropeFor, wordTrope, NON_TROPE_CODES, type TropeCtx } from '../../src/core/tropes/dispatch';
import { loadTropeNames } from '../../src/core/tropes/names';
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { readData } from '../helpers/data';

const ctx = (o: TropeCtx = {}): TropeCtx => o;

it('basic codes', () => {
  expect(tropeFor('73', ctx())).toBe('TIPCHA'); expect(tropeFor('92', ctx())).toBe('ETNACHTA');
  expect(tropeFor('00', ctx())).toBe('SOF_PASUK'); expect(tropeFor('1462', ctx())).toBe('TELISHA_GEDOLA_AND_GERSHAYIM');
});
it('82 is TZINNORIT only in Tehillim', () => {
  expect(tropeFor('82', ctx({ tehillim: true }))).toBe('TZINNORIT'); expect(tropeFor('82', ctx())).toBe('ZARKA');
});
it('61 after KADMA is AZLA, else GERESH; R-STATUS-AZLA-MILRA: a mileil 61 after KADMA is GERESH (door b54b)', () => {
  expect(tropeFor('61', ctx({ prevTrope: 'KADMA' }))).toBe('AZLA'); expect(tropeFor('61', ctx())).toBe('GERESH');
  expect(tropeFor('61', ctx({ prevTrope: 'KADMA', milra61: true }))).toBe('AZLA');
  expect(tropeFor('61', ctx({ prevTrope: 'KADMA', milra61: false }))).toBe('GERESH');
  expect(wordTrope(['61'], ctx({ prevTrope: 'KADMA', milra61: false }))?.name).toBe('GERESH');
});
// 25 is an invisible stress-position marker (data-rulings/notation-rulings.json), not a trope and
// not in the executable's dispatch, so it maps to null (it used to be an "unknown trope").
it('25 is not a trope → null', () => expect(tropeFor('25', ctx())).toBeNull());
it('a code outside the table → null', () => expect(tropeFor('99', ctx())).toBeNull());
it('word primary trope: silluq word reports SOF_PASUK', () => expect(wordTrope(['75', '00'], ctx())?.name).toBe('SOF_PASUK'));
it('wordTrope ignores meteg, companions and puncta', () => {
  expect(wordTrope(['73', '35'])?.name).toBe('TIPCHA');
  expect(wordTrope(['13', '25'])?.name).toBe('DECHI');
  expect(wordTrope(['04', '24'])?.name).toBe('TELISHA_KETANA');
  expect(wordTrope(['14', '44'])?.name).toBe('TELISHA_GEDOLA');
  expect(wordTrope(['01', '31'])?.name).toBe('SEGOL');
  expect(wordTrope(['70', '52'])?.name).toBe('MAPACH');
  expect(wordTrope(['95'])).toBeNull(); expect(wordTrope([])).toBeNull(); expect(wordTrope(['25'])).toBeNull();
});
it('adjacent 14,62 is the compound', () => expect(wordTrope(['14', '62'])?.name).toBe('TELISHA_GEDOLA_AND_GERSHAYIM'));
it('wordTrope threads context', () => {
  expect(wordTrope(['82'], ctx({ tehillim: true }))?.name).toBe('TZINNORIT');
  expect(wordTrope(['61'], ctx({ prevTrope: 'KADMA' }))?.name).toBe('AZLA');
});
it('Gen 1:1 word 2 is MUNACH', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const words = renderVerse(db.verse('gen', 1, 1)!.text);
  expect(wordTrope(words[0].accents)?.name).toBe('TIPCHA');
  expect(wordTrope(words[1].accents)?.name).toBe('MUNACH');
});

describe('names', () => {
  const xml = `<?xml version="1.0"?><TROPENAMES NAME="AZLA" VALUE="Azla-root">
   <TRADITION NAME="A"><CHR NAME="TIPCHA" VALUE="Tarha"/><CHR NAME="ZAKEF" VALUE="one"/><CHR NAME="ZAKEF" VALUE="two"/></TRADITION>
   <TRADITION NAME="B"><CHR NAME="MUNACH" VALUE="Munah"/></TRADITION></TROPENAMES>`;
  const n = loadTropeNames(xml);
  it('tradition value', () => expect(n.displayName('A', 'TIPCHA')).toBe('Tarha'));
  it('first duplicate wins', () => expect(n.displayName('A', 'ZAKEF')).toBe('one'));
  it('falls back to root entry', () => expect(n.displayName('B', 'AZLA')).toBe('Azla-root'));
  it('falls back to internal name, also for unknown tradition', () => {
    expect(n.displayName('B', 'TIPCHA')).toBe('TIPCHA'); expect(n.displayName('Z', 'MUNACH')).toBe('MUNACH');
  });
  it('lists traditions', () => expect(n.traditions).toEqual(['A', 'B']));
  it('corpus: 16 traditions and 509 CHR', () => {
    const real = readData('encodings/tropenames3.xml');
    expect((real.match(/<TRADITION\b/g) ?? []).length).toBe(16);
    expect((real.match(/<CHR\b/g) ?? []).length).toBe(509);
    const names = loadTropeNames(real);
    expect(names.traditions).toHaveLength(16);
    expect(names.displayName('ASHKENAZ-ACADEMIC NAMES', 'SOF_PASUK')).toBe('SILLUQ');
    expect(names.displayName('ASHKENAZ', 'NO_SUCH')).toBe('NO_SUCH');
  });
});

describe('corpus coverage', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const seen = new Map<string, number>(); const nulls: string[] = [];
  for (const r of db.verses) {
    for (const w of renderVerse(r.text)) {
      for (const c of w.accents) seen.set(c, (seen.get(c) ?? 0) + 1);
      if (w.accents.length && wordTrope(w.accents, { tehillim: r.book === 'psa' }) === null
        && w.accents.some((c) => !['35', '95', '24', '25', '31', '44', '52', '53'].includes(c))) nulls.push(`${r.book} ${r.chapter}:${r.verse} ${w.raw}`);
    }
  }
  it('every accent code in the corpus is known to tropeFor or is an ignored non-trope', () => {
    const unknown = [...seen.keys()].filter((c) => tropeFor(c, { tehillim: true }) === null && !['25', '52', '53'].includes(c));
    expect(unknown).toEqual([]);
  });
  it('no word with a real trope accent yields null', () => expect(nulls).toEqual([]));
});

describe('paseq (05) names the word by its real accent', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const w2 = (book: string, c: number, v: number) => renderVerse(db.verse(book, c, v)!.text)[1];
  const real = loadTropeNames(readData('encodings/tropenames3.xml'));
  it('Psa 150:1 w2 (YF63H.05) is KADMA before a pesik', () => {
    const w = w2('psa', 150, 1);
    expect(w.accents).toEqual(['63', '05']);
    expect(wordTrope(w.accents, { tehillim: true })).toEqual({ name: 'KADMA', beforePesik: true });
  });
  it('Isa 42:5 w2 (HF/)"74L05) is MUNACH before a pesik', () => {
    const w = w2('isa', 42, 5);
    expect(w.accents).toContain('05');
    expect(wordTrope(w.accents)).toEqual({ name: 'MUNACH', beforePesik: true });
  });
  it('a word with no 05 is not before a pesik', () => expect(wordTrope(['74'])).toEqual({ name: 'MUNACH', beforePesik: false }));
  it('a lone 05 is PESIK', () => {
    expect(wordTrope(['05'])).toEqual({ name: 'PESIK', beforePesik: false });
    expect(wordTrope(['35', '05'])?.name).toBe('PESIK');
  });
  it('tropeFor(05) is unchanged', () => expect(tropeFor('05')).toBe('PESIK'));
  it('display name comes from the ON_ONE_WORD_BEFORE_PESIK_VALUE attribute', () => {
    const n = loadTropeNames(`<TROPENAMES NAME="AZLA" VALUE="AZLA" ON_ONE_WORD_BEFORE_PESIK_VALUE="ROOT LEG">
      <TRADITION NAME="T"><CHR NAME="KADMA" VALUE="Azla" ON_ONE_WORD_BEFORE_PESIK_VALUE="Azla Variant"/><CHR NAME="MUNACH" VALUE="Munah"/>
      <CHR NAME="TIPCHA" VALUE="Tarha"/><CHR NAME="TIPCHA_LEGARMEH" VALUE="Tarha Leg Entry"/></TRADITION>
      <TRADITION NAME="U"><CHR NAME="MUNACH" VALUE="Munah"/></TRADITION></TROPENAMES>`);
    expect(n.displayName('T', 'KADMA', { beforePesik: true })).toBe('Azla Variant');
    expect(n.displayName('T', 'KADMA')).toBe('Azla');
    expect(n.displayName('U', 'AZLA', { beforePesik: true })).toBe('ROOT LEG');
    expect(n.displayName('T', 'TIPCHA', { beforePesik: true })).toBe('Tarha Leg Entry');
    expect(n.displayName('T', 'MUNACH', { beforePesik: true })).toBe('Munah'); // no variant: the plain name (R-LEGARMEH-NAMED-ONLY, reference b60: Ps 44:1 w1 "ILLUY")
    expect(n.displayName('T', 'PESIK')).toBe('PESIK');
  });
  it('kadma before a paseq is AZLA LEGARMEH (ruling; AZLA pesik variant, AZLA_LEGARMEH CHR)', () => {
    // Root AZLA variant only (no per-tradition entries for KADMA).
    const a = loadTropeNames(`<TROPENAMES NAME="AZLA" VALUE="AZLA" ON_ONE_WORD_BEFORE_PESIK_VALUE="ROOT LEG">
      <TRADITION NAME="T"><CHR NAME="KADMA" VALUE="KADMA"/></TRADITION></TROPENAMES>`);
    expect(a.displayName('T', 'KADMA', { beforePesik: true })).toBe('ROOT LEG');
    // AZLA_LEGARMEH CHR of the tradition (root has no variant).
    const b = loadTropeNames(`<TROPENAMES NAME="OTHER" VALUE="OTHER">
      <TRADITION NAME="T"><CHR NAME="KADMA" VALUE="KADMA"/><CHR NAME="AZLA_LEGARMEH" VALUE="Azla Leg CHR"/></TRADITION></TROPENAMES>`);
    expect(b.displayName('T', 'KADMA', { beforePesik: true })).toBe('Azla Leg CHR');
    // A tradition's own AZLA pesik variant wins over the root's.
    const c = loadTropeNames(`<TROPENAMES NAME="AZLA" VALUE="AZLA" ON_ONE_WORD_BEFORE_PESIK_VALUE="ROOT LEG">
      <TRADITION NAME="T"><CHR NAME="AZLA" VALUE="AZLA" ON_ONE_WORD_BEFORE_PESIK_VALUE="T LEG"/></TRADITION></TROPENAMES>`);
    expect(c.displayName('T', 'KADMA', { beforePesik: true })).toBe('T LEG');
  });
  it('real data: Psa 150:1 w2 in ASHKENAZ displays AZLA LEGARMEH', () => {
    expect(real.displayName('ASHKENAZ', 'KADMA', { beforePesik: true })).toBe('AZLA LEGARMEH');
  });
  it('real data: Psa 150:1 w2 and Isa 42:5 w2 display as LEGARMEH names', () => {
    expect(real.displayName('TAAMEI_EMET', 'KADMA', { beforePesik: true })).toBe('AZLA LEGARMEH');
    expect(real.displayName('ASHKENAZ', 'MUNACH', { beforePesik: true })).toBe('MUNACH LEGARMEH');
    expect(real.displayName('ASHKENAZ', 'PESIK')).toBe('PASEIK');
  });
  it('corpus: no word with a non-05 accent has primary trope PESIK; 05-only words are PESIK', () => {
    let bad = 0, checked = 0, loneRaw = 0, withPesik = 0;
    for (const r of db.verses) for (const w of renderVerse(r.text)) {
      const t = wordTrope(w.accents, { tehillim: r.book === 'psa' });
      const real = w.accents.filter((c) => c !== '05' && !NON_TROPE_CODES.has(c));
      if (w.accents.includes('05')) withPesik++;
      if (real.length) { checked++; if (t?.name === 'PESIK') bad++; }
      else if (w.accents.includes('05')) { loneRaw++; expect(t?.name).toBe('PESIK'); }
    }
    console.log(`pesik words ${withPesik}; lone-05 words ${loneRaw}`);
    expect(checked).toBeGreaterThan(100000);
    expect(withPesik).toBeGreaterThan(1000);
    expect(bad).toBe(0);
  });
});

describe('default tradition names match the live original', () => {
  it('ASHKENAZ-COMMON NAMES gives ZAKEF KATON, AZLA LEGARMEH, MERCHA', async () => {
    const { loadTropeNames } = await import('../../src/core/tropes/names');
    const { readData } = await import('../helpers/data');
    const n = loadTropeNames(readData('encodings/tropenames3.xml'));
    expect(n.displayName('ASHKENAZ-COMMON NAMES', 'ZAKEF_KATON')).toBe('ZAKEF KATON');
    expect(n.displayName('ASHKENAZ-COMMON NAMES', 'KADMA', { beforePesik: true })).toBe('AZLA LEGARMEH');
    expect(n.displayName('ASHKENAZ-COMMON NAMES', 'MERCHA')).toBe('MERCHA');
  });
});
