// End-to-end check of M8 (the Tutor and Melody Help) in Playwright's cached headless Chromium (the real DECtalk engine).
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5189 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m8-tutor-e2e.ts [baseUrl] [--shots]
// Checks (shots/tutor/*.png, shots/melodyhelp/*.png, shots/tutor/lessons-all-sets.md):
//  A. Toolbar "Tutor" opens "Select a training option": six tutorials, none chosen and no lessons on the first open
//     (R-TUTOR-DLG-KEEP); Torah Tutorial lists 27 lessons in two columns (14 + 13), Tips chosen; Haftarah 39, Tehillim 11.
//  B. Open "Etnachta Phrases": a full-width LESSON page, placeholders filled (ETNACHTA, the Hebrew name), sanitised (no
//     script/style/link elements, no on* attributes), Prev/Next in the lesson controls.
//  C. Next → "The melody of Etnachta trope phrases" (hidden in the dialog): the page on the left, "Torah Tutorial: Etnachta
//     Phrases", the line מרכא טפחא מנח אתנחתא, the staff; Play chants through the engine and the grey box follows the
//     sung word; Stop; "Next exercise" changes the line.
//  D. Next → the Etnachta test: four boxes with marks, no staff; Play reveals the names and the staff, and chants.
//  E. Prev walks back through the hidden pages to "Etnachta Phrases".
//  F. Melody Help ▾ lists 32 Torah entries, "NAME: description" ("SEPHARDIC - YERUSHALMI:" with none); Close closes it;
//     on a Haftarah reading it lists Haftarah's set.
//  G. Batch m591: Tips has the exercise panel with Play and Stop only, Prev greyed; the blessing's first-open dialog,
//     its captions and its eight lines. UNVERIFIED in a browser at the time of writing (no "browser go").
// With --shots, writes docs/evidence/m8-*.png (ours) and m8-side-*.png (the original's shot beside ours).
// Exits non-zero on any failure.
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices, unseeded } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error(`no cached Chromium under ${root}`);
}

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5189';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
const letters = (s: string) => s.replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim();
type Stats = { sung: { key: string }[]; chunks: number; head: string; marks: number };
const stats = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__chant ?? null))) as Promise<Stats | null>;

/** Ours, and the original's shot beside it (both scaled to the same height), as one PNG. */
async function side(orig: string, ours: string, out: string) {
  if (!shots || !fs.existsSync(orig)) return;
  const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const p = await browser.newPage({ viewport: { width: 2000, height: 900 } });
  await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
    <figure style="margin:0"><img src="${b64(orig)}" style="height:820px"><figcaption>original: ${path.basename(orig)}</figcaption></figure>
    <figure style="margin:0"><img src="${b64(ours)}" style="height:820px"><figcaption>ours: ${path.basename(ours)}</figcaption></figure></body>`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
}
async function shot(page: Page, name: string, orig?: string) {
  if (!shots) return;
  const f = path.join(EVID, `m8-${name}.png`);
  await page.screenshot({ path: f });
  if (orig) await side(path.join(ORIG, orig), f, path.join(EVID, `m8-side-${name}.png`));
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);

  // ---- A. the dialog
  await section('A dialog', async () => {
    await page.click('.toolbar button:has-text("Tutor")');
    await page.waitForSelector('.tt-dialog', { timeout: 15000 });
    const setNames = await page.$$eval('.tt-dialog input[name="tt-set"]', (els) => els.map((e) => e.parentElement!.textContent!.trim()));
    check(JSON.stringify(setNames) === JSON.stringify(['Torah Tutorial', 'Haftarah Tutorial', 'Esther Tutorial', 'Eichah Tutorial',
      'Ruth/Koheles/Shir Hashirim Tutorial', 'Tehillim Tutorial']), 'six tutorials, as list-torah.png', setNames);
    // R-TUTOR-DLG-KEEP (reference msg 50739, 0-tutor-dialog-on-open.png; built in 8a26698, merge dc6b4a4): the first open
    // shows no tutorial chosen and no lessons; picking a tutorial selects its first lesson, Tips (b5, reference msg 50921).
    const firstOpen = { sets: await page.locator('.tt-dialog input[name="tt-set"]:checked').count(), lessons: await page.locator('.tt-lessons label').count() };
    check(firstOpen.sets === 0 && firstOpen.lessons === 0, 'first open: no tutorial chosen, no lessons (R-TUTOR-DLG-KEEP)', firstOpen);
    await page.click('.tt-dialog label:has-text("Torah Tutorial") input');
    const cols = await page.$$eval('.tt-lessons .tt-col', (cs) => cs.map((c) => Array.from(c.querySelectorAll('label')).map((l) => l.textContent!.trim())));
    check(cols[0].length === 14 && cols[1].length === 13, 'Torah: 27 lessons, 14 + 13 (column-major)', cols.map((c) => c.length));
    check(cols[0][0] === 'Tips' && cols[0][13] === 'Segol Phrases' && cols[1][0] === 'Advanced Zakef Katon Phrases' && cols[1][12] === 'Major Trope combinations',
      'Torah columns start and end as in list-torah.png', [cols[0][0], cols[0][13], cols[1][0], cols[1][12]]);
    check(!cols.flat().includes('The melody of Etnachta trope phrases'), 'hidden lessons are not listed', null);
    check(await page.isChecked('.tt-lessons input >> nth=0'), 'Tips is chosen first', null);
    await shot(page, 'dialog-torah', 'tutor/list-torah.png');
    await page.click('.tt-dialog label:has-text("Haftarah Tutorial") input');
    check(await page.locator('.tt-lessons label').count() === 39, 'Haftarah lists 39', await page.locator('.tt-lessons label').count());
    await shot(page, 'dialog-haftarah', 'tutor/list-haftarah.png');
    await page.click('.tt-dialog label:has-text("Tehillim Tutorial") input');
    check(await page.locator('.tt-lessons label').count() === 11, 'Tehillim lists 11', await page.locator('.tt-lessons label').count());
    await page.click('.tt-dialog label:has-text("Torah Tutorial") input');
  });

  // ---- B. the lesson page
  await section('B lesson', async () => {
    await page.click('.tt-lessons label:has-text("Etnachta Phrases") input');
    await page.click('.tt-dialog button:has-text("Open")');
    await page.waitForSelector('.tutor .tt-page-body', { timeout: 15000 });
    const mode = await page.getAttribute('.tutor', 'data-mode');
    check(mode === 'LESSON' && await page.locator('.tutor.tt-full').count() === 1 && await page.locator('.tt-right').count() === 0,
      'Etnachta Phrases is a full-width LESSON page', mode);
    const text = await page.textContent('.tt-page-body') ?? '';
    check(/^\s*ETNACHTA phrases/.test(text), 'its title, with %ETNACHTA% filled in', text.slice(0, 40));
    check(!/%[A-Z_]+%/.test(text), 'no placeholder is left', text.match(/%[A-Z_]+%/g));
    const heb = await page.$$eval('.tt-page-body .tt-heb', (els) => els.map((e) => e.textContent ?? ''));
    check(heb.length > 0 && letters(heb[0]) === 'אתנחתא', '%HEB_CHARS_ETNACHTA% drawn as אֶתְנַחְתָּא', heb.slice(0, 2));
    const unsafe = await page.$$eval('.tt-page-body script, .tt-page-body style, .tt-page-body link, .tt-page-body meta, .tt-page-body [onclick], .tt-page-body [onload]', (e) => e.length);
    check(unsafe === 0, 'sanitised: no script, style, link, meta or handlers', unsafe);
    check(await page.isDisabled('.tt-ctl.prev') === false && await page.isEnabled('.tt-ctl.next'), 'Prev and Next are there', null);
    await shot(page, 'etnachta-lesson', 'tutor/torah-1-etnachta-lesson.png');
  });

  // ---- C. the example (FLASHCARD)
  await section('C example', async () => {
    await page.click('.tt-ctl.next');
    await page.waitForFunction(() => document.querySelector('.tutor')?.getAttribute('data-lesson') === 'The melody of Etnachta trope phrases');
    await page.waitForSelector('.tt-line .tt-w', { timeout: 15000 });
    check(await page.getAttribute('.tutor', 'data-mode') === 'FLASHCARD' && await page.locator('.tutor.tt-split').count() === 1, 'a FLASHCARD page: text left, exercise right', null);
    check((await page.textContent('.tt-heading'))?.trim() === 'Torah Tutorial: Etnachta Phrases', 'the heading names the listed lesson', await page.textContent('.tt-heading'));
    const line = letters(await page.textContent('.tt-line') ?? '');
    check(line === 'מרכא טפחא מנח אתנחתא', 'the first exercise: MERCHA TIPCHA MUNACH ETNACHTA (torah-2)', line);
    await page.waitForSelector('.tt-staff svg', { timeout: 15000 });
    check(await page.locator('.tt-staff svg').count() > 0, 'the staff is shown for the example', null);
    const lyrics = await page.$$eval('.tt-staff svg text', (t) => t.map((x) => x.textContent ?? '').join(' '));
    check(/cha/.test(lyrics) && /ta/.test(lyrics), 'the staff carries the names as lyrics', lyrics.slice(0, 80));
    check(await page.locator('.tt-w.sel').getAttribute('data-key') === '0.0', 'the first word is boxed before Play', null);
    await shot(page, 'etnachta-example', 'tutor/torah-2-etnachta-example.png');

    // Watch the grey box in the DOM while chanting (the player's own log alone would not show the panel follows).
    await page.evaluate(() => {
      const w = window as unknown as { __ttSel: string[]; __ttT: number };
      w.__ttSel = [];
      w.__ttT = window.setInterval(() => {
        const k = document.querySelector('.tt-w.sel')?.getAttribute('data-key');
        if (k && w.__ttSel[w.__ttSel.length - 1] !== k) w.__ttSel.push(k);
      }, 40);
    });
    await page.click('.tt-ctl.play');
    await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 3, null, { timeout: 120000 });
    await page.waitForTimeout(300);
    const domSel = await page.evaluate(() => {
      const w = window as unknown as { __ttSel: string[]; __ttT: number };
      clearInterval(w.__ttT);
      return w.__ttSel;
    });
    check(domSel.includes('0.1') && domSel.includes('0.2'), 'the grey box in the panel follows the sung word', domSel);
    const s = (await stats(page))!;
    const keys = [...new Set(s.sung.map((x) => x.key))];
    check(keys.length >= 3 && keys[0] === '0.0', 'Play chants through the engine and the highlight moves word by word', keys);
    check(/\[:rate|\[:volume/.test(s.head), 'a real speak() string was sent', s.head.slice(0, 60));
    const box = await page.$$eval('.tt-w.sel', (e) => e.map((x) => (x as HTMLElement).dataset.key));
    check(box.length === 1, 'exactly one word boxed while chanting', box);
    check(await page.locator('.tt-staff rect').count() > 0, 'the staff shows the sung note', null);
    await page.click('.tt-ctl.stop');
    await page.waitForFunction(() => !document.querySelector('.tt-ctl.play')?.hasAttribute('disabled'), null, { timeout: 15000 });
    check(true, 'Stop ends the chant (Play enabled again)', null);

    // What the app guarantees (core/tutor/exercises.ts nextExercise): each Next picks uniformly among the OTHER lines,
    // never the one shown; repeats two steps apart are legal (A,B,A,B,A). So: every Next changes the line, and over the
    // presses more than one other line shows up. (It used to demand 3 distinct, which a legal draw failed: tt-gp73.)
    const seen = new Set<string>([line]);
    const ids = new Set<string>([await page.getAttribute('.tt-line', 'data-exercise') ?? '']);
    const steps: { from: string | null; to: string | null }[] = [];
    for (let k = 0; k < 4; k++) {
      const before = await page.getAttribute('.tt-line', 'data-exercise');
      await page.click('.tt-ctl.nextex');
      await page.waitForFunction((b) => document.querySelector('.tt-line')?.getAttribute('data-exercise') !== b, before, { timeout: 5000 })
        .catch(() => undefined);
      const after = await page.getAttribute('.tt-line', 'data-exercise');
      steps.push({ from: before, to: after });
      ids.add(after ?? '');
      seen.add(letters(await page.textContent('.tt-line') ?? ''));
    }
    check(steps.every((x) => x.to !== null && x.to !== x.from), 'each Next exercise shows a line other than the one before', steps);
    check(ids.size >= 2 && seen.size >= 2, 'Next exercise changes the line (more than one line over the presses)', [...seen]);
    await shot(page, 'etnachta-next-exercise', 'tutor/torah-2b-etnachta-example-next-exercise.png');
  });

  // ---- D. the test (TWOLINE)
  await section('D test', async () => {
    await page.click('.tt-ctl.next');
    await page.waitForFunction(() => document.querySelector('.tutor')?.getAttribute('data-lesson') === 'Etnachta phrase trope symbol exercises');
    await page.waitForSelector('.tt-line .tt-box', { timeout: 15000 });
    const boxes = await page.locator('.tt-box').count();
    const marks = await page.$$eval('.tt-box .tt-mk', (e) => e.map((x) => [...(x.textContent ?? '')].filter((c) => c >= '֑' && c <= '֯').join('')));
    check(boxes === 4 && JSON.stringify(marks) === JSON.stringify(['֥', '֖', '֣', '֑']), 'four boxes carrying mercha, tipcha, munach, etnachta (torah-3)', marks);
    check(await page.locator('.tt-w').count() === 0 && await page.locator('.tt-staff svg').count() === 0, 'no names and no staff before Play', null);
    await shot(page, 'etnachta-test', 'tutor/torah-3-etnachta-test.png');
    await page.evaluate(() => { if (window.__chant) window.__chant.sung = []; });
    await page.click('.tt-ctl.play');
    await page.waitForSelector('.tt-line .tt-w', { timeout: 15000 });
    check(await page.locator('.tt-box').count() === 0, 'Play replaces the boxes with the names', null);
    check(letters(await page.textContent('.tt-line') ?? '') === 'מרכא טפחא מנח אתנחתא', 'the revealed names', letters(await page.textContent('.tt-line') ?? ''));
    await page.waitForSelector('.tt-staff svg', { timeout: 15000 });
    check(true, 'the staff appears on Play', null);
    await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 2, null, { timeout: 120000 });
    check(true, 'and the phrase is chanted', (await stats(page))!.sung.slice(0, 4));
    await page.waitForFunction(() => !document.querySelector('.tt-ctl.play')?.hasAttribute('disabled'), null, { timeout: 120000 });
    check(await page.locator('.tt-w').count() === 4, 'the names stay revealed after the chant', null);
    await shot(page, 'etnachta-test-after-play', 'tutor/torah-3b-etnachta-test-after-play.png');
    // Next exercise is a random OTHER line (nextExercise never repeats the current one). 2C.TXT's second line is a test of
    // one trope (%92 alone): it shows its name word, not a box (panelView, reference msg 50739), so a wait for a box hung on
    // it, one draw in five (tt-kdb). Wait for the line to change, judge what it is; on the lone-name line, once more
    // (it cannot come up twice running) so the boxes' return is always checked.
    const nextLine = async () => {
      const before = await page.getAttribute('.tt-line', 'data-exercise');
      await page.click('.tt-ctl.nextex');
      await page.waitForFunction((b) => document.querySelector('.tt-line')?.getAttribute('data-exercise') !== b, before, { timeout: 15000 });
      return { boxes: await page.locator('.tt-line .tt-box').count(), names: await page.locator('.tt-line .tt-w').count(),
        line: letters(await page.textContent('.tt-line') ?? ''), staff: await page.locator('.tt-staff svg').count() };
    };
    let nx = await nextLine();
    if (nx.boxes === 0) {
      check(nx.names === 1 && nx.line === 'אתנחתא' && nx.staff === 0, 'Next exercise on the one-trope test: its name word, no box and no staff', nx);
      nx = await nextLine();
    }
    check(nx.boxes >= 2 && nx.names === 0 && nx.staff === 0, 'Next exercise hides the names and the staff again', nx);
  });

  // ---- E. Prev
  await section('E prev', async () => {
    await page.click('.tt-ctl.prev');
    await page.click('.tt-ctl.prev');
    await page.waitForFunction(() => document.querySelector('.tutor')?.getAttribute('data-lesson') === 'Etnachta Phrases');
    check(true, 'Prev walks back through the hidden pages', null);
  });

  // ---- F. Melody Help
  await section('F melody help', async () => {
    const openHelp = async () => {
      await page.mouse.move(5, 600);
      await page.locator('.toolbar button', { hasText: 'What you hear' }).hover();
      await page.waitForSelector('.hear-panel', { timeout: 5000 });
      await page.click('.hear-panel button:has-text("Melody Help")');
      await page.waitForSelector('.tt-melhelp', { timeout: 5000 });
    };
    await openHelp();
    const t = await page.$$eval('.tt-melhelp-entry', (e) => e.map((x) => x.textContent ?? ''));
    check(t.length === 32, '32 Torah entries', t.length);
    check(t[0] === 'ASHKENAZIC - COMMON MELODY: A common style used in many Chabad and other synagogues.', 'the first, as torah-p01', t[0]);
    check(t.includes('SEPHARDIC - YERUSHALMI:'), 'an empty description shows as "NAME:"', null);
    check((await page.textContent('.tt-melhelp .tt-titlebar'))?.trim() === 'Melody descriptions', 'titled "Melody descriptions"', null);
    await shot(page, 'melodyhelp-torah', 'melodyhelp/torah-p01.png');
    await page.click('.tt-melhelp button:has-text("Close")');
    check(await page.locator('.tt-melhelp').count() === 0, 'Close closes it', null);
    await page.goto(`${base}/#Noach/10/R1`);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    await openHelp();
    const h = await page.$$eval('.tt-melhelp-entry', (e) => e.map((x) => x.textContent ?? ''));
    check(h[0] === 'ASHKENAZIC - COMMON MELODY: A common and traditional East European melody.' && h[1] === 'ASHKENAZIC - ROSOWSKY: A traditional melody of East European origin.',
      'a Haftarah reading lists Haftarah\'s melodies (haftarah-p01)', h.slice(0, 2));
    await shot(page, 'melodyhelp-haftarah', 'melodyhelp/haftarah-p01.png');
    await page.keyboard.press('Escape');
  });

  // ---- G. batch m591 (reference msg 50602): Tips, 16B, the blessing and its first-open dialog
  await section('G m591', async () => {
    const openLesson = async (set: string, name: string, pg: Page = page) => {
      const page = pg;
      await page.locator('.toolbar button', { hasText: 'Tutor' }).click();
      await page.waitForSelector('.tt-dialog', { timeout: 15000 });
      await page.click(`.tt-dialog label:has-text("${set}") input`);
      await page.locator('.tt-lessons label', { hasText: name }).first().locator('input').click();
      await page.click('.tt-dialog button:has-text("Open")');
      await page.waitForFunction((n) => document.querySelector('.tutor')?.getAttribute('data-lesson') === n, name);
    };
    await openLesson('Torah Tutorial', 'Tips');
    await page.waitForSelector('.tt-line .tt-w', { timeout: 15000 });
    check(await page.locator('.tt-right').count() === 1 && await page.locator('.tt-ctl.nextex').count() === 0,
      'Tips (LESSON with R1): the exercise panel, Play and Stop, no Next exercise (torah-tips.png)', null);
    check(await page.isDisabled('.tt-ctl.prev'), 'Tips: Prev is greyed', null);
    await shot(page, 'm591-tips', 'tutor/m591/torah-tips.png');
    // The blessing's first open, in a FRESH browser context (empty localStorage: a real first open; deleting the key
    // from the running app is a no-op, its prefs are in memory and saved back).
    // unseeded: a truly fresh profile, so the reading's own first-open box shows (lib/e2e-prefs.ts)
    const fresh = await unseeded(browser).newPage({ viewport: { width: 1600, height: 1200 } });
    fresh.on('pageerror', (e) => errors.push(e.message));
    try {
      await fresh.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
      await fresh.waitForSelector('.hebrew .w', { timeout: 30000 });
      const stored = () => fresh.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs') ?? '{}').styles ?? {});
      check(!('TorahBlessing' in await stored()), 'fresh context: no TorahBlessing style yet (the first-open state)', await stored());
      // The reading's own first-open box comes first (reference batch 17, 3-notice-torah.png): OK it.
      await fresh.waitForSelector('.tt-msgbox', { timeout: 15000 });
      const torahDlg = (await fresh.textContent('.tt-msgbox')) ?? '';
      check(torahDlg.includes('You have not yet set a melody style for Torah. The "Ashkenazic - Common Melody" style has been set for you.'),
        "the reading's first-open box (b17 3-notice-torah.png)", torahDlg.slice(0, 120));
      await fresh.click('.tt-msgbox button');
      // not every lesson TYPE pops it: the Haftarah tutorial opened on a Torah reading does not
      await openLesson('Haftarah Tutorial', 'Introduction', fresh);
      await fresh.waitForTimeout(500);
      check(await fresh.locator('.tt-msgbox').count() === 0, 'a Haftarah lesson pops no first-open dialog', null);
      await openLesson('Torah Tutorial', 'Blessing before Torah reading', fresh);
      await fresh.waitForSelector('.tt-msgbox', { timeout: 15000 });
      const dlg = (await fresh.textContent('.tt-msgbox')) ?? '';
      check(dlg.includes('You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you.'),
        'the first-open dialog (blessing-melody-dialog.png)', dlg.slice(0, 120));
      // it takes the focus (and its keys) in an effect after its first paint (tt-kdb, as calendar's focus return): wait 5 s
      await fresh.waitForFunction(() => document.activeElement?.textContent === 'OK', null, { timeout: 5000 }).catch(() => null);
      check(await fresh.evaluate(() => document.activeElement?.textContent) === 'OK', 'the dialog takes focus (OK)', null);
      await fresh.keyboard.press('Tab');
      check(await fresh.evaluate(() => !!document.activeElement?.closest('.tt-msgbox')), 'Tab stays inside the dialog', null);
      await shot(fresh, 'm591-blessing-dialog', 'tutor/m591/blessing-melody-dialog.png');
      await fresh.keyboard.press('Escape');
      check(await fresh.locator('.tt-msgbox').count() === 0 && await fresh.locator('.tutor').count() === 1,
        'Escape closes the dialog only, not the lesson', null);
      check((await stored()).TorahBlessing === 'Ashkenazic - Binder', 'the style is stored, so it pops once', await stored());
      await fresh.waitForSelector('.tt-line .tt-w', { timeout: 15000 });
      const caps = await fresh.$$eval('.tt-caption', (e) => e.map((x) => x.textContent ?? ''));
      check(JSON.stringify(caps) === JSON.stringify(['{Congregation chants:}', '{Reader repeats:}', '{Reader continues:}']), 'the captions, shown', caps);
      check(await fresh.locator('.tt-row').count() === 8, 'eight Hebrew lines (blessing-before.png)', await fresh.locator('.tt-row').count());
      await shot(fresh, 'm591-blessing', 'tutor/m591/blessing-before.png');
    } finally {
      await fresh.close();
    }
  });

  check(errors.length === 0, 'no page errors', errors.slice(0, 5));
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall M8 checks passed');
