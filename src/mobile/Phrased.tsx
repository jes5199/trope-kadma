import type { ComponentChildren } from 'preact';
import { phraseRuns } from './phrases';

/** A reading's label wrapping between its phrases (phrases.ts R-LABEL-PHRASES): kept phrases in span.m-ph. */
export const phrased = (label: string): ComponentChildren =>
  phraseRuns(label).flatMap((r, i) => {
    const node = r.keep ? <span key={i} class="m-ph">{r.text}</span> : r.text;
    return i ? [' ', node] : [node];
  });
