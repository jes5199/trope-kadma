// Playground presets. Shared by the page and the dev-server plugin (which maps the golden ones to
// pre-rendered WAVs for the mock), so the strings must match spike/run_spike.py and run_golden.py.

/** spike/run_spike.py → local/out/hello_hb.wav */
export const HELLO_HB = '[:phon arpa on][h<200,120>eh<100,130>l<100,130>o<300,140>_<200>]';
/** spike/run_spike.py (hello_us) */
export const HELLO_US = '[:phon arpa on] [:lang us] [hx<200,120>ehl<100,130>ow<300,140>]';
/** Pitch unit is Hz (FINDINGS §5): one sustained vowel per step, 100 → 250 Hz. */
export const PITCH_SCALE =
  '[:phon arpa on][' + [100, 125, 150, 175, 200, 225, 250].map((f) => `aa<400,${f}>`).join('') + '_<200>]';

/** The golden fixture the spike rendered golden_40.wav from (FINDINGS §8: 1,691 bytes, 40 marks). */
export const GOLDEN_FIXTURE = 'local/fixtures/breisheet-rishon.txt';
export const GOLDEN_MARKS = 40;

/** Mirrors spike/run_golden.py: drop '#' lines, strip trailing CR/LF, cut just before
 *  `[:index mark N]` and close with `[_<300>]`. */
export function goldenText(fixture: string, maxMark = GOLDEN_MARKS): string {
  const src = fixture.split(/(?<=\n)/).filter((l) => !l.startsWith('#')).join('').replace(/[\r\n]+$/, '');
  const m = src.indexOf(`[:index mark ${maxMark}]`);
  return m > 0 ? src.slice(0, m) + '[_<300>]' : src;
}

/** Genesis 1:1-3 (KJV, public domain) as US ARPABET (CMU dict via en2phon, l/y → lx/yx), one bracket per word,
 *  so DECtalk applies its own prosody; punctuation outside the brackets is spoken aloud. This Hebrew build has no English text front end: plain text is silent; only phonemes speak. */
export const GENESIS_EN = "[:phon arpa on] [:lang us] [ih n] [dh ax] [b ih g 'ih n ih ng] [g 'aa d] [k r iy 'ey t ax d] [dh ax] [hx 'eh v ax n] [ax n d] [dh ax] ['er th] . [ax n d] [dh ax] ['er th] [w 'aa z] [w ih th 'aw t] [f 'ao r m] , [ax n d] [v 'oy d] ; [ax n d] [d 'aa r k n ax s] [w 'aa z] [ax p 'aa n] [dh ax] [f 'ey s] ['ah v] [dh ax] [d 'iy p] . [ax n d] [dh ax] [s p 'ih r ax t] ['ah v] [g 'aa d] [m 'uw v d] [ax p 'aa n] [dh ax] [f 'ey s] ['ah v] [dh ax] [w 'ao t er z] . [ax n d] [g 'aa d] [s 'eh d] , [lx 'eh t] [dh 'eh r] [b 'iy] [lx 'ay t] : [ax n d] [dh 'eh r] [w 'aa z] [lx 'ay t] .";

export interface Preset { id: string; label: string; text?: string; url?: string }
export const GOLDEN_URL = '/__dectalk-dev/golden-40.txt';
export const PRESETS: Preset[] = [
  { id: 'hello', label: 'Hello (HB phonemes)', text: HELLO_HB },
  { id: 'pitch', label: 'Pitch scale 100–250 Hz', text: PITCH_SCALE },
  { id: 'golden', label: 'App header + Gen 1:1 opening (golden, 40 marks)', url: GOLDEN_URL },
  { id: 'us', label: 'US English phonemes', text: HELLO_US },
  { id: 'genesis-en', label: 'Genesis 1:1–3 in English (US phonemes, ~17 s)', text: GENESIS_EN },
];

/** Equality used to map an input to a pre-rendered WAV: exact, modulo line endings and outer space. */
export const normalizeText = (s: string) => s.replace(/\r\n?/g, '\n').trim();
