import { useEffect, useRef } from 'preact/hooks';

/** Calls `stop` when `key` changes from one non-null value to another (not on the first value, not to or from null).
 *  App keys it by the melody style being heard ("TYPE/NAME": the reading's, or the open lesson's), so a style change in
 *  What you hear stops the chant of the old style and the staff never disagrees with the audio. */
export function useStopOnChange(key: string | null, stop: () => void) {
  const last = useRef(key);
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => {
    const prev = last.current;
    last.current = key;
    if (prev !== null && key !== null && prev !== key) stopRef.current();
  }, [key]);
}
