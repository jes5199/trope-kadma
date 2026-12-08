// tt-f6r: the About box (Toolbar "About"). Lists what the app ships from others and under which licence: the fonts
// (public/fonts/LICENSES/README.txt), the Culmus source offer (GPL 2 section 3), the SoundFont and the player that reads
// it (docs/THIRD-PARTY.md, public/soundfont), and DECtalk's research-only status (vendor/dectalk/README.md).
// OURS: the original's About box is vendor branding and registration; none of that is reproduced here.
import { useEffect, useRef } from 'preact/hooks';
import './tutor/tutor.css';

export interface Credit { name: string; use: string; licence: string; files: { label: string; href: string }[]; note?: string }

export const CREDITS: Credit[] = [
  { name: 'Ezra SIL', use: 'the Hebrew text', licence: 'SIL Open Font License 1.1',
    files: [{ label: 'licence', href: '/fonts/LICENSES/EzraSIL-OFL.txt' }] },
  { name: 'Stam Ashkenaz CLM (Culmus 0.140)', use: 'the STaM (scroll) text',
    licence: 'GNU GPL version 2 with the font exception',
    files: [{ label: 'licence', href: '/fonts/LICENSES/StamAshkenazCLM-LICENSE.txt' },
      { label: 'GPL 2', href: '/fonts/LICENSES/GNU-GPL-2.txt' }],
    note: 'The font is shipped unmodified. Its editable source (FontForge SFD) is in the Culmus source release at '
      + 'https://sourceforge.net/projects/culmus, offered under GPL 2 section 3.' },
  { name: 'Noto Music', use: 'the staff glyphs', licence: 'SIL Open Font License 1.1',
    files: [{ label: 'licence', href: '/fonts/LICENSES/NotoMusic-OFL.txt' }] },
  // one line per modified Ezra SIL font (public/fonts/LICENSES/README.txt; scripts/build-ink-fonts.py)
  ...([
    ['TT Ink Letters', 'the letters and vowels of a word with coloured trope marks', 'some glyph outlines removed'],
    ['TT Ink Marks', 'the coloured trope marks', 'some glyph outlines removed'],
    ['TT Ink Meteg', 'a meteg coloured apart from its trope mark', 'some glyph outlines removed'],
    ['TT Hebrew Centred', 'the pointed column of the STaM and Tropes view, the vowel under dalet and resh centred',
      'a positioning lookup added that moves the vowel below dalet and resh'],
    ['TT Ink Letters Centred', 'its letters and vowels under coloured trope marks', 'outlines removed and that lookup added'],
    ['TT Ink Marks Centred', 'its coloured trope marks', 'outlines removed and that lookup added'],
    ['TT Ink Meteg Centred', 'its meteg coloured apart', 'outlines removed and that lookup added'],
  ] as const).map(([name, use, how]): Credit => ({ name, use, licence: 'SIL Open Font License 1.1',
    files: [{ label: 'licence', href: '/fonts/LICENSES/EzraSIL-OFL.txt' }],
    note: `A modified version of Ezra SIL 2.51 (${how}), renamed as the licence requires.` })),
  { name: 'TimGM6mb', use: 'the instrument sounds (General MIDI SoundFont), by Tim Brechbill, with David Bolton’s 2010 fix',
    licence: 'GNU GPL version 2', files: [{ label: 'licence', href: '/soundfont/LICENSE-TimGM6mb.txt' }],
    note: 'Shipped unmodified; the SF2 file is its own source.' },
  { name: 'spessasynth_lib and spessasynth_core', use: 'the SoundFont player, by spessasus (with stb-vorbis and fflate)',
    licence: 'Apache License 2.0 (fflate: MIT)', files: [{ label: 'licence', href: '/soundfont/LICENSE-spessasynth.txt' }] },
  { name: 'DECtalk', use: 'the chanting voice', licence: 'Research use only',
    files: [],
    note: 'DECtalk is a trademark of Fonix. Its engine is used here under provisional permission from the rightsholders '
      + 'for a research spike; it is not licensed for redistribution.' },
];

/** The About box's content: the credits (also the start-up About box's, Splash.tsx). */
export function AboutCredits() {
  return (
    <>
      <p class="tt-melhelp-entry">This app uses the following components, each under its own licence.</p>
      {CREDITS.map((c) => (
        <div key={c.name} class="tt-about-credit">
          <p class="tt-melhelp-entry"><b>{c.name}</b>: {c.use}. <i>{c.licence}</i>
            {c.files.map((f) => <span key={f.href}> · <a href={f.href} target="_blank" rel="noopener">{f.label}</a></span>)}
          </p>
          {c.note && <p class="tt-melhelp-entry tt-about-note">{c.note}</p>}
        </div>
      ))}
    </>
  );
}

export function AboutBox({ onClose }: { onClose(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  const done = useRef(onClose);
  done.current = onClose;
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); done.current(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  return (
    <div class="tt-dialog-wrap">
      <div class="tt-melhelp tt-about" role="dialog" aria-modal="true" aria-label="About">
        <div class="tt-titlebar">About</div>
        <div class="tt-melhelp-list" tabIndex={0}><AboutCredits /></div>
        <div class="tt-buttons">
          <button type="button" ref={close} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
