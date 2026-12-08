// tt-ri6s.16 (owner request): the visible part of the page, for the dialogs on a phone. The workalike is at least 960 wide
// (.app's min-width), so a phone's layout viewport, which a position: fixed overlay fills, grows past the screen, and a
// dialog centred in it lands off screen. This keeps --vv-x/--vv-y (the visual viewport's offset in the layout viewport)
// and --vv-w/--vv-h (its size) on <html>, in CSS px; styles.css places the dialog overlays there under its small-screen
// query only. Desktop never reads them, so its rendering is unchanged.

/** The four custom properties for a visual viewport (rounded to 0.01 px). */
export function viewportVars(v: { offsetLeft: number; offsetTop: number; width: number; height: number }): Record<string, string> {
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  return { '--vv-x': px(v.offsetLeft), '--vv-y': px(v.offsetTop), '--vv-w': px(v.width), '--vv-h': px(v.height) };
}

/** Track window.visualViewport into <html>'s custom properties; returns the uninstaller (none without the API). */
export function trackVisualViewport(win: Window = window): () => void {
  const vv = win.visualViewport;
  if (!vv) return () => {};
  const root = win.document.documentElement;
  const update = () => { for (const [k, v] of Object.entries(viewportVars(vv))) root.style.setProperty(k, v); };
  update();
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update); };
}
