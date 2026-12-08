import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import '../ui/styles.css';
import './playground.css';
import { PRESETS, HELLO_HB } from '../dectalk/presets';
import { SAMPLE_RATE, workerName, type EngineKind, type FromWorker, type LogLevel, type ToWorker } from '../dectalk/protocol';
import { encodeWav } from '../dectalk/wav';
import { ChunkScheduler, activeMarkIndex, insertMark } from './scheduler';

type Mark = { mark: number; sample: number; approx: boolean };
type LogLine = { t: number; level: LogLevel; msg: string };
type Status = 'starting' | 'idle' | 'synth' | 'playing';

/** Exposed for the Playwright check (scripts/playground-e2e.ts). */
export interface PlaygroundStats {
  engine: EngineKind | null; id: number; chunks: number; samples: number; sumSq: number;
  contiguous: boolean; marks: number; done: boolean; errors: string[];
}
declare global { interface Window { __dectalk?: PlaygroundStats } }

const params = new URLSearchParams(location.search);
const enginePref = params.get('engine') === 'mock' ? 'mock' : 'auto';
const fmtS = (samples: number) => (samples / SAMPLE_RATE).toFixed(2) + ' s';

function Playground() {
  const [text, setText] = useState(HELLO_HB);
  const [preset, setPreset] = useState('hello');
  const [engine, setEngine] = useState<EngineKind | null>(null);
  const [status, setStatus] = useState<Status>('starting');
  const [marks, setMarks] = useState<Mark[]>([]);
  const [active, setActive] = useState(-1);
  const [log, setLog] = useState<LogLine[]>([]);
  const [received, setReceived] = useState(0);
  const [playhead, setPlayhead] = useState(0);
  const [hasAudio, setHasAudio] = useState(false);

  const worker = useRef<Worker | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const sched = useRef(new ChunkScheduler());
  const sources = useRef<AudioBufferSourceNode[]>([]);
  const pcm = useRef<Int16Array[]>([]);
  const curId = useRef(0);
  const marksRef = useRef<Mark[]>([]);
  const total = useRef<number | null>(null);
  const raf = useRef(0);
  const listRef = useRef<HTMLOListElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const stats = useRef<PlaygroundStats>({ engine: null, id: 0, chunks: 0, samples: 0, sumSq: 0, contiguous: true, marks: 0, done: false, errors: [] });
  window.__dectalk = stats.current;

  const addLog = (level: LogLevel, msg: string) => {
    if (level === 'error') stats.current.errors.push(msg);
    setLog((l) => [...l.slice(-400), { t: performance.now(), level, msg }]);
  };

  function onMessage(m: FromWorker) {
    if (m.type === 'ready') {
      setEngine(m.engine); stats.current.engine = m.engine; setStatus('idle');
      addLog(m.engine === 'mock' ? 'warn' : 'info', m.engine === 'mock'
        ? 'engine: MOCK (pre-rendered golden WAVs + synthetic sine tones; not the emulator)'
        : 'engine: emulator (original dtUS.dll on the TypeScript x86 interpreter)');
      return;
    }
    if (m.type === 'log') { if (m.id === undefined || m.id === curId.current) addLog(m.level, m.msg); return; }
    if (m.id !== curId.current) return; // a stale utterance
    const s = stats.current;
    switch (m.type) {
      case 'chunk': {
        const ac = ctx.current!;
        if (m.startSample !== s.samples) s.contiguous = false;
        pcm.current.push(m.pcm);
        s.chunks++; s.samples += m.pcm.length;
        for (let i = 0; i < m.pcm.length; i++) s.sumSq += m.pcm[i] * m.pcm[i];
        const buf = ac.createBuffer(1, m.pcm.length, SAMPLE_RATE);
        const f = new Float32Array(m.pcm.length);
        for (let i = 0; i < f.length; i++) f[i] = m.pcm[i] / 32768;
        buf.copyToChannel(f, 0);
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.connect(ac.destination);
        const before = sched.current.underruns;
        src.start(sched.current.schedule(m.startSample, ac.currentTime));
        if (sched.current.underruns > before) addLog('warn', `underrun at ${fmtS(m.startSample)}: synthesis behind playback`);
        sources.current.push(src);
        setReceived(s.samples); setHasAudio(true);
        if (s.chunks === 1) { setStatus('playing'); startClock(); }
        break;
      }
      case 'mark': {
        const mk = { mark: m.mark, sample: m.sample, approx: !!m.approx };
        marksRef.current = insertMark(marksRef.current, mk);
        s.marks++;
        setMarks(marksRef.current);
        break;
      }
      case 'done': {
        total.current = m.totalSamples; s.done = true;
        const secs = m.totalSamples / SAMPLE_RATE;
        addLog('info', `done: ${secs.toFixed(2)} s audio in ${(m.synthMs / 1000).toFixed(2)} s synth = ${(secs / (m.synthMs / 1000)).toFixed(1)}× realtime; ${s.chunks} chunks, ${s.marks} marks, RMS ${Math.round(Math.sqrt(s.sumSq / Math.max(1, s.samples)))}`);
        if (!s.chunks) setStatus('idle');
        break;
      }
      case 'error':
        addLog('error', `engine error: ${m.message}`); setStatus('idle');
        break;
    }
  }

  function spawn() {
    worker.current?.terminate();
    const w = new Worker(new URL('../dectalk/worker.ts', import.meta.url), { type: 'module', name: workerName(enginePref) });
    w.onmessage = (e: MessageEvent<FromWorker>) => onMessage(e.data);
    w.onerror = (e) => { addLog('error', `worker error: ${e.message || 'failed to load'}`); setStatus('idle'); };
    worker.current = w;
  }
  useEffect(() => { spawn(); return () => worker.current?.terminate(); }, []);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);

  function startClock() {
    cancelAnimationFrame(raf.current);
    const tick = () => {
      const ac = ctx.current;
      if (!ac) return;
      const el = sched.current.elapsedSamples(ac.currentTime);
      setPlayhead(Math.max(0, el));
      const idx = activeMarkIndex(marksRef.current, el);
      setActive((prev) => {
        if (idx !== prev && idx >= 0) listRef.current?.children[idx]?.scrollIntoView({ block: 'nearest' });
        return idx;
      });
      if (total.current !== null && el >= total.current) { setStatus('idle'); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }

  function silence() {
    cancelAnimationFrame(raf.current);
    for (const s of sources.current) { try { s.stop(); } catch { /* not started */ } s.disconnect(); }
    sources.current = [];
  }

  function play() {
    silence();
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
    const id = ++curId.current;
    sched.current = new ChunkScheduler();
    pcm.current = []; marksRef.current = []; total.current = null;
    Object.assign(stats.current, { id, chunks: 0, samples: 0, sumSq: 0, contiguous: true, marks: 0, done: false });
    setMarks([]); setActive(-1); setReceived(0); setPlayhead(0); setHasAudio(false);
    setStatus('synth');
    addLog('info', `speak #${id}: ${text.length} bytes`);
    worker.current!.postMessage({ type: 'speak', id, text } satisfies ToWorker);
  }

  function stop() {
    worker.current?.postMessage({ type: 'stop', id: curId.current } satisfies ToWorker);
    curId.current++; // drop anything still in flight
    silence();
    setStatus('starting'); setEngine(null);
    addLog('info', 'stopped: scheduled audio cancelled, worker restarted');
    spawn();
  }

  function download() {
    const n = pcm.current.reduce((a, c) => a + c.length, 0);
    const all = new Int16Array(n);
    let o = 0;
    for (const c of pcm.current) { all.set(c, o); o += c.length; }
    const url = URL.createObjectURL(new Blob([encodeWav(all, SAMPLE_RATE)], { type: 'audio/wav' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `dectalk-${engine ?? 'out'}-${curId.current}.wav` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function choosePreset(id: string) {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id)!;
    if (p.text) { setText(p.text); return; }
    try {
      const r = await fetch(p.url!);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setText(await r.text());
    } catch (e) {
      addLog('error', `preset "${p.label}": ${(e as Error).message} (needs the dev server and ${'local/fixtures/'})`);
    }
  }

  const busy = status === 'synth' || status === 'playing';
  const approx = marks.some((m) => m.approx);
  return (
    <div class="pg">
      <header class="toolbar">
        <a class="brand" href="/">TropeTrainer</a>
        <span class="pg-title">DECtalk lab</span>
        {engine === 'mock' && <span class="pg-badge mock" title="Pre-rendered golden WAVs and synthetic tones; the emulator engine is not loaded">MOCK ENGINE</span>}
        {engine === 'emulator' && <span class="pg-badge">emulator</span>}
        {engine === null && <span class="pg-badge off">starting…</span>}
        <span class="spacer" />
        <a class="tb" href="/">← Reader</a>
      </header>
      <main class="pg-main">
        <section class="pg-input">
          <div class="pg-row">
            <label class="pg-preset">Preset
              <select value={preset} onChange={(e) => choosePreset((e.target as HTMLSelectElement).value)}>
                {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                <option value="custom" disabled>Custom</option>
              </select>
            </label>
            <span class="spacer" />
            <span class="pg-meta">{text.length.toLocaleString()} bytes</span>
          </div>
          <textarea class="pg-text" spellcheck={false} value={text}
            onInput={(e) => { setText((e.target as HTMLTextAreaElement).value); setPreset('custom'); }} />
          <div class="pg-row">
            <button type="button" class="tb pg-play" onClick={play} disabled={status === 'starting' || !text.trim()}>▶ Play</button>
            <button type="button" class="tb" onClick={stop} disabled={!busy}>■ Stop</button>
            <button type="button" class="tb" onClick={download} disabled={!hasAudio}>Download WAV</button>
            <span class="spacer" />
            <span class="pg-meta" data-status={status}>
              {status} · received {fmtS(received)} · playing {fmtS(Math.min(playhead, received))}
            </span>
          </div>
        </section>
        <section class="pg-side">
          <div class="pg-panel pg-marks">
            <h2>Index marks <span class="pg-meta">{marks.length}{approx ? ' · APPROXIMATE positions (mock)' : ''}</span></h2>
            <ol ref={listRef}>
              {marks.map((m, i) => (
                <li key={`${m.mark}-${m.sample}`} class={i === active ? 'on' : i < active ? 'past' : ''}>
                  <span class="n">{m.mark}</span>
                  <span class="s">{m.approx ? '≈' : ''}{fmtS(m.sample)}</span>
                  <span class="smp">{m.sample.toLocaleString()}</span>
                </li>
              ))}
            </ol>
            {!marks.length && <p class="pg-empty">No marks yet. Marks come from <code>[:index mark N]</code> in the input.</p>}
          </div>
          <div class="pg-panel pg-log">
            <h2>Log</h2>
            <div class="pg-logbody" ref={logRef}>
              {log.map((l, i) => <div key={i} class={`ll ${l.level}`}><span class="lt">{(l.t / 1000).toFixed(2)}</span> {l.msg}</div>)}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

render(<Playground />, document.getElementById('app')!);
