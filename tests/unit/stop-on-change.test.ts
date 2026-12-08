// @vitest-environment happy-dom
// App stops the chant when the heard melody style changes (useStopOnChange), also when it is a lesson's style whose
// TYPE differs from the reading's (review of m8-tutor, medium).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { useStopOnChange } from '../../src/ui/tutor/useStopOnChange';

function Probe({ k, stop }: { k: string | null; stop(): void }) {
  useStopOnChange(k, stop);
  return null;
}

describe('useStopOnChange', () => {
  it('stops on a change from one style to another, never on the first value or to/from null', () => {
    const el = document.createElement('div');
    const stop = vi.fn();
    const show = (k: string | null) => act(() => { render(h(Probe, { k, stop }), el); });
    show(null);
    show('Torah/Ashkenazic - Common Melody'); // styles loaded: the first value
    expect(stop).not.toHaveBeenCalled();
    show('Torah/Ashkenazic - Common Melody'); // a re-render with the same style
    expect(stop).not.toHaveBeenCalled();
    show('Haftarah/Ashkenazic - Common Melody'); // a lesson of another TYPE: same name, another melody
    expect(stop).toHaveBeenCalledTimes(1);
    show('Haftarah/Ashkenazic - Rosowsky'); // the What you hear menu, mid-exercise
    expect(stop).toHaveBeenCalledTimes(2);
    show(null);
    show('Haftarah/Ashkenazic - Zemel');
    expect(stop).toHaveBeenCalledTimes(2);
    render(null, el);
  });
});
