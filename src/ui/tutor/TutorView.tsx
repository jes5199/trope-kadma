// A tutorial page, after shots/tutor/torah-1..3*.png.
//  LESSON: the page full width, "Lesson Controls: Prev Next" under it.
//  FLASHCARD: the page on the left (LESSONWINDOW % of the width) with the lesson controls; on the right the heading
//    "<Tutorial>: <listed lesson>", the exercise line (Hebrew, right-aligned, the current word boxed in grey), the staff,
//    and "Exercise Controls: Play Stop Next exercise".
//  TWOLINE (a test): the line is the trope marks under empty boxes and no staff; Play reveals the names, shows the staff
//    and chants (core/tutor/exercises.ts panelStep / panelView).
// Prev/Next walk every page of the tutorial in file order, the hidden ones included; Prev is greyed on the first
// (torah-tips.png).
// A LESSON page with exercise lines (Tips, 6B, 6C: R1, LESSONWINDOW 50) gets the exercise panel too, with "Exercise
// Controls: Play Stop" and NO "Next exercise" (reference msg 50602: torah-tips.png, singing-p1/p2.png); a LESSON page without
// (Syllables, singing-p0.png) is full width. A WRAPPED="TRUE" file is one exercise (core/tutor/exercises.ts).
// The panel's lines: one per phrase and per `?`, captions on lines of their own (displayLines).
// After a chant the grey box stays on the last word sung (t1-after-play.png, also 60 s later). UNVERIFIED
// (R-TUTOR-CURSOR-END): the reference's audio device is null, so the original's end-of-chant event may never have fired; the
// lesson text says the box goes back to the first word.
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import type { TrainingSet } from '../../core/tutor/training';
import { hasNextExercise, isWrapped, lessonVerse, parentLesson } from '../../core/tutor/training';
import { CURSOR_IDLE, cursorStep, displayLines, panelStep, panelView, parseExercises, type Cursor, type CursorEvent, type Exercise } from '../../core/tutor/exercises';
import { fillPlaceholders, lessonPageNames } from '../../core/tutor/page';
import type { HebNames } from '../../core/tutor/hebNames';
import { traditionOf, type TropeNames } from '../../core/tropes/names';
import type { Style } from '../../core/melody/tropedef';
import { renderVerse } from '../../core/notation/render';
import { ACCENTS } from '../../core/notation/symbols';
import { createMarkStore, type MarkStore } from '../markStore';
import type { StaffItem } from '../../core/staff/model';
import { Staff } from '../Staff';
import type { StaffDecor } from '../../core/staff/decor';
import { Seg, seg } from '../ReadingView';
import { exerciseInks, exerciseMarkWords } from './marks';
import type { PlayState } from '../player';
import type { Chant, ChantWord } from '../chant';
import type { SpeakOpts } from '../../core/speak/generate';
import { loadExercises, loadPage } from './data';
import { sanitizeTutorialHtml } from './sanitize';
import { exerciseChant, exerciseStaff, prepareLine, tutorDecor } from './exerciseChant';
import { boxGroups } from '../../core/tutor/exercises';
import type { GroupColors } from '../../core/tropes/colors';
import { wordBackground } from '../paint';
import { controlIconUrls, type Dir, type IconUrls } from './controls';
import './tutor.css';

export type TutorApi = { play(): void; stop(): void };

type Props = {
  set: TrainingSet;
  idx: number;
  onNav(idx: number): void;
  heb: HebNames;
  names: TropeNames;
  /** the melody style chosen for the lesson's TYPE (null while the styles load) */
  style: Style | null;
  play: PlayState;
  /** play options from the What you hear and Speed / Voice settings */
  speakOpts(): Partial<SpeakOpts>;
  /** start a chant on the app's player; the sung marks come back through `onSung` */
  startChant(c: Chant): void;
  stopChant(): void;
  /** App routes the player's sung word here while the tutor is open */
  setSungHandler(f: ((w: ChantWord | null, mark: number | null) => void) | null): void;
  error(msg: string | null): void;
  /** the toolbar's Play / Stop act on the exercise */
  api: { current: TutorApi | null };
  /** "Highlight trope group colors on Trope text" and the group colours: a test's boxes are filled in them (reference msg
   *  50739: 2C-highlight-on.png fuchsia, 10C-highlight-on.png Segol White = unfilled) */
  boxColors: { on: boolean; colors: GroupColors };
  /** "Color tropes to show pausal power": the exercise lines' marks coloured as the reader's (R-TUTOR-PAUSAL, ./marks.ts) */
  pausalColors?: boolean;
  /** "Use Hebrew under music": the exercise staff's lyrics in Hebrew, continuations "-->" (b8 4, H18Sb / H18P) */
  hebrewUnderMusic?: boolean;
  /** "Next exercise"'s random source, in [0, 1) (Math.random; tests inject their own) */
  rand?: () => number;
};

/** A control's icon: the original's bitmap (./controls.ts), its Glow variant on hover where it has one. */
function CtlIcon({ which }: { which: Dir | 'stop' }) {
  const [u, setU] = useState<IconUrls | null>(null);
  useEffect(() => {
    let live = true;
    controlIconUrls(which).then((x) => live && setU(x), () => {});
    return () => { live = false; };
  }, [which]);
  const size = which === 'stop' ? 16 : 18;
  return (
    <span class="tt-ico" data-icon={which} aria-hidden="true" style={{ width: `${size}px`, height: `${size}px` }}>
      {u && <img class="n" src={u.normal} alt="" width={size} height={size} />}
      {u?.glow && <img class="g" src={u.glow} alt="" width={size} height={size} />}
    </span>
  );
}

/** One box of a test line: the empty square and its marks under or over it (sof pasuq after it). */
/** `grp`: the box sits on a trope-group colour (tt-151: the selected one's outline is then drawn light). */
function Box({ codes, sel, bg, grp = false }: { codes: string[]; sel: boolean; bg: string | null; grp?: boolean }) {
  const marks = codes.filter((c) => c !== '00').map((c) => ACCENTS[c]?.unicode ?? '').join('');
  return (
    <span class={`tt-box${sel ? ' sel' : ''}${grp ? ' grp' : ''}`} style={bg ? { background: bg } : undefined}>
      <span class="tt-sq" aria-hidden="true" />
      <span class="tt-mk">{' ' + marks}</span>
      {codes.includes('00') && <span class="tt-sof">{'׃'}</span>}
    </span>
  );
}

export function TutorView(p: Props) {
  const { set, idx, onNav, heb, names, style } = p;
  const lesson = set.lessons[idx];
  const parent = parentLesson(set, idx);
  const trad = traditionOf(names, style?.encoding); // the lesson's melody style's ENCODING (tt-38p)

  // ---- the page
  const [html, setHtml] = useState<string | null>(null);
  const [pageErr, setPageErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setHtml(null); setPageErr(null);
    loadPage(lesson.page).then((raw) => {
      if (!live) return;
      const filled = fillPlaceholders(raw, lessonPageNames(names, heb, style));
      setHtml(sanitizeTutorialHtml(filled));
    }, (e: Error) => live && setPageErr(e.message));
    return () => { live = false; };
  }, [lesson.page, trad, style]);
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => { pageRef.current?.scrollTo?.(0, 0); }, [idx]);

  // ---- the exercises
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [exErr, setExErr] = useState<string | null>(null);
  const [st, dispatch] = useReducer(panelStep, { idx: 0, revealed: false });
  useEffect(() => {
    let live = true;
    setExercises(null); setExErr(null);
    dispatch({ kind: 'open' });
    if (lesson.exercises) {
      loadExercises(lesson.exercises).then((t) => live && setExercises(parseExercises(t, lesson.twoLine, isWrapped(lesson))),
        (e: Error) => live && setExErr(e.message));
    }
    return () => { live = false; };
  }, [lesson.exercises, lesson.twoLine, lesson.wrapped]);
  const ex = exercises?.[st.idx] ?? null;
  const view = ex ? panelView(ex, st) : null;
  const prepared = useMemo(() => (view ? prepareLine(view.line, heb, trad, lesson.type, lessonVerse(lesson)) : null), [view?.line, trad, lesson.type, lesson]);
  const staff = useMemo<{ items: StaffItem[]; decor: StaffDecor } | { error: string } | null>(() => {
    if (!prepared || !style) return null;
    try {
      const items = exerciseStaff(prepared, style, lesson.type, p.hebrewUnderMusic);
      return { items, decor: tutorDecor(items, lesson.type) };
    } catch (e) { return { error: (e as Error).message }; }
  }, [prepared, style, p.hebrewUnderMusic, lesson.type]);
  const words = useMemo(() => prepared?.rows.map((r) => renderVerse(r.text, { book: r.book })) ?? [], [prepared]);
  const lines = useMemo(() => (prepared ? displayLines(prepared.phrases, words) : []), [prepared, words]);
  const tehillim = lesson.type === 'Tehillim';
  const markWords = useMemo(() => exerciseMarkWords(words, tehillim), [words, tehillim]);

  // ---- playback
  const [markStore] = useState<MarkStore>(createMarkStore);
  // The grey box and the staff's note (core/tutor/exercises.ts cursorStep): a natural end keeps the last word; Stop,
  // Play, a failed Play and a new page or exercise clear it.
  const cursor = useRef<Cursor>(CURSOR_IDLE);
  const [sung, setSung] = useState<string | null>(null);
  const step = (e: CursorEvent) => {
    const c = cursorStep(cursor.current, e);
    if (c === cursor.current) return;
    cursor.current = c;
    markStore.set(c.mark);
    setSung(c.key);
  };
  useEffect(() => {
    p.setSungHandler((w, mark) => step(w ? { kind: 'sung', key: `${w.verse}.${w.word}`, mark } : { kind: 'end' }));
    return () => p.setSungHandler(null);
  }, []);
  const stop = () => { p.stopChant(); step({ kind: 'stop' }); };
  // A new page or exercise stops the chant.
  useEffect(() => { p.stopChant(); step({ kind: 'reset' }); }, [idx, st.idx]);
  const play = () => {
    if (!ex || !style) return;
    p.error(null);
    const next = panelStep(st, { kind: 'play' });
    dispatch({ kind: 'play' });
    const line = panelView(ex, next).line;
    try {
      const c = exerciseChant(prepareLine(line, heb, trad, lesson.type, lessonVerse(lesson)), style, lesson.type, p.speakOpts());
      // The player stops the previous chant first, synchronously (its null comes back as an 'end'): clear and follow
      // the new chant only after that.
      p.startChant(c);
      step({ kind: 'play' });
    } catch (e) {
      step({ kind: 'error' });
      p.error(`Cannot chant: ${(e as Error).message}`);
    }
  };
  const nextExercise = () => { if (exercises) dispatch({ kind: 'next', n: exercises.length, rand: (p.rand ?? Math.random)() }); };
  p.api.current = { play, stop };

  const hasPanel = !!lesson.exercises;
  const playing = p.play !== 'idle';
  const selKey = sung;
  const firstKey = words.length ? `0.${Math.max(0, words[0].findIndex((w) => !w.para))}` : null;
  const shownKey = selKey ?? firstKey;

  // A test's boxes in their trope groups' colours (with "Highlight trope group colors on Trope text"), the selected box
  // that colour darkened, as the reader's words (paint.ts wordBackground).
  const groups = useMemo(() => (view?.boxes ? boxGroups(view.boxes, lesson.type === 'Tehillim') : []), [view?.boxes, lesson.type]);
  const boxBg = (i: number) => wordBackground({ colorsOn: p.boxColors.on, group: groups[i] ?? null, colors: p.boxColors.colors,
    selected: (selKey ?? '0.0') === `0.${i}`, inPhrase: false, english: false });
  // A test after Play: its revealed words keep the boxes' fill, the selected (sung last) one darker (b5 sml-2-after-play.png,
  // reference msg 50921). Word `0.i` is box i. Without the colours, the reader's grey selection as before.
  const revealedGroups = useMemo(() => {
    if (!ex || ex.reveal === null || !st.revealed) return null;
    const b = panelView(ex, { ...st, revealed: false }).boxes;
    return b ? boxGroups(b, lesson.type === 'Tehillim') : null;
  }, [ex, st.revealed, lesson.type]);
  const wordBg = (k: string): string | null => {
    if (!revealedGroups || !p.boxColors.on) return null;
    const [pi, wi] = k.split('.').map(Number);
    if (pi !== 0) return null;
    return wordBackground({ colorsOn: true, group: revealedGroups[wi] ?? null, colors: p.boxColors.colors,
      selected: shownKey === k, inPhrase: false, english: false });
  };

  const lessonControls = (
    <div class="tt-controls" role="group" aria-label="Lesson controls">
      <span class="tt-ctl-label">Lesson<br />Controls:</span>
      <button type="button" class="tt-ctl prev" disabled={idx <= 0} onClick={() => onNav(idx - 1)}>
        <CtlIcon which="up" /> Prev</button>
      <button type="button" class="tt-ctl next" disabled={idx >= set.lessons.length - 1} onClick={() => onNav(idx + 1)}>
        <CtlIcon which="down" /> Next</button>
    </div>
  );
  const pageEl = (
    <div class="tt-page" ref={pageRef}>
      {pageErr && <p class="staff-msg" role="alert">This page could not be loaded: {pageErr}</p>}
      {!pageErr && html === null && <p class="staff-msg">Loading the lesson…</p>}
      {html !== null && <div class="tt-page-body" data-page={lesson.page} dangerouslySetInnerHTML={{ __html: html }} />}
    </div>
  );

  return (
    <div class={`tutor${hasPanel ? ' tt-split' : ' tt-full'}`} data-lesson={lesson.name} data-mode={lesson.mode}
      style={hasPanel ? { gridTemplateColumns: `${lesson.lessonWindow}% 1fr` } : undefined}>
      <section class="tt-left" aria-label="Lesson">
        {pageEl}
        {lessonControls}
      </section>
      {hasPanel && (
        <section class="tt-right" aria-label="Exercise">
          <div class="tt-ex-pane">
            <h1 class="tt-heading">{set.name}: {parent.name}</h1>
            {exErr && <p class="staff-msg" role="alert">The exercises could not be loaded: {exErr}</p>}
            <div class={`tt-line${view?.boxes ? ' boxes' : ''}`} dir="rtl" lang="he" data-exercise={st.idx}>
              {view?.boxes
                ? view.boxes.map((b, i) => <Box key={i} codes={b} sel={(selKey ?? '0.0') === `0.${i}`} bg={boxBg(i)}
                  grp={p.boxColors.on && groups[i] != null} />)
                : lines.map((l, li) => ('caption' in l
                  ? <span key={li} class="tt-caption" dir="ltr" lang="en">{`{${l.caption.replace(/%([A-Z][A-Z0-9_-]*)%/g, (_, x: string) => names.displayName(trad, x))}}`}</span>
                  : (
                    <span key={li} class="tt-row">
                      {l.words.flatMap((k) => {
                        const [pi, wi] = k.split('.').map(Number);
                        const bg = wordBg(k);
                        const segs = words[pi][wi].segments;
                        const inks = exerciseInks(markWords[pi]?.[wi] ?? null, tehillim, !!p.pausalColors);
                        return [<span key={k} class={`tt-w${shownKey === k ? ' sel' : ''}${inks ? ' tt-layered' : ''}`} data-key={k} style={bg ? { background: bg } : undefined}>
                          {inks ? (
                            <>
                              <span class="tt-tx">{segs.map((s, j) => seg(j, s, { wrap: true }))}</span>
                              {inks.map((ink) => (
                                <span key={ink.kind} class={`tt-ink tt-ink-${ink.kind}`} aria-hidden="true">
                                  {ink.segs.map((g, j) => seg(j, segs[j], { text: g.text, color: g.color, wrap: true }))}
                                </span>
                              ))}
                            </>
                          ) : segs.map((s, j) => <Seg key={j} s={s} />)}
                        </span>, ' '];
                      })}
                    </span>
                  )))}
            </div>
          </div>
          <div class="tt-staff staff-pane" aria-label="Exercise staff">
            {view?.staff && staff && 'items' in staff && prepared && (
              <Staff key={`${idx}/${st.idx}`} items={staff.items} rows={prepared.rows} decor={staff.decor} current={shownKey ? { verse: Number(shownKey.split('.')[0]), word: Number(shownKey.split('.')[1]) } : null}
                mark={markStore} playing={playing} onPick={() => {}} extender={p.hebrewUnderMusic ? '-->' : undefined} />
            )}
            {view?.staff && staff && 'error' in staff && <p class="staff-msg" role="alert">The staff could not be built: {staff.error}</p>}
          </div>
          <div class="tt-controls" role="group" aria-label="Exercise controls">
            <span class="tt-ctl-label">Exercise<br />Controls:</span>
            <button type="button" class="tt-ctl play" disabled={!ex || !style || playing} onClick={play}>
              <span class="tt-tri" aria-hidden="true" /> Play</button>
            <button type="button" class="tt-ctl stop" disabled={!playing} onClick={stop}>
              <CtlIcon which="stop" /> Stop</button>
            {hasNextExercise(lesson) && (
              <button type="button" class="tt-ctl nextex" disabled={!exercises || exercises.length < 2} onClick={nextExercise}>
                <CtlIcon which="right" /> Next exercise</button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
