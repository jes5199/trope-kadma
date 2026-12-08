// Candidate Hebrew faces for the M6 font test (fonts.html). Each is served locally from
// public/fonts (never a CDN) under a private alias ("FT ..."), so a face installed on the machine
// under its real name can never stand in for the file being tested. Licences: see
// public/fonts/candidates/licences/ and docs/UNICODE-DISPLAY.md, "Font test (M6 pre-work)".

export type Candidate = {
  id: string;
  label: string;
  /** CSS family alias used on the page; null = no web font (the browser's own fallback). */
  alias: string | null;
  url: string | null;
  format?: 'truetype' | 'opentype';
  licence: string;
  source: string;
};

export const CANDIDATES: Candidate[] = [
  { id: 'noto', label: 'Noto Serif Hebrew (app, current)', alias: 'FT Noto Serif Hebrew', url: '/fonts/NotoSerifHebrew-Regular.ttf', format: 'truetype', licence: 'OFL 1.1', source: 'github.com/notofonts/hebrew (the app\'s own file)' },
  { id: 'rashi', label: 'Noto Rashi Hebrew 1.007', alias: 'FT Noto Rashi Hebrew', url: '/fonts/candidates/NotoRashiHebrew-Regular.ttf', format: 'truetype', licence: 'OFL 1.1', source: 'github.com/notofonts/hebrew release NotoRashiHebrew-v1.007' },
  { id: 'ezra', label: 'Ezra SIL 2.51', alias: 'FT Ezra SIL', url: '/fonts/candidates/SILEOT.ttf', format: 'truetype', licence: 'OFL 1.1 (+ MIT for the layout logic)', source: 'software.sil.org/ezra (EzraSIL-2.51.zip)' },
  { id: 'ezrasr', label: 'Ezra SIL SR 2.51', alias: 'FT Ezra SIL SR', url: '/fonts/candidates/SILEOTSR.ttf', format: 'truetype', licence: 'OFL 1.1 (+ MIT for the layout logic)', source: 'software.sil.org/ezra (EzraSIL-2.51.zip)' },
  { id: 'tfrank', label: 'Taamey Frank CLM Medium', alias: 'FT Taamey Frank CLM', url: '/fonts/candidates/TaameyFrankCLM-Medium.ttf', format: 'truetype', licence: 'GPL 2 + font exception', source: 'culmus.sourceforge.io/taamim (TaameyFrankCLM.zip)' },
  { id: 'tdavid', label: 'Taamey David CLM Medium', alias: 'FT Taamey David CLM', url: '/fonts/candidates/TaameyDavidCLM-Medium.ttf', format: 'truetype', licence: 'GPL 2 + font exception', source: 'culmus.sourceforge.io/taamim (TaameyDavidCLM.zip)' },
  { id: 'frank', label: 'Frank Ruehl CLM Medium (Culmus 0.140)', alias: 'FT Frank Ruehl CLM', url: '/fonts/candidates/FrankRuehlCLM-Medium.otf', format: 'opentype', licence: 'GPL 2 + font exception', source: 'sourceforge.net/projects/culmus 0.140' },
  { id: 'cardo', label: 'Cardo 1.04', alias: 'FT Cardo', url: '/fonts/candidates/Cardo104s.ttf', format: 'truetype', licence: 'OFL 1.1', source: 'scholarsfonts.net (cardo104.zip)' },
  { id: 'keter', label: 'Keter YG Medium', alias: 'FT Keter YG', url: '/fonts/candidates/KeterYG-Medium.ttf', format: 'truetype', licence: 'GPL 2 + font exception (+ MIT layout logic)', source: 'culmus.sourceforge.io/taamim (KeterYG.zip)' },
  { id: 'system', label: 'System fallback (no web font)', alias: null, url: null, licence: 'n/a', source: 'the browser\'s generic serif' },
];

/** CSS font-family for a candidate's cells. The system column names only the generic family. */
export const familyOf = (c: Candidate): string => (c.alias ? `"${c.alias}", serif` : 'serif');

export function fontFaceCss(): string {
  return CANDIDATES.filter((c) => c.alias && c.url)
    .map((c) => `@font-face { font-family: "${c.alias}"; src: url("${c.url}") format("${c.format}"); font-display: block; }`)
    .join('\n');
}
