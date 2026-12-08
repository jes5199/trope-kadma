import { render } from 'preact';
import { App } from './ui/App';
import './ui/styles.css';
import { trackVisualViewport } from './ui/visualViewport';
// Load the fonts now, not when the text first uses them (after the data has loaded): a face that finishes loading after
// the text is drawn makes the fit measure the whole reading again (ui/ReadingView.tsx refit; Tehillim Book 5: 1.3-2.5 s,
// tt-8hr Stage 3). index.html preloads the files.
// The ink fonts too (tt-1wg; the coloured-mark layers): their loading would also end in a refit. And the centred faces
// (tt-0id: the Tikkun's pointed column, .dr-centred): loaded on first use they measured the Tikkun again (tt-36l).
for (const f of ['20px "Ezra SIL"', '20px "Noto Music"', '20px "Stam Ashkenaz CLM"', '20px "TT Ink Letters"', '20px "TT Ink Marks"', '20px "TT Ink Meteg"',
  '20px "TT Hebrew Centred"', '20px "TT Ink Letters Centred"', '20px "TT Ink Marks Centred"', '20px "TT Ink Meteg Centred"']) document.fonts?.load?.(f).catch(() => {});
trackVisualViewport(); // the dialogs' place on a phone (tt-ri6s.16)
render(<App />, document.getElementById('app')!);
