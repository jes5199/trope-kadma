// End-to-end check of M5 part 3 in Playwright's cached headless Chromium (the real emulator engine for the Play checks).
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5196 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m5-panel-e2e.ts [baseUrl] [--shots]
// Checks (docs/OBSERVED.md batches 6, 7, 9):
//  A. "What you hear" panel (tt-4t4): opens on pointer-over, closes when the pointer leaves (also after a drop-down
//     choice); Escape closes it and focuses its button; the observed labels,
//     defaults and lists; the Melody list is the type's styles in file order; Melody Help opens its dialog; the one "(effect pending)" hint;
//     choices persist across a reload.
//  B. Play: "Sing or Speak words" off sends `[:Vol att 0]` (the original's, OBSERVED batch 12); the Instr. bus is 0 until "Play instrument
//     accompaniment" is ticked; MIDI Instrument picks the timbre family at the next Play. B2: unticked starts no
//     oscillator; ticked, Gen 1:1's first instrument notes are 415.3 415.3 466.2 Hz (sung pitch + 12 semitones).
//  C. Paragraph layout (tt-wi9, tt-9rc): Eichah and Ruth one paragraph at the original's fixed 28px (not fitted: the
//     original's paragraph size is the same at every column width), justified; Esther keeps its lines, fitted, larger.
//  D. No ~yN repeat (tt-kwx): Ruth Ch. 4 ends at 4:22 in both panes.
//  F. Batch 10: Eichah's R2 (5:21) rides on the Ch. 5 tab after a "continues" label; haftarah section headings
//     (Shavuot Day 2 R2NOTE, Shabbat HaGadol R2).
//  E. Maftir tab: "(Reading continues with an earlier verse:)" and the boxed מפטיר in the right margin (B'reisheet);
//     Simchat Torah has the Maftir tab (tt-kmn), with the label and without the notice.
// With --shots, writes docs/evidence/m5-whatyouhear.png, m5-eichah-paragraph.png, m5-maftir-display.png.
// Exits non-zero on any failure.
import { chromium, firefox, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5196';
const shots = process.argv.includes('--shots');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const B = encodeURIComponent("B'reisheet");
/** Runs one section; an exception (a selector that never appears) is a FAIL of that section, and the next still runs. */
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

async function open(page: Page, hash: string) {
  await page.goto(`${base}/${hash}`);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
}
const hearBtn = (page: Page) => page.locator('.toolbar button', { hasText: 'What you hear' });
const panel = (page: Page) => page.locator('.hear-panel');
const optionsOf = (page: Page, sel: string) => page.$$eval(`${sel} option`, (os) => os.map((o) => (o as HTMLOptionElement).value));
const valueOf = (page: Page, sel: string) => page.$eval(sel, (s) => (s as HTMLSelectElement).value);
const checked = (page: Page, name: string) => page.isChecked(`.hear-panel input[name="${name}"]`);
async function openPanel(page: Page) {
  await page.mouse.move(5, 600);
  await hearBtn(page).hover();
  await panel(page).waitFor({ timeout: 5000 });
}
const stats = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__chant ?? null)) as { head: string; gains: { instr: number }; instrFamily: string | null } | null);

// --firefox: the same checks in the cached Firefox (the Play checks need the emulator engine and Web Audio there too)
const browser = acknowledgeStyleNotices(process.argv.includes('--firefox')
  ? await firefox.launch({ executablePath: path.join(os.homedir(), '.cache/ms-playwright/firefox-1572/firefox/firefox'), firefoxUserPrefs: { 'media.autoplay.default': 0 } })
  : await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
/** Whether this browser's Web Audio clock runs here at all: an AudioContext made and resumed in a click, 3 s later.
 *  tt-5l8: headless Firefox on a box with no audio output (no PulseAudio server; Playwright's Firefox has no other
 *  backend) never starts one: its state stays 'suspended', resume() never settles, currentTime stays 0. No page can
 *  play there, so the checks that need the clock to move are replaced by the player's answer to it (below). */
async function audioClock(): Promise<{ runs: boolean; state: string; t: number; resume: string }> {
  const p = await browser.newPage();
  try {
    await p.setContent('<button id="b">go</button>');
    await p.evaluate(`document.getElementById('b').onclick = () => { const ac = window.ac = new AudioContext(); window.r = 'pending';
      ac.resume().then(() => { window.r = 'ok'; }, (e) => { window.r = 'rejected ' + e; }); }`);
    await p.click('#b');
    await p.waitForTimeout(3000);
    const r = await p.evaluate(`({ state: ac.state, t: ac.currentTime, resume: r })`) as { state: string; t: number; resume: string };
    await p.evaluate('ac.close()').catch(() => {});
    return { runs: r.state === 'running' && r.t > 1, ...r };
  } finally {
    await p.close();
  }
}
const clock = await audioClock();
console.log(`    audio clock: ${JSON.stringify(clock)}`);
if (!clock.runs) console.log('    NOTE: no running AudioContext in this browser here (no audio output device): the Play checks that need the clock are replaced by the player\'s "Tap to continue"');
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => errors.push(e.message));
  // Since tt-39d the additive timbres (oscillators) are the FALLBACK: the SoundFont plays once loaded (its notes are
  // gated by scripts/soundfont-e2e.ts). This script checks the additive timbres, so the set never loads here.
  await page.route(/TimGM6mb\.sf2/, (r) => r.abort());
  // Instrument probe (tt-9a8): every OscillatorNode the page starts (only the Instr. track makes oscillators; the voice is
  // buffer sources) is logged with its frequency in window.__osc.
  await page.addInitScript(() => {
    const w = window as unknown as { __osc: { hz: number; t: number }[] };
    w.__osc = [];
    const make = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      const osc = make.call(this);
      const start = osc.start.bind(osc);
      osc.start = (when?: number) => { w.__osc.push({ hz: osc.frequency.value, t: when ?? this.currentTime }); start(when); };
      return osc;
    };
  });
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|TimGM6mb\.sf2/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });

  // ---- A. the panel
  await section('A panel', async () => {
    await open(page, `#${B}/0/KOHEN`);
    check(await panel(page).count() === 0, 'the panel starts closed', null);
    await openPanel(page);
    check(true, 'pointer over "What you hear" opens the panel', null);
    const text = (await panel(page).textContent()) ?? '';
    const labels = ['Sing or Speak words', 'Play instrument accompaniment', 'Melody:', 'Accent:', 'Voice:', 'Pitch:', 'MIDI Instrument:',
      'Shorten trope pauses between words', 'Put rising last note on next-to-last (accented) AND last (unaccented) syllable:',
      '[This is the default.] Uncheck this box to chant the final note only on the unaccented final syllable.)', 'Melody Help', 'Help'];
    const missing = labels.filter((l) => !text.includes(l));
    check(missing.length === 0, 'the observed labels, verbatim', missing);
    const defaults = {
      sing: await checked(page, 'singWords'), instr: await checked(page, 'playInstrument'), shorten: await checked(page, 'shortenPauses'),
      rising: await checked(page, 'risingLast'), accent: await valueOf(page, '#accent'), voice: await valueOf(page, '#voiceType'),
      pitch: await valueOf(page, '#pitch'), midi: await valueOf(page, '#midiInstrument'), melody: await valueOf(page, '#hear-melody'),
    };
    check(JSON.stringify(defaults) === JSON.stringify({ sing: true, instr: false, shorten: false, rising: true, accent: '', voice: '', pitch: '',
      midi: 'Acoustic Grand', melody: 'Ashkenazic - Common Melody' }), 'defaults as observed', defaults);
    const lists = {
      accent: await optionsOf(page, '#accent'), voice: await optionsOf(page, '#voiceType'), pitch: await optionsOf(page, '#pitch'),
      midi: await optionsOf(page, '#midiInstrument'), melody: await optionsOf(page, '#hear-melody'),
    };
    check(JSON.stringify(lists.accent) === JSON.stringify(['', 'Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'Sephardi Traditional', 'U.S. Sephardi', 'Galician']),
      'Accent list (blank first)', lists.accent);
    check(JSON.stringify(lists.voice) === JSON.stringify(['', 'Child', 'Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass']), 'Voice list (blank first)', lists.voice);
    check(lists.pitch.length === 26 && lists.pitch[1] === '+12 tones' && lists.pitch[13] === '+0 tones' && lists.pitch[25] === '-12 tones',
      'Pitch list: blank, +12 … +0 … -12 tones', [lists.pitch.length, lists.pitch[1], lists.pitch[13], lists.pitch[25]]);
    check(lists.midi.length === 128 && lists.midi[0] === 'Acoustic Grand' && lists.midi[24] === 'Acoustic Guitar(nylon)', 'MIDI list: 128 GM programs', lists.midi.slice(0, 3));
    check(lists.melody.length === 32 && lists.melody[0].trim() === 'Ashkenazic - Common Melody', 'Melody list: the 32 Torah styles, file order', lists.melody.length);
    // HearPanel.tsx renders ONE "(effect pending)" hint: on "Put rising last note …" (R-RISING, tt-cqx). The other
    // stored-only options got their effects from the m428 captures (byte-gated in tests/corpus/speak-hear.test.ts).
    const pend = await panel(page).locator('.pending', { hasText: '(effect pending)' }).allTextContents();
    const pendTitles = await panel(page).locator('.pending', { hasText: '(effect pending)' }).evaluateAll((e) => e.map((x) => x.getAttribute('title') ?? ''));
    check(pend.length === 1 && pendTitles[0].startsWith('Put rising last note:'), 'one "(effect pending)" hint: Put rising last note', pendTitles);
    if (shots) await page.screenshot({ path: 'docs/evidence/m5-whatyouhear.png' });
    // Since M8, Melody Help opens "Melody descriptions" (scripts/m8-tutor-e2e.ts checks its content); the stub is gone.
    await panel(page).locator('.hear-help-btn', { hasText: 'Melody Help' }).click();
    await page.waitForSelector('.tt-melhelp', { timeout: 5000 });
    check(true, 'Melody Help opens "Melody descriptions"', null);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.tt-melhelp', { state: 'detached', timeout: 5000 });
    await page.mouse.move(800, 1000); // over the staff: out of the button-plus-panel area
    await page.waitForTimeout(200);
    check(await panel(page).count() === 0, 'leaving the button-plus-panel area closes it', null);
  });

  // choices persist across a reload; the Melody dropdown changes the style
  await section('A persistence', async () => {
    await openPanel(page);
    await page.selectOption('#accent', 'Galician');
    await page.selectOption('#pitch', '-3 tones');
    await page.selectOption('#hear-melody', { index: 3 });
    const picked = await valueOf(page, '#hear-melody');
    await page.reload();
    await page.waitForSelector('.hebrew .w');
    await openPanel(page);
    const kept = { accent: await valueOf(page, '#accent'), pitch: await valueOf(page, '#pitch'), melody: await valueOf(page, '#hear-melody') };
    check(kept.accent === 'Galician' && kept.pitch === '-3 tones' && kept.melody === picked && picked !== 'Ashkenazic - Common Melody',
      'Accent, Pitch and Melody persist across a reload', { picked, kept });
    await page.selectOption('#hear-melody', 'Ashkenazic - Common Melody');
    await page.selectOption('#accent', '');
    await page.selectOption('#pitch', '');
    await page.mouse.move(800, 1000);
  });

  // a choice in a drop-down, then the pointer leaves: the panel closes (a native select keeps focus after a choice;
  // that focus must not hold the panel open). Escape returns focus to the button.
  await section('A close after a choice', async () => {
    await openPanel(page);
    await page.focus('#accent');
    await page.keyboard.press('ArrowDown');
    const v = await valueOf(page, '#accent');
    await page.mouse.move(800, 1000);
    await page.waitForTimeout(200);
    check(v === 'Ashkenazi Traditional' && await panel(page).count() === 0, 'a keyboard choice in Accent, then pointer away: the panel closes', { v, open: await panel(page).count() });
    await openPanel(page);
    await page.selectOption('#accent', '');
    await page.mouse.move(800, 1000);
    await page.waitForTimeout(200);
    check(await panel(page).count() === 0, 'selectOption in Accent, then pointer away: the panel closes', await panel(page).count());
    await openPanel(page);
    await page.focus('#pitch');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    const esc = await page.evaluate(() => ({ open: !!document.querySelector('.hear-panel'),
      focus: document.activeElement?.matches('.toolbar button.tb') === true && document.activeElement.textContent!.includes('What you hear'), popup: document.activeElement?.getAttribute('aria-haspopup') }));
    check(!esc.open && esc.focus && esc.popup === 'dialog', 'Escape closes the panel and returns focus to the "What you hear" button (aria-haspopup=dialog)', esc);
    await page.mouse.move(800, 1000);
  });

  // ---- B. Play: sing off → [:Vol att 0]; instrument gate; MIDI timbre
  await section('B play', async () => {
    await openPanel(page);
    await page.locator('.hear-panel input[name="singWords"]').uncheck();
    await page.mouse.move(800, 1000);
    await page.click('.transport .play');
    await page.waitForFunction(() => (window.__chant?.head ?? '').length > 0, null, { timeout: 60000 });
    await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) > 1, null, { timeout: 120000 }).catch(() => {});
    const s1 = await stats(page);
    // The original's Sing-off header (docs/OBSERVED.md batch 12, GATE 1 in tests/corpus/speak-hear.test.ts):
    // ` [:volume att 70] ` becomes `[:Vol att 0]` (capital V, no surrounding spaces).
    const head = s1?.head ?? '';
    check(head.includes('[:Vol att 0]') && !head.includes(' [:volume att 70] '),
      '"Sing or Speak words" off: the call has [:Vol att 0] and not [:volume att 70]', head.slice(0, 160));
    if (clock.runs) {
      const sungOff = await page.evaluate(() => window.__chant?.sung.length ?? 0);
      check(sungOff > 0, 'with the words silent the highlight still follows the marks', sungOff);
    } else {
      // the browser cannot start the audio: the player must say so and offer the gesture, not wait in silence
      await page.waitForSelector('.transport .continue', { timeout: 10000 }).catch(() => {});
      const st = await page.evaluate(() => ({ blocked: window.__chant?.blocked, ctx: window.__chant?.ctxState, button: !!document.querySelector('.transport .continue') }));
      check(st.blocked === true && st.button, 'no audio clock in this browser: the player reports it and offers "Tap to continue"', st);
    }
    check(s1?.gains.instr === 0, 'instrument accompaniment off (default): the Instr. bus is 0', s1?.gains);
    await openPanel(page);
    await page.locator('.hear-panel input[name="playInstrument"]').check();
    await page.waitForTimeout(100);
    const s2 = await stats(page);
    check((s2?.gains.instr ?? 0) > 0 && s2?.instrFamily === 'piano', 'ticked: the Instr. bus opens; Acoustic Grand is the piano timbre', s2 && { gains: s2.gains, fam: s2.instrFamily });
    await page.selectOption('#midiInstrument', 'Church Organ');
    await page.waitForTimeout(100);
    check((await stats(page))?.instrFamily === 'piano', 'MIDI Instrument "Church Organ": nothing changes at selection (s1.log)', (await stats(page))?.instrFamily);
    await page.mouse.move(800, 1000);
    await page.click('.transport .stop').catch(() => {});
    await page.click('.transport .play');
    await page.waitForTimeout(300);
    check((await stats(page))?.instrFamily === 'organ', 'MIDI Instrument "Church Organ" → the organ timbre at the next Play', (await stats(page))?.instrFamily);
    await openPanel(page);
    await page.selectOption('#midiInstrument', 'Acoustic Grand');
    await page.locator('.hear-panel input[name="singWords"]').check();
    await page.locator('.hear-panel input[name="playInstrument"]').uncheck();
    await page.mouse.move(800, 1000);
    await page.click('.transport .stop').catch(() => {});
  });

  // ---- B2. the instrument's pitch (tt-9a8): one octave above the voice (s1.log: 207 Hz sung → MIDI 68 = 415.3 Hz)
  await section('B instrument pitch', async () => {
    const osc = () => page.evaluate(() => (window as unknown as { __osc: { hz: number; t: number }[] }).__osc);
    const reset = () => page.evaluate(() => { (window as unknown as { __osc: unknown[] }).__osc = []; });
    await open(page, `#${B}/0/KOHEN`);
    await reset();
    await page.click('.transport .play');
    // marks flush as their audio is scheduled, which needs no running clock; the sung words need it
    if (clock.runs) await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) > 3, null, { timeout: 120000 });
    else await page.waitForFunction(() => (window.__chant?.marks ?? 0) > 10 && (window.__chant?.startMs ?? null) !== null, null, { timeout: 120000 });
    await page.waitForTimeout(500);
    const off = await osc();
    check(off.length === 0, 'unticked: no oscillator starts on the Instr. track', off.length);
    await page.click('.transport .stop').catch(() => {});
    await openPanel(page);
    await page.locator('.hear-panel input[name="playInstrument"]').check();
    await page.mouse.move(800, 1000);
    await page.waitForTimeout(200);
    await reset();
    await page.click('.transport .play');
    await page.waitForFunction(() => (window as unknown as { __osc: unknown[] }).__osc.length >= 3, null, { timeout: 120000 });
    const hz = (await osc()).slice(0, 3).map((o) => Math.round(o.hz * 10) / 10);
    const want = [415.3, 415.3, 466.2]; // Gen 1:1 sung 207 207 233 Hz → MIDI 68 68 70
    check(hz.every((h, i) => Math.abs(h - want[i]) < 0.5), 'ticked: Gen 1:1 first instrument notes 415.3 415.3 466.2 Hz (one octave above 207/233)', hz);
    await page.click('.transport .stop').catch(() => {});
    await openPanel(page);
    await page.locator('.hear-panel input[name="playInstrument"]').uncheck();
    await page.mouse.move(800, 1000);
  });

  // ---- C. paragraph layout
  await section('C paragraph', async () => {
    const layout = () => page.evaluate(() => {
      const h = document.querySelector('.hebrew')!;
      return { cls: h.className, lines: h.querySelectorAll('.line').length, again: h.querySelectorAll('.continues.again').length, font: parseFloat(getComputedStyle(h).fontSize),
        vn: [...h.querySelectorAll('.vn')].slice(0, 3).map((v) => v.textContent) };
    });
    await open(page, '#Megillot/4/R1');
    const eichah = await layout();
    if (shots) await page.screenshot({ path: 'docs/evidence/m5-eichah-paragraph.png' });
    await open(page, '#Megillot/1/R1.4');
    const ruth = await layout();
    await open(page, '#Megillat%20Esther/0/R1');
    const esther = await layout();
    // the continuous reading (tt-8hr) draws Ch. 1..5 as one paragraph, and the folded repeat after its label as another
    check(/\bpara\b/.test(eichah.cls) && eichah.lines === 1 + eichah.again && JSON.stringify(eichah.vn) === '["1:1","2","3"]', 'Eichah is one paragraph (and its repeat one), verse numbers inline', eichah);
    check(/\bpara\b/.test(ruth.cls) && ruth.lines === 1, 'Ruth is one paragraph', ruth);
    check(eichah.font === 28 && ruth.font === 28, 'Eichah and Ruth at the original\'s paragraph size, 28px (tt-9rc)', { eichah: eichah.font, ruth: ruth.font });
    check(!/\bpara\b/.test(esther.cls) && /\blined\b/.test(esther.cls) && esther.lines > 10 && eichah.font < esther.font, 'Esther keeps its lines, at the larger size', { esther, eichah: eichah.font });
  });

  // ---- D. Ruth ends at 4:22
  await section('D ruth end', async () => {
    // The English pane is off by default (M6, as the original): turn it on for this check, and off again after.
    const english = (on: boolean) => page.evaluate((v) => localStorage.setItem('tt.prefs',
      JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), showEnglish: v })), on);
    await page.goto(`${base}/`);
    await english(true);
    await open(page, '#Megillot/1/R1.4');
    await page.reload(); // a hash-only navigation keeps the app (and its prefs) loaded
    await page.waitForSelector('.en-row .evn', { timeout: 30000 });
    const ruthEnd = await page.evaluate(() => ({
      hebrew: [...document.querySelectorAll('.hebrew .vn')].map((v) => v.textContent).at(-1),
      english: [...document.querySelectorAll('.en-row .evn')].map((v) => v.textContent).at(-1),
      // Ch. 4's labels (the continuous reading draws Ch. 1..4): from its first, "(4)1:"
      verses: (() => { const l = [...document.querySelectorAll('.en-row .evn')].map((v) => v.textContent); return l.length - l.lastIndexOf('(4)1:'); })(),
      repeat: document.querySelectorAll('.repeat').length,
    }));
    await english(false);
    check(ruthEnd.hebrew === '22' && ruthEnd.english === '22:' && ruthEnd.verses === 22 && ruthEnd.repeat === 0, 'Ruth Ch. 4 ends at 4:22, nothing repeated', ruthEnd);
  });

  // ---- E. Maftir display, Simchat Torah Maftir tab
  await section('E maftir', async () => {
    // the tab's own notice and box (the continuous reading draws every tab; both drawn by CSS from data-text / data-box)
    const maftirView = (k: string) => page.evaluate((key) => {
      const c = document.querySelector<HTMLElement>(`.hebrew .continues[data-tab-start="${key}"]:not(.book-head)`);
      const cell = document.querySelector(`.hebrew .cell[data-tab-start="${key}"]`);
      const box = cell?.querySelector<HTMLElement>('.section-box');
      const first = cell?.querySelector('.w')?.getBoundingClientRect();
      const b = box?.getBoundingClientRect();
      return { continues: c?.dataset.text ?? null, box: box?.dataset.box ?? null, boxRightOfText: !!(b && first && b.left >= first.right - 1),
        vertical: box ? getComputedStyle(box).writingMode : null };
    }, k);
    await open(page, `#${B}/0/MAFTIR`);
    const m = await maftirView('MAFTIR');
    if (shots) await page.screenshot({ path: 'docs/evidence/m5-maftir-display.png' });
    check(m.continues === '(Reading continues with an earlier verse:)' && m.box === 'מפטיר' && m.boxRightOfText && m.vertical === 'vertical-rl',
      "B'reisheet Maftir: the notice, and the vertical מפטיר right of the first line", m);
    await open(page, `#${B}/0/SHVII`);
    const sh = await maftirView('SHVII');
    // in the continuous reading every aliyah after the first has its box (gv/2c: שביעי); no notice
    check(sh.continues === null && sh.box === 'שביעי', "Sh'vi'i: its box, no notice (gv/2c)", sh);
    await open(page, `#${encodeURIComponent('Simchat Torah')}/0/KOHEN`);
    const st = await page.$$eval('.tabs .tab', (ts) => ts.map((t) => `${t.querySelector('.tab-name')?.textContent}|${t.querySelector('.tab-range')?.textContent ?? ''}`));
    check(st.length === 8 && st[5] === 'Chatan HaTorah|Deu. 33:27-34:12' && st[6] === 'Chatan Bereisheet Bara|Gen. 1:1-2:3'
      && st[7] === 'Maftir|Num. 29:35-30:1', 'Simchat Torah: 8 tabs, … Chatan HaTorah, Chatan Bereisheet Bara, Maftir Num. 29:35-30:1', st);
    await page.locator('.tabs .tab button', { hasText: 'Maftir' }).click();
    await page.waitForFunction(() => document.querySelector<HTMLElement>('.hebrew .book-head[data-tab-start="MAFTIR"] .book')?.dataset.text === '[Numbers]');
    const sm = await maftirView('MAFTIR');
    check(sm.continues === null && sm.box === 'מפטיר', 'Simchat Torah Maftir: the label, no "continues" notice (Num. after Gen.)', sm);
  });

  // ---- F. batch 10: Eichah's repeat on the Ch. 5 tab; haftarah section headings
  await section('F repeats and notes', async () => {
    await open(page, '#Megillot/4/R1.5');
    const e5 = await page.evaluate(() => ({
      tabs: [...document.querySelectorAll('.tabs .tab .tab-name')].map((t) => t.textContent),
      again: document.querySelector<HTMLElement>('.hebrew .continues.again')?.dataset.text ?? null,
      // the verse labels after the label
      after: (() => {
        const lab = document.querySelector('.hebrew .continues.again');
        const out: string[] = [];
        for (let n = lab?.nextElementSibling; n; n = n.nextElementSibling) n.querySelectorAll('.vn').forEach((v) => out.push(v.textContent ?? ''));
        return out;
      })(),
      before: [...document.querySelectorAll('.hebrew .vn')].map((v) => v.textContent).slice(-2),
    }));
    if (shots) await page.screenshot({ path: 'docs/evidence/m5-eichah-ch5-repeat.png', fullPage: false });
    check(JSON.stringify(e5.tabs) === '["Ch. 1","Ch. 2","Ch. 3","Ch. 4","Ch. 5"]', 'Eichah: five tabs, no extra repeat tab', e5.tabs);
    check(e5.again === '(Reading continues with an earlier verse:)' && JSON.stringify(e5.after) === '["5:21"]' && e5.before[0] === '22',
      'Eichah Ch. 5: after 5:22 the label, then 5:21 with its verse number', e5);
    await open(page, `#${encodeURIComponent('Shavuot')}/7/R2`);
    const sv = await page.evaluate(() => document.querySelector<HTMLElement>('.hebrew .continues[data-tab-start="R2"]')?.dataset.text ?? null);
    check(sv === '(Most congregations following the German and Italian rituals start here:)', 'Shavuot Day 2 Section 2: the R2NOTE', sv);
    await open(page, '#Tzav/18/R2');
    const hg = { head: await page.evaluate(() => document.querySelector<HTMLElement>('.hebrew .continues[data-tab-start="R2"]')?.dataset.text ?? null), tabs: await page.$$eval('.tabs .tab .tab-name', (ts) => ts.map((t) => t.textContent)) };
    check(hg.head === '(Reading continues with an earlier verse:)' && JSON.stringify(hg.tabs) === '["Section 1","Section 2"]',
      'Shabbat HaGadol Section 2: the "continues" label; two section tabs', hg);
    await open(page, '#Tzav/18/R1');
    check(await page.locator('.hebrew .continues[data-tab-start="R1"]').count() === 0, 'Shabbat HaGadol Section 1: no label', null);
  });

  // ---- A (touch): a tap fires pointerleave after pointerup; a tapped checkbox must not close the panel
  await section('A touch', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 }, hasTouch: true });
    const tp = await ctx.newPage();
    try {
      await open(tp, `#${B}/0/KOHEN`);
      await hearBtn(tp).tap();
      await panel(tp).waitFor({ timeout: 5000 });
      const before = await tp.isChecked('.hear-panel input[name="shortenPauses"]');
      await tp.locator('.hear-panel input[name="shortenPauses"]').tap();
      await tp.waitForTimeout(200);
      const afterTap = { open: await panel(tp).count(), ticked: await tp.isChecked('.hear-panel input[name="shortenPauses"]') };
      check(afterTap.open === 1 && afterTap.ticked !== before, 'touch: a tapped checkbox ticks and the panel stays open', afterTap);
      await tp.locator('.hear-panel input[name="shortenPauses"]').tap(); // restore
      await tp.touchscreen.tap(800, 1000);
      await tp.waitForTimeout(200);
      check(await panel(tp).count() === 0, 'touch: a tap outside closes the panel', null);
      await hearBtn(tp).tap();
      await panel(tp).waitFor({ timeout: 5000 });
      await hearBtn(tp).tap();
      await tp.waitForTimeout(200);
      check(await panel(tp).count() === 0, 'touch: a second tap on the button closes the panel', null);
    } finally {
      await ctx.close();
    }
  });

  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
