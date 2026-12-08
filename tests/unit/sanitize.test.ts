// @vitest-environment happy-dom
// The tutorial-page sanitiser (src/ui/tutor/sanitize.ts) is the gate against script in our origin: the pages are
// Word HTML we did not write. Hostile inputs, then the real pages.
import fs from 'node:fs';
import path from 'node:path';
import { cleanImgSrc, sanitizeHelpHtml, sanitizeTutorialHtml } from '../../src/ui/tutor/sanitize';
import { pageOf, parseToc, resolveHelpHref } from '../../src/core/help/guide';
import { decodeText } from '../../src/core/tutor/decode';
import { dataDir } from '../helpers/data';

const clean = (html: string) => sanitizeTutorialHtml(`<html><body>${html}</body></html>`);
/** Every element and attribute of the output, for the allowlist checks. */
function inventory(out: string) {
  const d = new DOMParser().parseFromString(`<body>${out}</body>`, 'text/html');
  const tags = new Set<string>(), attrs = new Set<string>();
  d.body.querySelectorAll('*').forEach((e) => { tags.add(e.tagName.toLowerCase()); for (const a of Array.from(e.attributes)) attrs.add(a.name.toLowerCase()); });
  return { tags, attrs, doc: d };
}
const BAD = /<(script|iframe|object|embed|a|area|map|video|audio|source|track|svg|math|form|base|meta|link|style)\b|\bon[a-z]+\s*=|javascript:|srcdoc|srcset|poster|usemap|url\s*\(|expression\s*\(|position\s*:/i;

describe('sanitizeTutorialHtml: hostile input', () => {
  const cases: [string, string][] = [
    ['an img with onerror inside a Word namespaced wrapper', '<o:p><img src=x onerror=alert(1)></o:p>'],
    ['an iframe srcdoc inside a namespaced wrapper', '<o:p><iframe srcdoc="<script>parent.x=1</script>"></iframe></o:p>'],
    ['nested namespaced wrappers', '<w:a><o:p><svg onload=alert(1)></svg><b onclick="x()">t</b></o:p></w:a>'],
    ['area with a tab inside javascript:', '<map name=m><area href="java&#9;script:alert(1)"></map><img usemap="#m" src="data:image/png;base64,AAAA">'],
    ['a link with C0 chars in javascript:', '<a href="&#1;java&#10;script:alert(1)">click</a>'],
    ['img srcset', '<img src="data:image/png;base64,AAAA" srcset="https://evil.example/x.png 2x">'],
    ['a CSS-escaped url(', '<p style="background:u\\72l(https://evil.example/x)">t</p>'],
    ['position:fixed', '<div style="position:fixed;top:0;left:0;width:100%;height:100%">overlay</div>'],
    ['expression()', '<p style="width:expression(alert(1))">t</p>'],
    ['@import in a style', '<p style="@import \'https://evil.example\'">t</p>'],
    ['image-set', '<p style="background-image:image-set(\'x.png\' 1x)">t</p>'],
    ['video poster', '<video poster="https://evil.example/p.png"><source src="x.mp4"></video>'],
    ['form with button', '<form action="https://evil.example"><button formaction="javascript:x()">go</button></form>'],
    ['base and meta refresh', '<base href="https://evil.example/"><meta http-equiv="refresh" content="0;url=https://evil.example">'],
    ['a style element', '<style>body{display:none}</style>'],
    ['a remote image', '<img src="https://evil.example/track.png">'],
    ['a protocol-relative image', '<img src="//evil.example/track.png">'],
    ['an svg data image', '<img src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=">'],
    ['a template', '<template><img src=x onerror=alert(1)></template>'],
    ['a noscript', '<noscript><img src=x onerror=alert(1)></noscript>'],
  ];
  for (const [what, html] of cases) {
    it(`neutralises ${what}`, () => {
      const out = clean(html);
      expect(out, out).not.toMatch(BAD);
      const { tags, attrs } = inventory(out);
      for (const t of tags) expect(['p', 'div', 'span', 'br', 'b', 'i', 'u', 'em', 'strong', 'font', 'table', 'tr', 'td', 'th', 'tbody', 'thead',
        'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img', 'sup', 'sub', 'center', 'hr']).toContain(t);
      for (const a of attrs) expect(a).not.toMatch(/^on|^src(doc|set)$|^href$|^usemap$|^poster$|^action$|^formaction$/);
    });
  }
  it('keeps the text of unwrapped elements (a namespaced wrapper, a link)', () => {
    const out = clean('<p><o:p>kept</o:p> and <a href="x">linked</a></p>');
    expect(inventory(out).doc.body.textContent).toBe('kept and linked');
  });
  it('keeps the allowed: inline data images, a relative image under the tutorials, safe styles', () => {
    const out = clean('<p align=center style="color:#3366FF;font-size:18.0pt;font-family:&quot;Arial&quot;,sans-serif;mso-bidi-font-size:3pt;margin-bottom:8.0pt">'
      + '<img width=10 height=5 src="data:image/png;base64,iVBORw0KGgo="><img src="2B_files/image001.png"></p>');
    const p = inventory(out).doc.querySelector('p')!;
    expect(p.getAttribute('align')).toBe('center');
    const st = p.getAttribute('style')!;
    expect(st).toContain('color: #3366FF');
    expect(st).toContain('font-size: 18.0pt');
    expect(st).toContain('margin-bottom: 8.0pt');
    expect(st).not.toContain('mso-');
    const imgs = Array.from(inventory(out).doc.querySelectorAll('img'));
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual(['data:image/png;base64,iVBORw0KGgo=', '/content/tutorials/2b_files/image001.png']);
    expect(imgs[0].getAttribute('width')).toBe('10');
  });
  it('refuses a relative image that climbs out of the tutorials', () => {
    expect(clean('<img src="../../encodings/x.png"><img src="/etc/x.png">')).not.toMatch(/<img/);
  });
  it('keeps our own filled-in Hebrew spans (class tt-heb, dir, lang)', () => {
    const out = clean('<span class="tt-heb" dir="rtl" lang="he">א</span><span class="evil">x</span>');
    expect(out).toContain('<span class="tt-heb" dir="rtl" lang="he">א</span>');
    expect(out).not.toContain('evil');
  });
  it('decodes TGBTfT runs (tests/unit/tgbt.test.ts), keeping only clean styles and no font', () => {
    const out = clean('<span style="font-size:24.0pt;font-family:TGBTfT;color:red;background:url(x)">²</span><span style="font-family:TGBTfT" onclick="x">^<script>x</script></span>');
    expect(out).toBe('<span class="tt-tgbt" dir="rtl" lang="he">□<span style="font-size: 24.0pt; color: red">֑</span></span>');
  });
});

describe('sanitizeTutorialHtml: the real pages', () => {
  const dir = path.join(dataDir, 'tutorials');
  const pages = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.htm'));
  it('all 117 pages come out with only allowed tags and attributes, and keep their text', () => {
    expect(pages.length).toBe(117);
    for (const f of pages) {
      const html = fs.readFileSync(path.join(dir, f), 'utf8');
      const out = sanitizeTutorialHtml(html);
      expect(out, f).not.toMatch(BAD);
      const words = (s: string) => s.replace(/\s+/g, ' ').trim().split(' ').length;
      const src = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
      // TGBTfT runs shrink to one placeholder each; everything else is kept.
      expect(words(inventory(out).doc.body.textContent ?? ''), f).toBeGreaterThan(words(src) * 0.9);
    }
  });
});

// M10: help pages go through the same allowlist; images resolve under /content/help/, and a link between pages
// becomes span.tt-help-link[data-help-page=N] (N from the caller's resolver), never an href.
describe('sanitizeHelpHtml (M10)', () => {
  const toc = parseToc(fs.readFileSync(path.join(dataDir, 'help/uhtoc.xml'), 'utf8'));
  const link = (h: string) => resolveHelpHref(h, toc);
  const help = (html: string) => sanitizeHelpHtml(`<html><body>${html}</body></html>`, link);
  const HELP_TAGS = ['p', 'div', 'span', 'br', 'b', 'i', 'u', 'em', 'strong', 'font', 'table', 'tr', 'td', 'th', 'tbody', 'thead',
    'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img', 'sup', 'sub', 'center', 'hr'];
  /** Every element and attribute allowed; data-help-page / role / tabindex only on our link spans, holding a page number. */
  function checkHelp(out: string) {
    expect(out, out).not.toMatch(BAD);
    expect(out, out).not.toMatch(/href|mailto|evil/i);
    const { tags, attrs, doc } = inventory(out);
    for (const t of tags) expect(HELP_TAGS).toContain(t);
    for (const a of attrs) expect(a).not.toMatch(/^on|^src(doc|set)$|^href$|^usemap$|^poster$|^action$|^formaction$|^target$|^id$/);
    doc.querySelectorAll('[data-help-page], [role], [tabindex]').forEach((e) => {
      expect(e.tagName).toBe('SPAN');
      expect(e.getAttribute('class')).toBe('tt-help-link');
      const n = e.getAttribute('data-help-page')!;
      expect(n).toMatch(/^\d+$/);
      expect(Number(n)).toBeLessThan(toc.pages.length);
    });
    doc.querySelectorAll('img').forEach((i) => expect(i.getAttribute('src')).toMatch(/^(\/content\/help\/[a-z0-9_.%-]+(\/[a-z0-9_.%-]+)*$|data:image\/)/));
  }
  const cases: [string, string][] = [
    ['a javascript: link', '<a href="javascript:alert(1)">x</a>'],
    ['a javascript: link dressed as a page', '<a href="javascript:alert(1)//MainWindow-TT6.html">x</a>'],
    ['a remote link to a page name', '<a href="https://evil.example/MainWindow-TT6.html">x</a>'],
    ['a protocol-relative link', '<a href="//evil.example/MainWindow-TT6.html">x</a>'],
    ['a climbing link', '<a href="../../MainWindow-TT6.html">x</a><a href="..%2fMainWindow-TT6.html">y</a>'],
    ['a mailto', '<a href="mailto:sales@evil.example">mail</a>'],
    ['a link with an onclick, target and style', '<a href="MainWindow-TT6.html" onclick="alert(1)" target="_top" style="position:fixed">x</a>'],
    ['a page-supplied data-help-page', '<span data-help-page="0" class="tt-help-link" role="link" tabindex="0">x</span><p data-help-page="javascript:x">y</p>'],
    ['a link wrapping hostile children', '<a href="MainWindow-TT6.html"><img src=x onerror=alert(1)><script>x()</script>t</a>'],
    ['an image climbing out of help', '<img src="../tutorials/0a.htm"><img src="..%2F..%2Fencodings%2Ftraining.xml">'],
    ['a remote image', '<img src="https://evil.example/t.png"><img src="//evil.example/t.png">'],
    ['an absolute image path', '<img src="/content/tutorials/x.png">'],
    ['a javascript image', '<img src="javascript:alert(1)">'],
    ['an area / map', '<map name=m><area href="MainWindow-TT6.html"></map>'],
  ];
  for (const [what, html] of cases) {
    it(`neutralises ${what}`, () => checkHelp(help(html)));
  }
  it('a page-supplied data-help-page, role or tabindex never survives (only links the resolver made carry them)', () => {
    expect(help('<span data-help-page="0" class="tt-help-link" role="link" tabindex="0">x</span>')).toBe('<span>x</span>');
  });
  it('maps a sibling link to its page number, keeps its text, and drops a dead one to plain text', () => {
    const out = help('<p>See <a href="Audio%20settings.htm"><span style="color:blue">Audio</span></a> and <a href="MainWindow-TT5.html">old</a>.</p>');
    checkHelp(out);
    const { doc } = inventory(out);
    const a = doc.querySelectorAll('[data-help-page]');
    expect(a.length).toBe(1);
    expect(a[0].getAttribute('data-help-page')).toBe(String(pageOf(toc, 'AudioSettings.html')));
    expect(a[0].getAttribute('role')).toBe('link');
    expect(a[0].getAttribute('tabindex')).toBe('0');
    expect(a[0].textContent).toBe('Audio');
    expect(doc.body.textContent).toBe('See Audio and old.');
  });
  it('resolves a relative image under /content/help/, lower case; the tutorials still use /content/tutorials/', () => {
    const out = help('<img width=102 height=18 id="Picture 96" src="Audio%20settings_files/image018.jpg">');
    expect(inventory(out).doc.querySelector('img')!.getAttribute('src')).toBe('/content/help/audio%20settings_files/image018.jpg');
    expect(cleanImgSrc('A/B.png', 'help')).toBe('/content/help/a/b.png');
    expect(cleanImgSrc('A/B.png')).toBe('/content/tutorials/a/b.png');
    expect(cleanImgSrc('A/B.png', '__proto__' as never)).toBeNull();
    expect(cleanImgSrc('A/B.png', 'constructor' as never)).toBeNull();
    // A tutorial page's link is still unwrapped, not mapped.
    expect(sanitizeTutorialHtml('<body><a href="MainWindow-TT6.html">x</a></body>')).toBe('x');
  });
  it('all 18 TOC pages (UTF-16 and windows-1252 among them) come out clean, keep their text, and map their links', () => {
    let links = 0, imgs = 0;
    for (const p of toc.pages) {
      const html = decodeText(fs.readFileSync(path.join(dataDir, 'help', p.source)));
      const out = sanitizeHelpHtml(html, link);
      checkHelp(out);
      const words = (s: string) => s.replace(/\s+/g, ' ').trim().split(' ').length;
      const src = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
      expect(words(inventory(out).doc.body.textContent ?? ''), p.source).toBeGreaterThan(words(src) * 0.95);
      links += inventory(out).doc.querySelectorAll('[data-help-page]').length;
      imgs += inventory(out).doc.querySelectorAll('img').length;
    }
    expect(toc.pages.length).toBe(18);
    expect(links).toBeGreaterThanOrEqual(15);
    expect(imgs).toBeGreaterThan(100);
  });
});
