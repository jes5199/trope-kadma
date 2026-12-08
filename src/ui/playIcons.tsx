// The "Play (with options)" icons, redrawn as small SVGs from the original's menu (shots/m553/m553-menu.png; no
// bitmap of them is in the data handoff): a green play triangle, plus
//   repeat: a loop arrow and a black bar;   aliyah: a purple scroll column;   verse: the sof pasuk (two diamonds);
//   group: a loop arrow and a magenta bar;  word: a loop arrow.
import type { JSX } from 'preact';
import type { PlayMode } from './readerPlay';

const GREEN = '#10b010';
const Tri = () => <path d="M5 4 L5 18 L13 11 Z" fill={GREEN} />;
const Loop = () => <path d="M4.5 9 C1 4, 9 1.5, 13 3 C17 4.5, 16.5 9, 13.5 10" fill="none" stroke="#111" stroke-width="1.2" />;
const Bar = ({ color }: { color: string }) => <rect x="11" y="9" width="7" height="3" fill={color} />;
const Diamonds = () => <g fill="#111"><path d="M16 4 L18 6 L16 8 L14 6 Z" /><path d="M16 12 L18 14 L16 16 L14 14 Z" /></g>;
const Scroll = () => (
  <g fill="none" stroke="#800080" stroke-width="1.2">
    <rect x="14.5" y="3.5" width="6" height="14" />
    <path d="M16.5 6 v3 M16.5 11 v4 M18.5 6.5 h-1 M18.5 13 h-1" />
  </g>
);

const PARTS: Record<PlayMode, () => JSX.Element> = {
  repeat: () => <><Loop /><Tri /><Bar color="#111" /></>,
  aliyah: () => <><Tri /><Scroll /></>,
  verse: () => <><Tri /><Diamonds /></>,
  group: () => <><Loop /><Tri /><Bar color="#ff00ff" /></>,
  word: () => <><Loop /><Tri /></>,
};

export function PlayIcon({ mode }: { mode: PlayMode }) {
  const P = PARTS[mode];
  return (
    <svg class={`play-ico play-ico-${mode}`} data-icon={mode} width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><P /></svg>
  );
}
