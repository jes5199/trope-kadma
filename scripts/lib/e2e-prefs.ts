// The e2e scripts' shared answer to the first-open style notice (reference batch 17 item 3): on a fresh profile the app
// opens a reading with an OK box ("You have not yet set a melody style for Torah. …") that blocks every click until
// it is dismissed. A script that is not about that box wraps its browser once:
//   const browser = acknowledgeStyleNotices(await chromium.launch(…));
// Every page and context it makes then starts with each reading TYPE's style already set to the app's own default
// (as if the box had been OKed), so nothing is shown and the chant is the same. Only TYPEs with no style yet are
// filled, on every navigation: a script's own prefs, or a style it changes, win.
// The blessing TYPEs (TorahBlessing, HaftarahBlessing) are NOT seeded: their lesson dialog stays testable.
// A script that tests the reading's box itself takes a page from unseeded(browser).
import type { Browser } from 'playwright-core';

/** The app's defaults per reading TYPE (src/core/melody/styles.ts OBSERVED_DEFAULTS; HiHoliday: its first style). */
export const SEEDED_STYLES: Readonly<Record<string, string>> = {
  Torah: 'Ashkenazic - Common Melody',
  Haftarah: 'Ashkenazic - Common Melody',
  HiHoliday: 'Ashkenazic - Binder Hi Holiday (Mod)',
  Esther: 'Ashkenazic - Binder: No detours ',
  Eichah: 'Ashkenazic - Spiro',
  'Ruth-Koheles-ShirHashirim': 'Ashkenazic - Spiro',
  Tehillim: 'Sephardic - Syrian',
};

/** Runs in the page before the app: fills the missing reading TYPEs in tt.prefs.styles. */
function seed(styles: Record<string, string>) {
  let o: Record<string, unknown> = {};
  try { o = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}') ?? {}; } catch { o = {}; }
  const have = o.styles && typeof o.styles === 'object' && !Array.isArray(o.styles) ? o.styles as Record<string, string> : {};
  localStorage.setItem('tt.prefs', JSON.stringify({ ...o, styles: { ...styles, ...have } }));
}

/** Runs in the page before the app: every requestAnimationFrame callback runs at least `ms` late (E2E_SLOW_FRAMES). */
function slowFrames(ms: number) {
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  const late = new Map<number, ReturnType<typeof setTimeout>>();
  window.requestAnimationFrame = (cb) => {
    const id = raf((t) => { late.set(id, setTimeout(() => { late.delete(id); cb(t); }, ms)); });
    return id;
  };
  window.cancelAnimationFrame = (id) => { caf(id); clearTimeout(late.get(id)); late.delete(id); };
}

/** E2E_SLOW_FRAMES=<ms> (a race finder, never in the sweep): frames come late, and so Preact's after-paint work (its
 *  useEffects and, in Preact 11, their cleanups at unmount) waits for its 100 ms fallback timer, as on a loaded box. A
 *  read that races an effect then fails more often (tt-kdb: calendar's focus return, 2 of 13 runs at 150 ms under 3
 *  CPU burners). */
const SLOW_FRAMES = Number(process.env.E2E_SLOW_FRAMES ?? 0);

const originals = new WeakMap<Browser, Pick<Browser, 'newPage' | 'newContext'>>();

export function acknowledgeStyleNotices(browser: Browser): Browser {
  const newPage = browser.newPage.bind(browser);
  const newContext = browser.newContext.bind(browser);
  originals.set(browser, { newPage, newContext });
  browser.newPage = async (...a: Parameters<Browser['newPage']>) => {
    const p = await newPage(...a);
    await p.addInitScript(seed, { ...SEEDED_STYLES });
    return p; // (its context came from the newContext below: slowed there, once)
  };
  browser.newContext = async (...a: Parameters<Browser['newContext']>) => {
    const c = await newContext(...a);
    await c.addInitScript(seed, { ...SEEDED_STYLES });
    if (SLOW_FRAMES > 0) await c.addInitScript(slowFrames, SLOW_FRAMES);
    return c;
  };
  return browser;
}

/** The browser's own newPage / newContext, without the seeding (for a test of the first-open box itself). */
// Not the bound original newPage: Playwright's Browser.newPage calls this.newContext(), the seeding one (tt-g6v). The
// page is made in an unseeded context of its own, closed with the page (as Browser.newPage's owned context).
export const unseeded = (browser: Browser): Pick<Browser, 'newPage' | 'newContext'> => {
  const o = originals.get(browser);
  if (!o) return browser;
  return {
    newContext: o.newContext,
    newPage: async (options?: Parameters<Browser['newPage']>[0]) => {
      const c = await o.newContext(options);
      const p = await c.newPage();
      p.once('close', () => { c.close().catch(() => undefined); }); // the browser may already be closing
      return p;
    },
  };
};
