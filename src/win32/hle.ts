// Import name -> handler table (mirrors spike/win32.py install()).
//
// Handlers live in kernel.ts (KERNEL32, ADVAPI32) and user.ts (USER32, WINMM).
// STUB_RETURNS_0 is the explicit allowlist of imports whose spike handler is
// nothing but `return 0`; they get a generic stdcall stub. Any other import
// that has no handler throws "unimplemented import DLL!name" when called
// (sched.ts _on_stub), as the spike faults. dtUS.dll's only such imports are
// WINMM mmioOpenA/mmioRead/mmioDescend/mmioAscend/mmioClose (never called).

import type { Emu, HandlerFn } from './sched';
import { installKernel } from './kernel';
import { installUser } from './user';

/** name -> stdcall arg count, for spike handlers whose whole body is `return 0`. */
export const STUB_RETURNS_0: Readonly<Record<string, number>> = {
  FormatMessageA: 7,
  LocalFree: 1,
  GetThreadPriority: 1,
  RegCloseKey: 1,
  ShowWindow: 2,
  DefWindowProcA: 4,
  waveOutReset: 1,
  waveOutPause: 1,
  waveOutRestart: 1,
  waveOutSetVolume: 2,
};

export function install(e: Emu) {
  const H = e.handlers;
  const reg = (nargs: number, name: string, fn: HandlerFn) => {
    if (H.has(name)) throw new Error(`duplicate handler ${name}`);
    H.set(name, { nargs, fn });
  };
  installKernel(e, reg);
  installUser(e, reg);
  for (const [name, nargs] of Object.entries(STUB_RETURNS_0)) reg(nargs, name, () => 0);
}
