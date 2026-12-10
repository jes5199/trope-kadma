// Slice 3 (tt-ri6s.11): the settings sheet's profile params (voice, accompaniment, colour scheme, theme), their storage,
// and what they mean in the workalike's terms (src/mobile/settings.ts).
import {
  DEFAULT_PROFILE, canonicalProfile, decodeProfile, encodeProfile, routeUrl as legacyRouteUrl, type LinkProfile,
} from '../../src/mobile/profile';
import { parseRoute, routeUrl } from '../../src/mobile/niceUrl';
import { DEFAULTS_KEY, DEFAULT_DEFAULTS, defaultsWith, loadDefaults, profileFromDefaults, saveDefaults } from '../../src/mobile/storage';
import { paletteColors, pitchLabel, profilePrefs } from '../../src/mobile/settings';
import { READ_PREFIX } from '../../src/mobile/base';
import { DOUBLE_TAP_MS, tapAction, tapSpan } from '../../src/mobile/tap';
import { DEFAULT_HEAR, GM_PROGRAMS, PITCHES, hearSpeakOpts, instrLevelFor } from '../../src/ui/hear';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { VOICE_BLOCK } from '../../src/core/speak/hearOpts';
import { playbackOpts } from '../../src/core/speak/speed';
import { PALETTES } from '../../src/core/tropes/colors';

const q = (s: string) => decodeProfile(new URLSearchParams(s));
const full: LinkProfile = {
  ...DEFAULT_PROFILE, style: 'ashkenazic-binder', speed: 6, voice: 'Bass', accent: 'U.S. Sephardi', pitch: -3, sing: false, shorten: true,
  vol: 5, instr: true, midi: 40, ivol: 1, palette: 'five', pausal: true, theme: 'dark',
};

describe('mobile settings: profile params', () => {
  it('round-trips every new param', () => {
    const enc = encodeProfile(full);
    expect(enc).toBe('v=1&style=ashkenazic-binder&speed=6&colors=1&size=m&voice=bass&accent=u-s-sephardi&pitch=-3&sing=0&shorten=1'
      + '&vol=5&instr=1&midi=40&ivol=1&palette=five&pausal=1&theme=dark');
    expect(q(enc)).toEqual(full);
    const r = parseRoute(`${READ_PREFIX}Noach`, `?${enc}&at=LEVI`);
    expect(r.profile).toEqual(full);
    expect(r.at).toBe('LEVI');
    expect(legacyRouteUrl({ reading: r.reading, at: 'LEVI', profile: r.profile })).toBe(`${READ_PREFIX}Noach?${enc}&at=LEVI`);
    // the nice form of the same route (niceUrl.ts): the same profile, the tab in the hash
    const nice = routeUrl({ reading: r.reading, at: 'LEVI', profile: r.profile });
    expect(nice).toBe(`${READ_PREFIX}noach?melody=binder&speed=6&voice=bass&accent=u-s-sephardi&pitch=-3&sing=off&shorten=on`
      + '&vol=5&instr=on&instrument=violin&ivol=1&palette=five&pausal=on&theme=dark#sheini');
    const u = new URL(nice, 'http://x');
    expect(parseRoute(u.pathname, u.search, u.hash)).toMatchObject({ profile: full, at: 'LEVI' });
  });
  it('round-trips each voice, accent, pitch, palette and theme', () => {
    for (const voice of ['', 'Child', 'Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass']) expect(q(encodeProfile({ ...DEFAULT_PROFILE, voice })).voice).toBe(voice);
    for (const accent of ['', 'Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'Sephardi Traditional', 'U.S. Sephardi', 'Galician'])
      expect(q(encodeProfile({ ...DEFAULT_PROFILE, accent })).accent).toBe(accent);
    for (let pitch = -12; pitch <= 12; pitch++) expect(q(encodeProfile({ ...DEFAULT_PROFILE, pitch })).pitch).toBe(pitch);
    for (const palette of ['v5', 'five', 'ten'] as const) expect(q(encodeProfile({ ...DEFAULT_PROFILE, palette })).palette).toBe(palette);
    for (const theme of ['system', 'light', 'dark'] as const) expect(q(encodeProfile({ ...DEFAULT_PROFILE, theme })).theme).toBe(theme);
  });
  it('v=1 stays compatible: a slice-1 link reads as before, and the defaults write no new param', () => {
    expect(q('v=1&style=ashkenazic-binder&speed=8&colors=1&size=l')).toEqual({ ...DEFAULT_PROFILE, style: 'ashkenazic-binder', speed: 8, size: 'l' });
    expect(encodeProfile(DEFAULT_PROFILE)).toBe('v=1&speed=4&colors=1&size=m');
  });
  it.each([
    'voice=Bass', 'voice=robot', 'voice=', 'accent=klingon', 'accent=U.S.%20Sephardi', 'pitch=13', 'pitch=-13', 'pitch=1.5', 'pitch=+3', 'pitch=x',
    'sing=no', 'sing=2', 'shorten=true', 'vol=7', 'vol=-1', 'instr=yes', 'midi=128', 'midi=-1', 'midi=1e2', 'ivol=9',
    'palette=TEN', 'palette=rainbow', 'pausal=on', 'theme=Dark', 'theme=sepia', 'theme=',
  ])('garbage %j falls back to the default', (s) => {
    expect(q(s)).toEqual(DEFAULT_PROFILE);
  });
  it('one bad param costs only itself', () => {
    expect(q('voice=bass&pitch=99&midi=40&theme=nope')).toEqual({ ...DEFAULT_PROFILE, voice: 'Bass', midi: 40 });
  });
  it('canonicalProfile resets invalid new fields', () => {
    expect(canonicalProfile({ ...DEFAULT_PROFILE, voice: 'Robot', accent: 'x', pitch: 40, vol: 9, midi: 500, ivol: -2, palette: 'x' as never, theme: 'x' as never }))
      .toEqual(DEFAULT_PROFILE);
    expect(canonicalProfile(full)).toEqual(full);
  });
});

describe('mobile settings: saved defaults', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };
  it('round-trips every setting, and the profile made from them', () => {
    const s = mem();
    const d = defaultsWith(DEFAULT_DEFAULTS, 'Torah', full);
    expect(d).not.toHaveProperty('tabs');
    saveDefaults(d, s);
    expect(loadDefaults(s)).toEqual(d);
    expect(profileFromDefaults(loadDefaults(s), 'Torah')).toEqual({ ...full, tabs: null });
  });
  it('stored garbage costs only its own field; slice-1 defaults load with the new defaults', () => {
    const s = mem();
    s.m.set(DEFAULTS_KEY, JSON.stringify({ speed: 6, voice: 'Robot', accent: 3, pitch: 'x', sing: 'no', instr: true, midi: 400, palette: 'five', theme: 'dark', vol: 2.5 }));
    expect(loadDefaults(s)).toEqual({ ...DEFAULT_DEFAULTS, speed: 6, instr: true, palette: 'five', theme: 'dark' });
    s.m.set(DEFAULTS_KEY, JSON.stringify({ styles: {}, speed: 9, colors: false, size: 'xl' }));
    expect(loadDefaults(s)).toEqual({ ...DEFAULT_DEFAULTS, speed: 9, colors: false, size: 'xl' });
  });
});

describe('mobile settings: what they do (the workalike\'s terms)', () => {
  it('the default profile plays as the workalike with its defaults', () => {
    const o = playbackOpts(DEFAULT_PROFILE.speed, DEFAULT_PROFILE.vol);
    expect(hearSpeakOpts(profilePrefs(DEFAULT_PROFILE), o)).toEqual(hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel)));
  });
  it('each hearing setting gives the speak() options the workalike gives the same panel choice', () => {
    const o = playbackOpts(4, 3);
    const same = (p: Partial<LinkProfile>, h: Partial<typeof DEFAULT_HEAR>) =>
      expect(hearSpeakOpts(profilePrefs({ ...DEFAULT_PROFILE, ...p }), o)).toEqual(hearSpeakOpts({ ...DEFAULT_HEAR, ...h }, o));
    same({ voice: 'Bass' }, { voiceType: 'Bass' });
    same({ accent: 'Galician' }, { accent: 'Galician' });
    same({ pitch: -3 }, { pitch: '-3 tones' });
    same({ pitch: 12 }, { pitch: '+12 tones' });
    same({ sing: false }, { singWords: false });
    same({ shorten: true }, { shortenPauses: true });
    expect(hearSpeakOpts(profilePrefs({ ...DEFAULT_PROFILE, voice: 'Child' }), o).voiceBlock).toBe(VOICE_BLOCK[0]);
    expect(hearSpeakOpts(profilePrefs({ ...DEFAULT_PROFILE, sing: false }), o).silent).toBe(true);
  });
  it('the voice volume is the header\'s att; the accompaniment its bus level and program', () => {
    const pr = profilePrefs({ ...DEFAULT_PROFILE, vol: 6, instr: true, ivol: 2, midi: 40 });
    expect(playbackOpts(pr.speed, pr.voiceLevel).att).toBe(99);
    expect(instrLevelFor(pr, pr.instrLevel)).toBe(2);
    expect(pr.midiInstrument).toBe(GM_PROGRAMS[40]);
    expect(instrLevelFor(profilePrefs(DEFAULT_PROFILE), 3)).toBe(0); // off by default, as the workalike
  });
  it('pitchLabel names the workalike\'s Pitch entries', () => {
    for (let n = -12; n <= 12; n++) expect(n === 0 ? pitchLabel(n) === '' : PITCHES.includes(pitchLabel(n))).toBe(true);
    expect([pitchLabel(3), pitchLabel(-3), pitchLabel(0), pitchLabel(13), pitchLabel(1.5)]).toEqual(['+3 tones', '-3 tones', '', '', '']);
  });
  it('the palettes are the workalike\'s three', () => {
    expect(paletteColors('v5')).toBe(PALETTES[0].colors);
    expect(paletteColors('five')).toBe(PALETTES[1].colors);
    expect(paletteColors('ten')).toBe(PALETTES[2].colors);
  });
});

describe('mobile taps (tap.ts)', () => {
  it('playing: from the tapped word; idle: a new word is the cursor, the cursor again is that word alone', () => {
    expect(tapAction('3.0', '1.2', true)).toEqual({ kind: 'from', key: '3.0' });
    expect(tapAction('3.0', '3.0', true)).toEqual({ kind: 'from', key: '3.0' });
    expect(tapAction('3.0', null, false)).toEqual({ kind: 'select', key: '3.0' });
    expect(tapAction('3.0', '3.0', false)).toEqual({ kind: 'word', key: '3.0' });
    // a double tap: the second tap on the same word within DOUBLE_TAP_MS is that word alone, even while playing
    // (the cursor's word: its first tap starts the word, so the second lands while it plays and must not go on from it)
    expect(tapAction('3.0', '3.0', true, { key: '3.0', at: 1000 }, 1000 + DOUBLE_TAP_MS - 1)).toEqual({ kind: 'word', key: '3.0' });
    expect(tapAction('3.0', '1.2', true, { key: '3.0', at: 1000 }, 1200)).toEqual({ kind: 'word', key: '3.0' });
    expect(tapAction('3.0', null, false, { key: '3.0', at: 1000 }, 1200)).toEqual({ kind: 'word', key: '3.0' });
    // too slow, or another word: the ordinary rules
    expect(tapAction('3.0', '3.0', true, { key: '3.0', at: 1000 }, 1000 + DOUBLE_TAP_MS)).toEqual({ kind: 'from', key: '3.0' });
    expect(tapAction('3.0', '3.0', true, { key: '2.0', at: 1000 }, 1100)).toEqual({ kind: 'from', key: '3.0' });
    expect(tapSpan('word', '3.0')).toEqual({ start: { verse: 3, word: 0 }, end: { verse: 3, word: 0 }, repeat: false });
    expect(tapSpan('from', '3.0')).toEqual({ start: { verse: 3, word: 0 }, end: null, repeat: false });
    expect(tapSpan('from', null)).toEqual({ start: null, end: null, repeat: false });
  });
});
