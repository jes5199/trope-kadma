// Melody style per reading type (core/melody/styles.ts) against the real tropedef files, and the per-type prefs.
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, firstOpenDialog, firstOpenNotice, hasFirstOpenDialog, tutorFirstOpenDialog, melodyOptsFor, styleType, stylesOfType } from '../../src/core/melody/styles';
import { CHANT_OPTS } from '../../src/ui/chant';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

const all = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

describe('reading TYPE → tropedef TYPE → default style', () => {
  it('Maftir chants with the Torah styles; every other TYPE by its own name', () => {
    expect(styleType('Maftir')).toBe('Torah');
    for (const t of ['Torah', 'Haftarah', 'HiHoliday', 'Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim']) {
      expect(styleType(t)).toBe(t);
      expect(stylesOfType(all, t).length, t).toBeGreaterThan(0);
    }
  });
  it('the observed defaults match by exact name (Esther with its trailing space)', () => {
    const want = { Torah: 'Ashkenazic - Common Melody', Haftarah: 'Ashkenazic - Common Melody', Tehillim: 'Sephardic - Syrian',
      Esther: 'Ashkenazic - Binder: No detours ' };
    for (const [t, n] of Object.entries(want)) {
      const d = defaultStyle(all, t)!;
      expect(d.style.name, t).toBe(n);
      expect(d.style.type).toBe(t);
      expect(d).toMatchObject({ basis: 'observed', trimmed: false });
    }
    expect(defaultStyle(all, 'Tehillim')!.style.file).toBe('tropedef Tehillim.xml');
    expect(defaultStyle(all, 'Esther')!.style.file).toBe('tropedef megillot.xml');
  });
  it('Eichah and Ruth-Koheles-ShirHashirim: "Ashkenazic - Spiro", observed (b17 3-notice-eichah/ruth.png)', () => {
    expect(defaultStyle(all, 'Eichah')).toMatchObject({ basis: 'observed', style: { name: 'Ashkenazic - Spiro', type: 'Eichah' } });
    expect(defaultStyle(all, 'Ruth-Koheles-ShirHashirim')).toMatchObject({ basis: 'observed',
      style: { name: 'Ashkenazic - Spiro', type: 'Ruth-Koheles-ShirHashirim' } });
  });
  it('HiHoliday takes its first style, UNVERIFIED (R-DEFSTYLE: no holiday readings in demo mode, b17 item 3)', () => {
    expect(defaultStyle(all, 'HiHoliday')).toMatchObject({ basis: 'unverified', style: { name: 'Ashkenazic - Binder Hi Holiday (Mod)' } });
    expect(defaultStyle(all, 'Nope')).toBeNull();
  });
  it('a trimmed-only match is taken and recorded', () => {
    const esther = stylesOfType(all, 'Esther').map((s) => (s.name.endsWith(' ') ? { ...s, name: s.name.trim() } : s));
    expect(defaultStyle(esther, 'Esther')).toMatchObject({ basis: 'observed', trimmed: true, style: { name: 'Ashkenazic - Binder: No detours' } });
  });
  it('the chosen name wins when it exists in the TYPE, else the default', () => {
    expect(chosenStyle(all, 'Torah', 'Ashkenazic - Chabad')!.name).toBe('Ashkenazic - Chabad');
    expect(chosenStyle(all, 'Torah', 'Ashkenazic - Chabad')!.type).toBe('Torah');
    expect(chosenStyle(all, 'Torah', 'Sephardic - Syrian')!.name).toBe('Ashkenazic - Common Melody'); // a Tehillim name
    expect(chosenStyle(all, 'Torah', undefined)!.name).toBe('Ashkenazic - Common Melody');
  });
  it('Psalms set the tehillim flag; nothing else does', () => {
    expect(melodyOptsFor(CHANT_OPTS, 'Tehillim')).toEqual({ ...CHANT_OPTS, tehillim: true });
    expect(melodyOptsFor(CHANT_OPTS, 'Esther')).toBe(CHANT_OPTS);
  });
  it('the first-open notice, verbatim, for every reading group (door batch 17, 3-notice-*.png): the raw TYPE name', () => {
    const want: [string, string][] = [
      ['Torah', 'Ashkenazic - Common Melody'], ['Haftarah', 'Ashkenazic - Common Melody'],
      ['Esther', 'Ashkenazic - Binder: No detours '], ['Eichah', 'Ashkenazic - Spiro'],
      ['Ruth-Koheles-ShirHashirim', 'Ashkenazic - Spiro'], ['Tehillim', 'Sephardic - Syrian'],
    ];
    for (const [t, n] of want) {
      expect(firstOpenDialog(t, defaultStyle(all, t)!.style.name)).toEqual([
        `You have not yet set a melody style for ${t}. The "${n}" style has been set for you.`,
        'If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear" button.',
      ]);
    }
    // the Esther name's trailing space, inside the quotes (3-notice-esther.png)
    expect(firstOpenNotice('Esther', 'Ashkenazic - Binder: No detours ')).toBe(
      'You have not yet set a melody style for Esther. The "Ashkenazic - Binder: No detours " style has been set for you.');
    // the raw TYPE for High Holiday too (docs/OBSERVED.md batch 8, bead tt-92h comment)
    expect(firstOpenNotice('HiHoliday', 'x')).toBe('You have not yet set a melody style for HiHoliday. The "x" style has been set for you.');
  });
  it('Ruth, Kohelet and Shir HaShirim are one group: one TYPE, so one notice (b17: none for Kohelet after Ruth)', () => {
    const sedrot = readData('encodings/sedrot.xml');
    for (const r of ['Ruth', 'Kohelet', 'Shir HaShirim']) {
      const m = sedrot.match(new RegExp(`NAME="Demo - Megillat ${r}">\\s*<OPTION TYPE="([^"]+)"`));
      expect(m?.[1], r).toBe('Ruth-Koheles-ShirHashirim');
    }
  });
  it('the tutor\'s first-open dialog for a blessing lesson, verbatim (blessing-melody-dialog.png, door msg 50602)', () => {
    const d = defaultStyle(all, 'TorahBlessing')!;
    expect(d).toMatchObject({ basis: 'observed', style: { name: 'Ashkenazic - Binder' } });
    expect(tutorFirstOpenDialog('TorahBlessing', d.style.name)).toEqual([
      'You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you.',
      'If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear" button.',
    ]);
  });
  it('only the blessing TYPEs pop the dialog (not the Haftarah tutorial on a Torah reading)', () => {
    expect(['TorahBlessing', 'HaftarahBlessing'].filter(hasFirstOpenDialog)).toEqual(['TorahBlessing', 'HaftarahBlessing']);
    expect(['Torah', 'Haftarah', 'Esther', 'Tehillim', 'HiHoliday'].filter(hasFirstOpenDialog)).toEqual([]);
    // HaftarahBlessing's default, observed in its first-open dialog (b5 hy8-1, reference msg 50921)
    const d = defaultStyle(all, 'HaftarahBlessing')!;
    expect(d).toMatchObject({ basis: 'observed', style: { name: 'Ashkenazic - Schleifer' } });
    expect(tutorFirstOpenDialog('HaftarahBlessing', d.style.name)[0]).toBe(
      'You have not yet set a melody style for HaftarahBlessing. The "Ashkenazic - Schleifer" style has been set for you.');
  });
});

describe('style prefs', () => {
  const mem = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('round-trip per TYPE; a missing or malformed map is empty', () => {
    const s = mem();
    savePrefs({ ...DEFAULT_PREFS, styles: { Torah: 'Ashkenazic - Chabad', Esther: 'Ashkenazic - Spiro' } }, s);
    expect(loadPrefs(s).styles).toEqual({ Torah: 'Ashkenazic - Chabad', Esther: 'Ashkenazic - Spiro' });
    expect(loadPrefs(mem()).styles).toEqual({});
    expect(loadPrefs(mem({ 'tt.prefs': '{"styles":null}' })).styles).toEqual({});
    expect(loadPrefs(mem({ 'tt.prefs': '{"styles":["x"]}' })).styles).toEqual({});
    expect(loadPrefs(mem({ 'tt.prefs': '{"styles":{"Torah":3,"Haftarah":"Ashkenazic - Binder"}}' })).styles).toEqual({ Haftarah: 'Ashkenazic - Binder' });
  });
});
