// The Tutor's content, fetched on first use: training.xml, the Hebrew trope names (tropenames3.xml), and per page the
// tutorial HTML and exercise lines (bytes decoded by core/tutor/decode.ts: the files' encodings vary).
import { parseTraining, pageUrl, exercisesUrl, type TrainingSet } from '../../core/tutor/training';
import { loadHebNames, type HebNames } from '../../core/tutor/hebNames';
import { decodeText } from '../../core/tutor/decode';

export type TutorData = { sets: TrainingSet[]; heb: HebNames };

async function fetchBytes(url: string): Promise<Uint8Array> {
  let res: Response;
  try { res = await fetch(url); } catch (e) { throw new Error(`Could not reach ${url}: ${(e as Error).message}`); }
  if (!res.ok) throw new Error(`${url} returned ${res.status} ${res.statusText}`);
  return new Uint8Array(await res.arrayBuffer());
}
export const fetchDecoded = async (url: string) => decodeText(await fetchBytes(url));

let data: Promise<TutorData> | null = null;
/** Loaded once; a failure is not cached (the next open retries). */
export function loadTutor(): Promise<TutorData> {
  data ??= Promise.all([fetchDecoded('/content/encodings/training.xml'), fetchDecoded('/content/encodings/tropenames3.xml')])
    .then(([t, n]) => ({ sets: parseTraining(t), heb: loadHebNames(n) }))
    .catch((e: Error) => { data = null; throw e; });
  return data;
}

const pages = new Map<string, Promise<string>>();
const cached = (url: string) => {
  let p = pages.get(url);
  if (!p) { p = fetchDecoded(url); pages.set(url, p); p.catch(() => pages.delete(url)); }
  return p;
};
export const loadPage = (page: string) => cached(pageUrl(page));
export const loadExercises = (name: string) => cached(exercisesUrl(name));
