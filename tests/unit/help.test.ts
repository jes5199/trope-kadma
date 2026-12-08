// M10 Help: the user guide's TOC (help/uhtoc.xml), index (help/uhindex.xml) and the links between its pages
// (src/core/help/guide.ts), against the handed-over Help-TT6 folder.
import fs from 'node:fs';
import path from 'node:path';
import { HELP_TOPIC, indexRows, pageOf, parseIndex, parseToc, resolveHelpHref, type HelpToc } from '../../src/core/help/guide';
import { decodeText } from '../../src/core/tutor/decode';
import { dataDir, readData } from '../helpers/data';

const helpDir = path.join(dataDir, 'help');
const files = fs.readdirSync(helpDir);
/** The real file for a name, case-insensitively (as the dev server and the lower-cased build answer). */
const fileFor = (name: string) => files.find((f) => f.toLowerCase() === name.toLowerCase());
const toc = parseToc(readData('help/uhtoc.xml'));
const index = parseIndex(readData('help/uhindex.xml'));

describe('the TOC (uhtoc.xml)', () => {
  it('has the 7 chapters and 18 pages, in file order, with the titles the shot shows', () => {
    expect(files.length).toBeGreaterThan(30); // the corpus is there (a missing folder would make every check vacuous)
    expect(toc.chapters.map((c) => c.name)).toEqual([
      'Installing and Activating TropeTrainer(tm) Software', 'Opening Readings', 'Viewing and Hearing readings', 'Tutorials',
      'Printing', 'iTunes exports', 'Copyright Notice and License agreement']);
    expect(toc.pages.length).toBe(18);
    expect(toc.chapters[2].pages.map((p) => toc.pages[p].name)).toEqual([
      'TropeTrainer Main Window', 'Adjusting Viewing options', 'Adjusting Audio options', 'Managing Aliyot and Chapters']);
    expect(toc.pages.flatMap((p, i) => (toc.chapters[p.chapter].pages.includes(i) ? [] : [i]))).toEqual([]);
  });
  it('decodes the URL-encoded sources and splits the keywords', () => {
    const c = toc.pages[pageOf(toc, 'copyright notices.html')];
    expect(c.source).toBe('Copyright notices.html');
    expect(c.keys).toEqual(['Copyright', 'Your rights', "Kinnor Software's rights"]);
  });
  it('every TOC page resolves to an existing file, case-insensitively, and decodes to HTML', () => {
    for (const p of toc.pages) {
      const f = fileFor(p.source);
      expect(f, p.source).toBeDefined();
      expect(decodeText(fs.readFileSync(path.join(helpDir, f!))), p.source).toMatch(/<html/i);
    }
  });
  it('the UTF-16 pages decode (no NULs) and the windows-1252 one keeps its text', () => {
    const utf16 = fs.readFileSync(path.join(helpDir, 'MainWindow-TT6.html'));
    expect([utf16[0], utf16[1]]).toEqual([0xff, 0xfe]);
    const t = decodeText(utf16);
    expect(t).not.toContain('\u0000');
    expect(t).toMatch(/TropeTrainer/);
    expect(decodeText(fs.readFileSync(path.join(helpDir, 'AudioSettings.html')))).toMatch(/What you hear/i);
  });
  it('the Help buttons\' topics are TOC pages ("Adjusting Audio options" for What you hear, as in the shot)', () => {
    expect(toc.pages[pageOf(toc, HELP_TOPIC.hear)].name).toBe('Adjusting Audio options');
    // reference batch 17 item 5 (5c-help-window.png): the toolbar's "Help for this window"
    expect(toc.pages[pageOf(toc, HELP_TOPIC.main)].name).toBe('TropeTrainer Main Window');
    expect(toc.chapters[toc.pages[pageOf(toc, HELP_TOPIC.main)].chapter].name).toBe('Viewing and Hearing readings');
    expect(toc.pages[pageOf(toc, HELP_TOPIC.see)].name).toBe('Adjusting Viewing options');
    expect(toc.pages[pageOf(toc, HELP_TOPIC.manage)].name).toBe('Managing Aliyot and Chapters');
    expect(toc.pages[pageOf(toc, HELP_TOPIC.tutor)].name).toBe('Opening a tutorial');
    expect(toc.pages[pageOf(toc, HELP_TOPIC.calendar)].name).toBe('Using the Jewish Calendar');
  });
});

describe('the index (uhindex.xml)', () => {
  it('has 52 entries, every one naming an existing file that is also a TOC page', () => {
    expect(index.length).toBe(52);
    for (const e of index) {
      expect(fileFor(e.source), e.source).toBeDefined();
      expect(pageOf(toc, e.source), e.source).toBeGreaterThanOrEqual(0);
    }
  });
  it('the Index tab lists every entry as its own row, in file order, duplicates included (b17 5-help-index-tab.png)', () => {
    const rows = indexRows(index, toc);
    expect(rows.length).toBe(52);
    expect(rows.slice(0, 13).map((r) => r.name)).toEqual(['AAC', 'Activating', 'Activating', 'Audio exports', 'Audio settings',
      'Chant', 'Copyright', 'Custom readings', 'Deactivating', 'Display options', 'Displaying chapters', 'Find reading',
      'Finding a reading']); // as the shot, top to bottom ("Find reading": the file's trailing space trimmed)
    expect(rows[0]).toEqual({ name: 'AAC', target: pageOf(toc, 'iTunesExport-TT6.html') });
    expect(rows.slice(1, 3).map((r) => toc.pages[r.target].source)).toEqual(['DeActivating-TT6.html', 'QuickActivating-TT6.html']);
  });
});

describe('links between help pages (resolveHelpHref)', () => {
  const r = (h: string, t: HelpToc = toc) => resolveHelpHref(h, t);
  const at = (f: string) => pageOf(toc, f);
  it('maps a sibling page, URL-encoded or in another case, to its TOC number', () => {
    expect(r('SelectReading-TT6.html')).toBe(at('SelectReading-TT6.html'));
    expect(r('License%20Agreement.html')).toBe(at('License Agreement.html'));
    expect(r('selectreading-tt6.HTML')).toBe(at('SelectReading-TT6.html'));
    expect(r('Navigator-TT6.html#top')).toBe(at('Navigator-TT6.html'));
  });
  it('follows the two old names the pages still use (their image folders carry them)', () => {
    expect(r('Audio%20settings.htm')).toBe(at('AudioSettings.html'));
    expect(r('View%20options.htm')).toBe(at('ViewOptions.html'));
  });
  it('refuses a page not in the guide, and anything that is not a bare sibling file name', () => {
    for (const h of ['MainWindow-TT5.html', 'Deactivate-TT6.html', 'mailto:sales@kinnor.com', 'javascript:alert(1)//.html',
      'java\tscript:x.html', 'https://evil.example/MainWindow-TT6.html', '//evil.example/MainWindow-TT6.html',
      '/content/help/MainWindow-TT6.html', '../help/MainWindow-TT6.html', '..%2FMainWindow-TT6.html', 'x/MainWindow-TT6.html',
      'MainWindow-TT6.html?x=1', 'data:text/html,<script>x</script>.html', '%E0%A4%A.html', '', '#top', 'MainWindow-TT6.html\\',
      'Main\u0000Window-TT6.html', 'MainWindow-TT6', 'Main Window-TT6']) {
      expect(r(h), JSON.stringify(h)).toBeNull();
    }
  });
  it('every link on every TOC page either resolves or is one of the known dead / external ones', () => {
    const dead = new Set<string>();
    let followed = 0;
    for (const p of toc.pages) {
      const html = decodeText(fs.readFileSync(path.join(helpDir, fileFor(p.source)!)));
      for (const m of html.matchAll(/<a\b[^>]*\bhref=("([^"]*)"|([^\s>]+))/gi)) {
        const h = m[2] ?? m[3];
        if (r(h) === null) dead.add(h); else followed++;
      }
    }
    expect(followed).toBeGreaterThanOrEqual(15);
    expect([...dead].sort()).toEqual(['Deactivate-TT6.html', 'MainWindow-TT5.html', 'Navigator-TT5.html', 'Printing-TT5.html', 'Tutorials-TT5.html',
      'iTunesExport-TT5.html', 'mailto:sales@kinnor.com']);
  });
});
