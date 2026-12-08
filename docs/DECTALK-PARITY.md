# DECtalk parity: where the TS engine can differ from the oracle

The oracle is the Python spike: `dtUS.dll` on Unicorn 2.1.4, which runs QEMU 5 TCG with
softfloat `floatx80`. Byte-exact PCM is the target (plan, ground rules). This file records every
known source of divergence, what we measured, and any tolerance we accept.

## 1. x87 on float64 (Task 3)

`src/x86/ops-x87.ts` keeps the eight x87 data registers as float64. Real hardware, and the
oracle, keep 80-bit extended values: a 64-bit mantissa and a 15-bit exponent.

### Measured: `tests/vectors/x87.json`

| set | vectors | match | mismatch | max ST ULP (float64) |
|---|---|---|---|---|
| exact (gated) | 2,016 | **2,016 (100%)** | 0 | 0 |
| stress (reported) | 672 | 589 | **83** | **268,216,128** (PC=24); **1** if PC=24 is excluded |

`npx vitest run tests/x86/x87-vectors.test.ts` prints the stress line. Set
`X87_STRESS_DETAIL=1` to list every mismatch. Comparisons are made as float64: the oracle's 80-bit
result is rounded to nearest-even double, and ULPs are float64 ULPs. All 83 mismatches are in ST
values. Every memory result (fst/fstp m32/m64, fist/fistp m16/m32/m64 with saturation), every
status word under `swMask`, every tag word, and every fptan result matched.

Stress mismatches by control word. "64-bit in" means a pre-state register carried a mantissa that
does not fit in 53 bits.

| PC (precision) | RC (rounding) | 64-bit in | vectors | mismatch | max ULP |
|---|---|---|---|---|---|
| 0 = 24-bit | nearest | no | 58 | 21 | 268,216,128 |
| 0 = 24-bit | nearest | yes | 20 | 9 | (same class) |
| 2 = 53-bit | nearest | no | 140 | **0** | 0 |
| 2 = 53-bit | nearest | yes | 43 | 2 | 1 |
| 2 = 53-bit | down | no / yes | 48 / 17 | 18 / 4 | 1 |
| 2 = 53-bit | up | no / yes | 71 / 17 | 11 / 4 | 1 |
| 2 = 53-bit | truncate | no / yes | 60 / 24 | 6 / 6 | 1 |
| 3 = 64-bit | nearest | no / yes | 52 / 19 | 0 / 0 | 0 |
| 3 = 64-bit | truncate | no / yes | 76 / 27 | 0 / 2 | 1 |

### Analysis: float64 vs 80-bit

Each mismatch falls into one of four classes, and each has a known cause.

1. **PC = 24-bit (CW 0x0000): 30 mismatches, up to 2.7e8 ULP.** QEMU honours PC and rounds
   results to a 24-bit mantissa. We ignore PC, so our result has 29 more correct bits. The ULP
   number is large only because it is measured in float64 ULPs: the error is under 1 float32 ULP.
   *Relevance:* Unicorn starts with CW = 0x0000, but the DLL sets 0x0200 through `_controlfp`
   before any FP work in the spike. Decision tt-yw9 starts both engines at the Windows default,
   0x027F (PC=53). PC=24 therefore never occurs in our runs. It is not modelled.
2. **Directed RC on arithmetic (down/up/truncate): 49 mismatches, all 1 ULP.** JS arithmetic is
   always round-to-nearest-even. Only fist/fistp (integer rounding) and fst m32 (float32
   narrowing) honour RC. *Relevance:* the DLL runs arithmetic only at RC=nearest (0x0200/0x027F).
   `_ftol` switches to 0x0E00 (truncate) only around a `fistp`, which we round correctly in all
   four modes; the exact set covers this across RC modes. Not modelled.
3. **64-bit mantissa inputs at PC=53: 2 mismatches, 1 ULP.** The pre-state register held an 80-bit
   value that we must round to float64 on load. The oracle then rounds the 80-bit operand once,
   while we have already rounded it twice (load, then op). In the DLL's regime (PC=53, RC=nearest)
   every arithmetic result is already a 53-bit value, so extra mantissa bits can only enter
   through a load that bypasses PC:
   - `fld m80` (not executed, not implemented: it faults);
   - `fild m64` of a value above 2^53;
   - the constants `fldpi`/`fldl2e`/... (not executed, not implemented);
   - `fptan`, which in the oracle is the host's double `tan()` (§1.1), so it carries no extra
     bits.
4. **PC = 64-bit (CW 0x037F/0x0F7F/0x0E00): 2 mismatches (1 ULP), all at RC=truncate with 64-bit
   inputs.** At PC=64 and RC=nearest, all 71 matched, but *only as float64*. The oracle's register
   holds up to 11 more mantissa bits, which this comparison rounds away. In a chain of operations
   those bits would feed the next operation and could flip a final rounding. This is the case the
   task asks us to document. It does not arise in the DLL: 0x0E00 (PC=64) is in effect only for
   `_ftol`'s `fistp`, which does no arithmetic. If a future trace shows arithmetic under PC=64,
   float64 cannot be bit-exact there. A soft 80-bit path would be needed.

Not covered by the stress set, but a theoretical risk at PC=53 and RC=nearest: **exponent range**.
x87 keeps a 15-bit exponent even when PC=53. An intermediate above ~1.8e308 stays finite in the
register, where float64 overflows to Inf. One below ~2.2e-308 keeps a full 53-bit mantissa, where
float64 goes subnormal and loses bits. It is then double-rounded when stored to m64. DSP code that
works on audio-scale values should never get near either limit. Lockstep (Task 6) would expose it.

**Conclusion for PCM parity.** In the regime the DLL actually runs in (PC=53, RC=nearest, plus
`fistp` under RC=truncate), float64 matched the oracle on 140/140 stress vectors with
double-representable inputs, and on 2,016/2,016 exact vectors. Byte-exact PCM remains the
expectation. Any divergence found in Task 6/7 should be checked first against classes 3 and 4 and
the exponent-range risk.

#### 1.1 fptan

Unicorn's `fptan` converts ST(0) to double, calls the host `tan()`, and converts back. We use
`Math.tan`. All 48 fptan vectors (36 exact, 12 stress) matched bit for bit in Node. `Math.tan` is
not required by the spec to be correctly rounded. V8 uses fdlibm, and glibc's `tan` is correctly
rounded in practice, so the two agree here, but this is a platform dependency to recheck if a
browser's PCM differs from Node's. |x| ≥ 2^63 sets C2 and leaves the stack unchanged (unit test
only: there is no vector).

### Policies in the x87 model

- **Exception flags are not modelled.** PE, UE, OE, ZE, DE, IE, SF, ES and B are never set, and
  no #MF is raised (`wait` is a no-op). QEMU 5 does not raise them either: no post-SW in either
  vector set has one, including inexact stress results. Masked IEEE responses (x/0 = ±Inf,
  0/0 = NaN) come from float64. Real hardware would set PE on almost every inexact result. Only
  code that reads the exception bits (`_statusfp`, `_clearfp`) could notice.
- **Stack overflow and underflow throw** a `CpuFault` such as `x87 stack overflow: push onto full
  stack [d9e8] at eip=…` or `x87 stack underflow: ST(1) is empty [d8c1] …`. They do not produce
  the masked "indefinite" NaN. The DLL never faults this way, so a fault means an interpreter bug.
  No vector exercises a stack fault (unit-tested in `tests/x86/x87-unit.test.ts`).
- **C1** is cleared by every data instruction; this matches all vectors.
- **Tag word**: we store only empty vs non-empty. `getFTag()` derives the full word from the values
  (00 valid, 01 zero, 10 NaN/Inf, 11 empty), and it matched every vector's full tag word. A
  float64 subnormal is a normal number in 80-bit, so it is tagged valid, which is correct.
- **Unimplemented forms fault** with their encoding: ffree, fld/fstp m80, fldpi and the other
  constants, fninit, fnstsw m16, the DA/DE integer arithmetic forms, and so on. Only what the
  census found, plus the sibling forms in the vectors, is implemented.
- **Initial CW** is 0x027F, the Windows default (tt-yw9). The vector harness always loads CW from
  each vector's `pre`.

### Red checks (gates seen failing)

- Swapping fsub and fsubr in `arith()` made 240 of 2,016 exact vectors fail. These were exactly
  the 15 fsub/fsubr/fsubp/fsubrp patterns, in all D8/DC/DE register and memory forms.
- Making `roundInt` round ties up instead of to even failed the fist/fistp vectors with .5
  operands (`df:/7:m:fistp#11`, `g:db:/2:m:fist:db13#0`, …).

Both were restored, and the suite is green.

## 2. Win32 HLE, scheduler and clock (Tasks 4–5)

`src/win32/` ports `spike/win32.py` and the scheduler half of `spike/dtemu.py` handler for
handler (119 handlers; the same names, arg counts and return values). The port is checked
call for call against the oracle: `tests/win32/init.test.ts` compares every import call
during DllMain + L15 StartupEx + run-until-idle (tid, name, args, result: 402 calls) with
`local/traces/init_imports.json` from `spike/dump_layout.py --imports`. They match exactly,
including heap pointers, handles, the final virtual clock and the TTS handle.

### Addresses are the spike's

Every virtual address (heap, stacks, TEBs, misc strings, stubs, image) is the spike's, so
values compare directly in traces. Only the *mapped* sizes shrink (tt-9cq, `src/win32/layout.ts`).
The `Memory` page table maps sparse guest regions onto one compact ArrayBuffer.

| region | address | spike mapped | TS mapped | measured peak (`spike/measure_mem.py`) |
|---|---|---|---|---|
| low (TEB/PEB/misc) | 0x0 | 1 MB | 1 MB | misc 64 B |
| stacks | 0x100000 + 1 MB·(tid−1) | 32 × 1 MB | top 256 KB of each slot, ≤ 8 threads, mapped on creation | 6.4 KB (T1), 3.5 KB (T3) |
| stubs | 0x2200000 | 64 KB | 64 KB | 127 stubs |
| heap | 0x3000000 | 128 MB | **16 MB** | 336 KB init; 349 KB golden-40; **970 KB full aliyah** |
| VirtualAlloc | 0x40000000 | 64 MB | 1 MB | 0 |
| dtUS.dll | 0x10000000 | 640 KB | 640 KB | — |
| **total** | | **~226 MB** | **~20.7 MB backing** | |

### Deterministic clock

Neither engine reads a host clock. `SpikeClock` (the default, `src/win32/sched.ts`) reproduces
the spike: `now_ms` starts at 1000; it advances by 1 per scheduler slice; and when every
thread is in a timed wait, it jumps to the earliest deadline. GetTickCount, timeGetTime, the
MSG `time` field and wait deadlines read it. GetLocalTime returns the fixed SYSTEMTIME
2012-11-19 (Monday) 12:00:00.000. That date is the spike's packed fields
`(2012, 11, 1, 19, 12, 0, 0, 0)`, where the third field (1) is wDayOfWeek. `dtdic.log` lines
read `11/19/12 12:00:00`. The clock can be injected (`new Emu({ clock })`), which allows a
residual PCM difference against the real app to be tested against tick-seeded randomness.
None of GetTickCount, timeGetTime or timed waits occurs on the init path. The clock reaches
1041 ms after init in both engines.

Caveat for lockstep: the clock counts *slices*. A slice ends on a block, a yield (Sleep(0),
CreateThread), a host return, a thread exit, or after 2,000,000 instructions. The two engines
count instructions differently. Unicorn counts each `rep` iteration, and the stub hook, as one
instruction each. The TS scheduler counts a stub as one but a whole `rep` instruction as one.
A slice that runs out of budget therefore ends at different points in the two engines. Within
init no slice comes close to the budget. FINDINGS §4 reports identical PCM with 20 K and 20 M
slices.

### Per-thread CPU state and the FPU default (tt-39r, tt-yw9)

A green thread's context is its GPRs, EIP, EFLAGS, FS base (its own TEB), and the x87 state
(`fpr`, `ftop`, `fempty`, `fsw`, `fcw`). A new thread inherits its creator's EFLAGS, as in the
spike (Unicorn `context_save`). It gets zeroed GPRs and the Windows default FPU state:
CW 0x027F, SW 0, and all registers empty. The spike oracle now does the same
(`Emu._fpu_reset`). Before this change, Unicorn started at CW 0x0000 with all tags *valid*
(FPTAG 0xD555), and new threads cloned the creator's FPU. After init, T1 has CW 0x023F (set by
the CRT `_controlfp`) and T2–T4 have 0x027F. The old values were 0x0200 for every thread.
**PCM is unchanged:** golden_40 has md5 `2fef1887…` before and after, and all four
`run_spike.py` WAVs are byte-identical.

### Known deliberate deviations from the spike

- `ExitThread`: the spike's handler calls `_exit_thread` and then raises Block, which
  overwrites "dead" with "blocked", contrary to its own comment. The TS port keeps the thread
  dead. This path is not exercised.
- ExitProcess, TerminateProcess and UnhandledExceptionFilter throw at once, where the spike
  set `fault` and raised on the next scheduler round.
- An import with no handler throws `unimplemented import DLL!name` at call time. The only
  exception is the explicit `STUB_RETURNS_0` allowlist (`src/win32/hle.ts`): the 10 spike
  handlers whose whole body is `return 0`. dtUS.dll's unhandled imports are WINMM `mmio*`,
  and they are never called.
- Files live in `MemFS`, which stands in for the spike's `vendor/dectalk` root and its
  `local/out` dir. The spike's `find_file` also searches `local/out`, so a leftover
  `dtdic.log` there changes the import sequence: the CRT append-mode probe reads its last
  byte. Oracle traces must therefore run in a fresh outdir, as `dump_layout.py` does.

## 3. Engine API and PCM parity (Task 7)

`src/dectalk/engine.ts` (`DecTalkEngine`) ports `spike/dectalk.py`: DllMain + L15 StartupEx with
registry MainDict = `dtalk_hb.dic` (an in-memory 8-zero-byte file), then per utterance L8 open-wave
(an in-memory `out/<name>`) → L4(h, text, TTS_FORCE) → run until idle → L9 → run → parse the WAV.

### References

`spike/engine_refs.py` runs each case on a **fresh** spike engine in its own fresh outdir
(`local/ref/<case>/`, WAV path `C:\out\<case>.wav`) and writes `tests/vectors/engine-refs.json`:
the input string, the sample count, the sha256 of the s16le PCM, the WAV md5, and every mark.
`tests/dectalk/parity.test.ts` reads only that JSON (plus the vendored DLL), so it runs without
`local/`. Each case runs after `reset()` (a fresh emulator), so utterance order does not matter.

| case | input | samples | marks | spike WAV md5 | TS result |
|---|---|---|---|---|---|
| hello_hb | `run_spike.py` hello_hb | 10,082 | 0 | `972b40c0…` | **byte-exact** |
| pitch_scale | `iy<600,F>` for F = 100/147/200/250 Hz | 32,376 | 0 | `5d54cb3c…` | **byte-exact** |
| app_style | `run_spike.py` app_style (marks 5, 6, 7) | 32,731 | 3 | `5c6fc012…` | **byte-exact, marks identical** |
| golden_40 | `breisheet-rishon-207.txt` up to mark 40 + `[_<300>]` | 234,797 | 40 | `74fdaab5…` | **byte-exact, 40/40 marks identical** |

No tolerance is needed: PCM is byte-exact and every mark sample is identical.

Mark samples use the spike's formula: bytes flushed through WriteFile + the fill of the CRT `FILE`
buffer (the `_iob` scan of dtUS `.data`), minus the header, over 2. That sum is the number of bytes
`fwrite` has accepted when the callback fires, so it is already exact. A WriteFile hook would only
reproduce it. The streamed chunks (one per WriteFile to the wave file) concatenate to the final
PCM. A mark's sample is never below the PCM already streamed (asserted).

The WAV base name (the spike's `utt<n>.wav` vs `<case>.wav`) does not change the PCM: app_style
gives the same sha256 under three names of different lengths (checked ad hoc).

### Red checks

- Default thread FPU CW 0x027F → 0x0E7F (RC = truncate): app_style PCM sha256 fails
  (`f27b93b6…` vs `33d6b1b6…`). hello_hb and pitch_scale still pass, so that path does not reach a
  rounding-sensitive `fist`.
- Mark offset without the CRT buffer fill (flushed bytes only): app_style marks fail
  (0 / 10,218 / 16,362 vs 1,704 / 10,508 / 16,685).

Both were restored, and the suite is green.

### Speed (Node 24.13, one core of a 4-vCPU VM, `src/x86` as of b71ff42, before the x86-perf branch)

| case | audio | wall | × realtime | guest instructions | M insn/s |
|---|---|---|---|---|---|
| hello_hb | 0.91 s | 0.93 s | 0.98 | 4.9 M | 5.2 |
| pitch_scale | 2.94 s | 2.86 s | 1.03 | 15.5 M | 5.4 |
| app_style | 2.97 s | 2.43 s | 1.22 | 15.9 M | 6.5 |
| golden_40 | 21.30 s | 19.5–21.3 s | **1.0–1.1** | 120.8 M | 5.7–6.2 |

Init (DllMain + StartupEx) costs about 0.1 s. Synthesis runs at about 5.7 M guest instructions per
audio second, so the engine needs about 5.7 M insn/s to keep up with playback. Today it only just
does. The spike runs golden_40 at 1.4× (14.8 s).
