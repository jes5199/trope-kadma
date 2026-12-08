#!/usr/bin/env python3
# Applies one mutation at a time to the SoundFont modules, runs the unit test, restores. Shows each test can go red.
# Usage: python3 -I scripts/soundfont-mutants.py "$PWD"   (tt-39d: every mutant must turn tests/unit/soundfont.test.ts red)
import subprocess, sys, pathlib
root = pathlib.Path(sys.argv[1])
M = [
  ('loader: a second request() fetches again', 'src/ui/soundfont.ts', "if (this._state !== 'idle') return this.pending ?? Promise.resolve();", "if (this._state === 'ready') return Promise.resolve();"),
  ('loader: a failure is not sticky (back to idle)', 'src/ui/soundfont.ts', "    this.set('failed');\n  }", "    this.set('idle');\n  }"),
  ('loader: no SoundFont signature check', 'src/ui/soundfont.ts', "!== 'sfbk')", "!== new TextDecoder().decode(new Uint8Array(b, 8, 4)))"),
  ('loader: take() hands the bytes out twice', 'src/ui/soundfont.ts', "if (this._state !== 'loaded') return null;\n    const b = this.bytes; this.bytes = null;", "const b = this.bytes;"),
  ('synth: note-on velocity 100, not 72', 'src/ui/sfInstrument.ts', "type: 'on', ch: v.ch, note: v.note, vel: VELOCITY_ON });\n      }", "type: 'on', ch: v.ch, note: v.note, vel: 100 });\n      }"),
  ('synth: no octave (+12 dropped: note of the sung hz)', 'src/ui/sfInstrument.ts', "note: midiNote(hz),", "note: midiNote(hz) - 12,"),
  ('synth: ons before offs at one instant', 'src/ui/sfInstrument.ts', "Number(b.off) - Number(a.off)", "Number(a.off) - Number(b.off)"),
  ('synth: everything handed over at once (no lookahead)', 'src/ui/sfInstrument.ts', "export const LOOKAHEAD = 0.2;", "export const LOOKAHEAD = 1e9;"),
  ('synth: Stop does not move to another channel', 'src/ui/sfInstrument.ts', "this.chIdx = (this.chIdx + 1) % CHANNELS.length;", ""),
  ('router: always the fallback', 'src/ui/sfInstrument.ts', "get active(): InstrumentLike { return this.sf ?? this.fallback; }", "get active(): InstrumentLike { return this.fallback; }"),
  ('router: end goes to the active sound, not the owner', 'src/ui/sfInstrument.ts', "end(mark: number, t1: number) { this.owner.get(mark)?.end(mark, t1); }", "end(mark: number, t1: number) { this.active.end(mark, t1); }"),
]
for name, f, a, b in M:
  p = root / f
  orig = p.read_text()
  assert orig.count(a) == 1, (name, orig.count(a))
  p.write_text(orig.replace(a, b))
  try:
    r = subprocess.run(['nice', '-n', '19', 'npx', 'vitest', 'run', '--testTimeout=60000', 'tests/unit/soundfont.test.ts'], cwd=root, capture_output=True, text=True)
    out = r.stdout + r.stderr
    line = [l for l in out.splitlines() if 'Tests ' in l]
    failed = [l.strip() for l in out.splitlines() if l.strip().startswith('FAIL ')]
    print(f"{'RED  ' if r.returncode else 'GREEN'} {name}: {line[-1].strip() if line else '?'}")
    for l in failed[:3]: print('      ', l.split('>', 1)[-1].strip()[:110])
  finally:
    p.write_text(orig)
