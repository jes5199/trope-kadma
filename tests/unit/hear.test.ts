// The "What you hear" panel (bead tt-4t4; docs/OBSERVED.md batch 6, shots/m5/m5-7-*.png): lists, defaults, persistence,
// and what reaches a Play. The effects on the speak() string are gated byte for byte against the original's captures in
// tests/corpus/speak-hear.test.ts; here only the plumbing.
import { ACCENTS, DEFAULT_HEAR, GM_PROGRAMS, PITCHES, VOICES, cleanHear, hearSpeakOpts, instrLevelFor } from '../../src/ui/hear';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from '../../src/ui/store';
import { playChant } from '../../src/ui/chant';
import { playbackOpts } from '../../src/core/speak/speed';
import { heldLevel, timbreFor } from '../../src/ui/instrument';
import { commonMelody, gen } from '../helpers/melody';

const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('lists, as observed', () => {
  it('Accent and Voice, in order', () => {
    expect(ACCENTS).toEqual(['Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'Sephardi Traditional', 'U.S. Sephardi', 'Galician']);
    expect(VOICES).toEqual(['Child', 'Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass']);
  });
  it('Pitch: "+12 tones" … "+1 tones", "+0 tones", "-1 tones" … "-12 tones" (m5-7-dropdown-pitch.png)', () => {
    expect(PITCHES).toHaveLength(25);
    expect([PITCHES[0], PITCHES[11], PITCHES[12], PITCHES[13], PITCHES[24]]).toEqual(['+12 tones', '+1 tones', '+0 tones', '-1 tones', '-12 tones']);
  });
  it('MIDI Instrument: 128 distinct GM names; the first 30 as in m5-7-dropdown-midi.png', () => {
    expect(GM_PROGRAMS).toHaveLength(128);
    expect(new Set(GM_PROGRAMS).size).toBe(128);
    expect(GM_PROGRAMS.slice(0, 30)).toEqual(['Acoustic Grand', 'Bright Acoustic', 'Electric Grand', 'Honky-Tonk', 'Electric Piano 1',
      'Electric Piano 2', 'Harpsichord', 'Clav', 'Celesta', 'Glockenspiel', 'Music Box', 'Vibraphone', 'Marimba', 'Xylophone',
      'Tubular Bells', 'Dulcimer', 'Drawbar Organ', 'Percussive Organ', 'Rock Organ', 'Church Organ', 'Reed Organ', 'Accordion',
      'Harmonica', 'Tango Accordion', 'Acoustic Guitar(nylon)', 'Acoustic Guitar(steel)', 'Electric Guitar(jazz)',
      'Electric Guitar(clean)', 'Electric Guitar(muted)', 'Overdriven Guitar']);
    expect([GM_PROGRAMS[40], GM_PROGRAMS[73], GM_PROGRAMS[127]]).toEqual(['Violin', 'Flute', 'Gunshot']);
  });
});

describe('defaults and persistence', () => {
  it('defaults: sing on, instrument OFF, blanks, Acoustic Grand, shorten off, rising on', () => {
    expect(DEFAULT_HEAR).toEqual({ singWords: true, playInstrument: false, accent: '', voiceType: '', pitch: '', midiInstrument: 'Acoustic Grand',
      shortenPauses: false, risingLast: true });
    expect(DEFAULT_PREFS).toMatchObject(DEFAULT_HEAR);
  });
  it('choices persist; an unknown or mistyped stored value falls back to its default', () => {
    const s = mem();
    savePrefs({ ...DEFAULT_PREFS, accent: 'Galician', pitch: '-12 tones', midiInstrument: 'Church Organ', playInstrument: true, risingLast: false }, s);
    expect(loadPrefs(s)).toMatchObject({ accent: 'Galician', pitch: '-12 tones', midiInstrument: 'Church Organ', playInstrument: true, risingLast: false });
    expect(loadPrefs(mem({ 'tt.prefs': '{"accent":"Klingon","voiceType":3,"midiInstrument":"Theremin","singWords":"no"}' })))
      .toMatchObject({ accent: '', voiceType: '', midiInstrument: 'Acoustic Grand', singWords: true });
    expect(cleanHear({ ...DEFAULT_HEAR, pitch: '+13 tones' }).pitch).toBe('');
  });
});

describe('what reaches a Play', () => {
  const style = commonMelody();
  const rows = [[gen(1, 1), gen(1, 2)]];
  const call = (h: Partial<typeof DEFAULT_HEAR>) => playChant(rows, null, style, hearSpeakOpts({ ...DEFAULT_HEAR, ...h }, playbackOpts(4, 3))).text;
  const base = call({});
  it('positive control: the default string carries the default Voice att 70', () => expect(base).toContain('[:volume att 70]'));
  it('"Sing or Speak words" off → `[:Vol att 0]` in place of ` [:volume att 70] `, nothing else changes', () => {
    const off = call({ singWords: false });
    expect(off).toContain('[:period -140][:Vol att 0][:rate 97]');
    expect(off.replace('[:Vol att 0]', ' [:volume att 70] ')).toBe(base);
  });
  it('Voice, Pitch and Shorten change the string; Rising, MIDI and the instrument switch do not', () => {
    expect(call({ voiceType: 'Bass' })).toContain(' [:name paul] [:dv hs 115] [:lang he]');
    expect(call({ pitch: '-5 tones' })).not.toBe(base);
    expect(call({ shortenPauses: true })).not.toBe(base);
    expect(call({ risingLast: false, midiInstrument: 'Flute', playInstrument: true })).toBe(base);
  });
  it('the Instr. bus gets 0 unless "Play instrument accompaniment" is on', () => {
    expect(instrLevelFor({ playInstrument: false }, 5)).toBe(0);
    expect(instrLevelFor({ playInstrument: true }, 5)).toBe(5);
  });
});

describe('Instr. timbres by GM family (UNVERIFIED approximations, R-INSTR)', () => {
  it('pianos (the default) decay; organs, strings and pipes are sustained; distinct families', () => {
    const acoustic = timbreFor(0);
    expect(acoustic.family).toBe('piano');
    expect(heldLevel(acoustic, 1)).toBeLessThan(acoustic.peak / 2);
    expect(heldLevel(timbreFor(19), 1)).toBe(timbreFor(19).peak); // Church Organ
    expect(new Set([0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80].map((p) => timbreFor(p).family)).size).toBe(11);
    expect(timbreFor(127).family).toBe('triangle (fallback)');
  });
});
