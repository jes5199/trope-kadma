import { render } from 'preact';
import { isInfoPath, READ_HOME } from './base';
import { loadPickerPrefs } from '../ui/pickerPrefs';
import { onQuery, thisWeekRow, todayAbs, todayStep } from './week';
import { formatPickerDate } from '../core/calendar/hebrew';
import { applyFixWhen } from './fixWhen';
import { setupInfoPlay } from './infoPlay';
import { setPhrased } from './phrases';
import './mobile.css';

// The info page is mobile.html's static #info (so a plain fetch of `/` shows its text): shown on its addresses, removed
// on the reader's, which loads the reader alone.
const info = document.getElementById('info');
if (isInfoPath(location.pathname)) {
  if (info) { info.hidden = false; weekLine(info); try { applyFixWhen(info); } catch { /* the build's date stands */ } setupInfoPlay(info); }
} else {
  info?.remove();
  document.fonts?.load?.('20px "Ezra SIL"').catch(() => {});
  void import('./App').then(({ App }) => render(<App />, document.getElementById('app')!));
}

/** Under the "Open this week's reading" button, in-app only (not in the static HTML, so not in the approved text that
 *  tests/unit/mobile-info.test.ts pins): this week's reading and its Shabbat's date (week.ts R-WEEK-COMING-SHABBAT), from the calendar the reader opens it by. */
function weekLine(root: HTMLElement) {
  try {
    const today = todayAbs(), locale = loadPickerPrefs().locale;
    const w = thisWeekRow(today, locale);
    const open = root.querySelector('.m-info-open');
    if (!w || !open) return;
    const p = document.createElement('p');
    p.className = 'm-info-week';
    p.setAttribute('aria-label', `This week's reading: ${w.row.label}, ${w.date}`);
    p.textContent = `${w.row.label} · ${w.date}`;
    open.after(p);
    // a day with a reading of its own (a holiday, Rosh Chodesh, a fast; week.ts todayStep: never on Shabbat, when this
    // week's reading is today's): "Today: Chanukah Day 5" too, above the week's button, opening that day's reading (READ_HOME?on=<today>)
    const t = todayStep(today, locale);
    if (!t) return;
    const a = document.createElement('a');
    a.className = 'm-info-today';
    a.href = `${READ_HOME}?${onQuery(today)}`;
    a.setAttribute('aria-label', `Open today's reading: ${t.name}, ${formatPickerDate(today)}`);
    // a row (R-CHIP-COLUMNS): the dot, "Today:", then the name in its own column, wrapping between phrases (phrases.ts
    // R-LABEL-PHRASES) inside it: "Chanukah Day 6 / (Rosh Chodesh)", never under "Today:". The space between "Today:"
    // and the name is a text node (dropped from the flex layout) so the chip's text stays "Today: Chanukah Day 6 (Rosh Chodesh)".
    // R-CHIP-LEFT (jes, 2026-12-11: "maybe it wants to be left justified"): the row starts at the chip's left padding,
    // short names too (mobile.css), so the name column's unused width after a balanced wrap is trailing space at the
    // right, never a gap inside the group: R-CHIP-COLUMNS's hugLines (shrinking the name to its widest line, for centring) is gone.
    const dot = document.createElement('span');
    dot.className = 'm-info-today-dot';
    dot.setAttribute('aria-hidden', 'true');
    const tag = document.createElement('span');
    tag.className = 'm-info-today-tag';
    tag.textContent = 'Today:';
    const label = document.createElement('span');
    label.className = 'm-info-today-label';
    setPhrased(label, t.name);
    a.append(dot, tag, ' ', label);
    open.before(a); // above the week's button (jes: today's first)
  } catch { /* the line is a nicety: the page stands without it */ }
}

