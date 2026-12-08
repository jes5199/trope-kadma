// @vitest-environment happy-dom
// tt-qe5: the tutor test's empty boxes. The original (shots gea/10C-7box-before-play.png, 2C-highlight-on.png, sampled
// at 1:1) draws every box with the same 1px black outline; the blue/brown "alternation" in a downscaled view is its
// ClearType colour fringe on the vertical edges, identical box to box. Ours: one rule, black, 1px, for every box.
import fs from 'node:fs';
import path from 'node:path';

it('every test box has the same 1px black outline', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/tutor/tutor.css'), 'utf8');
  document.head.innerHTML = `<style>${css}</style>`;
  document.body.innerHTML = `<div class="tt-line" style="font-size:32px">${
    Array.from({ length: 7 }, (_, i) => `<span class="tt-box${i === 0 ? ' sel' : ''}"><span class="tt-sq"></span></span>`).join('')}</div>`;
  const sq = [...document.querySelectorAll<HTMLElement>('.tt-sq')];
  expect(sq).toHaveLength(7);
  const looks = sq.map((e) => {
    const s = getComputedStyle(e);
    return ['top', 'right', 'bottom', 'left'].map((d) =>
      `${s.getPropertyValue(`border-${d}-width`)} ${s.getPropertyValue(`border-${d}-style`)} ${s.getPropertyValue(`border-${d}-color`)}`);
  });
  for (const l of looks) for (const side of l) expect(side).toMatch(/^1px solid (#000|#000000|rgb\(0, 0, 0\)|black)$/);
  expect(new Set(looks.map((l) => l.join('|'))).size).toBe(1);
});

// tt-151: with trope group colours on, the selected box (on its darkened group colour) has a light outline
// (shots/gea/2C-highlight-on.png at 1:1: white, b7 re-read); the other boxes stay black, and without the colours
// (10C, the grey selection) the selected one stays black too.
it('the selected box on a group colour has a light outline, the rest black', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/tutor/tutor.css'), 'utf8');
  document.head.innerHTML = `<style>${css}</style>`;
  document.body.innerHTML = `<div class="tt-line" style="font-size:32px">${
    Array.from({ length: 4 }, (_, i) => `<span class="tt-box grp${i === 1 ? ' sel' : ''}"><span class="tt-sq"></span></span>`).join('')
  }<span class="tt-box sel"><span class="tt-sq"></span></span></div>`;
  const col = [...document.querySelectorAll<HTMLElement>('.tt-sq')].map((e) => getComputedStyle(e).getPropertyValue('border-top-color'));
  const black = /^(#000|#000000|rgb\(0, 0, 0\)|black)$/;
  expect(col).toHaveLength(5);
  expect(col[1]).toMatch(/^(#fff|#ffffff|rgb\(255, 255, 255\)|white)$/);
  for (const i of [0, 2, 3, 4]) expect(col[i]).toMatch(black);
});

// tt-151 generalised (b7 2-tt151-sofpasuk-cyan.png, 2-tt151-zakef-yellow.png, reference msg 51002): on cyan and yellow as on
// fuchsia, the selected box is the group colour darkened (x0.75: (84,191,191), (191,191,84), (191,108,191)) with a WHITE
// outline (34 px of (255,255,255) in each of the three shots; the (253,229,224) first read in 2C is a ClearType fringe)
// and its trope mark drawn light (white) too.
it.each([['cyan', 'rgb(84, 191, 191)'], ['yellow', 'rgb(191, 191, 84)'], ['fuchsia', 'rgb(191, 108, 191)']])(
  'on %s: the selected box\'s outline and mark are white; an unselected box\'s mark stays dark', (_n, bg) => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/tutor/tutor.css'), 'utf8');
    document.head.innerHTML = `<style>${css}</style>`;
    document.body.innerHTML = `<div class="tt-line" style="font-size:32px">`
      + `<span class="tt-box sel grp" style="background:${bg}"><span class="tt-sq"></span><span class="tt-mk">x</span></span>`
      + `<span class="tt-box grp"><span class="tt-sq"></span><span class="tt-mk">x</span></span></div>`;
    const [sq0] = [...document.querySelectorAll<HTMLElement>('.tt-sq')];
    const [mk0, mk1] = [...document.querySelectorAll<HTMLElement>('.tt-mk')];
    const white = /^(#fff|#ffffff|rgb\(255, 255, 255\)|white)$/;
    expect(getComputedStyle(sq0).getPropertyValue('border-top-color')).toMatch(white);
    expect(getComputedStyle(mk0).getPropertyValue('color')).toMatch(white);
    expect(getComputedStyle(mk1).getPropertyValue('color')).not.toMatch(white);
  });
