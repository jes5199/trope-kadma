import { render } from 'preact';
import { isInfoPath } from './base';
import { loadPickerPrefs } from '../ui/pickerPrefs';
import { thisWeekRow, todayAbs } from './week';
import './mobile.css';

// The info page is mobile.html's static #info (so a plain fetch of `/` shows its text): shown on its addresses, removed
// on the reader's, which loads the reader alone.
const info = document.getElementById('info');
if (isInfoPath(location.pathname)) {
  if (info) { info.hidden = false; weekLine(info); }
} else {
  info?.remove();
  document.fonts?.load?.('20px "Ezra SIL"').catch(() => {});
  void import('./App').then(({ App }) => render(<App />, document.getElementById('app')!));
}

/** Under the "Open this week's reading" button, in-app only (not in the static HTML, so not in the approved text that
 *  tests/unit/mobile-info.test.ts pins): this week's reading and its date, from the calendar the reader opens it by. */
function weekLine(root: HTMLElement) {
  try {
    const row = thisWeekRow(todayAbs(), loadPickerPrefs().locale);
    const open = root.querySelector('.m-info-open');
    if (!row || !open) return;
    const p = document.createElement('p');
    p.className = 'm-info-week';
    p.setAttribute('aria-label', `This week's reading: ${row.label}, ${row.dates}`);
    p.textContent = `${row.label} · ${row.dates}`;
    open.after(p);
  } catch { /* the line is a nicety: the page stands without it */ }
}
