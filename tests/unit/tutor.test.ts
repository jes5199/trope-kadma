// M8 Tutor: training.xml against the reference's list of every lesson (tests/fixtures/tutor/lessons-all-sets.md, a copy of
// shots/tutor/lessons-all-sets.md), the exercise files, the placeholders and the test-mode reveal.
import fs from 'node:fs';
import path from 'node:path';
import { dialogColumns, hasNextExercise, isWrapped, listedIndices, modeLabel, parentLesson, parseTraining } from '../../src/core/tutor/training';
import { CURSOR_IDLE, boxGroups, boxWords, cursorStep, displayLines, expandNames, exerciseLines, nextExercise, panelStep, panelView, parseExercises, phraseRows, phrases } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { fillPlaceholders } from '../../src/core/tutor/page';
import { decodeText, detectEncoding } from '../../src/core/tutor/decode';
import { renderVerse } from '../../src/core/notation/render';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { melodyFor } from '../../src/core/melody/events';
import { CHANT_OPTS } from '../../src/ui/chant';
import { dataDir, readData } from '../helpers/data';

const sets = parseTraining(readData('encodings/training.xml'));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));

type MdSet = { name: string; listed: number; pages: number; entries: { name: string; mode: string; listed: boolean }[] };
function readMd(): MdSet[] {
  const md = fs.readFileSync(path.resolve(__dirname, '../fixtures/tutor/lessons-all-sets.md'), 'utf8');
  const out: MdSet[] = [];
  for (const line of md.split('\n')) {
    const h = /^## (.+): (\d+) in the dialog, (\d+) pages in all$/.exec(line);
    if (h) { out.push({ name: h[1], listed: Number(h[2]), pages: Number(h[3]), entries: [] }); continue; }
    const e = /^( *)- (.+) \[(.+)\]$/.exec(line);
    if (e && out.length) out[out.length - 1].entries.push({ name: e[2], mode: e[3], listed: e[1].length === 0 });
  }
  return out;
}
const md = readMd();

describe('training.xml → sets and lessons (the door\'s lessons-all-sets.md)', () => {
  it('the oracle was read: six sets, 197 pages', () => {
    expect(md.map((s) => s.name)).toEqual(['Torah Tutorial', 'Haftarah Tutorial', 'Esther Tutorial', 'Eichah Tutorial',
      'Ruth/Koheles/Shir Hashirim Tutorial', 'Tehillim Tutorial']);
    expect(md.reduce((n, s) => n + s.entries.length, 0)).toBe(197);
  });
  it('the same sets, in order', () => expect(sets.map((s) => s.name)).toEqual(md.map((s) => s.name)));
  it('counts per set: listed in the dialog, and pages in all', () => {
    expect(sets.map((s) => [listedIndices(s).length, s.lessons.length])).toEqual(md.map((s) => [s.listed, s.pages]));
    expect(sets.map((s) => listedIndices(s).length)).toEqual([27, 39, 17, 15, 13, 11]);
    expect(sets.map((s) => s.lessons.length)).toEqual([65, 73, 17, 15, 13, 14]);
  });
  it('the Next order, names, hidden vs listed and modes match exactly', () => {
    for (const [i, s] of sets.entries()) {
      expect(s.lessons.map((l) => ({ name: l.name, mode: modeLabel(l), listed: l.listed })), s.name).toEqual(md[i].entries);
    }
  });
  it('every page and exercise file exists (case-insensitively)', () => {
    const files = new Set(fs.readdirSync(path.join(dataDir, 'tutorials')).map((f) => f.toLowerCase()));
    let n = 0;
    for (const s of sets) for (const l of s.lessons) {
      expect(files.has(`${l.page.toLowerCase()}.htm`), l.page).toBe(true);
      if (l.exercises) expect(files.has(`${l.exercises.toLowerCase()}.txt`), l.exercises).toBe(true);
      n++;
    }
    expect(n).toBe(197);
  });
  it('the dialog\'s columns are column-major, the left one longer (list-torah.png: Segol Phrases ends the left)', () => {
    const torah = listedIndices(sets[0]).map((i) => sets[0].lessons[i].name);
    const [l, r] = dialogColumns(torah);
    expect([l.length, r.length]).toEqual([14, 13]);
    expect([l[0], l[13], r[0], r[12]]).toEqual(['Tips', 'Segol Phrases', 'Advanced Zakef Katon Phrases', 'Major Trope combinations']);
    const teh = dialogColumns(listedIndices(sets[5]).map((i) => sets[5].lessons[i].name));
    expect([teh[0].length, teh[1].length, teh[1][0]]).toEqual([6, 5, 'Melody of Pazer, Dechi and Tarcha']);
  });
  it('a hidden page\'s heading is its listed parent (torah-2: "Torah Tutorial: Etnachta Phrases")', () => {
    const t = sets[0];
    const i = t.lessons.findIndex((l) => l.name === 'The melody of Etnachta trope phrases');
    expect(parentLesson(t, i).name).toBe('Etnachta Phrases');
    expect(parentLesson(t, i + 1).name).toBe('Etnachta Phrases');
    expect(t.lessons[i]).toMatchObject({ mode: 'FLASHCARD', twoLine: false, page: '2B', exercises: '2B', lessonWindow: 35 });
    expect(t.lessons[i + 1]).toMatchObject({ mode: 'FLASHCARD', twoLine: true, page: '2C', exercises: '2C' });
  });
});

describe('exercise files', () => {
  const read = (n: string) => {
    const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`)!;
    return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
  };
  it('every two-line test file pairs up, except 10C.TXT\'s one trailing names line (dropped)', () => {
    const tests = sets.flatMap((s) => s.lessons).filter((l) => l.twoLine && l.exercises);
    expect(tests.length).toBeGreaterThan(20);
    const odd = [...new Set(tests.filter((l) => exerciseLines(read(l.exercises!)).length % 2).map((l) => l.exercises))];
    expect(odd).toEqual(['10C']);
    const c = parseExercises(read('10C'), true);
    expect(c).toHaveLength(13);
    expect(c.every((e) => /^%\d/.test(e.show) && e.reveal!.startsWith('%HEB_VALUE_'))).toBe(true);
  });
  it('2B (The melody of Etnachta): its first line is MERCHA TIPCHA MUNACH ETNACHTA (torah-2-etnachta-example.png)', () => {
    const ex = parseExercises(read('2B'), false);
    expect(ex).toHaveLength(6);
    const line = expandNames(ex[0].show, (n) => heb.hebValue('ASHKENAZ-COMMON NAMES', n));
    const words = renderVerse(line).filter((w) => !w.para).map((w) => w.hebrew);
    // The letters (every point and accent stripped), then each word's own trope: mercha, tipcha, munach, etnachta.
    expect(words.map((w) => w.replace(/[֑-ׇ]/g, ''))).toEqual(['מרכא', 'טפחא',
      'מנח', 'אתנחתא']);
    expect(words.map((w) => [...w].filter((c) => c >= '֑' && c <= '֯').join(''))).toEqual(['֥', '֖', '֣', '֑']);
  });
  it('2C (the Etnachta test): boxes carry the codes; the reveal is the names; Next exercise (torah-2b) is another line', () => {
    const ex = parseExercises(read('2C'), true);
    expect(ex).toHaveLength(6);
    expect(boxWords(ex[0].show)).toEqual([['71'], ['73'], ['74'], ['92']]);
    expect(boxWords('%75%00]S P?')).toEqual([['75', '00']]);
    expect(ex[0].reveal).toContain('%HEB_VALUE_ETNACHTA%');
  });
  // Split by tutorial set (bead tt-mlb): as one it() the sweep took 56 s at nice 19, load 13, near vitest's 60 s worker
  // RPC timeout (tests/loop-watch.ts). Same checks per set; the line count over all sets is asserted after the last.
  let sweptLines = 0;
  let exerciseStyles: ReturnType<typeof parseTropedefs> | undefined;
  it.each(sets.map((s) => [s.name, s] as const))('every exercise line of every lesson expands, splits into phrases and gives notes in its default melody: %s', (_, s) => {
    const styles = exerciseStyles ??= TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
    const silent: string[] = [];
    const missing = new Set<string>();
    for (const l of s.lessons) {
      if (!l.exercises) continue;
      const style = chosenStyle(styles, l.type, undefined);
      expect(style, l.type).not.toBeNull();
      for (const ex of parseExercises(read(l.exercises), l.twoLine, isWrapped(l))) {
        const line = expandNames(ex.reveal ?? ex.show, (n) => heb.hebValue(style!.encoding, n));
        expect(line, l.exercises!).not.toMatch(/%HEB_VALUE_/);
        const rows = phraseRows(phrases(line), l.type === 'Tehillim' ? 'psa' : 'gen');
        sweptLines++;
        let notes = 0;
        const trace = { units: [], selections: [], diag: [] as string[] };
        try { notes = melodyFor(rows, style!, CHANT_OPTS, trace).filter((e) => e.kind === 'note').length; } catch { notes = 0; }
        if (!notes) silent.push(`${l.exercises}: ${line.slice(0, 40)}`);
        // a blessing's melody codes are all TROPEs of its default style
        for (const d of trace.diag) { const m = /no TROPE (V\S*) in style/.exec(d); if (m) missing.add(`${l.exercises} ${m[1]}`); }
      }
    }
    // The blessings chant too (their V01… codes, bead tt-6jb; gated: speak-tutor.test.ts m591-torah-blessing-before).
    expect(silent).toEqual([]);
    expect([...missing]).toEqual([]);
  }, 90_000); // the Torah Tutorial set: 21.7 s at nice 19, load 14 (bead tt-mlb)
  it('every exercise line of every lesson: all six sets were swept (positive control)', () => {
    expect(sets).toHaveLength(6);
    expect(sweptLines).toBeGreaterThan(2900);
  });
  it('phrases: ]S closes an aliyah, ]B a book; references are dropped, captions kept for their word, never chanted', () => {
    expect(phrases('A73 B92]S P? C73 D75]B P?')).toEqual([
      { text: 'A73 B92 P? ', endOfAliyah: true, endOfBook: false },
      { text: 'C73 D75 P? ', endOfAliyah: true, endOfBook: true },
    ]);
    expect(phrases('@{Congregation chants:}B.FRW.K:V05 {GEN:1:1} P? P?')).toEqual([
      { text: '@B.FRW.K:V05 P? ', endOfAliyah: false, endOfBook: false, captions: { 0: 'Congregation chants:' } },
    ]);
    // a caption with spaces, written after its word (20.TXT)
    expect(phrases('@A73 P? @B-C00{On one word: } P?')).toEqual([
      { text: '@A73 P? ', endOfAliyah: false, endOfBook: false },
      { text: '@B-C00 P? ', endOfAliyah: false, endOfBook: false, captions: { 0: 'On one word:' } },
    ]);
  });
  it('phrases: a caption standing after its word belongs to that word, never to the next word or phrase (R-TUTOR-CAPTION)', () => {
    // after a space, mid-phrase: A73's, not B73's
    expect(phrases('@A73 {Note} B73 P?')).toEqual([
      { text: '@A73 B73 P? ', endOfAliyah: false, endOfBook: false, captions: { 0: 'Note' } },
    ]);
    // after a phrase's end: it stays with that phrase (its last word), it does not leak into the next one
    expect(phrases('@A73 P? {Note} @B73 P?')).toEqual([
      { text: '@A73 P? ', endOfAliyah: false, endOfBook: false, captions: { 1: 'Note' } },
      { text: '@B73 P? ', endOfAliyah: false, endOfBook: false },
    ]);
    // a caption on a marker-only token (`{x}]S`) goes on to its phrase's next word, never into the next phrase
    expect(phrases('@A73 {x}]S P? @B73 P?')).toEqual([
      { text: '@A73 P? ', endOfAliyah: true, endOfBook: false, captions: { 1: 'x' } },
      { text: '@B73 P? ', endOfAliyah: false, endOfBook: false },
    ]);
    // a line's leading caption waits for the first word; 21.TXT's `{DEU1:19-->}` is a reference
    expect(phrases('{Lead} @A73 {DEU1:19-->} P?')).toEqual([
      { text: '@A73 P? ', endOfAliyah: false, endOfBook: false, captions: { 0: 'Lead' } },
    ]);
  });
  it('the grey box: a natural end keeps the last word and note; Stop, a failed Play, a new page and Play clear it', () => {
    let c = cursorStep(CURSOR_IDLE, { kind: 'play' });
    c = cursorStep(c, { kind: 'sung', key: '0.1', mark: 7 });
    c = cursorStep(c, { kind: 'sung', key: '0.2', mark: 9 });
    const ended = cursorStep(c, { kind: 'end' });
    expect(ended).toEqual({ key: '0.2', mark: 9, live: false });
    expect(cursorStep(ended, { kind: 'sung', key: '0.3', mark: 11 })).toBe(ended); // a late mark after the end
    expect(cursorStep(c, { kind: 'stop' })).toEqual(CURSOR_IDLE);
    expect(cursorStep(cursorStep(CURSOR_IDLE, { kind: 'stop' }), { kind: 'sung', key: '0.3', mark: 1 })).toEqual(CURSOR_IDLE);
    expect(cursorStep(c, { kind: 'error' })).toEqual(CURSOR_IDLE);
    expect(cursorStep(ended, { kind: 'reset' })).toEqual(CURSOR_IDLE);
    expect(cursorStep(ended, { kind: 'play' })).toEqual({ key: null, mark: null, live: true });
  });
});

describe('the exercise panel (FLASHCARD and the TWOLINE test reveal)', () => {
  const test = { show: '%71 %92 P?', reveal: '%HEB_VALUE_MERCHA% %HEB_VALUE_ETNACHTA% P?' };
  const card = { show: '%HEB_VALUE_ETNACHTA% P?', reveal: null };
  it('a test opens on its first pair with boxes and no staff; Play reveals the names and the staff', () => {
    const s0 = panelStep({ idx: 3, revealed: true }, { kind: 'open' });
    expect(s0).toEqual({ idx: 0, revealed: false });
    expect(panelView(test, s0)).toEqual({ boxes: [['71'], ['92']], line: test.reveal, staff: false });
    const s1 = panelStep(s0, { kind: 'play' });
    expect(panelView(test, s1)).toEqual({ boxes: null, line: test.reveal, staff: true });
    expect(panelStep(s1, { kind: 'play' })).toBe(s1);
  });
  it('Next exercise hides the names again and picks another line', () => {
    const s = panelStep({ idx: 2, revealed: true }, { kind: 'next', n: 6, rand: 0.5 });
    expect(s.revealed).toBe(false);
    expect(s.idx).not.toBe(2);
  });
  it('a flashcard always shows its words and the staff', () => {
    expect(panelView(card, { idx: 0, revealed: false })).toEqual({ boxes: null, line: card.show, staff: true });
  });
  it('nextExercise never repeats the current line and covers all the others', () => {
    for (let cur = 0; cur < 6; cur++) {
      const got = new Set(Array.from({ length: 50 }, (_, k) => nextExercise(6, cur, k / 50)));
      expect(got.has(cur)).toBe(false);
      expect(got.size).toBe(5);
    }
    expect(nextExercise(1, 0, 0.9)).toBe(0);
    expect(nextExercise(6, 0, 0.9999999)).toBe(5);
  });
});

describe('page placeholders and decoding', () => {
  it('%X% → the tradition\'s name, %HEB_CHARS_X% → the drawn Hebrew name', () => {
    const out = fillPlaceholders('called %ETNACHTA%, <span style="font-family:Courier">%HEB_CHARS_ETNACHTA%</span> 50%; %NOPE_X%',
      { name: (x) => (x === 'ETNACHTA' ? 'ETNACHTA' : x.replace(/_/g, ' ')), hebChars: (x) => (x === 'ETNACHTA' ? 'אֶתְנַחְתָּא' : null) });
    expect(out).toBe('called ETNACHTA, <span style="font-family:Courier"><span class="tt-heb" dir="rtl" lang="he">אֶתְנַחְתָּא</span></span> 50%; NOPE X');
  });
  it('a "_" joining the names of a phrase becomes a gap (2A.htm, torah-1-etnachta-lesson.png)', () => {
    const out = fillPlaceholders("<span>%HEB_CHARS_A%</span><span>_<span>%HEB_CHARS_B%</span>_</span> snake_case", { name: (x) => x, hebChars: (x) => x });
    expect(out).toBe('<span><span class="tt-heb" dir="rtl" lang="he">A</span></span><span>\u00A0 <span><span class="tt-heb" dir="rtl" lang="he">B</span></span>\u00A0 </span> snake_case');
  });
  it('a missing Hebrew name stays visible, escaped', () => {
    expect(fillPlaceholders('%HEB_CHARS_ZZ%', { name: (x) => x, hebChars: () => null })).toBe('%HEB_CHARS_ZZ%');
  });
  it('the bytes decide the encoding: BOMs, strict UTF-8, else windows-1252', () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(detectEncoding(new Uint8Array([0xff, 0xfe, 0x41, 0]))).toEqual({ enc: 'utf-16le', bom: 2 });
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0, 0xd0, 0x05]))).toBe('Aא');
    expect(decodeText(new Uint8Array([0x41, 0, 0x42, 0]))).toBe('AB');
    expect(decodeText(enc('אב'))).toBe('אב');
    expect(decodeText(new Uint8Array([0x41, 0xb2, 0x5e]))).toBe('A²^'); // not UTF-8: windows-1252
  });
  it('the handed-over pages decode (all 117 are valid UTF-8 or ASCII today), none with U+FFFD', () => {
    const dir = path.join(dataDir, 'tutorials');
    const htm = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.htm'));
    expect(htm.length).toBe(117);
    const kinds = new Map<string, number>();
    for (const f of htm) {
      const b = new Uint8Array(fs.readFileSync(path.join(dir, f)));
      const e = detectEncoding(b).enc;
      kinds.set(e, (kinds.get(e) ?? 0) + 1);
      expect(decodeText(b), f).not.toContain('�');
    }
    expect(kinds.get('utf-8')).toBe(117);
  });
});

// Batch m591 (reference msg 50602): the panel's lines, multi-phrase lines, WRAPPED files, the names by tradition, the bar.
describe('m591: what the exercise panel shows', () => {
  const read = (n: string) => {
    const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`)!;
    return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
  };
  const torah = sets[0];
  const lessonNamed = (name: string) => torah.lessons.find((l) => l.name === name)!;
  const COMMON = 'ASHKENAZ-COMMON NAMES';
  // points and accents off; the maqaf (U+05BE) and sof pasuq (U+05C3) stay
  const letters = (w: string) => w.replace(/[֑-ֽֿׁׂׄ-ׇ]/g, '');
  /** The panel's lines for exercise `i` of a file, as text: a caption as `{…}`, a line as its words' letters. */
  const shown = (file: string, i: number, wrapped: boolean, trad = COMMON) => {
    const ex = parseExercises(read(file), false, wrapped)[i];
    const ps = phrases(expandNames(ex.show, (n) => heb.hebValue(trad, n)));
    const words = ps.map((p) => renderVerse(p.text));
    return displayLines(ps, words).map((l) => ('caption' in l ? `{${l.caption}}` : l.words.map((k) => {
      const [pi, wi] = k.split('.').map(Number);
      return letters(words[pi][wi].hebrew);
    }).join(' ')));
  };
  it('16B: the first line is ONE exercise of three phrases, drawn as three lines (m591-torah-16B-endofbook-before.png)', () => {
    const l = lessonNamed('The melody of End of Book phrases');
    expect(l.wrapped).toBe('MULTI');
    expect(parseExercises(read('16B'), false, isWrapped(l))).toHaveLength(4);
    expect(shown('16B', 0, false)).toEqual(['מרכא טפחא סוף־פסוק׃', 'טפחא סוף־פסוק׃', 'טפחא מרכא סוף־פסוק׃']);
  });
  it('the blessing before the Torah reading: one exercise (WRAPPED), captions on lines of their own, `?` breaks (blessing-before.png)', () => {
    const l = lessonNamed('Blessing before Torah reading');
    expect(isWrapped(l)).toBe(true);
    expect(parseExercises(read('T18A'), false, true)).toHaveLength(1);
    expect(shown('T18A', 0, true)).toEqual([
      'ברכו את יהוה המברך׃',
      '{Congregation chants:}', 'ברוך יהוה המברך לעולם ועד׃',
      '{Reader repeats:}', 'ברוך יהוה המברך לעולם ועד׃',
      '{Reader continues:}', 'ברוך אתה יהוה', 'אלהינו מלך העולם', 'אשר בחר בנו מכל העמים', 'ונתן לנו את תורתו׃',
      'ברוך אתה יהוה נותן התורה׃',
    ]);
  });
  it('the six one-line @ files (20, M20, Es20, H20, t19, Th20): one exercise each, a line per phrase', () => {
    const files = ['20', 'M20', 'Es20', 'H20', 't19', 'Th20'];
    const used = sets.flatMap((s) => s.lessons).filter((l) => files.some((f) => f.toLowerCase() === l.exercises?.toLowerCase()));
    expect(new Set(used.map((l) => l.exercises!.toLowerCase()))).toEqual(new Set(files.map((f) => f.toLowerCase())));
    for (const f of files) {
      expect(exerciseLines(read(f)), f).toHaveLength(1);
      for (const wrapped of [false, true]) expect(parseExercises(read(f), false, wrapped), f).toHaveLength(1);
      const line = parseExercises(read(f), false)[0].show;
      const ps = phrases(expandNames(line, (n) => heb.hebValue(COMMON, n)));
      expect(ps.length, f).toBe((line.match(/(^|\s)@?P\?/g) ?? []).length);
      const lines = displayLines(ps, ps.map((p) => renderVerse(p.text)));
      expect(lines.filter((x) => 'words' in x).length, f).toBeGreaterThanOrEqual(ps.length);
    }
    // Th20's captions are shown (and, as every brace, never chanted)
    expect(shown('Th20', 0, true)[0]).toBe('{Silluq by itself, e.g. after a disjunctive}');
  });
  it('Tips, 6B and 6C (LESSON with exercise lines): the whole file is one exercise; Play and Stop, no Next exercise', () => {
    for (const name of ['Tips', 'Trope Upbeats and Melodies', 'Words accented on their next-to-last syllable']) {
      const l = lessonNamed(name);
      expect(l.mode, name).toBe('LESSON');
      expect(isWrapped(l), name).toBe(true);
      expect(hasNextExercise(l), name).toBe(false);
      expect(parseExercises(read(l.exercises!), false, true), name).toHaveLength(1);
    }
    // 6B shows its six words on six lines (singing-p1.png)
    expect(shown('6B', 0, true)).toEqual(['תהום', 'למינה', 'מבשרי', 'אל־תשלחו־בו', 'בכל־בשר', 'אור']);
    expect(hasNextExercise(lessonNamed('The melody of Etnachta trope phrases'))).toBe(true);
    // Tips is the first page: Prev is greyed (the view disables it at index 0)
    expect(torah.lessons.findIndex((l) => l.name === 'Tips')).toBe(0);
  });
  it('the names follow the melody\'s tradition: under Idelsohn (SEPHARDIC) 2B reads מַאֲרִיךְ טַרְחָא שׁוֹפָר־הוֹלֵךְ אַתְנָח', () => {
    const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
    const ide = chosenStyle(styles, 'Torah', 'Sephardic - Moroccan - (Idelsohn)')!;
    expect(ide.encoding).toBe('SEPHARDIC');
    const line = parseExercises(read('2B'), false)[0].show;
    const words = (trad: string) => renderVerse(phrases(expandNames(line, (n) => heb.hebValue(trad, n)))[0].text)
      .filter((w) => !w.para).map((w) => w.hebrew.normalize('NFC'));
    // the points as the reference read them off the screen; the trope marks (U+0591–U+05AF) on top of them
    const noTrope = (ws: string[]) => ws.map((w) => w.replace(/[֑-֯]/g, '').normalize('NFC'));
    expect(noTrope(words(ide.encoding))).toEqual(noTrope(['מַאֲרִיךְ', 'טַרְחָא', 'שׁוֹפָר־הוֹלֵךְ', 'אַתְנָח']));
    expect(words(COMMON).map(letters)).toEqual(['מרכא', 'טפחא', 'מנח', 'אתנחתא']);
  });
  it('Tips under Idelsohn reads Kadma, Shofar holech, Zarka, Shofar holech, Segolta | Shofar holech pasek (torah-tips.png, door msg 50602: shot with Idelsohn set)', () => {
    const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
    const enc = chosenStyle(styles, 'Torah', 'Sephardic - Moroccan - (Idelsohn)')!.encoding;
    const show = parseExercises(read(lessonNamed('Tips').exercises!), false, true)[0].show;
    const words = (trad: string) => phrases(expandNames(show, (n) => heb.hebValue(trad, n)))
      .flatMap((p) => renderVerse(p.text)).filter((w) => !w.para).map((w) => letters(w.hebrew));
    expect(words(enc).slice(0, 6)).toEqual(['קדמא', 'שופר־הולך', 'זרקא', 'שופר־הולך', 'סגולתא', 'שופר־הולך־פסק ׀']);
    // under the default (Ashkenazic, common names) the same tropes read Munach, Segol, Munach legarmeih
    expect(words(COMMON).slice(0, 6)).toEqual(['קדמא', 'מנח', 'זרקא', 'מנח', 'סגול', 'מנח־לגרמיה ׀']);
  });
});

describe('every tutorial exercise renders without an unknown segment (no ⟦…⟧ on the panel)', () => {
  it('all lessons, all exercises, the names in the default style\'s tradition', () => {
    const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
    const dir = path.join(dataDir, 'tutorials');
    const files = fs.readdirSync(dir);
    const read = (n: string) => decodeText(new Uint8Array(fs.readFileSync(path.join(dir, files.find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`)!))));
    const bad = new Map<string, number>();
    let words = 0;
    for (const s of sets) for (const l of s.lessons) {
      if (!l.exercises) continue;
      const enc = chosenStyle(styles, l.type, undefined)!.encoding;
      for (const ex of parseExercises(read(l.exercises), l.twoLine, isWrapped(l))) {
        for (const p of phrases(expandNames(ex.reveal ?? ex.show, (n) => heb.hebValue(enc, n)))) {
          for (const w of renderVerse(p.text, { book: l.type === 'Tehillim' ? 'psa' : 'gen' })) {
            words++;
            for (const seg of w.segments) {
              if (seg.t !== 'unknown') continue;
              const k = `${l.exercises} ${seg.text}`;
              bad.set(k, (bad.get(k) ?? 0) + 1);
            }
          }
        }
      }
    }
    expect(words).toBeGreaterThan(10000); // the corpus was read
    expect(Object.fromEntries(bad)).toEqual({});
  }, 45_000); // every exercise of every lesson rendered: 11 s at nice 19, load 15 (bead tt-mlb)
});

describe('the Segol test 10C (door msg 50739, tt-gea)', () => {
  const read = (n: string) => {
    const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`)!;
    return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
  };
  const ex = parseExercises(read('10C'), true);
  it('R-TUTOR-ODD: the 7-box item draws 7 boxes before Play and reveals SIX names (no SEGOL) after', () => {
    expect(exerciseLines(read('10C')).length).toBe(27); // the corpus was read: 13 pairs and the odd line
    expect(ex.length).toBe(13);
    const seven = ex[12];
    const before = panelView(seven, { idx: 12, revealed: false });
    expect(before.boxes!.length).toBe(7);
    expect(before.staff).toBe(false);
    const after = panelView(seven, panelStep({ idx: 12, revealed: false }, { kind: 'play' }));
    expect(after.boxes).toBeNull();
    const names = [...after.line.matchAll(/%HEB_VALUE_([A-Z_]+)%/g)].map((m) => m[1]);
    expect(names).toEqual(['TELISHA_KETANA', 'KADMA', 'MERCHA', 'ZARKA', 'MUNACH', 'MUNACH']);
  });
  it('a single-trope item shows the trope\'s Hebrew name word instead of a box, before Play too', () => {
    const one = ex[1];
    expect(one.show).toMatch(/^%01 P\?/);
    const v = panelView(one, { idx: 1, revealed: false });
    expect(v).toEqual({ boxes: null, line: one.reveal, staff: false });
    const word = renderVerse(expandNames(v.line, (n) => heb.hebValue('ASHKENAZ-COMMON NAMES', n))).filter((w) => !w.para).map((w) => w.hebrew.replace(/[\u0591-\u05AF]/g, ''));
    expect(word[0]).toBe('סֶגּוֹל');
    // two boxes stay boxes
    expect(panelView(ex[2], { idx: 2, revealed: false }).boxes).toEqual([['02'], ['01']]);
  });
  it('the boxes\' trope groups: 2C\'s up to the etnachta are ETNACHTA, 10C\'s up to the segol SEGOL', () => {
    expect(boxGroups(boxWords('%71 %73 %74 %92 P?'), false)).toEqual(['ETNACHTA', 'ETNACHTA', 'ETNACHTA', 'ETNACHTA']);
    expect(boxGroups(boxWords(ex[5].show), false)).toEqual(['SEGOL', 'SEGOL', 'SEGOL', 'SEGOL']);
    expect(boxGroups(boxWords('%73 %75%00 P?'), false)).toEqual(['SOF_PASUK', 'SOF_PASUK']);
  });
});
