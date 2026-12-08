// tt-ri6s.16: the visual viewport's place and size as <html> custom properties (the dialogs' place on a phone).
import { viewportVars, trackVisualViewport } from '../../src/ui/visualViewport';

it('viewportVars: offset and size in px, rounded to 0.01', () => {
  expect(viewportVars({ offsetLeft: 312.4567, offsetTop: 0, width: 390, height: 843.999 }))
    .toEqual({ '--vv-x': '312.46px', '--vv-y': '0px', '--vv-w': '390px', '--vv-h': '844px' });
});

it('trackVisualViewport writes the vars now and on resize/scroll, and stops when uninstalled', () => {
  const handlers: Record<string, () => void> = {};
  const vv = { offsetLeft: 0, offsetTop: 0, width: 390, height: 844,
    addEventListener: (t: string, f: () => void) => { handlers[t] = f; }, removeEventListener: (t: string) => { delete handlers[t]; } };
  const props = new Map<string, string>();
  const win = { visualViewport: vv, document: { documentElement: { style: { setProperty: (k: string, v: string) => props.set(k, v) } } } };
  const stop = trackVisualViewport(win as never);
  expect(props.get('--vv-w')).toBe('390px');
  vv.offsetLeft = 200; handlers.scroll();
  expect(props.get('--vv-x')).toBe('200px');
  vv.height = 400; handlers.resize();
  expect(props.get('--vv-h')).toBe('400px');
  stop();
  expect(Object.keys(handlers)).toEqual([]);
  expect(trackVisualViewport({ visualViewport: null } as never)()).toBeUndefined(); // no API: a no-op
});
